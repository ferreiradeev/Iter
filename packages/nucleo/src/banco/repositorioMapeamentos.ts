import type {
  CliqueGravado,
  EdicaoMapeamento,
  Mapeamento,
  ResultadoTeste,
  TelaMapeada,
} from '@iter/compartilhado';
import type { Banco } from './banco.js';

interface LinhaMapeamento {
  id: number;
  sistema_id: number;
  nome: string;
  pasta: string;
  criado_em: string;
  duracao_ms: number;
  ultimo_teste: string | null;
}

interface LinhaTela {
  mapeamento_id: number;
  ordem: number;
  form: string;
  titulo: string;
  acao: string;
  controle: string | null;
  instante_ms: number;
  total_controles: number;
  cliques: string | null;
  observacao: string;
  arquivo: string | null;
}

interface LinhaTelaCompleta extends LinhaTela {
  arvore: string;
}

export interface NovaTela extends TelaMapeada {
  /** Árvore de controles da UI Automation, como veio da ponte. */
  arvore: unknown;
}

export interface NovoMapeamento {
  sistemaId: string;
  nome: string;
  /** Pasta (dentro de `mapeamentos/`) onde os prints já foram gravados. */
  pasta: string;
  duracaoMs: number;
  telas: NovaTela[];
}

export interface ResultadoAtualizacao {
  mapeamento: Mapeamento;
  /** Prints que deixaram de ser usados (telas removidas), relativos à pasta de dados. */
  arquivosRemovidos: string[];
}

const CAMPOS_TELA =
  't.mapeamento_id, t.ordem, t.form, t.titulo, t.acao, t.controle, t.instante_ms, t.total_controles, t.cliques, t.observacao, t.arquivo';

/** Gravações supervisionadas de cada sistema. Os prints ficam em arquivos; aqui só o resto. */
export class RepositorioMapeamentos {
  constructor(private readonly banco: Banco) {}

  listar(sistemaId: string): Mapeamento[] {
    const linhas = this.banco
      .prepare('SELECT * FROM mapeamentos WHERE sistema_id = ? ORDER BY id DESC')
      .all(Number(sistemaId)) as LinhaMapeamento[];
    if (linhas.length === 0) return [];

    const telas = this.banco
      .prepare(
        `SELECT ${CAMPOS_TELA}
           FROM mapeamento_telas t JOIN mapeamentos m ON m.id = t.mapeamento_id
          WHERE m.sistema_id = ? ORDER BY t.mapeamento_id, t.ordem`,
      )
      .all(Number(sistemaId)) as LinhaTela[];

    return linhas.map((l) => montar(l, telas.filter((t) => t.mapeamento_id === l.id)));
  }

  obter(id: string): Mapeamento | undefined {
    const linha = this.banco.prepare('SELECT * FROM mapeamentos WHERE id = ?').get(Number(id)) as
      | LinhaMapeamento
      | undefined;
    if (!linha) return undefined;
    const telas = this.banco
      .prepare(`SELECT ${CAMPOS_TELA} FROM mapeamento_telas t WHERE t.mapeamento_id = ? ORDER BY t.ordem`)
      .all(linha.id) as LinhaTela[];
    return montar(linha, telas);
  }

  salvar(novo: NovoMapeamento): Mapeamento {
    const gravar = this.banco.transaction((): number => {
      const id = Number(
        this.banco
          .prepare('INSERT INTO mapeamentos (sistema_id, nome, pasta, duracao_ms) VALUES (?, ?, ?, ?)')
          .run(Number(novo.sistemaId), novo.nome.trim(), novo.pasta, novo.duracaoMs).lastInsertRowid,
      );
      const inserir = this.banco.prepare(
        `INSERT INTO mapeamento_telas
           (mapeamento_id, ordem, form, titulo, acao, controle, instante_ms, total_controles, arvore, cliques, observacao, arquivo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?)`,
      );
      for (const t of novo.telas) {
        inserir.run(
          id,
          t.ordem,
          t.form,
          t.titulo,
          t.acao,
          t.controle ?? null,
          t.instanteMs,
          t.totalControles,
          JSON.stringify(t.arvore),
          JSON.stringify(t.cliques ?? []),
          `${t.ordem}.png`,
        );
      }
      return id;
    });
    return this.obter(String(gravar()))!;
  }

  /**
   * Muda o nome, o texto das telas, a ordem e quais telas ficam. O que é gravado do sistema (form, árvore, print)
   * não muda. Os cliques de uma tela removida passam para a próxima tela que fica, para o teste continuar
   * chegando nela. Zera o último teste, que já não vale para o mapeamento editado.
   */
  atualizar(id: string, edicao: EdicaoMapeamento): ResultadoAtualizacao {
    const nome = edicao.nome.trim();
    if (!nome) throw new Error('Dê um nome ao mapeamento.');
    if (edicao.telas.length === 0) throw new Error('O mapeamento precisa ficar com pelo menos uma tela.');

    const linha = this.banco.prepare('SELECT * FROM mapeamentos WHERE id = ?').get(Number(id)) as
      | LinhaMapeamento
      | undefined;
    if (!linha) throw new Error('Mapeamento não encontrado.');

    const originais = this.banco
      .prepare('SELECT * FROM mapeamento_telas WHERE mapeamento_id = ? ORDER BY ordem')
      .all(linha.id) as LinhaTelaCompleta[];
    const porOrdem = new Map(originais.map((t) => [t.ordem, t]));

    const mantidas = new Set<number>();
    for (const t of edicao.telas) {
      if (!porOrdem.has(t.ordemOriginal)) throw new Error(`A tela ${t.ordemOriginal} não existe neste mapeamento.`);
      if (mantidas.has(t.ordemOriginal)) throw new Error(`A tela ${t.ordemOriginal} aparece duas vezes.`);
      mantidas.add(t.ordemOriginal);
    }

    // Cliques das telas removidas vão para a próxima tela mantida (na ordem em que foram gravadas).
    const cliquesFinais = new Map<number, CliqueGravado[]>();
    let carregados: CliqueGravado[] = [];
    for (const t of originais) {
      const cliques = lerCliques(t) ?? [];
      if (mantidas.has(t.ordem)) {
        cliquesFinais.set(t.ordem, [...carregados, ...cliques]);
        carregados = [];
      } else {
        carregados = [...carregados, ...cliques];
      }
    }

    const arquivosRemovidos = originais
      .filter((t) => !mantidas.has(t.ordem) && t.arquivo)
      .map((t) => `mapeamentos/${linha.pasta}/${t.arquivo}`);

    this.banco.transaction(() => {
      this.banco.prepare('DELETE FROM mapeamento_telas WHERE mapeamento_id = ?').run(linha.id);
      const inserir = this.banco.prepare(
        `INSERT INTO mapeamento_telas
           (mapeamento_id, ordem, form, titulo, acao, controle, instante_ms, total_controles, arvore, cliques, observacao, arquivo)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      );
      edicao.telas.forEach((e, indice) => {
        const o = porOrdem.get(e.ordemOriginal)!;
        inserir.run(
          linha.id,
          indice + 1,
          o.form,
          e.titulo.trim() || o.titulo,
          e.acao.trim() || o.acao,
          o.controle,
          o.instante_ms,
          o.total_controles,
          o.arvore,
          JSON.stringify(cliquesFinais.get(o.ordem) ?? []),
          e.observacao.trim(),
          o.arquivo,
        );
      });
      this.banco.prepare('UPDATE mapeamentos SET nome = ?, ultimo_teste = NULL WHERE id = ?').run(nome, linha.id);
    })();

    return { mapeamento: this.obter(id)!, arquivosRemovidos };
  }

  salvarTeste(id: string, resultado: ResultadoTeste): void {
    this.banco
      .prepare('UPDATE mapeamentos SET ultimo_teste = ? WHERE id = ?')
      .run(JSON.stringify(resultado), Number(id));
  }

  /** Pasta dos prints do mapeamento (relativa a `mapeamentos/`), para apagar os arquivos junto. */
  remover(id: string): string | null {
    const linha = this.banco.prepare('SELECT pasta FROM mapeamentos WHERE id = ?').get(Number(id)) as
      | { pasta: string }
      | undefined;
    if (!linha) return null;
    this.banco.prepare('DELETE FROM mapeamentos WHERE id = ?').run(Number(id));
    return linha.pasta;
  }

  /** Caminho do print, relativo à pasta de dados. */
  caminhoDoPrint(id: string, ordem: number): string | null {
    const linha = this.banco
      .prepare(
        `SELECT m.pasta, t.arquivo FROM mapeamentos m
           JOIN mapeamento_telas t ON t.mapeamento_id = m.id AND t.ordem = ?
          WHERE m.id = ?`,
      )
      .get(ordem, Number(id)) as { pasta: string; arquivo: string | null } | undefined;
    return linha ? `mapeamentos/${linha.pasta}/${linha.arquivo ?? `${ordem}.png`}` : null;
  }
}

function lerCliques(t: { cliques: string | null }): CliqueGravado[] | undefined {
  if (!t.cliques) return undefined;
  try {
    return JSON.parse(t.cliques) as CliqueGravado[];
  } catch {
    return undefined;
  }
}

function lerTeste(texto: string | null): ResultadoTeste | undefined {
  if (!texto) return undefined;
  try {
    return JSON.parse(texto) as ResultadoTeste;
  } catch {
    return undefined;
  }
}

function montar(l: LinhaMapeamento, telas: LinhaTela[]): Mapeamento {
  const ultimoTeste = lerTeste(l.ultimo_teste);
  return {
    id: String(l.id),
    sistemaId: String(l.sistema_id),
    nome: l.nome,
    criadoEm: l.criado_em,
    duracaoMs: l.duracao_ms,
    telas: telas.map((t) => {
      const cliques = lerCliques(t);
      return {
        ordem: t.ordem,
        form: t.form,
        titulo: t.titulo,
        acao: t.acao,
        ...(t.controle && { controle: t.controle }),
        ...(cliques && { cliques }),
        ...(t.observacao && { observacao: t.observacao }),
        instanteMs: t.instante_ms,
        totalControles: t.total_controles,
      };
    }),
    ...(ultimoTeste && { ultimoTeste }),
  };
}
