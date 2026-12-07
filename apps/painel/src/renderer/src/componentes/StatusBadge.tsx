import type { StatusExecucao, StatusMapeamento } from '@iter/compartilhado';

export type StatusBadgeValor = StatusExecucao | StatusMapeamento;

type Grupo = 'passou' | 'falhou' | 'executando' | 'fila';

const config: Record<StatusBadgeValor, { rotulo: string; grupo: Grupo }> = {
  passou: { rotulo: 'Passou', grupo: 'passou' },
  falhou: { rotulo: 'Falhou', grupo: 'falhou' },
  executando: { rotulo: 'Executando', grupo: 'executando' },
  na_fila: { rotulo: 'Na fila', grupo: 'fila' },
  cancelada: { rotulo: 'Cancelada', grupo: 'fila' },
  mapeado: { rotulo: 'Mapeado', grupo: 'passou' },
  nao_mapeado: { rotulo: 'Não mapeado', grupo: 'fila' },
  mapeando: { rotulo: 'Mapeando', grupo: 'executando' },
  erro: { rotulo: 'Erro no mapeamento', grupo: 'falhou' },
};

const cores: Record<Grupo, string> = {
  passou: 'bg-passou-fundo text-passou-texto',
  falhou: 'bg-falhou-fundo text-falhou-texto',
  executando: 'bg-executando-fundo text-executando-texto',
  fila: 'bg-fila-fundo text-fila-texto',
};

interface Props {
  status: StatusBadgeValor;
  /** "Executando · passo 6 de 7" */
  complemento?: string;
  /** Versão maior (padding 4px 10px). */
  grande?: boolean;
  /** Substitui o rótulo padrão (ex.: "Passo 6" no painel de falha). */
  rotulo?: string;
}

/** Pill com texto sempre visível: status nunca só por cor. */
export function StatusBadge({ status, complemento, grande, rotulo }: Props) {
  const { rotulo: padrao, grupo } = config[status];
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full text-[11px] font-semibold ${
        grande ? 'px-2.5 py-1' : 'px-2 py-[3px]'
      } ${cores[grupo]}`}
    >
      {rotulo ?? padrao}
      {complemento ? ` · ${complemento}` : ''}
    </span>
  );
}
