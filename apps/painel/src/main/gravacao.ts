import { BrowserWindow, app, ipcMain, screen } from 'electron';
import { readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { EdicaoMapeamento, EstadoGravacao, FluxoManual, Mapeamento } from '@iter/compartilhado';
import {
  RepositorioFluxos,
  RepositorioMapeamentos,
  type Banco,
  type RepositorioSistemas,
} from '@iter/nucleo/banco';
import { ServicoGravacao, ServicoTeste } from '@iter/nucleo/mapeamento';
import type { ControladorDeTela } from '@iter/nucleo';

interface Opcoes {
  banco: Banco;
  sistemas: RepositorioSistemas;
  tela: ControladorDeTela;
  /** Janela principal do painel (volta para a frente quando a gravação termina). */
  painel: () => BrowserWindow | undefined;
  caminhoPreload: string;
}

const LARGURA_MINIBARRA = 360;
const ALTURA_MINIBARRA = 46;

function enviarParaTodas(canal: string, dado: unknown): void {
  for (const janela of BrowserWindow.getAllWindows()) janela.webContents.send(canal, dado);
}

/** Mapeamento por gravação e teste isolado: serviços, mini-barra sempre no topo e os canais IPC do painel. */
export function registrarGravacao({
  banco,
  sistemas,
  tela,
  painel,
  caminhoPreload,
}: Opcoes): { descartar(): Promise<void> } {
  const pastaDados = app.getPath('userData');
  const mapeamentos = new RepositorioMapeamentos(banco);
  const fluxos = new RepositorioFluxos(banco);

  const servico = new ServicoGravacao({
    tela,
    mapeamentos,
    pastaDados,
    obterSistema: (id) => sistemas.listar().find((s) => s.id === id),
    obterCredenciais: (id) => sistemas.obterCredenciais(id),
  });

  const teste = new ServicoTeste({
    tela,
    mapeamentos,
    obterSistema: (id) => sistemas.listar().find((s) => s.id === id),
    obterCredenciais: (id) => sistemas.obterCredenciais(id),
  });
  teste.on('estado', (estado) => enviarParaTodas('teste:estado', estado));

  // Só existe um mouse: gravação e teste não podem rodar juntos.
  const gravacaoOcupada = () => {
    const etapa = servico.estado().etapa;
    return etapa !== 'ocioso' && etapa !== 'erro';
  };

  // --- mini-barra: janela pequena, sempre no topo, que não rouba o foco do sistema testado ---
  let miniBarra: BrowserWindow | null = null;

  function abrirMiniBarra(): void {
    if (miniBarra && !miniBarra.isDestroyed()) return;
    const area = screen.getPrimaryDisplay().workArea;
    miniBarra = new BrowserWindow({
      width: LARGURA_MINIBARRA,
      height: ALTURA_MINIBARRA,
      x: Math.round(area.x + (area.width - LARGURA_MINIBARRA) / 2),
      y: area.y + 6,
      frame: false,
      resizable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      // Sem foco: clicar em Pausar/Parar não tira o foco do sistema testado (nem fecha um menu aberto nele).
      focusable: false,
      show: false,
      title: 'Iter — gravação',
      backgroundColor: '#ffffff',
      webPreferences: { preload: caminhoPreload, sandbox: false },
    });
    miniBarra.setAlwaysOnTop(true, 'screen-saver');
    miniBarra.once('ready-to-show', () => miniBarra?.showInactive());
    miniBarra.on('closed', () => {
      miniBarra = null;
    });

    if (process.env['ELECTRON_RENDERER_URL']) {
      void miniBarra.loadURL(`${process.env['ELECTRON_RENDERER_URL']}/minibarra.html`);
    } else {
      void miniBarra.loadFile(join(import.meta.dirname, '../renderer/minibarra.html'));
    }
  }

  function fecharMiniBarra(): void {
    if (miniBarra && !miniBarra.isDestroyed()) miniBarra.close();
    miniBarra = null;
  }

  servico.on('estado', (estado) => {
    if (estado.etapa === 'gravando' || estado.etapa === 'pausada') abrirMiniBarra();
    else fecharMiniBarra();
    enviarParaTodas('gravacao:estado', estado);
  });

  function trazerPainel(): void {
    const janela = painel();
    if (!janela) return;
    if (janela.isMinimized()) janela.restore();
    janela.show();
    janela.focus();
  }

  // --- gravação ---
  ipcMain.handle('gravacao:estado', (): EstadoGravacao => servico.estado());
  ipcMain.handle('gravacao:iniciar', (_e, sistemaId: string, nome: string) => {
    if (teste.emAndamento()) throw new Error('Há um teste em andamento. Espere terminar ou pare o teste.');
    return servico.iniciar(sistemaId, nome);
  });
  ipcMain.handle('gravacao:pausa', () => servico.alternarPausa());
  ipcMain.handle('gravacao:parar', async (): Promise<Mapeamento | null> => {
    const salvo = await servico.parar();
    enviarParaTodas('gravacao:salvo', salvo);
    trazerPainel();
    return salvo;
  });
  ipcMain.handle('gravacao:descartar', () => servico.descartar());

  // --- mapeamentos ---
  ipcMain.handle('mapeamentos:listar', (_e, sistemaId: string) => mapeamentos.listar(sistemaId));
  ipcMain.handle('mapeamentos:remover', async (_e, sistemaId: string, id: string) => {
    const pasta = mapeamentos.remover(id);
    fluxos.tirarMapeamento(sistemaId, id);
    if (pasta) await rm(join(pastaDados, 'mapeamentos', pasta), { recursive: true, force: true });
  });
  ipcMain.handle(
    'mapeamentos:atualizar',
    async (_e, id: string, edicao: EdicaoMapeamento): Promise<Mapeamento> => {
      if (teste.emAndamento() && teste.estado().mapeamentoId === id) {
        throw new Error('Este mapeamento está sendo testado agora.');
      }
      const { mapeamento, arquivosRemovidos } = mapeamentos.atualizar(id, edicao);
      for (const arquivo of arquivosRemovidos) await rm(join(pastaDados, arquivo), { force: true });
      return mapeamento;
    },
  );
  // O print vai como data URL: a página do painel não abre arquivos do disco direto.
  ipcMain.handle('mapeamentos:print', async (_e, id: string, ordem: number): Promise<string | null> => {
    const relativo = mapeamentos.caminhoDoPrint(id, ordem);
    if (!relativo) return null;
    try {
      const png = await readFile(join(pastaDados, relativo));
      return `data:image/png;base64,${png.toString('base64')}`;
    } catch {
      return null;
    }
  });

  // --- teste isolado de um mapeamento ---
  ipcMain.handle('teste:estado', () => teste.estado());
  ipcMain.handle('teste:iniciar', async (_e, sistemaId: string, mapeamentoId: string) => {
    if (gravacaoOcupada()) throw new Error('Há uma gravação em andamento. Termine ou descarte a gravação antes de testar.');
    const resultado = await teste.iniciar(sistemaId, mapeamentoId);
    trazerPainel();
    return resultado;
  });
  ipcMain.handle('teste:cancelar', () => teste.cancelar());
  ipcMain.handle('teste:fechar', () => teste.fechar());

  // --- fluxos montados à mão ---
  ipcMain.handle('fluxos:listar', (_e, sistemaId: string) => fluxos.listar(sistemaId));
  ipcMain.handle('fluxos:salvar', (_e, fluxo: FluxoManual) => fluxos.salvar(fluxo));
  ipcMain.handle('fluxos:remover', (_e, id: string) => fluxos.remover(id));

  return {
    descartar: async () => {
      teste.cancelar();
      await servico.descartar();
    },
  };
}
