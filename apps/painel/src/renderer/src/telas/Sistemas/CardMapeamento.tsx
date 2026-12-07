import type { Sistema } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { IndicadorConclusao } from '../../componentes/IndicadorConclusao';
import { inicioRelativo } from '../../app/formatar';

const ETAPAS = [
  { titulo: '1. Extrair', descricao: 'Roslyn lê forms e controles' },
  { titulo: '2. Montar', descricao: 'Grafo de navegação' },
  { titulo: '3. Enriquecer', descricao: 'IA resume cada tela' },
  { titulo: '4. Salvar', descricao: 'Com hash de cada arquivo' },
] as const;

/** Estado do mapeamento do sistema. O mapeamento em si (Roslyn e IA) ainda não está ligado. */
export function CardMapeamento({ sistema, salvo }: { sistema: Sistema; salvo: boolean }) {
  const mapeado = sistema.statusMapeamento === 'mapeado';

  let resumo = 'Este sistema ainda não foi mapeado. A leitura do código (Roslyn) ainda não está ligada.';
  if (!salvo) resumo = 'Salve o sistema para poder mapeá-lo.';
  else if (sistema.ultimoMapeamento) resumo = `Mapeado ${inicioRelativo(sistema.ultimoMapeamento)}`;

  return (
    <Card titulo="Mapeamento">
      <p className="-mt-2 text-xs text-texto-secundario">{resumo}</p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        {ETAPAS.map((e) => (
          <IndicadorConclusao
            key={e.titulo}
            titulo={e.titulo}
            descricao={e.descricao}
            estado={mapeado ? 'concluido' : 'pendente'}
          />
        ))}
      </div>
    </Card>
  );
}
