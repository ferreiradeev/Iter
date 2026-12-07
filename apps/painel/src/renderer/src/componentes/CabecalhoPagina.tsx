import type { ReactNode } from 'react';

interface Props {
  sobretitulo: string;
  titulo: string;
  /** Ação principal da página ou filtros. */
  children?: ReactNode;
}

export function CabecalhoPagina({ sobretitulo, titulo, children }: Props) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs text-texto-sutil">{sobretitulo}</p>
        <h1 className="text-[22px] font-bold leading-tight tracking-[-0.02em]">{titulo}</h1>
      </div>
      {children}
    </header>
  );
}
