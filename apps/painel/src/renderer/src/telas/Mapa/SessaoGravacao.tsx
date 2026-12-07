import { useState } from 'react';
import { toast } from 'sonner';
import { Card, Subtitulo } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { DialogoConfirmacao } from '../../componentes/ui/Dialogo';
import { TextoMono } from '../../componentes/TextoMono';
import { useEstadoApp } from '../../app/EstadoApp';
import { useGravacao } from '../../app/GravacaoContext';
import { mmss } from '../../app/formatar';

/** Cartão da gravação em andamento (ou do erro que a interrompeu). Some quando não há gravação. */
export function SessaoGravacao() {
  const { sistemas } = useEstadoApp();
  const { estado, parar, descartar } = useGravacao();
  const [descartando, setDescartando] = useState(false);

  if (estado.etapa === 'ocioso') return null;

  const sistema = sistemas.find((s) => s.id === estado.sistemaId);
  const nome = estado.nome?.trim() || 'Mapeamento sem nome';
  const contexto = sistema ? ` em ${sistema.nome}` : '';

  const botaoDescartar = (
    <Botao tamanho="compacto" onPress={() => setDescartando(true)}>
      Descartar
    </Botao>
  );

  let conteudo;

  if (estado.etapa === 'iniciando') {
    conteudo = (
      <Card titulo={`Preparando${contexto}`} className="gap-2">
        <p className="flex items-center gap-2 text-sm">
          <span
            className="size-3.5 rounded-full border-2 border-executando-icone bg-executando-fundo motion-safe:animate-pulse"
            aria-hidden="true"
          />
          {estado.mensagem ?? 'Preparando…'}
        </p>
        <p className="text-xs text-texto-secundario">
          O Iter está abrindo o sistema e entrando por você. Não use o mouse nem o teclado até a gravação começar.
        </p>
      </Card>
    );
  } else if (estado.etapa === 'erro') {
    conteudo = (
      <Card titulo="Não foi possível gravar" alerta className="gap-3">
        <p role="alert" className="text-sm text-falhou-texto">
          {estado.erro}
        </p>
        <div>
          <Botao onPress={() => void descartar()}>Fechar</Botao>
        </div>
      </Card>
    );
  } else if (estado.etapa === 'salvando') {
    conteudo = (
      <Card titulo={`Salvando "${nome}"`} className="gap-2">
        <p className="text-sm text-texto-secundario">Guardando as telas e fechando o sistema…</p>
      </Card>
    );
  } else {
    const pausada = estado.etapa === 'pausada';
    conteudo = (
      <Card
        titulo={`${pausada ? 'Gravação pausada' : 'Gravando'}: ${nome}`}
        acaoTitulo={
          <div className="flex gap-2">
            {botaoDescartar}
            <Botao
              variante="primario"
              tamanho="compacto"
              onPress={() => void parar().catch((e: unknown) => toast.error(e instanceof Error ? e.message : String(e)))}
            >
              Parar e salvar
            </Botao>
          </div>
        }
        className="gap-3"
      >
        <p className="text-xs text-texto-secundario">
          Use o sistema normalmente. Cada tela nova aparece aqui. Você também controla a gravação pela mini-barra no
          topo da tela ({mmss(estado.decorridoMs)}).
        </p>
        <Subtitulo>Telas capturadas ({estado.telas.length})</Subtitulo>
        <ol className="flex flex-col gap-2">
          {estado.telas.map((t) => (
            <li key={t.ordem} className="flex items-center gap-3 rounded-[10px] border border-borda p-2.5">
              <span className="w-5 shrink-0 text-center font-mono text-[11px] text-texto-sutil">{t.ordem}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{t.titulo || t.form}</p>
                <p className="text-xs text-texto-secundario">
                  <TextoMono>{t.form}</TextoMono> · {t.acao} · {t.totalControles} controles
                </p>
              </div>
              <span className="shrink-0 font-mono text-[11px] text-texto-sutil">{mmss(t.instanteMs)}</span>
            </li>
          ))}
        </ol>
      </Card>
    );
  }

  return (
    <>
      {conteudo}
      <DialogoConfirmacao
        aberto={descartando}
        aoFechar={() => setDescartando(false)}
        titulo="Descartar a gravação"
        rotuloConfirmar="Descartar"
        aoConfirmar={() => void descartar()}
      >
        As telas capturadas serão perdidas e o sistema aberto pelo Iter será fechado. Nada é salvo.
      </DialogoConfirmacao>
    </>
  );
}
