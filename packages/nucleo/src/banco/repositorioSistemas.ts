import type { Executavel, Sistema } from '@iter/compartilhado';
import type { Cofre } from '../cofre.js';
import type { Banco } from './banco.js';

interface LinhaSistema {
  id: number;
  nome: string;
  ambiente: 'homologacao';
  pasta_codigo: string;
  pasta_saida: string;
  usuario_login: string;
  telas: number;
  tem_senha: number;
}

interface LinhaExecutavel {
  sistema_id: number;
  caminho: string;
  principal: number;
}

export interface CredenciaisSistema {
  usuario: string;
  senha: string;
}

/**
 * Sistemas cadastrados. O painel só recebe o usuário: a senha fica cifrada no banco
 * e só sai daqui por `obterCredenciais`, para o núcleo fazer o login (nunca para a IA).
 */
export class RepositorioSistemas {
  constructor(
    private readonly banco: Banco,
    private readonly cofre: Cofre,
  ) {}

  listar(): Sistema[] {
    const linhas = this.banco
      .prepare(
        `SELECT s.id, s.nome, s.ambiente, s.pasta_codigo, s.pasta_saida, s.usuario_login,
                (SELECT COUNT(*) FROM telas t WHERE t.sistema_id = s.id) AS telas,
                s.senha_cifrada IS NOT NULL AS tem_senha
           FROM sistemas s ORDER BY s.id`,
      )
      .all() as LinhaSistema[];
    const executaveis = this.banco
      .prepare('SELECT sistema_id, caminho, principal FROM executaveis ORDER BY sistema_id, ordem')
      .all() as LinhaExecutavel[];

    return linhas.map((l) => ({
      id: String(l.id),
      nome: l.nome,
      ambiente: l.ambiente,
      executaveis: executaveis
        .filter((e) => e.sistema_id === l.id)
        .map((e): Executavel => ({ caminho: e.caminho, principal: e.principal === 1 })),
      pastaCodigoFonte: l.pasta_codigo,
      pastaSaida: l.pasta_saida,
      usuarioTeste: l.usuario_login,
      temSenha: l.tem_senha === 1,
      statusMapeamento: l.telas > 0 ? 'mapeado' : 'nao_mapeado',
    }));
  }

  /**
   * Cria (id vazio) ou atualiza o sistema e a lista de executáveis, numa transação.
   * `senha` só é gravada quando vem preenchida; sem ela, a senha atual é mantida.
   */
  salvar(sistema: Sistema, senha?: string): Sistema {
    if (!sistema.nome.trim()) throw new Error('Informe o nome do sistema.');
    if (sistema.executaveis.length === 0) throw new Error('Adicione pelo menos um executável.');
    if (sistema.executaveis.filter((e) => e.principal).length !== 1) {
      throw new Error('Marque qual executável é o principal.');
    }
    if (senha && !this.cofre.disponivel()) {
      throw new Error('O cofre de credenciais do Windows não está disponível para guardar a senha.');
    }

    const gravar = this.banco.transaction((): number => {
      let id = Number(sistema.id);
      if (sistema.id === '' || Number.isNaN(id)) {
        id = Number(
          this.banco
            .prepare(
              `INSERT INTO sistemas (nome, pasta_codigo, pasta_saida, usuario_login)
               VALUES (?, ?, ?, ?)`,
            )
            .run(sistema.nome.trim(), sistema.pastaCodigoFonte, sistema.pastaSaida, sistema.usuarioTeste).lastInsertRowid,
        );
      } else {
        const r = this.banco
          .prepare(
            `UPDATE sistemas SET nome = ?, pasta_codigo = ?, pasta_saida = ?, usuario_login = ? WHERE id = ?`,
          )
          .run(sistema.nome.trim(), sistema.pastaCodigoFonte, sistema.pastaSaida, sistema.usuarioTeste, id);
        if (r.changes === 0) throw new Error('Sistema não encontrado.');
      }

      if (senha) {
        this.banco.prepare('UPDATE sistemas SET senha_cifrada = ? WHERE id = ?').run(this.cofre.cifrar(senha), id);
      }

      // Troca a lista inteira: o índice único do principal exige apagar antes de inserir.
      this.banco.prepare('DELETE FROM executaveis WHERE sistema_id = ?').run(id);
      const inserir = this.banco.prepare(
        'INSERT INTO executaveis (sistema_id, caminho, principal, ordem) VALUES (?, ?, ?, ?)',
      );
      sistema.executaveis.forEach((e, ordem) => inserir.run(id, e.caminho.trim(), e.principal ? 1 : 0, ordem));
      return id;
    });

    const id = gravar();
    return this.listar().find((s) => s.id === String(id))!;
  }

  /** Só para o núcleo fazer o login. Devolve null se ainda não há senha guardada. */
  obterCredenciais(id: string): CredenciaisSistema | null {
    const linha = this.banco
      .prepare('SELECT usuario_login, senha_cifrada FROM sistemas WHERE id = ?')
      .get(Number(id)) as { usuario_login: string; senha_cifrada: Buffer | null } | undefined;
    if (!linha?.senha_cifrada) return null;
    return { usuario: linha.usuario_login, senha: this.cofre.decifrar(linha.senha_cifrada) };
  }

  temSenha(id: string): boolean {
    const linha = this.banco.prepare('SELECT senha_cifrada IS NOT NULL AS tem FROM sistemas WHERE id = ?').get(Number(id)) as
      | { tem: number }
      | undefined;
    return linha?.tem === 1;
  }
}
