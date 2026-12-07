import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import type { EstadoGravacao, Mapeamento, Sistema, TelaMapeada } from '@iter/compartilhado';
import type { NovaTela, RepositorioMapeamentos } from '../banco/repositorioMapeamentos.js';
import type { CredenciaisSistema } from '../banco/repositorioSistemas.js';
import type { CliqueObservado, ControladorDeTela } from '../portas.js';
import { abrirSistemaEEntrar, mensagemDe } from './abrirSistema.js';

export interface DependenciasGravacao {
  tela: ControladorDeTela;
  mapeamentos: RepositorioMapeamentos;
  /** Sistema cadastrado (sem a senha). */
  obterSistema(id: string): Sistema | undefined;
  /** A senha só passa por aqui: do cofre direto para a ponte, nunca para a IA nem para logs. */
  obterCredenciais(id: string): CredenciaisSistema | null;
  /** Pasta de dados do Iter; os prints vão em `mapeamentos/<pasta>/`. */
  pastaDados: string;
}

const INTERVALO_OBSERVACAO_MS = 500;
const INTERVALO_RELOGIO_MS = 500;

const ESTADO_OCIOSO: EstadoGravacao = { etapa: 'ocioso', decorridoMs: 0, telas: [] };

type TelaComArvore = TelaMapeada & { arvore: unknown };

/**
 * Gravação supervisionada: o Iter abre os executáveis, entra no sistema e entrega o controle ao usuário.
 * Enquanto o usuário usa o sistema, cada tela nova vira um print + árvore de controles, com o controle
 * em que ele clicou para chegar lá. Ao parar, tudo é salvo como um mapeamento.
 * Uma gravação por vez (só existe um mouse).
 */
export class ServicoGravacao extends EventEmitter<{ estado: [EstadoGravacao] }> {
  private estadoAtual: EstadoGravacao = ESTADO_OCIOSO;

  private pids: number[] = [];
  private pasta = '';
  private telas: TelaComArvore[] = [];
  private chaveAtual = '';
  private formAnterior = '';
  private pausada = false;
  private ocupado = false;

  // Relógio da gravação, sem contar as pausas.
  private acumuladoMs = 0;
  private retomadoEm = 0;

  private timerObservacao: NodeJS.Timeout | null = null;
  private timerRelogio: NodeJS.Timeout | null = null;

  constructor(private readonly dep: DependenciasGravacao) {
    super();
  }

  estado(): EstadoGravacao {
    return this.estadoAtual;
  }

  /** Abre os executáveis, faz o login e começa a observar. Resolve quando a gravação já está rodando. */
  async iniciar(sistemaId: string, nome: string): Promise<void> {
    if (this.estadoAtual.etapa !== 'ocioso' && this.estadoAtual.etapa !== 'erro') {
      throw new Error('Já existe uma gravação em andamento.');
    }
    const sistema = this.dep.obterSistema(sistemaId);
    if (!sistema) throw new Error('Sistema não encontrado.');
    if (!nome.trim()) throw new Error('Dê um nome ao mapeamento.');

    this.reiniciarSessao();
    this.publicar({
      etapa: 'iniciando',
      sistemaId,
      nome: nome.trim(),
      mensagem: 'Preparando…',
      decorridoMs: 0,
      telas: [],
    });
    delete this.estadoAtual.erro;

    try {
      const credenciais = this.dep.obterCredenciais(sistemaId);
      if (!credenciais) throw new Error('Este sistema não tem senha guardada. Cadastre a senha em Sistemas.');

      this.pasta = randomUUID();
      await mkdir(this.pastaPrints(), { recursive: true });
      await this.dep.tela.observarCliques();

      const pidPrincipal = await abrirSistemaEEntrar(this.dep.tela, sistema, credenciais, this.pids, (m) => this.mensagem(m));

      // A primeira tela é a que o Iter deixou aberta depois do login.
      this.acumuladoMs = 0;
      this.retomadoEm = Date.now();
      await this.capturarTela(pidPrincipal, 'Login feito pelo Iter');
      await this.dep.tela.lerCliques(); // descarta o clique do botão Entrar, que foi do Iter

      this.publicar({ etapa: 'gravando' });
      this.timerObservacao = setInterval(() => void this.observar(), INTERVALO_OBSERVACAO_MS);
      this.timerRelogio = setInterval(() => this.publicar({}), INTERVALO_RELOGIO_MS);
    } catch (erro) {
      this.pararTimers();
      await this.encerrarApps();
      await this.apagarPrints();
      this.publicar({ etapa: 'erro', erro: mensagemDe(erro) });
      throw erro;
    }
  }

  alternarPausa(): void {
    if (this.estadoAtual.etapa === 'gravando') {
      this.acumuladoMs += Date.now() - this.retomadoEm;
      this.pausada = true;
      this.publicar({ etapa: 'pausada' });
    } else if (this.estadoAtual.etapa === 'pausada') {
      this.retomadoEm = Date.now();
      this.pausada = false;
      // O que aconteceu durante a pausa não entra: a próxima mudança de tela é que conta.
      this.chaveAtual = '';
      this.formAnterior = '';
      void this.dep.tela.lerCliques();
      this.publicar({ etapa: 'gravando' });
    }
  }

  /** Para, salva o mapeamento e fecha os apps. Devolve null se nenhuma tela foi capturada. */
  async parar(): Promise<Mapeamento | null> {
    const etapa = this.estadoAtual.etapa;
    if (etapa !== 'gravando' && etapa !== 'pausada') throw new Error('Não há gravação em andamento.');

    const duracaoMs = this.decorridoMs();
    const { sistemaId, nome } = this.estadoAtual;
    this.pararTimers();
    this.publicar({ etapa: 'salvando', decorridoMs: duracaoMs });
    // Deixa terminar uma observação em curso, para não perder a última tela.
    while (this.ocupado) await new Promise((r) => setTimeout(r, 50));

    try {
      if (this.telas.length === 0) {
        await this.apagarPrints();
        return null;
      }
      const telas: NovaTela[] = this.telas;
      return this.dep.mapeamentos.salvar({ sistemaId: sistemaId!, nome: nome!, pasta: this.pasta, duracaoMs, telas });
    } finally {
      await this.encerrarApps();
      this.reiniciarSessao();
      this.estadoAtual = { ...ESTADO_OCIOSO };
      this.emit('estado', this.estadoAtual);
    }
  }

  /** Joga fora a gravação em andamento (ou limpa um erro). Nada é salvo. */
  async descartar(): Promise<void> {
    this.pararTimers();
    while (this.ocupado) await new Promise((r) => setTimeout(r, 50));
    await this.encerrarApps();
    await this.apagarPrints();
    this.reiniciarSessao();
    this.estadoAtual = { ...ESTADO_OCIOSO };
    this.emit('estado', this.estadoAtual);
  }

  // --- internos ---

  private async observar(): Promise<void> {
    if (this.ocupado || this.pausada) return;
    this.ocupado = true;
    try {
      const foco = await this.dep.tela.janelaEmFoco();
      if (!foco || !this.timerObservacao) return;
      if (`${foco.pid}:${foco.form}` === this.chaveAtual) return;
      await this.capturarTela(foco.pid);
    } catch (erro) {
      // Uma leitura que falha (app fechando, janela em transição) não derruba a gravação: tenta no próximo ciclo.
      console.error(`[gravação] ${mensagemDe(erro)}`);
    } finally {
      this.ocupado = false;
    }
  }

  private async capturarTela(pid: number, acaoFixa?: string): Promise<void> {
    const ordem = this.telas.length + 1;
    const arquivo = join(this.pastaPrints(), `${ordem}.png`);
    const cliques = acaoFixa ? [] : await this.dep.tela.lerCliques();
    const captura = await this.dep.tela.capturar(pid, arquivo);

    // A tela pode ter voltado a ser a mesma entre a detecção e o print.
    const chave = `${captura.pid}:${captura.form}`;
    if (chave === this.chaveAtual) return;

    const clique = escolherClique(cliques, this.formAnterior);
    this.telas.push({
      ordem,
      form: captura.form,
      titulo: captura.titulo,
      acao: acaoFixa ?? (clique ? `Clicou em ${rotuloDoClique(clique)}` : 'Mudou de tela'),
      ...(clique && { controle: clique.automationId || clique.nome }),
      cliques: cliques.map(({ tipo, automationId, nome }) => ({ tipo, automationId, nome })),
      instanteMs: this.decorridoMs(),
      totalControles: captura.totalControles,
      arvore: captura.arvore,
    });
    this.chaveAtual = chave;
    this.formAnterior = captura.form;
    this.publicar({ telas: this.telas.map(semArvore) });
  }

  private decorridoMs(): number {
    return this.acumuladoMs + (this.pausada ? 0 : Date.now() - this.retomadoEm);
  }

  private pastaPrints(): string {
    return join(this.dep.pastaDados, 'mapeamentos', this.pasta);
  }

  private mensagem(texto: string): void {
    this.publicar({ mensagem: texto });
  }

  private publicar(mudanca: Partial<EstadoGravacao>): void {
    const etapa = mudanca.etapa ?? this.estadoAtual.etapa;
    const rodando = etapa === 'gravando' || etapa === 'pausada';
    this.estadoAtual = {
      ...this.estadoAtual,
      ...mudanca,
      decorridoMs: rodando ? this.decorridoMs() : (mudanca.decorridoMs ?? this.estadoAtual.decorridoMs),
    };
    this.emit('estado', this.estadoAtual);
  }

  private pararTimers(): void {
    if (this.timerObservacao) clearInterval(this.timerObservacao);
    if (this.timerRelogio) clearInterval(this.timerRelogio);
    this.timerObservacao = null;
    this.timerRelogio = null;
  }

  private reiniciarSessao(): void {
    this.pararTimers();
    this.pids = [];
    this.pasta = '';
    this.telas = [];
    this.chaveAtual = '';
    this.formAnterior = '';
    this.pausada = false;
    this.acumuladoMs = 0;
    this.retomadoEm = 0;
  }

  private async encerrarApps(): Promise<void> {
    for (const pid of this.pids) {
      try {
        await this.dep.tela.fecharApp(pid);
      } catch (erro) {
        console.error(`[gravação] não consegui fechar o processo ${pid}: ${mensagemDe(erro)}`);
      }
    }
    this.pids = [];
    await this.dep.tela.pararObservacao().catch(() => undefined);
  }

  private async apagarPrints(): Promise<void> {
    if (this.pasta) await rm(this.pastaPrints(), { recursive: true, force: true });
  }
}

function semArvore({ arvore: _arvore, ...tela }: TelaComArvore): TelaMapeada {
  return tela;
}

/** O clique que levou à tela nova: o último feito na tela anterior; senão, o último de todos. */
function escolherClique(cliques: CliqueObservado[], formAnterior: string): CliqueObservado | undefined {
  const daTelaAnterior = cliques.filter((c) => c.form === formAnterior);
  return (daTelaAnterior.length > 0 ? daTelaAnterior : cliques).at(-1);
}

function rotuloDoClique(c: CliqueObservado): string {
  const nome = c.nome.replaceAll('&', '').trim();
  return nome && c.automationId ? `${nome} (${c.automationId})` : nome || c.automationId || c.tipo;
}
