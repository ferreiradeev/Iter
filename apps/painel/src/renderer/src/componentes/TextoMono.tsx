import type { ReactNode } from 'react';

/** Span em JetBrains Mono 12px para IDs e nomes técnicos no meio do texto. */
export function TextoMono({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-mono text-[11px] ${className}`}>{children}</span>;
}

/** Converte "clicar `btnSalvar`" em texto com os trechos entre crases em mono. */
export function TextoComMono({ texto }: { texto: string }) {
  return (
    <>
      {texto.split('`').map((trecho, i) =>
        i % 2 === 1 ? <TextoMono key={i}>{trecho}</TextoMono> : <span key={i}>{trecho}</span>,
      )}
    </>
  );
}
