/**
 * Protocolo Núcleo ↔ Ponte: uma mensagem JSON por linha, via stdin/stdout.
 * O `id` liga cada resposta ao seu pedido.
 */

export interface PedidoPonte {
  id: number;
  acao: string;
  [parametro: string]: unknown;
}

export interface RespostaPonteOk<T = unknown> {
  id: number;
  ok: true;
  dados?: T;
}

export interface RespostaPonteErro {
  id: number;
  ok: false;
  erro: string;
}

export type RespostaPonte<T = unknown> = RespostaPonteOk<T> | RespostaPonteErro;

export interface RespostaPing {
  versao: string;
  dotnet: string;
}

export interface JanelaApp {
  form: string;
  titulo: string;
}

export interface RespostaAbrirApp {
  pid: number;
  /** Serviços e processos de fundo podem não ter janela. */
  temJanela: boolean;
  janela: JanelaApp | null;
}

export interface RespostaFazerLogin {
  entrou: boolean;
  /** Form que abriu depois do login (o `Name` dele é o AutomationId). */
  form: string;
  titulo: string;
}

export interface NoArvoreUia {
  tipo: string;
  automationId: string;
  nome: string;
  habilitado: boolean;
  x: number;
  y: number;
  largura: number;
  altura: number;
  senha?: boolean;
  filhos?: NoArvoreUia[];
}

export interface RespostaCapturar {
  pid: number;
  /** `Name` do form = AutomationId = nome da classe no código. */
  form: string;
  titulo: string;
  arquivoPng: string;
  totalControles: number;
  arvore: NoArvoreUia;
}

export interface CredenciaisLogin {
  usuario: string;
  senha: string;
  /** Só se a heurística da ponte não achar os campos sozinha. */
  usuarioId?: string;
  senhaId?: string;
  botaoId?: string;
}
