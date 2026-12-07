import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import type {
  CredenciaisLogin,
  PedidoPonte,
  RespostaAbrirApp,
  RespostaCapturar,
  RespostaFazerLogin,
  RespostaPing,
  RespostaPonte,
} from '@iter/compartilhado';
import type { CliqueObservado, ControladorDeTela, JanelaEmFoco } from '../portas.js';

export interface OpcoesPonte {
  /** Executável da ponte (Iter.Ponte.exe) ou `dotnet`. */
  comando: string;
  argumentos?: string[];
  /** Tempo máximo de espera por resposta, em ms. */
  timeoutMs?: number;
}

/** Executável da ponte compilado em Debug (`npm run build:ponte`), a partir da raiz do repositório. */
export function caminhoPonteDesenvolvimento(raizRepositorio: string): string {
  return join(raizRepositorio, 'ponte', 'Iter.Ponte', 'bin', 'Debug', 'net10.0-windows', 'Iter.Ponte.exe');
}

interface Pendente {
  resolver: (dados: unknown) => void;
  rejeitar: (erro: Error) => void;
  timer: NodeJS.Timeout;
}

/**
 * Processo filho da ponte, aberto uma vez e mantido vivo.
 * Uma mensagem JSON por linha. O stdout é só do protocolo e o stderr vai para log.
 */
export class ClientePonte implements ControladorDeTela {
  private processo: ChildProcessWithoutNullStreams | null = null;
  private proximoId = 1;
  private readonly pendentes = new Map<number, Pendente>();

  constructor(private readonly opcoes: OpcoesPonte) {}

  iniciar(): void {
    if (this.processo) return;

    const processo = spawn(this.opcoes.comando, this.opcoes.argumentos ?? [], {
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    this.processo = processo;

    createInterface({ input: processo.stdout }).on('line', (linha) => this.receber(linha));
    createInterface({ input: processo.stderr }).on('line', (linha) => {
      console.error(`[ponte] ${linha}`);
    });

    processo.on('exit', (codigo) => {
      this.processo = null;
      this.rejeitarTodos(new Error(`A ponte encerrou (código ${codigo ?? 'desconhecido'}).`));
    });
    processo.on('error', (erro) => {
      this.processo = null;
      this.rejeitarTodos(erro);
    });
  }

  enviar<T = unknown>(acao: string, parametros: Record<string, unknown> = {}, timeoutMs?: number): Promise<T> {
    this.iniciar();
    const processo = this.processo;
    if (!processo) return Promise.reject(new Error('A ponte não está rodando.'));

    const id = this.proximoId++;
    const pedido: PedidoPonte = { ...parametros, id, acao };

    return new Promise<T>((resolver, rejeitar) => {
      const timer = setTimeout(() => {
        this.pendentes.delete(id);
        rejeitar(new Error(`Sem resposta da ponte para "${acao}".`));
      }, timeoutMs ?? this.opcoes.timeoutMs ?? 30_000);

      this.pendentes.set(id, {
        resolver: resolver as (dados: unknown) => void,
        rejeitar,
        timer,
      });
      processo.stdin.write(JSON.stringify(pedido) + '\n');
    });
  }

  ping(): Promise<RespostaPing> {
    return this.enviar<RespostaPing>('ping');
  }

  abrirApp(caminho: string, esperaMs?: number): Promise<RespostaAbrirApp> {
    // O pedido só termina depois da espera pela janela: o tempo limite da resposta tem que ser maior que ela.
    return this.enviar<RespostaAbrirApp>('abrirApp', { caminho, esperaMs }, (esperaMs ?? 0) + 15_000);
  }

  fecharApp(pid: number): Promise<void> {
    return this.enviar<void>('fecharApp', { pid });
  }

  /** A senha só passa por aqui, do núcleo para a ponte: nunca pela IA e nunca em log. */
  fazerLogin(pid: number, credenciais: CredenciaisLogin): Promise<RespostaFazerLogin> {
    return this.enviar<RespostaFazerLogin>('fazerLogin', { pid, ...credenciais }, 180_000);
  }

  /** Print da janela do app (salvo em `arquivoPng`) e árvore de controles da UI Automation. */
  capturar(pid: number, arquivoPng: string): Promise<RespostaCapturar> {
    return this.enviar<RespostaCapturar>('capturar', { pid, arquivoPng });
  }

  janelaEmFoco(): Promise<JanelaEmFoco | null> {
    return this.enviar<JanelaEmFoco | null>('janelaEmFoco');
  }

  async clicarElemento(pid: number, alvo: { automationId: string; nome: string }, esperaMs = 10_000): Promise<void> {
    await this.enviar('clicarElemento', { pid, automationId: alvo.automationId, nome: alvo.nome, esperaMs }, esperaMs + 15_000);
  }

  async observarCliques(): Promise<void> {
    await this.enviar('observarCliques');
  }

  async pararObservacao(): Promise<void> {
    await this.enviar('pararCliques');
  }

  /** Cliques desde a última leitura, do mais antigo ao mais novo. */
  lerCliques(): Promise<CliqueObservado[]> {
    return this.enviar<CliqueObservado[]>('lerCliques');
  }

  encerrar(): void {
    this.processo?.stdin.end();
    this.processo = null;
  }

  private receber(linha: string): void {
    let resposta: RespostaPonte;
    try {
      resposta = JSON.parse(linha) as RespostaPonte;
    } catch {
      console.error(`[ponte] linha inválida no stdout: ${linha}`);
      return;
    }

    const pendente = this.pendentes.get(resposta.id);
    if (!pendente) return;
    this.pendentes.delete(resposta.id);
    clearTimeout(pendente.timer);

    if (resposta.ok) pendente.resolver(resposta.dados);
    else pendente.rejeitar(new Error(resposta.erro));
  }

  private rejeitarTodos(erro: Error): void {
    for (const pendente of this.pendentes.values()) {
      clearTimeout(pendente.timer);
      pendente.rejeitar(erro);
    }
    this.pendentes.clear();
  }
}
