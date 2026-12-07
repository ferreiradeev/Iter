import type { Execucao } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { StatusBadge } from '../../componentes/StatusBadge';
import { Botao } from '../../componentes/ui/Button';
import { TextoComMono } from '../../componentes/TextoMono';
import { mmss } from '../../app/formatar';

interface Props {
  execucao: Execucao;
  aoVerPrint: () => void;
  aoAbrirVideo: () => void;
}

/** Aparece só quando há uma falha selecionada (ou a mais recente). */
export function PainelFalha({ execucao, aoVerPrint, aoAbrirVideo }: Props) {
  const falha = execucao.falha;
  if (!falha) return null;

  return (
    <div id="painel-falha" className="flex flex-[1_1_360px] scroll-mt-6 flex-col">
      <Card
        alerta
        titulo={`Falha na execução #${execucao.id}`}
        acaoTitulo={<StatusBadge status="falhou" rotulo={`Passo ${falha.passo}`} />}
      >
        <p className="text-sm">
          <TextoComMono texto={falha.descricao} />
        </p>

        <div className="flex flex-col gap-1 rounded-lg border border-borda bg-superficie-sutil p-2.5 font-mono text-xs">
          <span>esperado: {falha.esperado}</span>
          <span>obtido: {falha.obtido}</span>
        </div>

        <div className="flex flex-wrap gap-3">
          <Botao tamanho="compacto" onPress={aoVerPrint}>
            Ver print do passo
          </Botao>
          <Botao tamanho="compacto" onPress={aoAbrirVideo}>
            Abrir vídeo em {mmss(falha.instanteVideoMs)}
          </Botao>
        </div>
      </Card>
    </div>
  );
}
