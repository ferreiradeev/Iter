import { app, BrowserWindow, dialog, ipcMain, Menu, safeStorage } from 'electron';
import { join, resolve } from 'node:path';
import type { Sistema } from '@iter/compartilhado';
import { ClientePonte, caminhoPonteDesenvolvimento } from '@iter/nucleo/ponte';
import { RepositorioSistemas, abrirBanco, type Cofre } from '@iter/nucleo/banco';
import { inspecionarCaminho } from './caminhos.js';
import { registrarGravacao } from './gravacao.js';
import type { OpcoesEscolherCaminho } from '../preload/api.js';

// Em desenvolvimento a ponte vem do build Debug na raiz do repositório.
// Empacotado, ela vai em resources/ponte (a definir quando houver instalador).
// ITER_PONTE troca o executável (usado em testes, enquanto o do build está em uso).
const caminhoPonte =
  process.env['ITER_PONTE'] ??
  (app.isPackaged
    ? join(process.resourcesPath, 'ponte', 'Iter.Ponte.exe')
    : caminhoPonteDesenvolvimento(resolve(app.getAppPath(), '../..')));

const ponte = new ClientePonte({ comando: caminhoPonte });

// Dados do Iter em %APPDATA%\Iter (banco, e depois prints e vídeos).
// ITER_DADOS troca a pasta (usado em testes, para não mexer no banco de verdade).
app.setPath('userData', process.env['ITER_DADOS'] ?? join(app.getPath('appData'), 'Iter'));
const caminhoBanco = join(app.getPath('userData'), 'iter.db');

/** Cofre sobre o safeStorage: a senha é cifrada com a conta do Windows e nunca fica em texto puro. */
const cofre: Cofre = {
  disponivel: () => safeStorage.isEncryptionAvailable(),
  cifrar: (texto) => safeStorage.encryptString(texto),
  decifrar: (dados) => safeStorage.decryptString(dados),
};

let sistemas: RepositorioSistemas;
let janelaPainel: BrowserWindow | undefined;
let servicoGravacao: { descartar(): Promise<void> } | undefined;
const caminhoPreload = join(import.meta.dirname, '../preload/index.mjs');

/** Altura da faixa do topo, onde ficam os botões nativos de minimizar, maximizar e fechar. */
const ALTURA_BARRA_TOPO = 40;

// Mesmas cores dos tokens do painel (--fundo-app e --texto-forte-2): a faixa do topo é do conteúdo.
const COR_FUNDO = '#f6f7f7';
const COR_SIMBOLOS = '#3f3f46';

function criarJanela(): void {
  const janela = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Iter',
    backgroundColor: COR_FUNDO,
    icon: join(app.getAppPath(), 'resources', 'icone.ico'),
    // Sem a barra de título nativa: o painel desenha o topo e o Windows mantém
    // os botões da janela (e o snap de janelas do Windows 11).
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: COR_FUNDO, symbolColor: COR_SIMBOLOS, height: ALTURA_BARRA_TOPO },
    webPreferences: {
      preload: caminhoPreload,
      sandbox: false,
    },
  });

  janelaPainel = janela;
  janela.on('closed', () => {
    janelaPainel = undefined;
  });

  if (!app.isPackaged) {
    // Sem o menu padrão, o desenvolvimento ganha os atalhos de volta.
    janela.webContents.on('before-input-event', (evento, entrada) => {
      if (entrada.type !== 'keyDown') return;
      const ctrl = entrada.control || entrada.meta;
      if (entrada.key === 'F12' || (ctrl && entrada.shift && entrada.key.toLowerCase() === 'i')) {
        janela.webContents.toggleDevTools();
        evento.preventDefault();
      } else if (ctrl && !entrada.shift && entrada.key.toLowerCase() === 'r') {
        janela.webContents.reload();
        evento.preventDefault();
      }
    });
  }

  if (process.env['ELECTRON_RENDERER_URL']) {
    void janela.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    void janela.loadFile(join(import.meta.dirname, '../renderer/index.html'));
  }
}

ipcMain.handle('ponte:ping', () => ponte.ping());

ipcMain.handle('sistemas:listar', () => sistemas.listar());
ipcMain.handle('sistemas:salvar', (_evento, sistema: Sistema, senha?: string) => sistemas.salvar(sistema, senha));

ipcMain.handle('dialogo:escolher', async (evento, opcoes: OpcoesEscolherCaminho) => {
  const janela = BrowserWindow.fromWebContents(evento.sender);
  const resultado = await dialog.showOpenDialog(janela!, {
    ...(opcoes.titulo && { title: opcoes.titulo }),
    ...(opcoes.filtros && { filters: opcoes.filtros }),
    properties: [opcoes.tipo === 'pasta' ? 'openDirectory' : 'openFile'],
  });
  return resultado.canceled ? null : (resultado.filePaths[0] ?? null);
});

ipcMain.handle('dialogo:escolher-varios', async (evento, opcoes: OpcoesEscolherCaminho) => {
  const janela = BrowserWindow.fromWebContents(evento.sender);
  const resultado = await dialog.showOpenDialog(janela!, {
    ...(opcoes.titulo && { title: opcoes.titulo }),
    ...(opcoes.filtros && { filters: opcoes.filtros }),
    properties: ['openFile', 'multiSelections'],
  });
  return resultado.canceled ? [] : resultado.filePaths;
});

ipcMain.handle('fs:inspecionar', (_evento, caminho: string) => inspecionarCaminho(caminho));

void app.whenReady().then(() => {
  // O banco abre antes da janela: o painel já pede os sistemas ao carregar.
  const banco = abrirBanco(caminhoBanco);
  sistemas = new RepositorioSistemas(banco, cofre);
  servicoGravacao = registrarGravacao({ banco, sistemas, tela: ponte, painel: () => janelaPainel, caminhoPreload });
  // File / Edit / View / Window saem: o painel tem o seu próprio menu.
  Menu.setApplicationMenu(null);
  criarJanela();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) criarJanela();
  });
});

// Se o painel fechar no meio de uma gravação, os apps abertos pelo Iter são fechados junto.
app.on('before-quit', () => {
  void servicoGravacao?.descartar();
});

app.on('window-all-closed', () => {
  ponte.encerrar();
  app.quit();
});
