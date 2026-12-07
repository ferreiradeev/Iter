import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const IGNORADAS = new Set(['bin', 'obj', 'node_modules', '.git', '.vs']);

/** Há algum .cs na pasta? Para no primeiro que achar e ignora pastas de build. */
async function temArquivoCs(pasta: string, profundidade = 0): Promise<boolean> {
  if (profundidade > 8) return false;
  let entradas;
  try {
    entradas = await readdir(pasta, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entrada of entradas) {
    if (entrada.isFile() && entrada.name.toLowerCase().endsWith('.cs')) return true;
  }
  for (const entrada of entradas) {
    if (entrada.isDirectory() && !IGNORADAS.has(entrada.name)) {
      if (await temArquivoCs(join(pasta, entrada.name), profundidade + 1)) return true;
    }
  }
  return false;
}

export async function inspecionarCaminho(caminho: string) {
  try {
    const info = await stat(caminho);
    const ehPasta = info.isDirectory();
    return { existe: true, ehPasta, temCs: ehPasta ? await temArquivoCs(caminho) : false };
  } catch {
    return { existe: false, ehPasta: false, temCs: false };
  }
}
