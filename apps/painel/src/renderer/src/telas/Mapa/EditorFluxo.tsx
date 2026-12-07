import { useCallback, useMemo, useState } from 'react';
import type { DragEvent } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  ReactFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from '@xyflow/react';
import type { Connection, Edge, Node, NodeProps } from '@xyflow/react';
import { ArrowLeft, X } from 'lucide-react';
import { toast } from 'sonner';
import type { FluxoManual, Mapeamento } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { CampoTexto } from '../../componentes/ui/campos';
import { TextoMono } from '../../componentes/TextoMono';

const LARGURA_NO = 220;
const TIPO_ARRASTO = 'application/iter-mapeamento';

interface DadosNo extends Record<string, unknown> {
  nome: string;
  telas: number;
  trajeto: string;
}
type NoMapeamentoTipo = Node<DadosNo, 'mapeamento'>;

const ponta = { width: 12, height: 12, background: 'var(--destaque)', border: '2px solid var(--superficie)' } as const;

function NoMapeamento({ id, data, selected }: NodeProps<NoMapeamentoTipo>) {
  const { deleteElements } = useReactFlow();
  return (
    <div
      style={{ width: LARGURA_NO }}
      className={`rounded-[10px] px-3 py-2.5 ${
        selected ? 'border-2 border-destaque bg-destaque-suave' : 'border border-borda-input bg-superficie'
      }`}
    >
      <Handle type="target" position={Position.Left} style={ponta} />
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold [overflow-wrap:anywhere]">{data.nome}</p>
          <p className="text-[11px] text-texto-secundario">
            {data.telas} {data.telas === 1 ? 'tela' : 'telas'}
          </p>
          <p className="font-mono text-[10px] text-texto-sutil [overflow-wrap:anywhere]">{data.trajeto}</p>
        </div>
        <button
          type="button"
          aria-label={`Tirar ${data.nome} do fluxo`}
          onClick={() => void deleteElements({ nodes: [{ id }] })}
          className="nodrag shrink-0 rounded p-0.5 text-texto-sutil hover:bg-hover-neutro hover:text-texto"
        >
          <X size={14} aria-hidden />
        </button>
      </div>
      <Handle type="source" position={Position.Right} style={ponta} />
    </div>
  );
}

const tiposDeNo = { mapeamento: NoMapeamento };

const estiloAresta = {
  style: { stroke: '#71717a', strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: '#71717a' },
} as const;

function criarNo(m: Mapeamento, x: number, y: number): NoMapeamentoTipo {
  const primeira = m.telas[0]?.form ?? '?';
  const ultima = m.telas.at(-1)?.form ?? '?';
  return {
    id: m.id,
    type: 'mapeamento',
    position: { x, y },
    data: { nome: m.nome, telas: m.telas.length, trajeto: primeira === ultima ? primeira : `${primeira} → ${ultima}` },
  };
}

interface Props {
  sistemaId: string;
  mapeamentos: Mapeamento[];
  /** Sem fluxo: cria um novo. */
  fluxo?: FluxoManual;
  aoSalvar: (fluxo: FluxoManual) => Promise<void>;
  aoVoltar: () => void;
}

function EditorInterno({ sistemaId, mapeamentos, fluxo, aoSalvar, aoVoltar }: Props) {
  const { screenToFlowPosition } = useReactFlow();
  const [nome, setNome] = useState(fluxo?.nome ?? '');
  const [salvando, setSalvando] = useState(false);

  // Estado inicial: o fluxo salvo, sem os mapeamentos que foram excluídos desde então.
  const [nos, setNos, aoMudarNos] = useNodesState<NoMapeamentoTipo>(
    (fluxo?.nos ?? []).flatMap((n) => {
      const m = mapeamentos.find((x) => x.id === n.mapeamentoId);
      return m ? [criarNo(m, n.x, n.y)] : [];
    }),
  );
  const [arestas, setArestas, aoMudarArestas] = useEdgesState<Edge>(
    (fluxo?.ligacoes ?? []).map((l) => ({
      id: `${l.de}->${l.para}`,
      source: l.de,
      target: l.para,
      ...estiloAresta,
    })),
  );

  const noFluxo = useMemo(() => new Set(nos.map((n) => n.id)), [nos]);

  const adicionar = useCallback(
    (m: Mapeamento, posicao?: { x: number; y: number }) => {
      setNos((atuais) => {
        if (atuais.some((n) => n.id === m.id)) return atuais;
        // Sem posição (clique): vai em grade, três por linha.
        const i = atuais.length;
        const { x, y } = posicao ?? { x: 30 + (i % 3) * (LARGURA_NO + 50), y: 30 + Math.floor(i / 3) * 120 };
        return [...atuais, criarNo(m, x, y)];
      });
    },
    [setNos],
  );

  const aoLigar = useCallback(
    (c: Connection) => setArestas((atuais) => addEdge({ ...c, ...estiloAresta }, atuais)),
    [setArestas],
  );

  const ligacaoValida = useCallback(
    (c: Connection | Edge) =>
      c.source !== c.target && !arestas.some((a) => a.source === c.source && a.target === c.target),
    [arestas],
  );

  function aoSoltar(evento: DragEvent) {
    evento.preventDefault();
    const m = mapeamentos.find((x) => x.id === evento.dataTransfer.getData(TIPO_ARRASTO));
    if (!m) return;
    const ponto = screenToFlowPosition({ x: evento.clientX, y: evento.clientY });
    adicionar(m, { x: ponto.x - LARGURA_NO / 2, y: ponto.y - 30 });
  }

  async function salvar() {
    if (!nome.trim()) return void toast.error('Dê um nome ao fluxo.');
    if (nos.length < 2) return void toast.error('Coloque pelo menos dois mapeamentos no quadro.');
    if (arestas.length === 0) return void toast.error('Ligue os mapeamentos: puxe da bolinha da direita de um até a da esquerda do outro.');
    setSalvando(true);
    try {
      await aoSalvar({
        id: fluxo?.id ?? '',
        sistemaId,
        nome: nome.trim(),
        criadoEm: fluxo?.criadoEm ?? '',
        nos: nos.map((n) => ({ mapeamentoId: n.id, x: Math.round(n.position.x), y: Math.round(n.position.y) })),
        ligacoes: arestas.map((a) => ({ de: a.source, para: a.target })),
      });
      toast.success('Fluxo salvo.');
      aoVoltar();
    } catch (erro) {
      toast.error(`Não consegui salvar: ${erro instanceof Error ? erro.message : erro}`);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <>
      <Card className="gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Botao tamanho="compacto" icone={<ArrowLeft size={14} aria-hidden />} onPress={aoVoltar}>
            Voltar
          </Botao>
          <CampoTexto
            rotulo={fluxo ? 'Nome do fluxo' : 'Nome do novo fluxo'}
            placeholder="Ex.: Abrir atendimento e preencher o checklist"
            className="min-w-[280px] flex-1"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <Botao variante="primario" isDisabled={salvando} onPress={() => void salvar()}>
            Salvar fluxo
          </Botao>
        </div>
        <p className="text-xs text-texto-secundario">
          Clique em um mapeamento ou arraste-o para o quadro. Depois ligue um ao outro puxando da bolinha da direita
          até a da esquerda. Para tirar algo, selecione e aperte Delete.
        </p>
      </Card>

      <div className="flex flex-wrap items-start gap-4">
        <Card titulo="Mapeamentos" compacto className="flex-[1_1_240px]">
          <ul className="flex flex-col gap-2">
            {mapeamentos.map((m) => {
              const usado = noFluxo.has(m.id);
              return (
                <li
                  key={m.id}
                  draggable={!usado}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(TIPO_ARRASTO, m.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  className={`flex items-center gap-2 rounded-[10px] border border-borda p-2.5 ${
                    usado ? 'opacity-60' : 'cursor-grab'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{m.nome}</p>
                    <p className="text-xs text-texto-secundario">
                      {m.telas.length} telas · <TextoMono>{m.telas[0]?.form}</TextoMono>
                    </p>
                  </div>
                  <Botao tamanho="tabela" isDisabled={usado} onPress={() => adicionar(m)}>
                    {usado ? 'No fluxo' : 'Adicionar'}
                  </Botao>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card titulo="Fluxo" className="flex-[3_1_520px]">
          <div
            className="h-[480px] overflow-hidden rounded-lg border border-borda-fraca bg-superficie-sutil"
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
            }}
            onDrop={aoSoltar}
          >
            <ReactFlow
              nodes={nos}
              edges={arestas}
              nodeTypes={tiposDeNo}
              colorMode="light"
              onNodesChange={aoMudarNos}
              onEdgesChange={aoMudarArestas}
              onConnect={aoLigar}
              isValidConnection={ligacaoValida}
              deleteKeyCode={['Delete', 'Backspace']}
              minZoom={0.4}
              maxZoom={1.5}
              fitView={nos.length > 0}
              fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
            >
              <Background variant={BackgroundVariant.Dots} gap={16} color="var(--borda)" />
              <Controls showInteractive={false} />
            </ReactFlow>
          </div>
        </Card>
      </div>
    </>
  );
}

export function EditorFluxo(props: Props) {
  return (
    <ReactFlowProvider>
      <EditorInterno {...props} />
    </ReactFlowProvider>
  );
}
