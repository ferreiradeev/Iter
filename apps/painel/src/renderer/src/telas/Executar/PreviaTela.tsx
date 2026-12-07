import type { Execucao, Passo } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { mmss, useAgora } from '../../app/formatar';

interface Props {
  execucao: Execucao;
  /** Passo cujo print é mostrado (o selecionado ou o atual). */
  passo: Passo | undefined;
}

export function PreviaTela({ execucao, passo }: Props) {
  const agora = useAgora();
  const gravando = execucao.status === 'executando' && execucao.gravarVideo !== false;

  return (
    <Card
      titulo="Tela atual"
      compacto
      acaoTitulo={
        gravando && execucao.inicio ? (
          <span className="flex items-center gap-2 text-xs font-semibold text-falhou-icone">
            <span className="size-2 rounded-full bg-falhou-icone" aria-hidden="true" />
            Gravando {mmss(agora - new Date(execucao.inicio).getTime())}
          </span>
        ) : undefined
      }
    >
      <div className="overflow-hidden rounded-lg border border-borda-input bg-superficie-sutil">
        {passo?.printUrl ? (
          <img src={passo.printUrl} alt={`Tela do aplicativo no passo ${passo.ordem}`} className="block w-full" />
        ) : (
          <p className="py-10 text-center text-sm text-texto-sutil">Sem print deste passo.</p>
        )}
      </div>
    </Card>
  );
}
