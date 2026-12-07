/** Porta do cofre de credenciais. No MVP: `safeStorage` do Electron (criptografa com o usuário do Windows). */
export interface Cofre {
  disponivel(): boolean;
  cifrar(texto: string): Buffer;
  decifrar(dados: Buffer): string;
}
