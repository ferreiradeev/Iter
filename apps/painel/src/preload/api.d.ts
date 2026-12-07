import type {
  EdicaoMapeamento,
  EstadoGravacao,
  EstadoTeste,
  FluxoManual,
  Mapeamento,
  RespostaPing,
  ResultadoTeste,
  Sistema,
} from '@iter/compartilhado';

export interface OpcoesEscolherCaminho {
  tipo: 'arquivo' | 'pasta';
  titulo?: string;
  filtros?: { name: string; extensions: string[] }[];
}

export interface InspecaoCaminho {
  existe: boolean;
  ehPasta: boolean;
  /** Para pastas: se há algum arquivo .cs dentro (ignora bin, obj, node_modules e .git). */
  temCs: boolean;
}

/** API exposta ao React via contextBridge (`window.iter`). */
export interface ApiIter {
  pingPonte(): Promise<RespostaPing>;
  listarSistemas(): Promise<Sistema[]>;
  /** Cria (id vazio) ou atualiza. `senha` só é enviada quando o usuário digitou uma nova. */
  salvarSistema(sistema: Sistema, senha?: string): Promise<Sistema>;
  listarMapeamentos(sistemaId: string): Promise<Mapeamento[]>;
  /** Muda nome, texto, ordem e telas do mapeamento. Zera o último teste dele. */
  atualizarMapeamento(id: string, edicao: EdicaoMapeamento): Promise<Mapeamento>;
  /** Apaga o mapeamento, os prints dele e tira ele dos fluxos do sistema. */
  removerMapeamento(sistemaId: string, id: string): Promise<void>;
  /** Print de uma tela do mapeamento, como data URL (null se o arquivo não existir mais). */
  printDoMapeamento(id: string, ordem: number): Promise<string | null>;
  listarFluxos(sistemaId: string): Promise<FluxoManual[]>;
  /** Cria (id vazio) ou atualiza. */
  salvarFluxo(fluxo: FluxoManual): Promise<FluxoManual>;
  removerFluxo(id: string): Promise<void>;

  estadoGravacao(): Promise<EstadoGravacao>;
  /** Abre os executáveis, faz o login e começa a gravar. Resolve quando já está gravando. */
  iniciarGravacao(sistemaId: string, nome: string): Promise<void>;
  alternarPausaGravacao(): Promise<void>;
  /** Para e salva. Devolve null se nenhuma tela foi capturada. */
  pararGravacao(): Promise<Mapeamento | null>;
  descartarGravacao(): Promise<void>;
  /** Devolve a função que cancela a inscrição. */
  aoMudarGravacao(callback: (estado: EstadoGravacao) => void): () => void;
  aoSalvarGravacao(callback: (salvo: Mapeamento | null) => void): () => void;

  estadoTeste(): Promise<EstadoTeste>;
  /** Abre o sistema, entra e refaz os cliques do mapeamento. Resolve quando o teste termina. */
  iniciarTeste(sistemaId: string, mapeamentoId: string): Promise<ResultadoTeste>;
  cancelarTeste(): Promise<void>;
  /** Fecha o cartão do resultado do teste. */
  fecharTeste(): Promise<void>;
  aoMudarTeste(callback: (estado: EstadoTeste) => void): () => void;

  /** Abre o seletor nativo do Windows. Devolve null se o usuário cancelar. */
  escolherCaminho(opcoes: OpcoesEscolherCaminho): Promise<string | null>;
  /** Igual ao anterior, mas permite marcar vários arquivos. Devolve [] se o usuário cancelar. */
  escolherVarios(opcoes: OpcoesEscolherCaminho): Promise<string[]>;
  inspecionarCaminho(caminho: string): Promise<InspecaoCaminho>;
}

declare global {
  interface Window {
    iter: ApiIter;
  }
}
