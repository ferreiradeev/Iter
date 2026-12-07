import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';
import { Botao } from './Button';

/* Primitivos: elementos nativos com o visual do documento (3.3). */

const baseCampo =
  'h-9 w-full rounded-[8px] border border-borda-input bg-superficie text-sm text-texto placeholder:text-texto-sutil disabled:opacity-50';

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={`${baseCampo} px-3 ${className}`} {...props} />;
}

export function Select({ className = '', children, ...props }: ComponentProps<'select'>) {
  return (
    <select className={`${baseCampo} px-2.5 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function Textarea({ className = '', ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      rows={3}
      className={`min-h-0 w-full resize-y rounded-[8px] border border-borda-input bg-superficie px-3 py-2.5 text-sm leading-[1.5] text-texto placeholder:text-texto-sutil ${className}`}
      {...props}
    />
  );
}

/* Campos completos: <label> ligado ao campo + mensagem de erro. */

interface BaseCampo {
  rotulo: string;
  erro?: string | undefined;
  className?: string;
}

function Mensagem({ id, erro }: { id: string; erro?: string | undefined }) {
  if (!erro) return null;
  return (
    <p id={id} className="text-xs text-falhou-texto">
      {erro}
    </p>
  );
}

function Rotulo({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-medium text-texto-forte-2">
      {children}
    </label>
  );
}

export function CampoTexto({
  rotulo,
  erro,
  mono,
  className = '',
  ...props
}: BaseCampo & { mono?: boolean } & Omit<ComponentProps<'input'>, 'className'>) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Rotulo htmlFor={id}>{rotulo}</Rotulo>
      <Input
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className={mono ? 'font-mono text-xs' : ''}
        {...props}
      />
      <Mensagem id={idErro} erro={erro} />
    </div>
  );
}

export function CampoSelect({
  rotulo,
  erro,
  className = '',
  children,
  ...props
}: BaseCampo & Omit<ComponentProps<'select'>, 'className'>) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Rotulo htmlFor={id}>{rotulo}</Rotulo>
      <Select
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        {...props}
      >
        {children}
      </Select>
      <Mensagem id={idErro} erro={erro} />
    </div>
  );
}

export function CampoTextarea({
  rotulo,
  erro,
  className = '',
  ...props
}: BaseCampo & Omit<ComponentProps<'textarea'>, 'className'>) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Rotulo htmlFor={id}>{rotulo}</Rotulo>
      <Textarea
        id={id}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        {...props}
      />
      <Mensagem id={idErro} erro={erro} />
    </div>
  );
}

/** Input de caminho: mono 13px, com botão "Procurar" ao lado que abre o seletor nativo. */
export function CampoCaminho({
  rotulo,
  erro,
  className = '',
  aoProcurar,
  ...props
}: BaseCampo & { aoProcurar?: () => void } & Omit<ComponentProps<'input'>, 'className'>) {
  const id = useId();
  const idErro = `${id}-erro`;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Rotulo htmlFor={id}>{rotulo}</Rotulo>
      <div className="flex gap-2">
        <Input
          id={id}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? idErro : undefined}
          className="min-w-0 flex-1 font-mono text-xs"
          {...props}
        />
        {aoProcurar && (
          <Botao onPress={aoProcurar}>
            Procurar
          </Botao>
        )}
      </div>
      <Mensagem id={idErro} erro={erro} />
    </div>
  );
}

/** Checkbox 18×18 com `accent-color` no destaque; linha com no mínimo 44px. */
export function CampoCheckbox({
  rotulo,
  className = '',
  ...props
}: { rotulo: string; className?: string } & Omit<ComponentProps<'input'>, 'type' | 'className'>) {
  const id = useId();
  return (
    <div className={`flex min-h-9 items-center gap-2 ${className}`}>
      <input id={id} type="checkbox" className="size-4 accent-destaque" {...props} />
      <label htmlFor={id} className="text-sm text-texto-forte-2">
        {rotulo}
      </label>
    </div>
  );
}
