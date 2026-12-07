import { Card, Subtitulo } from '../../componentes/Card';

/** Justificativa mais recente do agente para o passo atual. */
export function RaciocinioAgente({ texto }: { texto: string | undefined }) {
  return (
    <Card compacto rotuladoPor="titulo-raciocinio" className="gap-2">
      <div id="titulo-raciocinio">
        <Subtitulo>Raciocínio do agente</Subtitulo>
      </div>
      <p className="text-sm">{texto ?? 'Sem justificativa registrada para este passo.'}</p>
    </Card>
  );
}
