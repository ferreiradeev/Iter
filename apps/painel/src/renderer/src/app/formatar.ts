import { useEffect, useState } from 'react';

/** "02:14" a partir de milissegundos. */
export function mmss(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, '0');
  const s = String(total % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function hhmm(data: Date): string {
  return data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/** "Hoje, 10:42" / "Ontem, 17:12" / "08/11, 09:15". */
export function inicioRelativo(iso: string, agora = new Date()): string {
  const data = new Date(iso);
  const dia = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diferencaDias = Math.round((dia(agora) - dia(data)) / 86_400_000);
  if (diferencaDias === 0) return `Hoje, ${hhmm(data)}`;
  if (diferencaDias === 1) return `Ontem, ${hhmm(data)}`;
  return `${data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}, ${hhmm(data)}`;
}

/** "10:42" */
export function horaCurta(iso: string): string {
  return hhmm(new Date(iso));
}

/** "hoje, 09:15" / "ontem, 17:12" para frases ("Último mapeamento: hoje, 09:15"). */
export function momentoEmFrase(iso: string): string {
  const texto = inicioRelativo(iso);
  return texto.charAt(0).toLowerCase() + texto.slice(1);
}

/** Relógio que atualiza a cada `intervaloMs` (padrão 1s). */
export function useAgora(intervaloMs = 1000): number {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);
  return agora;
}
