import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import type { EstadoTeste } from '@iter/compartilhado';

interface Teste {
  estado: EstadoTeste;
  /** Sobe a cada teste concluído: as listas recarregam para mostrar o último resultado. */
  versao: number;
  iniciar(sistemaId: string, mapeamentoId: string): Promise<void>;
  cancelar(): void;
  /** Fecha o cartão do resultado (ou do erro). */
  fechar(): void;
}

const OCIOSO: EstadoTeste = { etapa: 'ocioso', passos: [] };

const Contexto = createContext<Teste | null>(null);

export function useTeste(): Teste {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useTeste fora do TesteProvider');
  return valor;
}

/** Estado do teste isolado de um mapeamento. Quem testa de verdade é o processo principal (núcleo + ponte). */
export function TesteProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoTeste>(OCIOSO);
  const [versao, setVersao] = useState(0);
  const etapaAnterior = useRef(OCIOSO.etapa);

  useEffect(() => {
    void window.iter.estadoTeste().then(setEstado);
    return window.iter.aoMudarTeste((novo) => {
      if (novo.etapa === 'concluido' && etapaAnterior.current !== 'concluido') {
        setVersao((v) => v + 1);
        const falhou = novo.passos.some((p) => p.status === 'falhou');
        if (falhou) toast.error(`O teste de "${novo.nome}" falhou.`);
        else toast.success(`O teste de "${novo.nome}" passou.`);
      }
      etapaAnterior.current = novo.etapa;
      setEstado(novo);
    });
  }, []);

  // O erro de quem não chegou a testar já aparece no cartão; o "cancelado" só limpa o cartão.
  const iniciar = useCallback(async (sistemaId: string, mapeamentoId: string) => {
    try {
      await window.iter.iniciarTeste(sistemaId, mapeamentoId);
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : String(e);
      // A mensagem vem embrulhada pelo IPC ("Error invoking remote method ..."): mostra só o que importa.
      const limpa = mensagem.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
      if (!limpa.includes('Teste cancelado')) toast.error(limpa);
    }
  }, []);
  const cancelar = useCallback(() => void window.iter.cancelarTeste(), []);
  const fechar = useCallback(() => void window.iter.fecharTeste(), []);

  const valor = useMemo(() => ({ estado, versao, iniciar, cancelar, fechar }), [estado, versao, iniciar, cancelar, fechar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
