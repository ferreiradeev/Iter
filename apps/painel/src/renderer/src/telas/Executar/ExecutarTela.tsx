import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Skeleton } from '@heroui/react';
import { CabecalhoPagina } from '../../componentes/CabecalhoPagina';
import { Card } from '../../componentes/Card';
import { useEstadoApp } from '../../app/EstadoApp';
import { CardPedido } from './CardPedido';
import { LinhaDoTempo } from './LinhaDoTempo';
import { PreviaTela } from './PreviaTela';
import { RaciocinioAgente } from './RaciocinioAgente';

function EsqueletoExecucao() {
  return (
    <div className="flex flex-wrap items-start gap-4" aria-busy="true" aria-label="Carregando execução">
      <Skeleton className="h-[420px] flex-[1_1_420px] rounded-xl bg-fila-fundo" />
      <div className="flex flex-[1_1_380px] flex-col gap-4">
        <Skeleton className="h-[300px] rounded-xl bg-fila-fundo" />
        <Skeleton className="h-24 rounded-xl bg-fila-fundo" />
      </div>
    </div>
  );
}

export function ExecutarTela() {
  const { carregando, execucaoEmFoco } = useEstadoApp();
  const [passoSelecionado, setPassoSelecionado] = useState<number | undefined>();

  const location = useLocation();

  // Ao trocar de execução, volta a seguir o passo atual (ou o passo pedido pelo Histórico).
  useEffect(() => {
    setPassoSelecionado((location.state as { passo?: number } | null)?.passo);
  }, [execucaoEmFoco?.id, location.state]);

  const passos = execucaoEmFoco?.passos ?? [];
  const passoAtual =
    passos.find((p) => p.status === 'executando') ??
    passos.findLast((p) => p.status === 'falhou') ??
    passos.findLast((p) => p.status === 'concluido');
  const passoMostrado = passos.find((p) => p.ordem === passoSelecionado) ?? passoAtual;

  return (
    <>
      <CabecalhoPagina sobretitulo="Executar" titulo="Testar um fluxo">
        <p className="text-xs text-texto-secundario">
          Mouse e teclado ficam com o agente durante a execução
        </p>
      </CabecalhoPagina>

      <CardPedido />

      {carregando ? (
        <EsqueletoExecucao />
      ) : !execucaoEmFoco ? (
        <Card>
          <p className="py-6 text-center text-sm text-texto-sutil">
            Descreva um fluxo acima e clique em Executar fluxo.
          </p>
        </Card>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <LinhaDoTempo
            execucao={execucaoEmFoco}
            passoSelecionado={passoSelecionado}
            aoSelecionarPasso={setPassoSelecionado}
          />

          <div className="flex flex-[1_1_380px] flex-col gap-4">
            <PreviaTela execucao={execucaoEmFoco} passo={passoMostrado} />
            <RaciocinioAgente texto={passoMostrado?.raciocinio} />
          </div>
        </div>
      )}
    </>
  );
}
