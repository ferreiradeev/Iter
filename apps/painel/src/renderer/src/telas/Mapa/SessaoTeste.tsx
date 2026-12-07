import { CheckCircle2, CircleDashed, MinusCircle, XCircle } from 'lucide-react';
import type { PassoTeste, StatusPassoTeste } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { useEstadoApp } from '../../app/EstadoApp';
import { useTeste } from '../../app/TesteContext';

const ROTULO: Record<StatusPassoTeste, string> = {
  pendente: 'Na fila',
  executando: 'Executando',
  passou: 'Passou',
  falhou: 'Falhou',
  pulado: 'Não executado',
};

/** Ícone do passo; o status também vai em texto (nunca só por cor). */
export function IconePasso({ status }: { status: StatusPassoTeste }) {
  switch (status) {
    case 'passou':
      return <CheckCircle2 size={16} className="text-passou-icone" aria-hidden />;
    case 'falhou':
      return <XCircle size={16} className="text-falhou-icone" aria-hidden />;
    case 'executando':
      return (
        <span
          className="size-3.5 rounded-full border-2 border-executando-icone bg-executando-fundo motion-safe:animate-pulse"
          aria-hidden="true"
        />
      );
    case 'pulado':
      return <MinusCircle size={16} className="text-fila-texto" aria-hidden />;
    default:
      return <CircleDashed size={16} className="text-fila-texto" aria-hidden />;
  }
}

/** Cartão do teste em andamento, do resultado ou do erro. Some quando não há teste. */
export function SessaoTeste() {
  const { sistemas } = useEstadoApp();
  const { estado, cancelar, fechar } = useTeste();

  if (estado.etapa === 'ocioso') return null;

  const sistema = sistemas.find((s) => s.id === estado.sistemaId);
  const nome = estado.nome?.trim() || 'mapeamento';
  const contexto = sistema ? ` em ${sistema.nome}` : '';

  if (estado.etapa === 'erro') {
    return (
      <Card titulo="Não foi possível testar" alerta className="gap-3">
        <p role="alert" className="text-sm text-falhou-texto">
          {estado.erro}
        </p>
        <div>
          <Botao onPress={fechar}>Fechar</Botao>
        </div>
      </Card>
    );
  }

  const emAndamento = estado.etapa === 'iniciando' || estado.etapa === 'testando';
  const falhou = estado.passos.some((p) => p.status === 'falhou');
  const titulo = emAndamento
    ? `Testando "${nome}"${contexto}`
    : falhou
      ? `O teste de "${nome}" falhou`
      : `O teste de "${nome}" passou`;

  return (
    <Card
      titulo={titulo}
      alerta={!emAndamento && falhou}
      className="gap-3"
      acaoTitulo={
        emAndamento ? (
          <Botao tamanho="compacto" onPress={cancelar}>
            Parar teste
          </Botao>
        ) : (
          <Botao tamanho="compacto" onPress={fechar}>
            Fechar
          </Botao>
        )
      }
    >
      {estado.etapa === 'iniciando' ? (
        <>
          <p className="text-sm">{estado.mensagem ?? 'Preparando…'}</p>
          <p className="text-xs text-texto-secundario">
            O Iter está abrindo o sistema e entrando por você. Não use o mouse nem o teclado até o teste terminar.
          </p>
        </>
      ) : (
        <>
          {emAndamento && (
            <p className="text-xs text-texto-secundario">
              O Iter está refazendo os cliques da gravação. Não use o mouse nem o teclado até o teste terminar.
            </p>
          )}
          <ol className="flex flex-col gap-2" aria-live="polite">
            {estado.passos.map((p) => (
              <LinhaPasso key={p.ordem} passo={p} />
            ))}
          </ol>
        </>
      )}
    </Card>
  );
}

function LinhaPasso({ passo }: { passo: PassoTeste }) {
  return (
    <li className="flex items-start gap-3 rounded-[10px] border border-borda p-2.5">
      <span className="mt-0.5 flex w-4 shrink-0 justify-center">
        <IconePasso status={passo.status} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <span className="mr-2 font-mono text-[11px] text-texto-sutil">{passo.ordem}</span>
          {passo.titulo ?? `Tela ${passo.ordem}`}
          <span className="ml-2 text-xs text-texto-secundario">· {ROTULO[passo.status]}</span>
        </p>
        {passo.mensagem && <p className="text-xs text-falhou-texto">{passo.mensagem}</p>}
      </div>
      {passo.duracaoMs !== undefined && (
        <span className="shrink-0 font-mono text-[11px] text-texto-sutil">{(passo.duracaoMs / 1000).toFixed(1)}s</span>
      )}
    </li>
  );
}
