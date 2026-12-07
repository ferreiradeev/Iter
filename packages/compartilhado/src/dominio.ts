/** Registros do banco (uma linha por tabela). Os tipos que o painel consome ficam em painel.ts. */

/** Testes rodam sempre em homologação: a automação grava dados de verdade. */
export type Ambiente = 'homologacao';

export interface SistemaRegistro {
  id: number;
  nome: string;
  pastaCodigo: string;
  ambiente: Ambiente;
  /** Usuário de teste. A senha fica criptografada (safeStorage) e nunca vai para a IA. */
  usuarioLogin: string;
}

/** Executáveis do sistema, na ordem em que são abertos. */
export interface ExecutavelRegistro {
  id: number;
  sistemaId: number;
  caminho: string;
  principal: boolean;
  ordem: number;
}

export interface Tela {
  id: number;
  sistemaId: number;
  /** Nome da classe do form, ex.: AtendimentoChecklistForm. */
  nomeClasse: string;
  /** Name do form no .Designer.cs, que vira o AutomationId. */
  automationId: string;
  titulo: string | null;
  arquivo: string;
  /** Pré-condições, ex.: construtor que exige atendimentoId. */
  preCondicoes: string[];
  resumo: string | null;
}

export interface Controle {
  id: number;
  telaId: number;
  automationId: string;
  tipo: string;
  /** Texto já sem o "&" de atalho. */
  texto: string | null;
  /** Name do controle pai no Designer (hierarquia de menus, painéis). */
  paiAutomationId: string | null;
}

export type OrigemNavegacao = 'codigo' | 'exploracao';

export interface Navegacao {
  id: number;
  telaOrigemId: number;
  telaDestinoId: number;
  /** Controle que dispara a abertura (item de menu, botão). */
  controleAutomationId: string | null;
  /** Caminho de cliques até o controle, ex.: ["Atendimento", "Checklist"]. */
  caminho: string[];
  /** Método que instancia o form destino, ex.: menuChecklist_Click. */
  metodo: string | null;
  origem: OrigemNavegacao;
}

export type StatusExecucaoRegistro = 'executando' | 'aprovada' | 'falhou' | 'interrompida';

export interface ExecucaoRegistro {
  id: number;
  sistemaId: number;
  pedido: string;
  status: StatusExecucaoRegistro;
  iniciadaEm: string;
  finalizadaEm: string | null;
  caminhoVideo: string | null;
  caminhoRelatorio: string | null;
  trilhaId: number | null;
}

export type FerramentaAgente = 'navegarPara' | 'clicar' | 'digitar' | 'lerTela';

export interface PassoRegistro {
  id: number;
  execucaoId: number;
  ordem: number;
  ferramenta: FerramentaAgente;
  argumentos: Record<string, unknown>;
  ok: boolean;
  resultado: string | null;
  caminhoPrint: string | null;
  executadoEm: string;
}

export interface TrilhaRegistro {
  id: number;
  sistemaId: number;
  nome: string;
  pedidoOriginal: string;
  /** Passos para repetir sem a IA. */
  passos: Pick<PassoRegistro, 'ferramenta' | 'argumentos'>[];
  criadaEm: string;
}
