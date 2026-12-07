import { spawn, type ChildProcess } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import ffmpegStatic from 'ffmpeg-static';

export interface OpcoesGravacao {
  arquivoSaida: string;
  /** Título da janela a gravar. Sem ele, grava a tela inteira. */
  tituloJanela?: string;
  framerate?: number;
}

/** Grava a tela com FFmpeg (gdigrab). Encerra com "q" no stdin para o .mp4 não corromper. */
export class Gravador {
  private processo: ChildProcess | null = null;
  private terminou: Promise<void> | null = null;

  iniciar(opcoes: OpcoesGravacao): void {
    if (this.processo) throw new Error('Já existe uma gravação em andamento.');
    const ffmpeg = ffmpegStatic as unknown as string | null;
    if (!ffmpeg) throw new Error('FFmpeg não encontrado (ffmpeg-static).');

    mkdirSync(dirname(opcoes.arquivoSaida), { recursive: true });
    const entrada = opcoes.tituloJanela ? `title=${opcoes.tituloJanela}` : 'desktop';

    const processo = spawn(
      ffmpeg,
      [
        '-y',
        '-f', 'gdigrab',
        '-framerate', String(opcoes.framerate ?? 30),
        '-i', entrada,
        '-c:v', 'libx264',
        '-preset', 'veryfast',
        '-pix_fmt', 'yuv420p',
        opcoes.arquivoSaida,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true },
    );
    this.processo = processo;

    let saidaErro = '';
    processo.stderr?.on('data', (parte: Buffer) => {
      saidaErro = (saidaErro + parte.toString()).slice(-4000);
    });

    this.terminou = new Promise((resolver, rejeitar) => {
      processo.on('error', rejeitar);
      processo.on('exit', (codigo) => {
        this.processo = null;
        if (codigo === 0) resolver();
        else rejeitar(new Error(`FFmpeg saiu com código ${codigo}:\n${saidaErro}`));
      });
    });
  }

  async parar(): Promise<void> {
    if (!this.processo || !this.terminou) return;
    this.processo.stdin?.write('q');
    this.processo.stdin?.end();
    await this.terminou;
    this.terminou = null;
  }
}
