import type { FluxoManual, LigacaoFluxo, NoFluxo } from '@iter/compartilhado';
import type { Banco } from './banco.js';

interface LinhaFluxo {
  id: number;
  sistema_id: number;
  nome: string;
  criado_em: string;
  grafo: string;
}

/** Fluxos montados à mão, ligando mapeamentos já feitos. O desenho (nós e setas) fica em JSON. */
export class RepositorioFluxos {
  constructor(private readonly banco: Banco) {}

  listar(sistemaId: string): FluxoManual[] {
    const linhas = this.banco
      .prepare('SELECT * FROM fluxos WHERE sistema_id = ? ORDER BY id DESC')
      .all(Number(sistemaId)) as LinhaFluxo[];
    return linhas.map(paraFluxo);
  }

  /** Cria (id vazio) ou atualiza. */
  salvar(fluxo: FluxoManual): FluxoManual {
    if (!fluxo.nome.trim()) throw new Error('Dê um nome ao fluxo.');
    const idsNos = new Set(fluxo.nos.map((n) => n.mapeamentoId));
    if (fluxo.ligacoes.some((l) => !idsNos.has(l.de) || !idsNos.has(l.para) || l.de === l.para)) {
      throw new Error('Há uma ligação que não conecta dois mapeamentos do fluxo.');
    }

    const grafo = JSON.stringify({ nos: fluxo.nos, ligacoes: fluxo.ligacoes });
    let id = Number(fluxo.id);
    if (fluxo.id === '' || Number.isNaN(id)) {
      id = Number(
        this.banco
          .prepare('INSERT INTO fluxos (sistema_id, nome, grafo) VALUES (?, ?, ?)')
          .run(Number(fluxo.sistemaId), fluxo.nome.trim(), grafo).lastInsertRowid,
      );
    } else {
      const r = this.banco.prepare('UPDATE fluxos SET nome = ?, grafo = ? WHERE id = ?').run(fluxo.nome.trim(), grafo, id);
      if (r.changes === 0) throw new Error('Fluxo não encontrado.');
    }
    const linha = this.banco.prepare('SELECT * FROM fluxos WHERE id = ?').get(id) as LinhaFluxo;
    return paraFluxo(linha);
  }

  /** Tira um mapeamento (e as setas dele) de todos os fluxos do sistema, quando o mapeamento é apagado. */
  tirarMapeamento(sistemaId: string, mapeamentoId: string): void {
    for (const f of this.listar(sistemaId)) {
      if (!f.nos.some((n) => n.mapeamentoId === mapeamentoId)) continue;
      this.salvar({
        ...f,
        nos: f.nos.filter((n) => n.mapeamentoId !== mapeamentoId),
        ligacoes: f.ligacoes.filter((l) => l.de !== mapeamentoId && l.para !== mapeamentoId),
      });
    }
  }

  remover(id: string): void {
    this.banco.prepare('DELETE FROM fluxos WHERE id = ?').run(Number(id));
  }
}

function paraFluxo(l: LinhaFluxo): FluxoManual {
  const grafo = JSON.parse(l.grafo) as { nos: NoFluxo[]; ligacoes: LigacaoFluxo[] };
  return {
    id: String(l.id),
    sistemaId: String(l.sistema_id),
    nome: l.nome,
    criadoEm: l.criado_em,
    nos: grafo.nos,
    ligacoes: grafo.ligacoes,
  };
}
