import type { Trilha } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';

export function ListaTrilhas({ trilhas }: { trilhas: Trilha[] }) {
  return (
    <div className="flex flex-[1_1_360px] flex-col">
      <Card titulo="Trilhas salvas">
        <p className="-mt-2 text-xs text-texto-secundario">Fluxos aprovados que rodam de novo sem a IA</p>

        {trilhas.length === 0 ? (
          <p className="text-sm text-texto-sutil">
            Nenhuma trilha ainda. As execuções aprovadas viram trilhas, que rodam de novo sem a IA.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {trilhas.map((t) => (
              <li key={t.id} className="rounded-[10px] border border-borda p-3.5">
                <p className="text-sm font-semibold">{t.nome}</p>
                <p className="text-xs text-texto-secundario">
                  {t.totalPassos} passos · da execução <span className="font-mono">#{t.execucaoOrigemId}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
