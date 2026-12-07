import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import type { Execucao, FormMapeado, NavegacaoForm, Sistema, Trilha } from '@iter/compartilhado';

interface EstadoApp {
  /** Verdadeiro até os sistemas chegarem do banco (telas mostram skeletons). */
  carregando: boolean;
  sistemas: Sistema[];
  sistemaAtivo: Sistema | undefined;
  definirSistemaAtivo(id: string): void;
  /** Grava no banco (id vazio cria). `senha` só vai quando o usuário digitou uma nova. */
  salvarSistema(sistema: Sistema, senha?: string): Promise<Sistema>;

  // Ainda não vêm do banco: ficam vazios até o agente, o mapeamento e a gravação serem ligados.
  /** Mais recente primeiro. */
  execucoes: Execucao[];
  execucaoEmAndamento: Execucao | undefined;
  /** Execução mostrada na tela Executar (a escolhida, senão a em andamento, senão a mais recente). */
  execucaoEmFoco: Execucao | undefined;
  focar(id: number | undefined): void;
  trilhas: Trilha[];
  /** Mapa de telas do sistema. */
  forms: FormMapeado[];
  navegacoes: NavegacaoForm[];
}

const Contexto = createContext<EstadoApp | null>(null);

export function useEstadoApp(): EstadoApp {
  const valor = useContext(Contexto);
  if (!valor) throw new Error('useEstadoApp fora do EstadoAppProvider');
  return valor;
}

const SEM_EXECUCOES: Execucao[] = [];
const SEM_TRILHAS: Trilha[] = [];
const SEM_FORMS: FormMapeado[] = [];
const SEM_NAVEGACOES: NavegacaoForm[] = [];

export function EstadoAppProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [sistemas, setSistemas] = useState<Sistema[]>([]);
  const [sistemaAtivoId, setSistemaAtivoId] = useState('');
  const [focoId, setFocoId] = useState<number | undefined>();

  // Os sistemas vêm do banco (SQLite, no processo principal do Electron).
  useEffect(() => {
    let ativo = true;
    window.iter
      .listarSistemas()
      .then((lista) => {
        if (ativo) setSistemas(lista);
      })
      .catch((erro: unknown) =>
        toast.error(`Não consegui ler os sistemas do banco: ${erro instanceof Error ? erro.message : erro}`),
      )
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const valor = useMemo<EstadoApp>(() => {
    const execucaoEmAndamento = SEM_EXECUCOES.find((e) => e.status === 'executando');
    return {
      carregando,
      sistemas,
      sistemaAtivo: sistemas.find((s) => s.id === sistemaAtivoId) ?? sistemas[0],
      definirSistemaAtivo: setSistemaAtivoId,
      salvarSistema: async (sistema, senha) => {
        const salvo = await window.iter.salvarSistema(sistema, senha);
        setSistemas((atuais) =>
          atuais.some((s) => s.id === salvo.id)
            ? atuais.map((s) => (s.id === salvo.id ? salvo : s))
            : [...atuais, salvo],
        );
        return salvo;
      },

      execucoes: SEM_EXECUCOES,
      execucaoEmAndamento,
      execucaoEmFoco: SEM_EXECUCOES.find((e) => e.id === focoId) ?? execucaoEmAndamento ?? SEM_EXECUCOES[0],
      focar: setFocoId,
      trilhas: SEM_TRILHAS,
      forms: SEM_FORMS,
      navegacoes: SEM_NAVEGACOES,
    };
  }, [carregando, sistemas, sistemaAtivoId, focoId]);

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
