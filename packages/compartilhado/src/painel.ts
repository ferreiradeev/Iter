/** Tipos que o painel consome. São os mesmos que o núcleo envia pelo IPC. */

export type StatusExecucao = 'na_fila' | 'executando' | 'passou' | 'falhou' | 'cancelada';
export type StatusPasso = 'pendente' | 'executando' | 'concluido' | 'falhou';
export type StatusMapeamento = 'nao_mapeado' | 'mapeando' | 'mapeado' | 'erro';
export type StatusPonte = 'conectada' | 'conectando' | 'desconectada';

/** Um executável que precisa estar aberto para o sistema funcionar. */
export interface Executavel {
  caminho: string;
  /** O que o agente controla (tela de login e menu). Exatamente um por sistema. */
  principal: boolean;
}

export interface Sistema {
  id: string;
  nome: string;
  ambiente: 'homologacao';
  /** Abertos na ordem da lista. Pelo menos um. */
  executaveis: Executavel[];
  pastaCodigoFonte: string;
  pastaSaida: string;
  /** A senha nunca trafega para o painel. */
  usuarioTeste: string;
  /** Só informa se há senha guardada; o valor nunca chega ao painel. */
  temSenha?: boolean;
  statusMapeamento: StatusMapeamento;
  /** ISO */
  ultimoMapeamento?: string;
}

export interface Passo {
  ordem: number;
  titulo: string;
  detalhe: string;
  ferramenta: 'abrirApp' | 'fazerLogin' | 'navegarPara' | 'clicar' | 'digitar' | 'lerTela';
  /** AutomationId */
  alvo?: string;
  status: StatusPasso;
  /** Desde o início da execução. */
  instanteMs?: number;
  printUrl?: string;
  alvoRetangulo?: { x: number; y: number; largura: number; altura: number };
  raciocinio?: string;
}

export interface Execucao {
  id: number;
  sistemaId: string;
  pedido: string;
  status: StatusExecucao;
  /** ISO */
  inicio?: string;
  duracaoMs?: number;
  passos: Passo[];
  totalPassosPrevisto?: number;
  /** Limite de passos escolhido no pedido (padrão 40). */
  limitePassos?: number;
  /** Se a tela está sendo gravada (padrão: sim). */
  gravarVideo?: boolean;
  videoUrl?: string;
  ehTrilha: boolean;
  falha?: {
    passo: number;
    descricao: string;
    esperado: string;
    obtido: string;
    instanteVideoMs: number;
  };
}

export interface FormMapeado {
  /** "AtendimentoChecklistForm" */
  nome: string;
  /** "Checklist" */
  descricaoCurta: string;
  /** "AtendimentoChecklistForm.Designer.cs" */
  arquivoOrigem: string;
  /** Resumo da IA. */
  proposito?: string;
  preCondicao?: string;
  caminho: string[];
  controles: { automationId: string; tipo: string; texto: string; protegido: boolean }[];
}

export interface NavegacaoForm {
  de: string;
  para: string;
  /** "menu Atendimento" | "btnChecklist" */
  via: string;
  origem: 'codigo' | 'exploracao';
}

export interface Trilha {
  id: string;
  nome: string;
  totalPassos: number;
  execucaoOrigemId: number;
}

/* ---- Mapeamento por gravação supervisionada ---- */

/** Um clique do usuário, como a UI Automation o viu (serve para refazer o clique no teste). */
export interface CliqueGravado {
  tipo: string;
  automationId: string;
  nome: string;
}

/** Uma tela por onde o usuário passou durante a gravação. */
export interface TelaMapeada {
  ordem: number;
  /** Name do form, lido da UI Automation (é o AutomationId e o nome da classe no código). */
  form: string;
  titulo: string;
  /** O que o usuário fez para chegar aqui (ex.: "Clicou em Atendimento"). */
  acao: string;
  /** AutomationId (ou nome) do controle em que o usuário clicou para chegar aqui. */
  controle?: string;
  /** Todos os cliques feitos desde a tela anterior, em ordem (ex.: abrir o menu e depois o item). Vazio nas gravações antigas. */
  cliques?: CliqueGravado[];
  /** Anotação do usuário sobre a tela. */
  observacao?: string;
  /** Desde o início da gravação, sem contar as pausas. */
  instanteMs: number;
  totalControles: number;
}

/** Uma gravação supervisionada: o usuário usou o sistema e o Iter registrou as telas. */
export interface Mapeamento {
  id: string;
  sistemaId: string;
  nome: string;
  /** ISO */
  criadoEm: string;
  duracaoMs: number;
  telas: TelaMapeada[];
  /** Resultado do último teste isolado, se já foi testado. */
  ultimoTeste?: ResultadoTeste;
}

export interface NoFluxo {
  mapeamentoId: string;
  x: number;
  y: number;
}

export interface LigacaoFluxo {
  de: string;
  para: string;
}

/** Fluxo montado à mão: mapeamentos ligados entre si, na ordem das setas. */
export interface FluxoManual {
  id: string;
  sistemaId: string;
  nome: string;
  /** ISO */
  criadoEm: string;
  nos: NoFluxo[];
  ligacoes: LigacaoFluxo[];
}

export type EtapaGravacao = 'ocioso' | 'iniciando' | 'gravando' | 'pausada' | 'salvando' | 'erro';

/** Estado da gravação em andamento (uma por vez), enviado ao painel e à mini-barra a cada mudança. */
export interface EstadoGravacao {
  etapa: EtapaGravacao;
  sistemaId?: string;
  nome?: string;
  /** Enquanto `iniciando`: o que o Iter está fazendo (abrindo, entrando). */
  mensagem?: string;
  decorridoMs: number;
  telas: TelaMapeada[];
  /** Só em `erro`. */
  erro?: string;
}

/* ---- Edição e teste isolado de um mapeamento ---- */

/** Edição de um mapeamento: nome e telas, na ordem em que devem ficar. Telas ausentes da lista são removidas. */
export interface EdicaoMapeamento {
  nome: string;
  telas: { ordemOriginal: number; titulo: string; acao: string; observacao: string }[];
}

export type StatusPassoTeste = 'pendente' | 'executando' | 'passou' | 'falhou' | 'pulado';

/** Um passo do teste: chegar a uma tela do mapeamento refazendo os cliques gravados. */
export interface PassoTeste {
  /** Ordem da tela no mapeamento. */
  ordem: number;
  /** Título (ou form) da tela que este passo precisa alcançar. */
  titulo?: string;
  status: StatusPassoTeste;
  mensagem?: string;
  duracaoMs?: number;
}

export interface ResultadoTeste {
  /** ISO */
  feitoEm: string;
  passou: boolean;
  passos: PassoTeste[];
}

export type EtapaTeste = 'ocioso' | 'iniciando' | 'testando' | 'concluido' | 'erro';

/** Estado do teste em andamento (um por vez), enviado ao painel a cada mudança. */
export interface EstadoTeste {
  etapa: EtapaTeste;
  sistemaId?: string;
  mapeamentoId?: string;
  nome?: string;
  /** Enquanto `iniciando`: o que o Iter está fazendo (abrindo, entrando). */
  mensagem?: string;
  passos: PassoTeste[];
  /** Só em `erro` (falha antes de testar: não abriu, login...). */
  erro?: string;
}
