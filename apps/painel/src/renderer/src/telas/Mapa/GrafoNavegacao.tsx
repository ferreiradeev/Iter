import { useCallback, useEffect, useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
} from '@xyflow/react';
import type { Edge, ReactFlowInstance } from '@xyflow/react';
import * as dagre from '@dagrejs/dagre';
import type { FormMapeado, NavegacaoForm } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { ALTURA_NO, NoForm, larguraDoNo } from './NoForm';
import type { NoFormTipo } from './NoForm';

const tiposDeNo = { form: NoForm };

/** Abaixo disso o texto dos nós (11px) fica ilegível. */
const ZOOM_LEGIVEL = 0.8;

interface Props {
  forms: FormMapeado[];
  navegacoes: NavegacaoForm[];
  selecionado: string | undefined;
  aoSelecionar: (nome: string | undefined) => void;
  /** Form a centralizar (resultado da busca). */
  centralizarEm: string | undefined;
}

/** Layout automático da esquerda para a direita, começando em LoginForm. */
function posicionar(forms: FormMapeado[], navegacoes: NavegacaoForm[]) {
  const grafo = new dagre.graphlib.Graph();
  grafo.setGraph({ rankdir: 'LR', nodesep: 32, ranksep: 84 });
  grafo.setDefaultEdgeLabel(() => ({}));
  forms.forEach((f) => grafo.setNode(f.nome, { width: larguraDoNo(f.nome), height: ALTURA_NO }));
  navegacoes.forEach((n) => grafo.setEdge(n.de, n.para));
  dagre.layout(grafo);
  return (nome: string) => {
    const no = grafo.node(nome);
    return { x: no.x - larguraDoNo(nome) / 2, y: no.y - ALTURA_NO / 2 };
  };
}

function resumoTextual(forms: FormMapeado[], navegacoes: NavegacaoForm[]): string {
  const caminhos = navegacoes.map(
    (n) => `${n.de} abre ${n.para} por ${n.via}${n.origem === 'exploracao' ? ' (descoberto explorando)' : ''}`,
  );
  return `Grafo de navegação com ${forms.length} forms. ${caminhos.join('; ')}.`;
}

function GrafoInterno({ forms, navegacoes, selecionado, aoSelecionar, centralizarEm }: Props) {
  const { setCenter, getNode } = useReactFlow();

  const posicao = useMemo(() => posicionar(forms, navegacoes), [forms, navegacoes]);

  const nos = useMemo<NoFormTipo[]>(
    () =>
      forms.map((f) => {
        const entradas = navegacoes.filter((n) => n.para === f.nome);
        return {
          id: f.nome,
          type: 'form',
          position: posicao(f.nome),
          draggable: false,
          data: {
            nome: f.nome,
            descricao: f.descricaoCurta,
            explorado: entradas.length > 0 && entradas.every((n) => n.origem === 'exploracao'),
            selecionado: f.nome === selecionado,
            largura: larguraDoNo(f.nome),
          },
        };
      }),
    [forms, navegacoes, posicao, selecionado],
  );

  const arestas = useMemo<Edge[]>(
    () =>
      navegacoes.map((n) => {
        const destacada = n.para === selecionado;
        const cor = destacada ? 'var(--destaque)' : '#71717a';
        return {
          id: `${n.de}->${n.para}:${n.via}`,
          source: n.de,
          target: n.para,
          label: n.via,
          style: {
            stroke: cor,
            strokeWidth: destacada ? 2.5 : 2,
            ...(n.origem === 'exploracao' && { strokeDasharray: '5 4' }),
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: cor },
          labelStyle: { fontSize: 11, fill: 'var(--texto-secundario)' },
          labelBgStyle: { fill: 'var(--superficie-sutil)' },
          labelBgPadding: [4, 2] as [number, number],
        };
      }),
    [navegacoes, selecionado],
  );

  // Abre mostrando o grafo inteiro; se isso ficar pequeno demais para ler,
  // aproxima no form selecionado (o botão "ajustar" dos controles mostra tudo).
  const aoIniciar = useCallback(
    async (instancia: ReactFlowInstance<NoFormTipo, Edge>) => {
      await instancia.fitView({ padding: 0.04 });
      if (instancia.getZoom() >= ZOOM_LEGIVEL) return;
      const alvo = forms.find((f) => f.nome === selecionado) ?? forms[0];
      if (!alvo) return;
      const { x, y } = posicao(alvo.nome);
      await instancia.setCenter(x + larguraDoNo(alvo.nome) / 2, y + ALTURA_NO / 2, { zoom: ZOOM_LEGIVEL });
    },
    // Só na abertura: trocar a seleção depois não deve mexer na câmera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    if (!centralizarEm) return;
    const no = getNode(centralizarEm);
    if (no) void setCenter(no.position.x + larguraDoNo(centralizarEm) / 2, no.position.y + ALTURA_NO / 2, { zoom: 1, duration: 300 });
  }, [centralizarEm, getNode, setCenter]);

  return (
    <ReactFlow
      nodes={nos}
      edges={arestas}
      nodeTypes={tiposDeNo}
      colorMode="light"
      onInit={(instancia) => void aoIniciar(instancia)}
      minZoom={0.3}
      maxZoom={1.6}
      nodesDraggable={false}
      nodesConnectable={false}
      onNodeClick={(_, no) => aoSelecionar(no.id)}
      onPaneClick={() => aoSelecionar(undefined)}
    >
      <Background variant={BackgroundVariant.Dots} gap={16} color="var(--borda)" />
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}

function Legenda() {
  const linha = (tracejada: boolean) => (
    <svg width="28" height="8" aria-hidden="true">
      <line
        x1="0"
        y1="4"
        x2="28"
        y2="4"
        stroke="#71717a"
        strokeWidth="2"
        {...(tracejada && { strokeDasharray: '5 4' })}
      />
    </svg>
  );
  return (
    <ul className="flex flex-wrap items-center gap-4 text-xs text-texto-secundario">
      <li className="flex items-center gap-2">
        {linha(false)}
        Lido do código
      </li>
      <li className="flex items-center gap-2">
        {linha(true)}
        Descoberto explorando ou gravado
      </li>
    </ul>
  );
}

export function GrafoNavegacao(props: Props) {
  return (
    <Card titulo="Navegação entre forms" acaoTitulo={<Legenda />} className="flex-[3_1_520px]">
      <div
        role="group"
        aria-label={resumoTextual(props.forms, props.navegacoes)}
        className="h-[520px] overflow-hidden rounded-lg border border-borda-fraca bg-superficie-sutil"
      >
        <ReactFlowProvider>
          <GrafoInterno {...props} />
        </ReactFlowProvider>
      </div>
    </Card>
  );
}
