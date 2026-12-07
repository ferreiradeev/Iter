import '../estilos/globals.css';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { EstadoGravacao } from '@iter/compartilhado';
import { Botao } from '../componentes/ui/Button';
import { mmss } from '../app/formatar';

const OCIOSO: EstadoGravacao = { etapa: 'ocioso', decorridoMs: 0, telas: [] };

/**
 * Janela pequena, sempre no topo, que controla a gravação enquanto o sistema testado está na frente.
 * Não pega o foco (o main abre com focusable:false), então clicar aqui não atrapalha o sistema.
 */
function MiniBarra() {
  const [estado, setEstado] = useState<EstadoGravacao>(OCIOSO);

  useEffect(() => {
    void window.iter.estadoGravacao().then(setEstado);
    return window.iter.aoMudarGravacao(setEstado);
  }, []);

  const pausada = estado.etapa === 'pausada';
  const salvando = estado.etapa === 'salvando';
  const total = estado.telas.length;

  return (
    <div className="arrastar-janela flex h-screen items-center gap-3 rounded-[10px] border border-borda bg-superficie px-3">
      <span className="flex items-center gap-2 text-xs font-semibold text-falhou-icone">
        <span
          className={`size-2 rounded-full bg-falhou-icone ${pausada || salvando ? 'opacity-40' : 'motion-safe:animate-pulse'}`}
          aria-hidden="true"
        />
        {salvando ? 'Salvando' : pausada ? 'Pausado' : 'Gravando'}
      </span>
      <span className="font-mono text-xs text-texto-forte-2">{mmss(estado.decorridoMs)}</span>
      <span aria-live="polite" className="whitespace-nowrap text-xs text-texto-secundario">
        {total} {total === 1 ? 'tela' : 'telas'}
      </span>
      <div className="nao-arrastar ml-auto flex gap-2">
        <Botao tamanho="compacto" isDisabled={salvando} onPress={() => void window.iter.alternarPausaGravacao()}>
          {pausada ? 'Retomar' : 'Pausar'}
        </Botao>
        <Botao variante="perigo" tamanho="compacto" isDisabled={salvando} onPress={() => void window.iter.pararGravacao()}>
          Parar
        </Botao>
      </div>
    </div>
  );
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <MiniBarra />
  </StrictMode>,
);
