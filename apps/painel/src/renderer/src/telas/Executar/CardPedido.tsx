import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Play } from 'lucide-react';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { CampoCheckbox, CampoSelect, CampoTextarea, CampoTexto } from '../../componentes/ui/campos';
import { useEstadoApp } from '../../app/EstadoApp';
import { usePonte } from '../../app/PonteContext';

const PLACEHOLDER = 'Ex.: abrir um atendimento em aberto, preencher o checklist e salvar';

export function CardPedido() {
  const { sistemas, sistemaAtivo } = useEstadoApp();
  const { status: statusPonte } = usePonte();
  const location = useLocation();

  const [pedido, setPedido] = useState('');
  const [sistemaId, setSistemaId] = useState(sistemaAtivo?.id ?? '');
  const [limite, setLimite] = useState('40');
  const [gravarVideo, setGravarVideo] = useState(true);

  // "Testar um fluxo nesta tela" (Mapa) chega aqui com o pedido preenchido.
  useEffect(() => {
    const preenchido = (location.state as { pedido?: string } | null)?.pedido;
    if (preenchido) setPedido(preenchido);
  }, [location.state]);

  useEffect(() => {
    if (!sistemaId && sistemaAtivo) setSistemaId(sistemaAtivo.id);
  }, [sistemaAtivo, sistemaId]);

  // O agente de IA ainda não está ligado: o pedido pode ser escrito, mas não executado.
  const agenteLigado = false;
  const desabilitado = !agenteLigado || !pedido.trim() || !sistemaId || statusPonte === 'desconectada';

  return (
    <Card titulo="Pedido">
      <CampoTextarea
        rotulo="Descreva o fluxo em linguagem natural"
        placeholder={PLACEHOLDER}
        value={pedido}
        onChange={(e) => setPedido(e.target.value)}
      />

      <div className="flex flex-wrap items-end gap-4">
        <CampoSelect
          rotulo="Sistema"
          className="min-w-[220px]"
          value={sistemaId}
          onChange={(e) => setSistemaId(e.target.value)}
        >
          {sistemas.length === 0 && <option value="">Nenhum sistema cadastrado</option>}
          {sistemas.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome} (homologação)
            </option>
          ))}
        </CampoSelect>

        <CampoTexto
          rotulo="Limite de passos"
          type="number"
          min={1}
          className="[&_input]:w-[72px] [&_input]:px-2"
          value={limite}
          onChange={(e) => setLimite(e.target.value)}
        />

        <CampoCheckbox rotulo="Gravar vídeo" checked={gravarVideo} onChange={(e) => setGravarVideo(e.target.checked)} />

        <div className="ml-auto flex items-center gap-3">
          {!agenteLigado && (
            <p className="text-xs text-texto-sutil">O agente de IA ainda não está conectado.</p>
          )}
          <Botao onPress={() => setPedido('')}>Limpar</Botao>
          <Botao variante="primario" icone={<Play size={14} aria-hidden />} isDisabled={desabilitado}>
            Executar fluxo
          </Botao>
        </div>
      </div>
    </Card>
  );
}
