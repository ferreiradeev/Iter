import { Handle, Position } from '@xyflow/react';
import type { Node, NodeProps } from '@xyflow/react';

export interface DadosNoForm extends Record<string, unknown> {
  nome: string;
  descricao: string;
  /** Descoberto explorando (não lido do código): borda tracejada. */
  explorado: boolean;
  selecionado: boolean;
  largura: number;
}

export type NoFormTipo = Node<DadosNoForm, 'form'>;

/** Largura mínima do nó (design_telas.md pede 170–180px). */
const LARGURA_MINIMA_NO = 184;

/** Cresce com o nome do form: em mono 11px cada letra ocupa ~6,7px, mais o padding e a borda. */
export function larguraDoNo(nome: string): number {
  return Math.max(LARGURA_MINIMA_NO, Math.ceil(nome.length * 6.7) + 26);
}
export const ALTURA_NO = 56;

const escondido = { opacity: 0, width: 1, height: 1, minWidth: 1, minHeight: 1, border: 0 } as const;

export function NoForm({ data }: NodeProps<NoFormTipo>) {
  const { nome, descricao, explorado, selecionado, largura } = data;
  const borda = selecionado
    ? 'border-2 border-destaque bg-destaque-suave'
    : explorado
      ? 'border border-dashed border-[#a1a1aa] bg-superficie'
      : 'border border-borda-input bg-superficie';

  return (
    <div
      style={{ width: largura, minHeight: ALTURA_NO }}
      className={`flex flex-col justify-center rounded-[10px] px-2.5 py-2 ${borda}`}
    >
      <Handle type="target" position={Position.Left} style={escondido} />
      <span
        className={`font-mono text-[11px] font-medium [overflow-wrap:anywhere] ${
          selecionado ? 'text-destaque-texto' : 'text-texto'
        }`}
      >
        {nome}
      </span>
      <span className={`text-[11px] ${selecionado ? 'text-destaque-texto' : 'text-texto-secundario'}`}>
        {descricao}
      </span>
      <Handle type="source" position={Position.Right} style={escondido} />
    </div>
  );
}
