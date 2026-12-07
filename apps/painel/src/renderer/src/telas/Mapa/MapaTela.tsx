import { useState } from 'react';
import { Link } from 'react-router';
import { Skeleton } from '@heroui/react';
import { Card } from '../../componentes/Card';
import { CabecalhoPagina } from '../../componentes/CabecalhoPagina';
import { useEstadoApp } from '../../app/EstadoApp';
import { DetalheSistema } from './DetalheSistema';
import { SessaoGravacao } from './SessaoGravacao';
import { SessaoTeste } from './SessaoTeste';

export function MapaTela() {
  const { carregando, sistemas, sistemaAtivo } = useEstadoApp();
  const [selecionadoId, setSelecionadoId] = useState<string | undefined>();

  const selecionado = sistemas.find((s) => s.id === (selecionadoId ?? sistemaAtivo?.id));

  return (
    <>
      <CabecalhoPagina sobretitulo="Base de conhecimento" titulo="Mapa de telas" />

      <SessaoGravacao />
      <SessaoTeste />

      {carregando ? (
        <Skeleton className="h-[320px] rounded-xl bg-fila-fundo" aria-busy="true" aria-label="Carregando os sistemas" />
      ) : sistemas.length === 0 ? (
        <Card titulo="Nenhum sistema cadastrado">
          <p className="text-sm text-texto-secundario">
            O mapa é feito por sistema. Cadastre um na tela{' '}
            <Link to="/sistemas" className="font-semibold text-destaque hover:underline">
              Sistemas
            </Link>{' '}
            para começar a mapear.
          </p>
        </Card>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <section aria-labelledby="titulo-sistemas-mapa" className="flex flex-[1_1_240px] flex-col gap-3">
            <h2
              id="titulo-sistemas-mapa"
              className="text-xs font-semibold uppercase tracking-[0.04em] text-texto-secundario"
            >
              Sistemas
            </h2>
            {sistemas.map((s) => {
              const ativo = s.id === selecionado?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => setSelecionadoId(s.id)}
                  className={`flex w-full flex-col gap-1 rounded-xl bg-superficie p-3.5 text-left transition-colors duration-150 ${
                    ativo ? 'border-2 border-destaque' : 'border border-borda hover:border-borda-input'
                  }`}
                >
                  <span className="text-sm font-semibold">{s.nome}</span>
                  <span className="text-xs text-texto-secundario">
                    {s.executaveis.length} {s.executaveis.length === 1 ? 'executável' : 'executáveis'} · homologação
                  </span>
                </button>
              );
            })}
          </section>

          <div className="flex flex-[3_1_520px] flex-col gap-4">
            {/* A chave recomeça o estado (editor aberto, diálogo) ao trocar de sistema. */}
            {selecionado && <DetalheSistema key={selecionado.id} sistema={selecionado} />}
          </div>
        </div>
      )}
    </>
  );
}
