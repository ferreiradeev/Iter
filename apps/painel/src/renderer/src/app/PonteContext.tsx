import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { StatusPonte } from '@iter/compartilhado';

interface ContextoPonte {
  status: StatusPonte;
  reconectar(): void;
}

const Contexto = createContext<ContextoPonte | null>(null);

export function usePonte(): ContextoPonte {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('usePonte fora do PonteProvider');
  return valor;
}

/** Verifica a ponte .NET pelo IPC ao abrir e a cada 15s, e quando o usuário pede para reconectar. */
export function PonteProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<StatusPonte>('conectando');

  const verificar = useCallback(async () => {
    try {
      await window.iter.pingPonte();
      setStatus('conectada');
    } catch {
      setStatus('desconectada');
    }
  }, []);

  const reconectar = useCallback(() => {
    setStatus('conectando');
    void verificar();
  }, [verificar]);

  useEffect(() => {
    void verificar();
    const id = setInterval(() => void verificar(), 15_000);
    return () => clearInterval(id);
  }, [verificar]);

  const valor = useMemo(() => ({ status, reconectar }), [status, reconectar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
