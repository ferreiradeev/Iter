import { Check, X } from 'lucide-react';
import type { Ref } from 'react';
import type { Passo } from '@iter/compartilhado';
import { mmss } from '../../app/formatar';
import { TextoComMono } from '../../componentes/TextoMono';

interface Props {
  passo: Passo;
  ultimo: boolean;
  selecionado: boolean;
  aoSelecionar: () => void;
  refItem?: Ref<HTMLLIElement>;
}

const rotuloEstado = {
  concluido: 'Concluído',
  executando: 'Executando',
  pendente: 'Pendente',
  falhou: 'Falhou',
} as const;

const sufixo = { concluido: '', executando: ' · executando', pendente: ' · na fila', falhou: ' · falhou' } as const;

function Indicador({ status }: { status: Passo['status'] }) {
  if (status === 'concluido')
    return (
      <span className="flex size-5 items-center justify-center rounded-full bg-passou-fundo">
        <Check size={12} strokeWidth={3} className="text-passou-icone" aria-hidden />
      </span>
    );
  if (status === 'falhou')
    return (
      <span className="flex size-5 items-center justify-center rounded-full bg-falhou-fundo">
        <X size={12} strokeWidth={3} className="text-falhou-icone" aria-hidden />
      </span>
    );
  if (status === 'executando')
    return (
      <span className="flex size-5 items-center justify-center rounded-full border-2 border-executando-icone bg-executando-fundo">
        <span className="size-1.5 rounded-full bg-executando-icone motion-safe:animate-pulse" />
      </span>
    );
  return <span className="size-5 rounded-full border-2 border-fila-icone" />;
}

export function PassoItem({ passo, ultimo, selecionado, aoSelecionar, refItem }: Props) {
  const corDetalhe =
    passo.status === 'executando'
      ? 'text-executando-texto'
      : passo.status === 'falhou'
        ? 'text-falhou-texto'
        : 'text-texto-secundario';

  const conteudo = (
    <>
      <span className="flex flex-col">
        <span className={`text-sm font-semibold ${passo.status === 'pendente' ? 'text-texto-secundario' : ''}`}>
          {passo.titulo}
        </span>
        <span className={`text-xs ${corDetalhe}`}>
          <TextoComMono texto={passo.detalhe} />
          {sufixo[passo.status]}
        </span>
      </span>
      {passo.instanteMs !== undefined && passo.status !== 'pendente' && (
        <span className="shrink-0 font-mono text-[11px] text-texto-sutil">{mmss(passo.instanteMs)}</span>
      )}
    </>
  );

  const classesLinha = 'flex w-full items-start justify-between gap-3 text-left';

  return (
    <li ref={refItem} className="flex gap-3.5" aria-current={passo.status === 'executando' ? 'step' : undefined}>
      <div className="flex flex-col items-center" aria-hidden="true">
        <Indicador status={passo.status} />
        {!ultimo && <span className="mt-1 w-0.5 flex-1 bg-borda" />}
      </div>
      <div className="flex-1 pb-3">
        <span className="sr-only">
          Passo {passo.ordem}, {rotuloEstado[passo.status]}.{' '}
        </span>
        {passo.status === 'concluido' || passo.status === 'falhou' ? (
          // Clicar num passo mostra o print daquele momento.
          <button
            type="button"
            aria-pressed={selecionado}
            onClick={aoSelecionar}
            className={`${classesLinha} -mx-2 -my-1 rounded-lg px-2 py-1 transition-colors duration-150 ${
              selecionado ? 'bg-destaque-suave' : 'hover:bg-hover-neutro'
            }`}
          >
            {conteudo}
          </button>
        ) : (
          <div className={classesLinha}>{conteudo}</div>
        )}
      </div>
    </li>
  );
}
