import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { FluxoManual } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { DialogoConfirmacao } from '../../componentes/ui/Dialogo';
import { inicioRelativo } from '../../app/formatar';

interface Props {
  fluxos: FluxoManual[];
  aoAbrir: (fluxo: FluxoManual) => void;
  aoRemover: (fluxo: FluxoManual) => void;
}

/** Fluxos montados à mão ligando mapeamentos. */
export function ListaFluxos({ fluxos, aoAbrir, aoRemover }: Props) {
  const [removendo, setRemovendo] = useState<FluxoManual | undefined>();

  return (
    <Card titulo="Fluxos">
      <p className="-mt-2 text-xs text-texto-secundario">Mapeamentos que você ligou entre si</p>

      {fluxos.length === 0 ? (
        <p className="text-sm text-texto-sutil">
          Nenhum fluxo ainda. Com dois mapeamentos ou mais, clique em Criar fluxo para ligá-los.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {fluxos.map((f) => (
            <li key={f.id} className="flex items-center gap-3 rounded-[10px] border border-borda p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{f.nome}</p>
                <p className="text-xs text-texto-secundario">
                  {f.nos.length} mapeamentos · {f.ligacoes.length} {f.ligacoes.length === 1 ? 'ligação' : 'ligações'} ·{' '}
                  {inicioRelativo(f.criadoEm)}
                </p>
              </div>
              <Botao tamanho="compacto" onPress={() => aoAbrir(f)}>
                Abrir
              </Botao>
              <Botao
                tamanho="compacto"
                aria-label={`Excluir o fluxo ${f.nome}`}
                icone={<Trash2 size={14} aria-hidden />}
                onPress={() => setRemovendo(f)}
              />
            </li>
          ))}
        </ul>
      )}

      <DialogoConfirmacao
        aberto={removendo !== undefined}
        aoFechar={() => setRemovendo(undefined)}
        titulo="Excluir o fluxo"
        rotuloConfirmar="Excluir"
        aoConfirmar={() => removendo && aoRemover(removendo)}
      >
        Excluir o fluxo <strong>{removendo?.nome}</strong>? Os mapeamentos dele continuam salvos.
      </DialogoConfirmacao>
    </Card>
  );
}
