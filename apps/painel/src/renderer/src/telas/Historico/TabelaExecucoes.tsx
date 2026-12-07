import { Skeleton } from '@heroui/react';
import type { Execucao } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { StatusBadge } from '../../componentes/StatusBadge';
import { Botao } from '../../componentes/ui/Button';
import { TextoMono } from '../../componentes/TextoMono';
import { inicioRelativo, mmss, useAgora } from '../../app/formatar';

interface Props {
  carregando: boolean;
  execucoes: Execucao[];
  /** Há execuções cadastradas, antes de aplicar os filtros. */
  existemExecucoes: boolean;
  aoAbrirRelatorio: (id: number) => void;
  aoAcompanhar: (id: number) => void;
  aoVerFalha: (id: number) => void;
  aoAbrirVideo: (id: number) => void;
}

const cabecalho = 'border-b border-borda py-2 px-2 text-xs font-semibold text-texto-secundario';

function Separador() {
  return (
    <span className="text-texto-sutil" aria-hidden="true">
      {' · '}
    </span>
  );
}

export function TabelaExecucoes(p: Props) {
  const agora = useAgora();

  function passosDe(e: Execucao): string {
    if (e.status === 'na_fila') return '–';
    if (e.status === 'executando') {
      const atual = e.passos.find((x) => x.status === 'executando')?.ordem ?? e.passos.length;
      return `${atual}/${e.totalPassosPrevisto ?? e.passos.length}`;
    }
    return String(e.passos.length);
  }

  function duracaoDe(e: Execucao): string {
    if (e.status === 'na_fila') return '–';
    if (e.status === 'executando' && e.inicio) return mmss(agora - new Date(e.inicio).getTime());
    return e.duracaoMs !== undefined ? mmss(e.duracaoMs) : '–';
  }

  return (
    <Card titulo="Execuções">
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[760px] border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className={`${cabecalho} w-14`}>#</th>
              <th scope="col" className={cabecalho}>Pedido</th>
              <th scope="col" className={cabecalho}>Status</th>
              <th scope="col" className={`${cabecalho} text-right`}>Passos</th>
              <th scope="col" className={`${cabecalho} text-right`}>Duração</th>
              <th scope="col" className={cabecalho}>Início</th>
              <th scope="col" className={`${cabecalho} text-right`}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {p.carregando &&
              [0, 1, 2].map((i) => (
                <tr key={i}>
                  <td colSpan={7} className="px-2 py-2">
                    <Skeleton className="h-9 rounded-lg bg-fila-fundo" />
                  </td>
                </tr>
              ))}

            {!p.carregando &&
              p.execucoes.map((e) => (
                <tr
                  key={e.id}
                  onClick={() => p.aoAbrirRelatorio(e.id)}
                  className={`cursor-pointer border-b border-borda-fraca ${e.status === 'falhou' ? 'bg-linha-falha' : ''}`}
                >
                  <td className="px-2 py-2.5 align-middle">
                    <TextoMono className="text-texto-secundario">{e.id}</TextoMono>
                  </td>
                  <td className="max-w-[320px] px-2 py-2.5 align-middle">
                    <button
                      type="button"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        p.aoAbrirRelatorio(e.id);
                      }}
                      className="line-clamp-2 text-left text-sm hover:underline"
                    >
                      {e.pedido}
                    </button>
                    {e.ehTrilha && (
                      <span className="mt-1 inline-block rounded-full bg-destaque-suave px-2 text-[11px] font-semibold text-destaque-texto">
                        trilha
                      </span>
                    )}
                  </td>
                  <td className="px-2 py-2.5 align-middle">
                    <StatusBadge status={e.status} />
                  </td>
                  <td className="px-2 py-2.5 text-right align-middle">
                    <TextoMono>{passosDe(e)}</TextoMono>
                  </td>
                  <td className="px-2 py-2.5 text-right align-middle">
                    <TextoMono>{duracaoDe(e)}</TextoMono>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 align-middle text-sm text-texto-secundario">
                    {e.inicio ? inicioRelativo(e.inicio) : '–'}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2.5 text-right align-middle" onClick={(ev) => ev.stopPropagation()}>
                    {e.status === 'executando' && (
                      <Botao variante="link" onPress={() => p.aoAcompanhar(e.id)}>
                        Acompanhar
                      </Botao>
                    )}
                    {e.status === 'passou' && (
                      <>
                        <Botao variante="link" onPress={() => p.aoAbrirVideo(e.id)}>Vídeo</Botao>
                        <Separador />
                        <Botao variante="link" onPress={() => p.aoAbrirRelatorio(e.id)}>Relatório</Botao>
                      </>
                    )}
                    {e.status === 'falhou' && (
                      <>
                        <Botao variante="link" onPress={() => p.aoAbrirVideo(e.id)}>Vídeo</Botao>
                        <Separador />
                        <Botao variante="link" onPress={() => p.aoVerFalha(e.id)}>Ver falha</Botao>
                      </>
                    )}
                    {e.status === 'cancelada' && (
                      <Botao variante="link" onPress={() => p.aoAbrirRelatorio(e.id)}>Relatório</Botao>
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {!p.carregando && p.execucoes.length === 0 && (
        <p className="py-6 text-center text-sm text-texto-sutil">
          {p.existemExecucoes
            ? 'Nenhuma execução encontrada com esses filtros.'
            : 'Nenhuma execução ainda. Comece pela tela Executar.'}
        </p>
      )}
    </Card>
  );
}
