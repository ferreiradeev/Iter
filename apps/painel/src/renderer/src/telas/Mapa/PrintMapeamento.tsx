import { useEffect, useState } from 'react';

/** Os prints são lidos do disco pelo processo principal; aqui só guardamos o que já veio. */
const cache = new Map<string, string | null>();

interface Props {
  mapeamentoId: string;
  ordem: number;
  /** Identifica o print além da ordem (a ordem muda ao editar o mapeamento): use o instanteMs da tela. */
  marca?: number;
  /** Texto alternativo: o que a tela mostra. */
  descricao: string;
  className?: string;
}

/** Print de uma tela de um mapeamento, carregado só quando aparece. */
export function PrintMapeamento({ mapeamentoId, ordem, marca = 0, descricao, className = '' }: Props) {
  const chave = `${mapeamentoId}:${ordem}:${marca}`;
  const [url, setUrl] = useState<string | null | undefined>(cache.get(chave));

  useEffect(() => {
    if (cache.has(chave)) {
      setUrl(cache.get(chave));
      return;
    }
    let ativo = true;
    void window.iter.printDoMapeamento(mapeamentoId, ordem).then((resultado) => {
      cache.set(chave, resultado);
      if (ativo) setUrl(resultado);
    });
    return () => {
      ativo = false;
    };
  }, [chave, mapeamentoId, ordem]);

  const caixa = `shrink-0 overflow-hidden rounded border border-borda-input bg-superficie-sutil ${className}`;
  if (url) {
    return (
      <div className={caixa}>
        <img src={url} alt={descricao} className="block size-full object-contain object-top" />
      </div>
    );
  }
  return (
    <div className={`${caixa} flex items-center justify-center text-[10px] text-texto-sutil`}>
      {url === null ? 'sem print' : ''}
    </div>
  );
}
