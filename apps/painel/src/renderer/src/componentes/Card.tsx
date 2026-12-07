import { useId } from 'react';
import type { ReactNode } from 'react';

interface CardProps {
  titulo?: string;
  /** Conteúdo à direita do título (botão, legenda). */
  acaoTitulo?: ReactNode;
  /** Variante alerta: borda #FCA5A5. */
  alerta?: boolean;
  /** Cards laterais usam 20px; os demais, 24px. */
  compacto?: boolean;
  /** Use quando o título é desenhado fora do card (aria-labelledby). */
  rotuladoPor?: string;
  className?: string;
  children: ReactNode;
}

/** Fundo --superficie, borda 1px, raio 12px. Sem sombra. */
export function Card({ titulo, acaoTitulo, alerta, compacto, rotuladoPor, className = '', children }: CardProps) {
  const idTitulo = useId();
  return (
    <section
      aria-labelledby={titulo ? idTitulo : rotuladoPor}
      className={`flex flex-col ${className.includes('gap-') ? '' : 'gap-4'} rounded-xl border bg-superficie ${
        compacto ? 'p-4' : 'p-5'
      } ${alerta ? 'border-alerta-borda' : 'border-borda'} ${className}`}
    >
      {titulo && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id={idTitulo} className="text-[15px] font-semibold">
            {titulo}
          </h2>
          {acaoTitulo}
        </div>
      )}
      {children}
    </section>
  );
}

/** Subtítulo de bloco (h3, 13–14px/600). */
export function Subtitulo({ children }: { children: ReactNode }) {
  return <h3 className="text-xs font-semibold text-texto-forte-2">{children}</h3>;
}
