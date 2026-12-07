import type { FerramentaAgente } from '@iter/compartilhado';

/**
 * Fronteira com o modelo de IA. O resto do núcleo só conhece esta interface
 * e não sabe qual é o fornecedor (ADR 4). Credenciais nunca passam por aqui (ADR 5).
 */

export interface DefinicaoFerramenta {
  nome: FerramentaAgente;
  descricao: string;
  /** JSON Schema dos argumentos. */
  parametros: Record<string, unknown>;
}

export type MensagemIA =
  | { papel: 'usuario'; texto: string }
  | { papel: 'assistente'; texto?: string; chamadas?: ChamadaFerramenta[] }
  | { papel: 'resultado'; chamadaId: string; conteudo: string; erro?: boolean };

export interface ChamadaFerramenta {
  id: string;
  nome: FerramentaAgente;
  argumentos: Record<string, unknown>;
}

export interface PedidoIA {
  instrucoes: string;
  mensagens: MensagemIA[];
  ferramentas: DefinicaoFerramenta[];
}

export interface RespostaIA {
  texto?: string;
  chamadas: ChamadaFerramenta[];
  /** `fim` quando o modelo considera o fluxo concluído, sem novas chamadas. */
  motivoParada: 'ferramenta' | 'fim' | 'limite';
}

export interface ProvedorIA {
  readonly nome: string;
  decidir(pedido: PedidoIA): Promise<RespostaIA>;
}
