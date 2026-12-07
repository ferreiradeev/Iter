import { useEffect, useState } from 'react';
import { Modal } from '@heroui/react';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import type { Mapeamento } from '@iter/compartilhado';
import { Botao } from '../../componentes/ui/Button';
import { CampoTexto } from '../../componentes/ui/campos';
import { TextoMono } from '../../componentes/TextoMono';
import { PrintMapeamento } from './PrintMapeamento';

interface Props {
  mapeamento: Mapeamento | undefined;
  aoFechar: () => void;
  /** Chamado depois de salvar, para a lista recarregar. */
  aoSalvar: () => Promise<void> | void;
}

interface Linha {
  ordemOriginal: number;
  instanteMs: number;
  form: string;
  titulo: string;
  acao: string;
  observacao: string;
}

const mensagemDe = (erro: unknown) => {
  const texto = erro instanceof Error ? erro.message : String(erro);
  return texto.replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
};

/** Edição de um mapeamento: nome, texto de cada tela, ordem e quais telas ficam. O print e a árvore não mudam. */
export function DialogoEditarMapeamento({ mapeamento, aoFechar, aoSalvar }: Props) {
  const [nome, setNome] = useState('');
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | undefined>();

  useEffect(() => {
    if (!mapeamento) return;
    setNome(mapeamento.nome);
    setLinhas(
      mapeamento.telas.map((t) => ({
        ordemOriginal: t.ordem,
        instanteMs: t.instanteMs,
        form: t.form,
        titulo: t.titulo,
        acao: t.acao,
        observacao: t.observacao ?? '',
      })),
    );
    setErro(undefined);
    setSalvando(false);
  }, [mapeamento]);

  const mudar = (indice: number, campo: 'titulo' | 'acao' | 'observacao', valor: string) =>
    setLinhas((atuais) => atuais.map((l, i) => (i === indice ? { ...l, [campo]: valor } : l)));

  const mover = (indice: number, passo: -1 | 1) =>
    setLinhas((atuais) => {
      const destino = indice + passo;
      if (destino < 0 || destino >= atuais.length) return atuais;
      const novas = [...atuais];
      [novas[indice], novas[destino]] = [novas[destino]!, novas[indice]!];
      return novas;
    });

  const remover = (indice: number) => setLinhas((atuais) => atuais.filter((_, i) => i !== indice));

  const removidas = (mapeamento?.telas.length ?? 0) - linhas.length;
  const impedimento = !nome.trim()
    ? 'Dê um nome ao mapeamento.'
    : linhas.length === 0
      ? 'O mapeamento precisa ficar com pelo menos uma tela.'
      : undefined;

  async function salvar() {
    if (!mapeamento || impedimento) return;
    setSalvando(true);
    setErro(undefined);
    try {
      await window.iter.atualizarMapeamento(mapeamento.id, {
        nome,
        telas: linhas.map(({ ordemOriginal, titulo, acao, observacao }) => ({
          ordemOriginal,
          titulo,
          acao,
          observacao,
        })),
      });
      await aoSalvar();
      aoFechar();
    } catch (e) {
      setErro(mensagemDe(e));
      setSalvando(false);
    }
  }

  return (
    <Modal.Backdrop isOpen={mapeamento !== undefined} onOpenChange={(abrir) => !abrir && aoFechar()}>
      <Modal.Container scroll="inside">
        <Modal.Dialog
          aria-label="Editar mapeamento"
          className="w-full max-w-3xl rounded-xl border border-borda bg-superficie p-5 shadow-none"
        >
          <Modal.Heading className="text-[15px] font-semibold text-texto">Editar mapeamento</Modal.Heading>
          <Modal.Body className="mt-3 flex flex-col gap-4">
            <CampoTexto rotulo="Nome do mapeamento" value={nome} onChange={(e) => setNome(e.target.value)} />

            <div className="rounded-lg bg-superficie-sutil p-3 text-xs text-texto-secundario">
              Você muda só o texto, a ordem e quais telas ficam. O print e os controles continuam como foram
              gravados. Ao remover uma tela, os cliques dela passam para a próxima, para o teste continuar chegando
              lá. Ao salvar, o último teste é apagado, porque já não vale.
            </div>

            <ol className="flex flex-col gap-3">
              {linhas.map((l, indice) => (
                <li key={l.ordemOriginal} className="flex gap-3 rounded-[10px] border border-borda p-3">
                  <div className="flex shrink-0 flex-col items-center gap-2">
                    <span className="font-mono text-[11px] text-texto-sutil">{indice + 1}</span>
                    {mapeamento && (
                      <PrintMapeamento
                        mapeamentoId={mapeamento.id}
                        ordem={l.ordemOriginal}
                        marca={l.instanteMs}
                        descricao={`Print da tela ${l.titulo || l.form}`}
                        className="h-[54px] w-[88px]"
                      />
                    )}
                    <TextoMono>{l.form}</TextoMono>
                  </div>

                  <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                    <CampoTexto
                      rotulo="Título"
                      value={l.titulo}
                      onChange={(e) => mudar(indice, 'titulo', e.target.value)}
                    />
                    <CampoTexto
                      rotulo="O que foi feito para chegar aqui"
                      value={l.acao}
                      onChange={(e) => mudar(indice, 'acao', e.target.value)}
                    />
                    <CampoTexto
                      className="sm:col-span-2"
                      rotulo="Observação"
                      placeholder="Ex.: só aparece para usuário administrador"
                      value={l.observacao}
                      onChange={(e) => mudar(indice, 'observacao', e.target.value)}
                    />
                  </div>

                  <div className="flex shrink-0 flex-col gap-1">
                    <Botao
                      tamanho="tabela"
                      aria-label={`Subir a tela ${indice + 1}`}
                      icone={<ArrowUp size={14} aria-hidden />}
                      isDisabled={indice === 0}
                      onPress={() => mover(indice, -1)}
                    />
                    <Botao
                      tamanho="tabela"
                      aria-label={`Descer a tela ${indice + 1}`}
                      icone={<ArrowDown size={14} aria-hidden />}
                      isDisabled={indice === linhas.length - 1}
                      onPress={() => mover(indice, 1)}
                    />
                    <Botao
                      tamanho="tabela"
                      aria-label={`Remover a tela ${indice + 1}`}
                      icone={<X size={14} aria-hidden />}
                      onPress={() => remover(indice)}
                    />
                  </div>
                </li>
              ))}
            </ol>

            {removidas > 0 && (
              <p className="text-xs text-texto-secundario">
                {removidas} {removidas === 1 ? 'tela será removida' : 'telas serão removidas'} ao salvar (o print
                {removidas === 1 ? '' : 's'} também).
              </p>
            )}
            {(erro ?? impedimento) && (
              <p role="alert" className="text-xs text-falhou-texto">
                {erro ?? impedimento}
              </p>
            )}
          </Modal.Body>
          <Modal.Footer className="mt-5 flex justify-end gap-3">
            <Botao onPress={aoFechar}>Cancelar</Botao>
            <Botao variante="primario" isDisabled={Boolean(impedimento) || salvando} onPress={() => void salvar()}>
              Salvar alterações
            </Botao>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
