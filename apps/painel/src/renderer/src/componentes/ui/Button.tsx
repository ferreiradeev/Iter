import { Button as BotaoBase } from '@heroui/react';
import type { ComponentProps, ReactNode } from 'react';

export type VarianteBotao = 'primario' | 'secundario' | 'perigo' | 'link';
/** normal 44px, compacto 40px, tabela 36px (design_telas.md, 3.2). */
export type TamanhoBotao = 'normal' | 'compacto' | 'tabela';

const base =
  'inline-flex h-auto items-center justify-center gap-2 rounded-[8px] text-sm transition-colors duration-150 disabled:opacity-50';

const variantes: Record<VarianteBotao, string> = {
  primario: 'border-0 bg-destaque font-semibold text-white hover:bg-destaque-texto',
  secundario:
    'border border-borda-input bg-superficie font-medium text-texto-forte-2 hover:bg-hover-neutro',
  perigo:
    'border border-alerta-borda bg-superficie font-semibold text-falhou-icone hover:bg-linha-falha',
  link: 'min-h-0 border-0 bg-transparent p-0 text-xs font-semibold text-destaque hover:bg-transparent hover:text-destaque-texto hover:underline',
};

const tamanhos: Record<TamanhoBotao, string> = {
  normal: 'min-h-9 px-3.5',
  compacto: 'min-h-8 px-3',
  tabela: 'min-h-7 px-2.5',
};

const varianteBase: Record<VarianteBotao, 'primary' | 'outline' | 'ghost'> = {
  primario: 'primary',
  secundario: 'outline',
  perigo: 'outline',
  link: 'ghost',
};

type PropsBotaoBase = ComponentProps<typeof BotaoBase>;

export interface BotaoProps extends Omit<PropsBotaoBase, 'variant' | 'size' | 'className' | 'children'> {
  variante?: VarianteBotao;
  tamanho?: TamanhoBotao;
  /** Ícone de 16px à esquerda do texto. */
  icone?: ReactNode;
  larguraTotal?: boolean;
  className?: string;
  children?: ReactNode;
}

export function Botao({
  variante = 'secundario',
  tamanho = 'normal',
  icone,
  larguraTotal,
  className = '',
  children,
  ...resto
}: BotaoProps) {
  const classes = [
    base,
    variantes[variante],
    variante === 'link' ? '' : tamanhos[tamanho],
    larguraTotal ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <BotaoBase variant={varianteBase[variante]} className={classes} {...resto}>
      {icone}
      {children}
    </BotaoBase>
  );
}
