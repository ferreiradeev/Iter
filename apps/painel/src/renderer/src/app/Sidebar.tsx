import { useEffect, useState } from 'react';
import { Clock, Network, PanelLeftClose, PanelLeftOpen, Play, Server } from 'lucide-react';
import { Skeleton } from '@heroui/react';
import { Logo } from './Logo';
import { NavItem } from './NavItem';
import { useEstadoApp } from './EstadoApp';
import { usePonte } from './PonteContext';

const CHAVE_RECOLHIDO = 'iter:menu-recolhido';

const pontos = {
  conectada: { cor: 'bg-passou-icone', texto: 'Ponte conectada · homologação' },
  conectando: { cor: 'bg-executando-icone', texto: 'Conectando à ponte…' },
  desconectada: { cor: 'bg-falhou-icone', texto: 'Ponte desconectada' },
} as const;

function lerRecolhido(): boolean {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDO) === '1';
  } catch {
    return false;
  }
}

export function Sidebar() {
  const { sistemaAtivo, carregando } = useEstadoApp();
  const { status } = usePonte();
  const ponto = pontos[status];
  const [recolhido, setRecolhido] = useState(lerRecolhido);

  useEffect(() => {
    try {
      localStorage.setItem(CHAVE_RECOLHIDO, recolhido ? '1' : '0');
    } catch {
      // sem localStorage: a escolha só vale nesta sessão
    }
  }, [recolhido]);

  const rotuloBotao = recolhido ? 'Expandir menu' : 'Recolher menu';

  return (
    <nav
      id="menu-principal"
      aria-label="Navegação principal"
      className={`relative flex flex-col gap-4 overflow-y-auto border-r border-borda bg-superficie pb-4 motion-safe:transition-[flex-basis,padding] motion-safe:duration-150 ${
        recolhido ? 'flex-[0_0_60px] px-1.5' : 'flex-[1_1_224px] px-3'
      }`}
    >
      <div
        className={`arrastar-janela flex ${
          recolhido ? 'flex-col items-center gap-3 pt-1' : 'h-10 items-center justify-between'
        }`}
      >
        <Logo apenasIcone={recolhido} />
        <button
          type="button"
          aria-label={rotuloBotao}
          aria-expanded={!recolhido}
          aria-controls="menu-principal"
          title={rotuloBotao}
          onClick={() => setRecolhido((r) => !r)}
          className="nao-arrastar flex size-9 shrink-0 items-center justify-center rounded-lg text-texto-forte-2 transition-colors duration-150 hover:bg-hover-neutro"
        >
          {recolhido ? <PanelLeftOpen size={16} aria-hidden /> : <PanelLeftClose size={16} aria-hidden />}
        </button>
      </div>

      <div className="flex flex-col gap-1">
        <NavItem para="/" recolhido={recolhido} icone={<Play size={16} />}>
          Executar
        </NavItem>
        <NavItem para="/sistemas" recolhido={recolhido} icone={<Server size={16} />}>
          Sistemas
        </NavItem>
        <NavItem para="/mapa" recolhido={recolhido} icone={<Network size={16} />}>
          Mapa de telas
        </NavItem>
        <NavItem para="/historico" recolhido={recolhido} icone={<Clock size={16} />}>
          Histórico e trilhas
        </NavItem>
      </div>

      {recolhido ? (
        // Recolhido: só o indicador da ponte, com o texto no tooltip e para leitores de tela.
        <p role="status" title={`${sistemaAtivo?.nome ?? 'Nenhum sistema'} · ${ponto.texto}`} className="mt-auto flex justify-center py-2">
          <span className={`size-2.5 rounded-full ${ponto.cor}`} aria-hidden="true" />
          <span className="sr-only">
            {sistemaAtivo?.nome ?? 'Nenhum sistema'} · {ponto.texto}
          </span>
        </p>
      ) : (
        <div className="mt-auto rounded-[10px] border border-borda p-2.5">
          <p className="text-xs text-texto-sutil">Sistema ativo</p>
          {carregando ? (
            <Skeleton className="mt-1 h-5 w-24 rounded bg-fila-fundo" />
          ) : (
            <p className="text-sm font-semibold">{sistemaAtivo?.nome ?? 'Nenhum sistema'}</p>
          )}
          <p role="status" className="mt-1 flex items-center gap-2 text-xs text-texto-secundario">
            <span className={`size-2 shrink-0 rounded-full ${ponto.cor}`} aria-hidden="true" />
            {ponto.texto}
          </p>
        </div>
      )}
    </nav>
  );
}
