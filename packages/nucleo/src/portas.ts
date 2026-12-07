import type { CredenciaisLogin, RespostaAbrirApp, RespostaCapturar, RespostaFazerLogin } from '@iter/compartilhado';

export interface JanelaEmFoco {
  pid: number;
  form: string;
  titulo: string;
}

/** Controle em que o usuário clicou (lido pela UI Automation antes do app tratar o clique). */
export interface CliqueObservado {
  pid: number;
  form: string;
  tipo: string;
  automationId: string;
  nome: string;
}

/** Porta: o que o núcleo precisa para abrir, observar e fotografar o app testado. Adaptador: a ponte C# (FlaUI). */
export interface ControladorDeTela {
  abrirApp(caminho: string, esperaMs?: number): Promise<RespostaAbrirApp>;
  fecharApp(pid: number): Promise<void>;
  fazerLogin(pid: number, credenciais: CredenciaisLogin): Promise<RespostaFazerLogin>;
  capturar(pid: number, arquivoPng: string): Promise<RespostaCapturar>;
  janelaEmFoco(): Promise<JanelaEmFoco | null>;
  observarCliques(): Promise<void>;
  /** Desliga a observação do mouse (ela só existe durante a gravação). */
  pararObservacao(): Promise<void>;
  lerCliques(): Promise<CliqueObservado[]>;
  /**
   * Clica (com o mouse de verdade) no controle do app: procura por AutomationId e, se não achar, pelo nome.
   * Espera até `esperaMs` o controle aparecer. Falha se não achar.
   */
  clicarElemento(pid: number, alvo: { automationId: string; nome: string }, esperaMs?: number): Promise<void>;
}
