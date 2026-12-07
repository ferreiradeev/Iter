import { useId } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import type { Executavel } from '@iter/compartilhado';
import { Botao } from '../../componentes/ui/Button';
import { Input } from '../../componentes/ui/campos';

const FILTRO_EXE = [{ name: 'Executável', extensions: ['exe'] }];

interface Props {
  executaveis: Executavel[];
  /** Erro da lista inteira (ex.: nenhum executável). */
  erroGeral?: string | undefined;
  /** Erro de cada linha, pelo índice. */
  errosPorLinha?: Record<number, string> | undefined;
  aoMudar: (executaveis: Executavel[]) => void;
}

/** Garante exatamente um principal: se nenhum, o primeiro; se vários, só o primeiro marcado. */
function garantirPrincipal(lista: Executavel[]): Executavel[] {
  if (lista.length === 0) return lista;
  const primeiro = lista.findIndex((e) => e.principal);
  const escolhido = primeiro === -1 ? 0 : primeiro;
  return lista.map((e, i) => ({ ...e, principal: i === escolhido }));
}

export function ListaExecutaveis({ executaveis, erroGeral, errosPorLinha, aoMudar }: Props) {
  const grupo = useId();
  const idErro = `${grupo}-erro`;

  const atualizar = (lista: Executavel[]) => aoMudar(garantirPrincipal(lista));

  async function adicionar() {
    const escolhidos = await window.iter.escolherVarios({
      tipo: 'arquivo',
      titulo: 'Escolha os executáveis do sistema',
      filtros: FILTRO_EXE,
    });
    if (escolhidos.length === 0) return;
    const jaTem = new Set(executaveis.map((e) => e.caminho.toLowerCase()));
    const novos = escolhidos
      .filter((c) => !jaTem.has(c.toLowerCase()))
      .map((caminho) => ({ caminho, principal: false }));
    atualizar([...executaveis, ...novos]);
  }

  async function trocar(indice: number) {
    const escolhido = await window.iter.escolherCaminho({
      tipo: 'arquivo',
      titulo: 'Escolha o executável',
      filtros: FILTRO_EXE,
    });
    if (escolhido) atualizar(executaveis.map((e, i) => (i === indice ? { ...e, caminho: escolhido } : e)));
  }

  function mover(indice: number, delta: -1 | 1) {
    const lista = [...executaveis];
    const destino = indice + delta;
    [lista[indice], lista[destino]] = [lista[destino]!, lista[indice]!];
    atualizar(lista);
  }

  return (
    <fieldset className="flex flex-col gap-2" aria-describedby={erroGeral ? idErro : undefined}>
      <legend className="mb-1 text-xs font-medium text-texto-forte-2">Executáveis do sistema</legend>
      <p className="text-xs text-texto-secundario">
        Abertos nesta ordem. O principal é a janela que o agente controla (login e menu).
      </p>

      {executaveis.length === 0 ? (
        <p className="rounded-lg border border-dashed border-borda-input px-3 py-3 text-xs text-texto-sutil">
          Nenhum executável adicionado.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {executaveis.map((e, i) => {
            const erro = errosPorLinha?.[i];
            const idLinha = `${grupo}-${i}`;
            return (
              <li key={i} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="w-4 text-center font-mono text-[11px] text-texto-sutil" aria-hidden="true">
                    {i + 1}
                  </span>
                  <Input
                    aria-label={`Caminho do executável ${i + 1}`}
                    aria-invalid={erro ? true : undefined}
                    aria-describedby={erro ? `${idLinha}-erro` : undefined}
                    className="min-w-[200px] flex-1 font-mono text-xs"
                    value={e.caminho}
                    onChange={(ev) =>
                      atualizar(executaveis.map((x, j) => (j === i ? { ...x, caminho: ev.target.value } : x)))
                    }
                  />
                  <Botao onPress={() => void trocar(i)}>Procurar</Botao>
                  <label className="flex items-center gap-1.5 whitespace-nowrap text-xs text-texto-forte-2">
                    <input
                      type="radio"
                      name={grupo}
                      checked={e.principal}
                      onChange={() => atualizar(executaveis.map((x, j) => ({ ...x, principal: j === i })))}
                      className="size-4 accent-destaque"
                    />
                    Principal
                  </label>
                  <div className="flex">
                    <Botao
                      aria-label={`Mover o executável ${i + 1} para cima`}
                      className="w-9 shrink-0 px-0"
                      isDisabled={i === 0}
                      onPress={() => mover(i, -1)}
                    >
                      <ArrowUp size={14} aria-hidden />
                    </Botao>
                    <Botao
                      aria-label={`Mover o executável ${i + 1} para baixo`}
                      className="w-9 shrink-0 px-0"
                      isDisabled={i === executaveis.length - 1}
                      onPress={() => mover(i, 1)}
                    >
                      <ArrowDown size={14} aria-hidden />
                    </Botao>
                    <Botao
                      aria-label={`Remover o executável ${i + 1}`}
                      className="w-9 shrink-0 px-0"
                      onPress={() => atualizar(executaveis.filter((_, j) => j !== i))}
                    >
                      <Trash2 size={14} aria-hidden />
                    </Botao>
                  </div>
                </div>
                {erro && (
                  <p id={`${idLinha}-erro`} className="pl-6 text-xs text-falhou-texto">
                    {erro}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {erroGeral && (
        <p id={idErro} className="text-xs text-falhou-texto">
          {erroGeral}
        </p>
      )}

      <div>
        <Botao icone={<Plus size={14} aria-hidden />} onPress={() => void adicionar()}>
          Adicionar executáveis
        </Botao>
      </div>
    </fieldset>
  );
}
