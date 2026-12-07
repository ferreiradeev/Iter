import { useState } from 'react';
import { ChevronDown, ChevronRight, Pencil, Play, Trash2 } from 'lucide-react';
import type { Mapeamento } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { DialogoConfirmacao } from '../../componentes/ui/Dialogo';
import { StatusBadge } from '../../componentes/StatusBadge';
import { TextoMono } from '../../componentes/TextoMono';
import { inicioRelativo, mmss } from '../../app/formatar';
import { PrintMapeamento } from './PrintMapeamento';
import { IconePasso } from './SessaoTeste';

interface Props {
  mapeamentos: Mapeamento[];
  carregando: boolean;
  aoRemover: (mapeamento: Mapeamento) => void;
  aoEditar: (mapeamento: Mapeamento) => void;
  aoTestar: (mapeamento: Mapeamento) => void;
  /** Há gravação ou teste rodando: só existe um mouse. */
  ocupado: boolean;
}

/** Gravações feitas neste sistema, da mais recente para a mais antiga. */
export function ListaMapeamentos({ mapeamentos, carregando, aoRemover, aoEditar, aoTestar, ocupado }: Props) {
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [removendo, setRemovendo] = useState<Mapeamento | undefined>();

  const alternar = (id: string) =>
    setAbertos((atuais) => {
      const novo = new Set(atuais);
      if (!novo.delete(id)) novo.add(id);
      return novo;
    });

  return (
    <Card titulo="Mapeamentos">
      <p className="-mt-2 text-xs text-texto-secundario">Gravações que você fez usando este sistema</p>

      {mapeamentos.length === 0 ? (
        <p className="text-sm text-texto-sutil">
          {carregando
            ? 'Carregando…'
            : 'Nenhum mapeamento ainda. Clique em Mapear para gravar o primeiro.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {mapeamentos.map((m) => {
            const aberto = abertos.has(m.id);
            return (
              <li key={m.id} className="rounded-[10px] border border-borda">
                <div className="flex items-center gap-1 pr-2">
                  <button
                    type="button"
                    aria-expanded={aberto}
                    onClick={() => alternar(m.id)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] p-3 text-left hover:bg-hover-neutro"
                  >
                    {aberto ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{m.nome}</span>
                      <span className="block text-xs text-texto-secundario">
                        {m.telas.length} {m.telas.length === 1 ? 'tela' : 'telas'} ·{' '}
                        <TextoMono>{mmss(m.duracaoMs)}</TextoMono> · {inicioRelativo(m.criadoEm)}
                      </span>
                    </span>
                  </button>
                  {m.ultimoTeste && (
                    <StatusBadge
                      status={m.ultimoTeste.passou ? 'passou' : 'falhou'}
                      complemento={`teste ${inicioRelativo(m.ultimoTeste.feitoEm).toLowerCase()}`}
                    />
                  )}
                  <Botao
                    tamanho="tabela"
                    aria-label={`Testar o mapeamento ${m.nome}`}
                    icone={<Play size={14} aria-hidden />}
                    isDisabled={ocupado}
                    onPress={() => aoTestar(m)}
                  >
                    Testar
                  </Botao>
                  <Botao
                    tamanho="tabela"
                    aria-label={`Editar o mapeamento ${m.nome}`}
                    icone={<Pencil size={14} aria-hidden />}
                    onPress={() => aoEditar(m)}
                  />
                  <Botao
                    tamanho="tabela"
                    aria-label={`Excluir o mapeamento ${m.nome}`}
                    icone={<Trash2 size={14} aria-hidden />}
                    onPress={() => setRemovendo(m)}
                  />
                </div>

                {aberto && (
                  <ol className="flex flex-col gap-2 border-t border-borda-fraca p-3">
                    {m.telas.map((t) => {
                      const passo = m.ultimoTeste?.passos.find((p) => p.ordem === t.ordem);
                      return (
                      <li key={`${t.ordem}-${t.instanteMs}`} className="flex items-center gap-3">
                        <PrintMapeamento
                          mapeamentoId={m.id}
                          ordem={t.ordem}
                          marca={t.instanteMs}
                          descricao={`Print da tela ${t.titulo || t.form}`}
                          className="h-[54px] w-[88px]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm">
                            <span className="mr-2 font-mono text-[11px] text-texto-sutil">{t.ordem}</span>
                            {t.titulo || t.form}
                          </p>
                          <p className="text-xs text-texto-secundario">
                            <TextoMono>{t.form}</TextoMono> · {t.acao} · {t.totalControles} controles
                          </p>
                          {t.observacao && <p className="text-xs italic text-texto-secundario">{t.observacao}</p>}
                          {passo?.mensagem && <p className="text-xs text-falhou-texto">{passo.mensagem}</p>}
                        </div>
                        {passo && (
                          <span title="Resultado do último teste">
                            <IconePasso status={passo.status} />
                          </span>
                        )}
                      </li>
                      );
                    })}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <DialogoConfirmacao
        aberto={removendo !== undefined}
        aoFechar={() => setRemovendo(undefined)}
        titulo="Excluir o mapeamento"
        rotuloConfirmar="Excluir"
        aoConfirmar={() => removendo && aoRemover(removendo)}
      >
        Excluir o mapeamento <strong>{removendo?.nome}</strong>? Os prints dele e as ligações dele nos fluxos também
        saem.
      </DialogoConfirmacao>
    </Card>
  );
}
