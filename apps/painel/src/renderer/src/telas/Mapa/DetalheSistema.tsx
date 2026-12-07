import { useState } from 'react';
import { GitBranch, ScanSearch } from 'lucide-react';
import { toast } from 'sonner';
import type { FluxoManual, Mapeamento, Sistema } from '@iter/compartilhado';
import { Card } from '../../componentes/Card';
import { Botao } from '../../componentes/ui/Button';
import { DialogoConfirmacao } from '../../componentes/ui/Dialogo';
import { useGravacao } from '../../app/GravacaoContext';
import { usePonte } from '../../app/PonteContext';
import { useTeste } from '../../app/TesteContext';
import { useMapeamentos } from '../../app/useMapeamentos';
import { DialogoEditarMapeamento } from './DialogoEditarMapeamento';
import { DialogoMapear } from './DialogoMapear';
import { EditorFluxo } from './EditorFluxo';
import { ListaFluxos } from './ListaFluxos';
import { ListaMapeamentos } from './ListaMapeamentos';

const mensagemDe = (erro: unknown) => (erro instanceof Error ? erro.message : String(erro));

/** Tudo de um sistema no Mapa: mapeamentos (gravações), fluxos montados à mão e os botões para criar cada um. */
export function DetalheSistema({ sistema }: { sistema: Sistema }) {
  const { estado } = useGravacao();
  const { estado: estadoTeste, iniciar: iniciarTeste } = useTeste();
  const { status: statusPonte } = usePonte();
  const { mapeamentos, fluxos, carregando, erro, recarregar } = useMapeamentos(sistema.id);
  const [mapeando, setMapeando] = useState(false);
  const [editando, setEditando] = useState<Mapeamento | undefined>();
  const [testando, setTestando] = useState<Mapeamento | undefined>();
  // undefined = lista; objeto vazio = fluxo novo; com fluxo = editando.
  const [editor, setEditor] = useState<{ fluxo?: FluxoManual } | undefined>();

  const gravando = estado.etapa !== 'ocioso';
  // Gravação e teste usam o mouse: só um de cada vez. O cartão de resultado ou de erro do teste não ocupa o mouse.
  const testeRodando = estadoTeste.etapa === 'iniciando' || estadoTeste.etapa === 'testando';
  const ocupado = gravando || testeRodando;

  const impedimentoTeste = !sistema.temSenha
    ? 'Este sistema não tem senha guardada. Cadastre a senha na tela Sistemas.'
    : statusPonte === 'desconectada'
      ? 'A ponte com o Windows não está respondendo.'
      : undefined;

  function pedirTeste(m: Mapeamento) {
    if (impedimentoTeste) {
      toast.error(impedimentoTeste);
      return;
    }
    setTestando(m);
  }

  async function removerMapeamento(m: Mapeamento) {
    try {
      await window.iter.removerMapeamento(sistema.id, m.id);
      await recarregar();
      toast.success('Mapeamento excluído.');
    } catch (e) {
      toast.error(`Não consegui excluir: ${mensagemDe(e)}`);
    }
  }

  async function removerFluxo(f: FluxoManual) {
    try {
      await window.iter.removerFluxo(f.id);
      await recarregar();
      toast.success('Fluxo excluído.');
    } catch (e) {
      toast.error(`Não consegui excluir: ${mensagemDe(e)}`);
    }
  }

  async function salvarFluxo(f: FluxoManual) {
    await window.iter.salvarFluxo(f);
    await recarregar();
  }

  if (editor) {
    return (
      <EditorFluxo
        sistemaId={sistema.id}
        mapeamentos={mapeamentos}
        fluxo={editor.fluxo}
        aoSalvar={salvarFluxo}
        aoVoltar={() => setEditor(undefined)}
      />
    );
  }

  return (
    <>
      <Card className="gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold">{sistema.nome}</h2>
            <p className="text-xs text-texto-secundario">
              {mapeamentos.length} {mapeamentos.length === 1 ? 'mapeamento' : 'mapeamentos'} · {fluxos.length}{' '}
              {fluxos.length === 1 ? 'fluxo' : 'fluxos'}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Botao
              icone={<GitBranch size={14} aria-hidden />}
              isDisabled={mapeamentos.length < 2}
              onPress={() => setEditor({})}
            >
              Criar fluxo
            </Botao>
            <Botao
              variante="primario"
              icone={<ScanSearch size={14} aria-hidden />}
              isDisabled={ocupado}
              onPress={() => setMapeando(true)}
            >
              Mapear
            </Botao>
          </div>
        </div>
        {mapeamentos.length < 2 && (
          <p className="text-xs text-texto-sutil">
            Para criar um fluxo, grave pelo menos dois mapeamentos para ligar entre si.
          </p>
        )}
        {erro && (
          <p role="alert" className="text-xs text-falhou-texto">
            Não consegui ler os mapeamentos: {erro}
          </p>
        )}
      </Card>

      <ListaMapeamentos
        mapeamentos={mapeamentos}
        carregando={carregando}
        ocupado={ocupado}
        aoRemover={(m) => void removerMapeamento(m)}
        aoEditar={setEditando}
        aoTestar={pedirTeste}
      />
      <ListaFluxos
        fluxos={fluxos}
        aoAbrir={(fluxo) => setEditor({ fluxo })}
        aoRemover={(f) => void removerFluxo(f)}
      />

      <DialogoMapear sistema={sistema} aberto={mapeando} aoFechar={() => setMapeando(false)} />
      <DialogoEditarMapeamento
        mapeamento={editando}
        aoFechar={() => setEditando(undefined)}
        aoSalvar={async () => {
          await recarregar();
          toast.success('Mapeamento atualizado.');
        }}
      />
      <DialogoConfirmacao
        aberto={testando !== undefined}
        aoFechar={() => setTestando(undefined)}
        titulo="Testar o mapeamento"
        rotuloConfirmar="Testar"
        aoConfirmar={() => testando && void iniciarTeste(sistema.id, testando.id)}
      >
        O Iter vai abrir {sistema.nome}, entrar com o usuário de teste e <strong>refazer sozinho os cliques</strong> de{' '}
        <strong>{testando?.nome}</strong>, conferindo cada tela. Mouse e teclado ficam com o Iter até terminar, e o
        Windows não pode ficar bloqueado. Se a gravação passou por um Salvar ou Excluir, o teste também clica nele:
        use só o banco de homologação.
      </DialogoConfirmacao>
    </>
  );
}
