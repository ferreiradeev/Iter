import type { Sistema } from '@iter/compartilhado';
import type { CredenciaisSistema } from '../banco/repositorioSistemas.js';
import type { ControladorDeTela } from '../portas.js';

/**
 * Abre os executáveis do sistema na ordem cadastrada e faz o login no principal.
 * Os pids vão sendo empilhados em `pids` (do chamador) para que ele consiga fechar tudo, mesmo se algo falhar no meio.
 * A senha vai direto do cofre para a ponte: nunca passa pela IA nem por log.
 * Devolve o pid do executável principal.
 */
export async function abrirSistemaEEntrar(
  tela: ControladorDeTela,
  sistema: Sistema,
  credenciais: CredenciaisSistema,
  pids: number[],
  aoMudar: (mensagem: string) => void,
): Promise<number> {
  let pidPrincipal = 0;
  for (const exe of sistema.executaveis) {
    aoMudar(`Abrindo ${nomeDoArquivo(exe.caminho)}`);
    // O principal pode demorar (sistemas grandes mostram uma tela de abertura antes do login).
    const aberto = await tela.abrirApp(exe.caminho, exe.principal ? 90_000 : 4_000);
    pids.push(aberto.pid);
    if (exe.principal) {
      if (!aberto.temJanela) {
        throw new Error(`O executável principal (${nomeDoArquivo(exe.caminho)}) não abriu nenhuma janela.`);
      }
      pidPrincipal = aberto.pid;
    }
  }

  aoMudar(`Entrando como ${credenciais.usuario}`);
  await tela.fazerLogin(pidPrincipal, credenciais);
  return pidPrincipal;
}

export function nomeDoArquivo(caminho: string): string {
  return caminho.split(/[\\/]/).pop() ?? caminho;
}

export function mensagemDe(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}
