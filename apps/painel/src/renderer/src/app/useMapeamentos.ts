import { useCallback, useEffect, useState } from 'react';
import type { FluxoManual, Mapeamento } from '@iter/compartilhado';
import { useGravacao } from './GravacaoContext';
import { useTeste } from './TesteContext';

/** Mapeamentos (gravações) e fluxos de um sistema, direto do banco. Recarrega quando uma gravação é salva ou um teste termina. */
export function useMapeamentos(sistemaId: string | undefined) {
  const { versao: versaoGravacao } = useGravacao();
  const { versao: versaoTeste } = useTeste();
  const versao = versaoGravacao + versaoTeste;
  const [mapeamentos, setMapeamentos] = useState<Mapeamento[]>([]);
  const [fluxos, setFluxos] = useState<FluxoManual[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  const recarregar = useCallback(async () => {
    if (!sistemaId) {
      setMapeamentos([]);
      setFluxos([]);
      return;
    }
    setCarregando(true);
    try {
      const [m, f] = await Promise.all([window.iter.listarMapeamentos(sistemaId), window.iter.listarFluxos(sistemaId)]);
      setMapeamentos(m);
      setFluxos(f);
      setErro(undefined);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCarregando(false);
    }
  }, [sistemaId]);

  useEffect(() => {
    void recarregar();
  }, [recarregar, versao]);

  return { mapeamentos, fluxos, carregando, erro, recarregar };
}
