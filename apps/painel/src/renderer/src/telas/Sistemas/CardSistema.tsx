import type { Sistema } from '@iter/compartilhado';
import { StatusBadge } from '../../componentes/StatusBadge';
import { momentoEmFrase } from '../../app/formatar';

interface Props {
  sistema: Sistema;
  selecionado: boolean;
  aoSelecionar: () => void;
}

/** Botão selecionável: borda 2px no destaque quando selecionado, 1px nos demais. */
export function CardSistema({ sistema, selecionado, aoSelecionar }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selecionado}
      onClick={aoSelecionar}
      className={`flex w-full flex-col gap-1 rounded-xl bg-superficie p-3.5 text-left transition-colors duration-150 ${
        selecionado ? 'border-2 border-destaque' : 'border border-borda hover:border-borda-input'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{sistema.nome || 'Novo sistema'}</span>
        <StatusBadge status={sistema.statusMapeamento} />
      </span>
      <span className="text-xs text-texto-secundario">WinForms · homologação</span>
      <span className="text-xs text-texto-sutil">
        {sistema.ultimoMapeamento
          ? `Último mapeamento: ${momentoEmFrase(sistema.ultimoMapeamento)}`
          : 'Nunca mapeado'}
      </span>
    </button>
  );
}
