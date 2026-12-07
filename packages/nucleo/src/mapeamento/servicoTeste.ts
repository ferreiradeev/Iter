import { EventEmitter } from 'node:events';
import type { CliqueGravado, EstadoTeste, Mapeamento, PassoTeste, ResultadoTeste, Sistema } from '@iter/compartilhado';
import type { RepositorioMapeamentos } from '../banco/repositorioMapeamentos.js';
import type { CredenciaisSistema } from '../banco/repositorioSistemas.js';
import type { ControladorDeTela } from '../portas.js';
import { abrirSistemaEEntrar, mensagemDe } from './abrirSistema.js';

export interface DependenciasTeste {
  tela: ControladorDeTela;
  mapeamentos: RepositorioMapeamentos;
  obterSistema(id: string): Sistema | undefined;
  /** A senha só passa por aqui: do cofre direto para a ponte, nunca para a IA nem para logs. */
  obterCredenciais(id: string): CredenciaisSistema | null;
}

const ESPERA_ENTRE_CLIQUES_MS = 500;
const ESPERA_TELA_MS = 25_000;
const ESPERA_CONTROLE_MS = 10_000;

const ESTADO_OCIOSO: EstadoTeste = { etapa: 'ocioso', passos: [] };

/**
 * Teste isolado de um mapeamento: abre o sistema, entra e refaz os cliques gravados, tela por tela,
 * conferindo se cada tela esperada abriu. Para no primeiro passo que falha. Uma execução por vez (só existe um mouse).
 * Só clica no que foi gravado: se a gravação tinha um Salvar, o teste também salva (use a homologação).
 */
export class ServicoTeste extends EventEmitter<{ estado: [EstadoTeste] }> {
  private estadoAtual: EstadoTeste = ESTADO_OCIOSO;
  private pids: number[] = [];
  private cancelado = false;

  constructor(private readonly dep: DependenciasTeste) {
    super();
  }

  estado(): EstadoTeste {
    return this.estadoAtual;
  }

  emAndamento(): boolean {
    return this.estadoAtual.etapa === 'iniciando' || this.estadoAtual.etapa === 'testando';
  }

  /** Resolve quando o teste termina (passando ou falhando). Rejeita se nem chegou a testar (não abriu, login...). */
  async iniciar(sistemaId: string, mapeamentoId: string): Promise<ResultadoTeste> {
    if (this.emAndamento()) throw new Error('Já existe um teste em andamento.');
    const sistema = this.dep.obterSistema(sistemaId);
    if (!sistema) throw new Error('Sistema não encontrado.');
    const mapeamento = this.dep.mapeamentos.obter(mapeamentoId);
    if (!mapeamento || mapeamento.sistemaId !== sistemaId) throw new Error('Mapeamento não encontrado neste sistema.');

    this.cancelado = false;
    this.pids = [];
    const passos: PassoTeste[] = mapeamento.telas.map((t) => ({ ordem: t.ordem, titulo: t.titulo || t.form, status: 'pendente' }));
    this.publicar({
      etapa: 'iniciando',
      sistemaId,
      mapeamentoId,
      nome: mapeamento.nome,
      mensagem: 'Preparando…',
      passos,
    });
    delete this.estadoAtual.erro;

    try {
      const credenciais = this.dep.obterCredenciais(sistemaId);
      if (!credenciais) throw new Error('Este sistema não tem senha guardada. Cadastre a senha em Sistemas.');

      const pid = await abrirSistemaEEntrar(this.dep.tela, sistema, credenciais, this.pids, (m) =>
        this.publicar({ mensagem: m }),
      );
      this.verificarCancelamento();
      this.publicar({ etapa: 'testando', mensagem: undefined });

      await this.executar(mapeamento, pid, passos);
    } catch (erro) {
      await this.encerrarApps();
      if (this.cancelado) {
        this.estadoAtual = { ...ESTADO_OCIOSO };
        this.emit('estado', this.estadoAtual);
        throw new Error('Teste cancelado.');
      }
      this.publicar({ etapa: 'erro', erro: mensagemDe(erro) });
      throw erro;
    }

    await this.encerrarApps();
    const resultado: ResultadoTeste = {
      feitoEm: new Date().toISOString(),
      passou: passos.every((p) => p.status === 'passou'),
      passos,
    };
    if (this.cancelado) {
      this.estadoAtual = { ...ESTADO_OCIOSO };
      this.emit('estado', this.estadoAtual);
      throw new Error('Teste cancelado.');
    }
    this.dep.mapeamentos.salvarTeste(mapeamentoId, resultado);
    this.publicar({ etapa: 'concluido', passos });
    return resultado;
  }

  /** Para o teste em andamento. O resultado parcial não é guardado. */
  cancelar(): void {
    if (this.emAndamento()) this.cancelado = true;
  }

  /** Fecha o cartão do resultado (ou do erro). */
  fechar(): void {
    if (this.emAndamento()) return;
    this.estadoAtual = { ...ESTADO_OCIOSO };
    this.emit('estado', this.estadoAtual);
  }

  // --- internos ---

  private async executar(mapeamento: Mapeamento, pid: number, passos: PassoTeste[]): Promise<void> {
    for (const [indice, tela] of mapeamento.telas.entries()) {
      const passo = passos[indice]!;
      passo.status = 'executando';
      this.publicar({ passos });
      const inicio = Date.now();

      try {
        const cliques = cliquesDe(tela.cliques, tela.controle);
        if (indice > 0 && cliques.length === 0) {
          throw new Error('Esta tela não tem cliques gravados para chegar até ela.');
        }
        for (const clique of cliques) {
          this.verificarCancelamento();
          await this.dep.tela.clicarElemento(pid, clique, ESPERA_CONTROLE_MS);
          await esperar(ESPERA_ENTRE_CLIQUES_MS);
        }
        await this.esperarTela(tela.form);
        passo.status = 'passou';
      } catch (erro) {
        passo.status = 'falhou';
        passo.mensagem = mensagemDe(erro);
        for (const resto of passos.slice(indice + 1)) resto.status = 'pulado';
      }
      passo.duracaoMs = Date.now() - inicio;
      this.publicar({ passos });
      if (passo.status === 'falhou') return;
    }
  }

  private async esperarTela(form: string): Promise<void> {
    const limite = Date.now() + ESPERA_TELA_MS;
    let ultimo = '';
    while (Date.now() < limite) {
      this.verificarCancelamento();
      const foco = await this.dep.tela.janelaEmFoco();
      if (foco) {
        if (foco.form === form) return;
        ultimo = foco.form;
      }
      await esperar(500);
    }
    throw new Error(
      ultimo
        ? `Esperava a tela "${form}", mas a que está na frente é "${ultimo}".`
        : `A tela "${form}" não apareceu.`,
    );
  }

  private verificarCancelamento(): void {
    if (this.cancelado) throw new Error('Teste cancelado.');
  }

  private publicar(mudanca: Partial<EstadoTeste>): void {
    this.estadoAtual = { ...this.estadoAtual, ...mudanca, passos: mudanca.passos ? [...mudanca.passos.map((p) => ({ ...p }))] : this.estadoAtual.passos };
    this.emit('estado', this.estadoAtual);
  }

  private async encerrarApps(): Promise<void> {
    for (const pid of this.pids) {
      try {
        await this.dep.tela.fecharApp(pid);
      } catch (erro) {
        console.error(`[teste] não consegui fechar o processo ${pid}: ${mensagemDe(erro)}`);
      }
    }
    this.pids = [];
  }
}

/** Cliques gravados da tela. Nas gravações antigas só há o controle final: serve de melhor palpite. */
function cliquesDe(cliques: CliqueGravado[] | undefined, controle: string | undefined) {
  if (cliques && cliques.length > 0) return cliques.map(({ automationId, nome }) => ({ automationId, nome }));
  if (controle) return [{ automationId: controle, nome: controle }];
  return [];
}

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
