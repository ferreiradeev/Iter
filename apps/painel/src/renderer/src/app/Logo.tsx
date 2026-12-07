/** Ícone de "caminho": curva em S com um ponto em cada ponta (design_telas.md, 1.5). */
export function Logo({ apenasIcone }: { apenasIcone?: boolean }) {
  return (
    <div className="flex items-center gap-2 px-2">
      <svg
        viewBox="0 0 24 24"
        width="24"
        height="24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="shrink-0 text-destaque"
        aria-hidden="true"
      >
        <path d="M4 18c4 0 4-12 8-12s4 12 8 12" />
        <circle cx="4" cy="18" r="1.6" fill="currentColor" />
        <circle cx="20" cy="18" r="1.6" fill="currentColor" />
      </svg>
      <span className={apenasIcone ? 'sr-only' : 'text-lg font-bold tracking-[-0.02em]'}>Iter</span>
    </div>
  );
}
