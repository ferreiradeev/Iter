import { useEffect, useRef } from 'react';
import type { Execucao } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { StatusBadge } from '../../componentes/StatusBadge';
import { TextoMono } from '../../componentes/TextoMono';
import { horaCurta, mmss, useAgora } from '../../app/formatar';
import { PassoItem } from './PassoItem';

interface Props {
  execucao: Execucao;
  passoSelecionado: number | undefined;
  aoSelecionarPasso: (ordem: number) => void;
}

/** O componente mais importante do painel: cada passo com ícone, descrição, status e tempo. */
export function LinhaDoTempo({ execucao, passoSelecionado, aoSelecionarPasso }: Props) {
  const agora = useAgora();
  const refAtual = useRef<HTMLLIElement>(null);
  const atual = execucao.passos.find((p) => p.status === 'executando');
  const total = execucao.totalPassosPrevisto ?? execucao.passos.length;

  // A lista rola até o passo atual quando ele muda.
  useEffect(() => {
    const reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    refAtual.current?.scrollIntoView({ block: 'nearest', behavior: reduzir ? 'auto' : 'smooth' });
  }, [atual?.ordem]);

  let subtitulo = 'Aguardando a vez na fila';
  if (execucao.inicio) {
    const decorrido =
      execucao.status === 'executando' ? agora - new Date(execucao.inicio).getTime() : execucao.duracaoMs;
    subtitulo =
      `Iniciada às ${horaCurta(execucao.inicio)}` +
      (decorrido !== undefined
        ? execucao.status === 'executando'
          ? ` · ${mmss(decorrido)} decorridos`
          : ` · duração ${mmss(decorrido)}`
        : '');
  }

  return (
    <Card rotuladoPor="titulo-linha-do-tempo" className="flex-[1_1_420px]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="titulo-linha-do-tempo" className="text-[15px] font-semibold">
            Execução <TextoMono className="text-[15px]">#{execucao.id}</TextoMono>
          </h2>
          <p className="text-xs text-texto-sutil">{subtitulo}</p>
        </div>
        <StatusBadge
          grande
          status={execucao.status}
          {...(atual && { complemento: `passo ${atual.ordem} de ${total}` })}
        />
      </div>

      <ol className="max-h-[560px] overflow-y-auto pr-1">
        {execucao.passos.map((passo, i) => (
          <PassoItem
            key={passo.ordem}
            passo={passo}
            ultimo={i === execucao.passos.length - 1}
            selecionado={passoSelecionado === passo.ordem}
            aoSelecionar={() => aoSelecionarPasso(passo.ordem)}
            {...(passo.status === 'executando' && { refItem: refAtual })}
          />
        ))}
      </ol>
    </Card>
  );
}
