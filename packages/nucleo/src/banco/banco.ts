import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { migracoes } from './migracoes.js';

export type Banco = Database.Database;

/** Abre o SQLite e aplica as migrações pendentes. */
export function abrirBanco(caminho: string): Banco {
  mkdirSync(dirname(caminho), { recursive: true });
  const banco = new Database(caminho);
  banco.pragma('journal_mode = WAL');
  banco.pragma('foreign_keys = ON');
  migrar(banco);
  return banco;
}

function migrar(banco: Banco): void {
  const versaoAtual = banco.pragma('user_version', { simple: true }) as number;
  const pendentes = migracoes.slice(versaoAtual);

  for (const [indice, sql] of pendentes.entries()) {
    banco.transaction(() => {
      banco.exec(sql);
      banco.pragma(`user_version = ${versaoAtual + indice + 1}`);
    })();
  }
}
