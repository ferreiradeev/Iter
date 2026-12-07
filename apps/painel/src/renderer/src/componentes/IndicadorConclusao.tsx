import { Check } from 'lucide-react';

export type EstadoEtapa = 'concluido' | 'executando' | 'pendente';

interface Props {
  titulo: string;
  descricao: string;
  estado?: EstadoEtapa;
}

/** Bloco de etapa do mapeamento (design_telas.md, 3.5). */
export function IndicadorConclusao({ titulo, descricao, estado = 'concluido' }: Props) {
  const estadoTexto = { concluido: 'concluída', executando: 'em andamento', pendente: 'pendente' }[estado];
  return (
    <div className="flex flex-col gap-1 rounded-[10px] border border-borda p-2.5">
      <div className="flex items-center gap-2">
        {estado === 'concluido' && <Check className="size-3.5 text-passou-icone" aria-hidden />}
        {estado === 'executando' && (
          <span className="size-3.5 rounded-full border-2 border-executando-icone bg-executando-fundo" aria-hidden />
        )}
        {estado === 'pendente' && <span className="size-3.5 rounded-full border-2 border-fila-icone" aria-hidden />}
        <span className="text-xs font-semibold">{titulo}</span>
        <span className="sr-only">({estadoTexto})</span>
      </div>
      <p className="text-xs text-texto-secundario">{descricao}</p>
    </div>
  );
}
