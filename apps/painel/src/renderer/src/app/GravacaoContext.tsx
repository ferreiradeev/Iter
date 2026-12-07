import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import type { EstadoGravacao, Mapeamento } from '@iter/compartilhado';

interface Gravacao {
  estado: EstadoGravacao;
  /** Sobe a cada mapeamento salvo: as listas usam para recarregar. */
  versao: number;
  iniciar(sistemaId: string, nome: string): Promise<void>;
  alternarPausa(): void;
  parar(): Promise<Mapeamento | null>;
  /** Joga fora a gravação em andamento, ou limpa a mensagem de erro. */
  descartar(): Promise<void>;
}

const OCIOSO: EstadoGravacao = { etapa: 'ocioso', decorridoMs: 0, telas: [] };

const Contexto = createContext<Gravacao | null>(null);

export function useGravacao(): Gravacao {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useGravacao fora do GravacaoProvider');
  return valor;
}

/** Estado da gravação supervisionada. Quem grava de verdade é o processo principal (núcleo + ponte). */
export function GravacaoProvider({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoGravacao>(OCIOSO);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    void window.iter.estadoGravacao().then(setEstado);
    const sairEstado = window.iter.aoMudarGravacao(setEstado);
    const sairSalvo = window.iter.aoSalvarGravacao((salvo) => {
      if (salvo) {
        setVersao((v) => v + 1);
        toast.success(`Mapeamento "${salvo.nome}" salvo (${salvo.telas.length} telas).`);
      } else {
        toast.info('Nenhuma tela foi capturada, então nada foi salvo.');
      }
    });
    return () => {
      sairEstado();
      sairSalvo();
    };
  }, []);

  const iniciar = useCallback((sistemaId: string, nome: string) => window.iter.iniciarGravacao(sistemaId, nome), []);
  const alternarPausa = useCallback(() => void window.iter.alternarPausaGravacao(), []);
  const parar = useCallback(() => window.iter.pararGravacao(), []);
  const descartar = useCallback(() => window.iter.descartarGravacao(), []);

  const valor = useMemo(
    () => ({ estado, versao, iniciar, alternarPausa, parar, descartar }),
    [estado, versao, iniciar, alternarPausa, parar, descartar],
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
