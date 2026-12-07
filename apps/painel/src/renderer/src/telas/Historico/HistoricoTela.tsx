import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import type { StatusExecucao } from '@iter/compartilhado';
import { CabecalhoPagina } from '../../componentes/CabecalhoPagina';
import { Input, Select } from '../../componentes/ui/campos';
import { useEstadoApp } from '../../app/EstadoApp';
import { TabelaExecucoes } from './TabelaExecucoes';
import { PainelFalha } from './PainelFalha';
import { ListaTrilhas } from './ListaTrilhas';

type Filtro = 'todos' | Extract<StatusExecucao, 'passou' | 'falhou' | 'executando' | 'na_fila'>;

const SEM_VIDEO = 'O vídeo desta execução não está disponível.';

export function HistoricoTela() {
  const { carregando, execucoes, trilhas, focar } = useEstadoApp();
  const navegar = useNavigate();

  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busca, setBusca] = useState('');
  const [falhaId, setFalhaId] = useState<number | undefined>();

  // Da mais recente para a mais antiga.
  const ordenadas = useMemo(() => [...execucoes].sort((a, b) => b.id - a.id), [execucoes]);
  const visiveis = ordenadas.filter(
    (e) =>
      (filtro === 'todos' || e.status === filtro) &&
      e.pedido.toLowerCase().includes(busca.trim().toLowerCase()),
  );

  const comFalha = ordenadas.filter((e) => e.falha);
  const falhaMostrada = comFalha.find((e) => e.id === falhaId) ?? comFalha[0];

  function abrirExecucao(id: number, passo?: number) {
    focar(id);
    navegar('/', passo ? { state: { passo } } : undefined);
  }

  return (
    <>
      <CabecalhoPagina sobretitulo="Resultados" titulo="Histórico e trilhas">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="filtro-status" className="text-xs font-medium text-texto-forte-2">
              Status
            </label>
            <Select id="filtro-status" value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)}>
              <option value="todos">Todos</option>
              <option value="passou">Passou</option>
              <option value="falhou">Falhou</option>
              <option value="executando">Executando</option>
              <option value="na_fila">Na fila</option>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buscar-pedido" className="text-xs font-medium text-texto-forte-2">
              Buscar pedido
            </label>
            <Input
              id="buscar-pedido"
              type="search"
              className="w-[220px]"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
        </div>
      </CabecalhoPagina>

      <TabelaExecucoes
        carregando={carregando}
        execucoes={visiveis}
        existemExecucoes={ordenadas.length > 0}
        aoAbrirRelatorio={(id) => abrirExecucao(id)}
        aoAcompanhar={(id) => abrirExecucao(id)}
        aoVerFalha={(id) => {
          setFalhaId(id);
          document.getElementById('painel-falha')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }}
        aoAbrirVideo={() => toast.info(SEM_VIDEO)}
      />

      <div className="flex flex-wrap items-start gap-4">
        {falhaMostrada && (
          <PainelFalha
            execucao={falhaMostrada}
            aoVerPrint={() => abrirExecucao(falhaMostrada.id, falhaMostrada.falha?.passo)}
            aoAbrirVideo={() => toast.info(SEM_VIDEO)}
          />
        )}
        <ListaTrilhas trilhas={trilhas} />
      </div>
    </>
  );
}
