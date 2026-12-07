import { useEffect, useState } from 'react';
import { Skeleton } from '@heroui/react';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import type { Sistema } from '@iter/compartilhado';
import { CabecalhoPagina } from '../../componentes/CabecalhoPagina';
import { Botao } from '../../componentes/ui/Button';
import { useEstadoApp } from '../../app/EstadoApp';
import { usePonte } from '../../app/PonteContext';
import { CardSistema } from './CardSistema';
import { FormDadosSistema, type ErrosSistema } from './FormDadosSistema';
import { FormCredenciais, SENHA_MASCARADA } from './FormCredenciais';
import { CardMapeamento } from './CardMapeamento';

const NOVO = 'novo';

const novoRascunho = (): Sistema => ({
  id: '',
  nome: '',
  ambiente: 'homologacao',
  executaveis: [],
  pastaCodigoFonte: '',
  pastaSaida: '',
  usuarioTeste: '',
  statusMapeamento: 'nao_mapeado',
});

async function validar(s: Sistema): Promise<ErrosSistema> {
  const erros: ErrosSistema = {};
  if (!s.nome.trim()) erros.nome = 'Informe o nome do sistema.';

  if (s.executaveis.length === 0) {
    erros.executaveis = 'Adicione pelo menos um executável.';
  } else {
    const porLinha: Record<number, string> = {};
    const vistos = new Set<string>();
    await Promise.all(
      s.executaveis.map(async (e, i) => {
        const caminho = e.caminho.trim();
        if (!caminho) {
          porLinha[i] = 'Informe o caminho do executável.';
          return;
        }
        const chave = caminho.toLowerCase();
        const info = await window.iter.inspecionarCaminho(caminho);
        if (!info.existe || info.ehPasta || !chave.endsWith('.exe')) porLinha[i] = 'Executável não encontrado nesse caminho.';
      }),
    );
    // Repetido: a segunda ocorrência em diante recebe o erro.
    s.executaveis.forEach((e, i) => {
      const chave = e.caminho.trim().toLowerCase();
      if (!chave) return;
      if (vistos.has(chave)) porLinha[i] = 'Este executável já está na lista.';
      vistos.add(chave);
    });
    if (Object.keys(porLinha).length > 0) erros.executaveisPorLinha = porLinha;
    if (s.executaveis.filter((e) => e.principal).length !== 1) erros.executaveis = 'Marque qual executável é o principal.';
  }

  if (!s.pastaCodigoFonte.trim()) {
    erros.pastaCodigoFonte = 'Informe a pasta do código-fonte.';
  } else {
    const pasta = await window.iter.inspecionarCaminho(s.pastaCodigoFonte.trim());
    if (!pasta.existe || !pasta.ehPasta) erros.pastaCodigoFonte = 'Pasta não encontrada.';
    else if (!pasta.temCs) erros.pastaCodigoFonte = 'A pasta não tem arquivos .cs.';
  }
  return erros;
}

export function SistemasTela() {
  const { carregando, sistemas, sistemaAtivo, definirSistemaAtivo, salvarSistema } = useEstadoApp();
  const { status: statusPonte } = usePonte();

  const [selecionadoId, setSelecionadoId] = useState(sistemaAtivo?.id ?? NOVO);
  const existente = sistemas.find((s) => s.id === selecionadoId);
  const [rascunho, setRascunho] = useState<Sistema>(existente ?? novoRascunho());
  const [senha, setSenha] = useState(existente?.temSenha ? SENHA_MASCARADA : '');
  const [erros, setErros] = useState<ErrosSistema>({});
  const [salvando, setSalvando] = useState(false);

  // Trocar de sistema (ou começar um novo) recarrega o formulário.
  useEffect(() => {
    const atual = sistemas.find((s) => s.id === selecionadoId);
    setRascunho(atual ?? novoRascunho());
    setSenha(atual?.temSenha ? SENHA_MASCARADA : '');
    setErros({});
    // Só recarrega quando a seleção muda, não a cada edição do rascunho.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selecionadoId]);

  async function salvar() {
    setSalvando(true);
    const encontrados = await validar(rascunho);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) {
      setSalvando(false);
      toast.error('Corrija os campos destacados para salvar.');
      return;
    }
    try {
      // A senha só é regravada se o usuário digitou uma nova.
      const novaSenha = senha && senha !== SENHA_MASCARADA ? senha : undefined;
      const salvo = await salvarSistema(rascunho, novaSenha);
      if (!rascunho.id) definirSistemaAtivo(salvo.id);
      setSelecionadoId(salvo.id);
      setRascunho(salvo);
      setSenha(salvo.temSenha ? SENHA_MASCARADA : '');
      toast.success('Sistema salvo.');
    } catch (erro) {
      toast.error(`Não consegui salvar: ${erro instanceof Error ? erro.message : erro}`);
    } finally {
      setSalvando(false);
    }
  }

  const lista = existente || selecionadoId !== NOVO ? sistemas : [...sistemas, rascunho];

  return (
    <>
      <CabecalhoPagina sobretitulo="Configuração" titulo="Sistemas">
        <Botao variante="primario" icone={<Plus size={14} aria-hidden />} onPress={() => setSelecionadoId(NOVO)}>
          Cadastrar sistema
        </Botao>
      </CabecalhoPagina>

      <div className="flex flex-wrap items-start gap-4">
        <section aria-labelledby="titulo-cadastrados" className="flex flex-[1_1_280px] flex-col gap-3">
          <h2
            id="titulo-cadastrados"
            className="text-xs font-semibold uppercase tracking-[0.04em] text-texto-secundario"
          >
            Cadastrados
          </h2>
          {carregando ? (
            <Skeleton className="h-[104px] rounded-xl bg-fila-fundo" />
          ) : (
            lista.map((s) => (
              <CardSistema
                key={s.id || NOVO}
                sistema={s.id ? s : rascunho}
                selecionado={(s.id || NOVO) === selecionadoId}
                aoSelecionar={() => setSelecionadoId(s.id || NOVO)}
              />
            ))
          )}
          <p className="rounded-xl border border-dashed border-borda-input p-3.5 text-xs text-texto-sutil">
            No MVP, um sistema por vez. Outros sistemas entram aqui depois.
          </p>
        </section>

        <div className="flex flex-[3_1_520px] flex-col gap-4">
          {carregando ? (
            <>
              <Skeleton className="h-[360px] rounded-xl bg-fila-fundo" />
              <Skeleton className="h-[220px] rounded-xl bg-fila-fundo" />
            </>
          ) : (
            <>
              <FormDadosSistema
                valor={rascunho}
                erros={erros}
                aoMudar={(parcial) => setRascunho((r) => ({ ...r, ...parcial }))}
              />
              <FormCredenciais
                usuario={rascunho.usuarioTeste}
                senha={senha}
                aoMudarUsuario={(usuarioTeste) => setRascunho((r) => ({ ...r, usuarioTeste }))}
                aoMudarSenha={setSenha}
                aoTestarLogin={() =>
                  toast.info('O teste de login depende da ação fazerLogin da ponte, que ainda não foi implementada.')
                }
                aoSalvar={() => void salvar()}
                testarLoginDesabilitado={statusPonte === 'desconectada' || !existente}
                salvando={salvando}
              />
              <CardMapeamento sistema={existente ?? rascunho} salvo={Boolean(existente)} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
