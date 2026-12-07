import { useNavigate } from 'react-router';
import type { FormMapeado } from '@iter/compartilhado';
import { Card, Subtitulo } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { TextoComMono, TextoMono } from '../../componentes/TextoMono';

export function DetalheForm({ form }: { form: FormMapeado | undefined }) {
  const navegar = useNavigate();

  if (!form) {
    return (
      <Card className="flex-[2_1_340px]">
        <p className="py-6 text-center text-sm text-texto-sutil">
          Selecione um form no mapa para ver os detalhes.
        </p>
      </Card>
    );
  }

  return (
    <Card rotuladoPor="titulo-form-selecionado" className="flex-[2_1_340px]">
      <div className="flex flex-col gap-1">
        <p className="text-xs text-texto-sutil">Form selecionado</p>
        <h2 id="titulo-form-selecionado" className="font-mono text-sm font-semibold [overflow-wrap:anywhere]">
          {form.nome}
        </h2>
        <p className="text-xs text-texto-sutil">
          Lido de <TextoMono>{form.arquivoOrigem}</TextoMono>
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Subtitulo>Propósito</Subtitulo>
        <p className="text-sm">{form.proposito ?? 'Ainda sem resumo da IA.'}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Subtitulo>Pré-condição</Subtitulo>
        {form.preCondicao ? (
          <p className="rounded-lg bg-executando-fundo px-3 py-2.5 text-sm text-executando-texto">
            <TextoComMono texto={form.preCondicao} />
          </p>
        ) : (
          <p className="text-sm text-texto-sutil">Nenhuma pré-condição encontrada</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Subtitulo>Caminho</Subtitulo>
        <ol className="list-decimal pl-5 text-sm">
          {form.caminho.map((passo) => (
            <li key={passo}>{passo}</li>
          ))}
        </ol>
      </div>

      <div className="flex flex-col gap-1.5">
        <Subtitulo>Controles</Subtitulo>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-left">
            <thead>
              <tr className="border-b border-borda text-xs font-semibold text-texto-secundario">
                <th scope="col" className="py-2 pr-3">AutomationId</th>
                <th scope="col" className="py-2 pr-3">Tipo</th>
                <th scope="col" className="py-2">Texto</th>
              </tr>
            </thead>
            <tbody>
              {form.controles.map((c) => (
                <tr key={c.automationId} className="border-b border-borda-fraca align-top">
                  <td className="py-2 pr-3">
                    <TextoMono>{c.automationId}</TextoMono>
                  </td>
                  <td className="py-2 pr-3 text-xs text-texto-secundario">{c.tipo}</td>
                  <td className="py-2 text-xs">
                    {c.texto}
                    {c.protegido && (
                      <span className="ml-2 whitespace-nowrap rounded-full bg-falhou-fundo px-2 py-0.5 text-[11px] font-semibold text-falhou-icone">
                        bloqueado na exploração
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Botao
        variante="primario"
        larguraTotal
        onPress={() =>
          navegar('/', {
            state: { pedido: `Abrir o form ${form.nome} (${form.descricaoCurta}) e conferir o seu funcionamento` },
          })
        }
      >
        Testar um fluxo nesta tela
      </Botao>
    </Card>
  );
}
