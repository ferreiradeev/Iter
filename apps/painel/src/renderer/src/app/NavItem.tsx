import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

interface Props {
  para: string;
  icone: ReactNode;
  /** Menu recolhido: só o ícone (o texto fica para leitores de tela e no tooltip). */
  recolhido?: boolean;
  children: string;
}

/** O NavLink põe aria-current="page" no item ativo. */
export function NavItem({ para, icone, recolhido, children }: Props) {
  return (
    <NavLink
      to={para}
      end={para === '/'}
      title={recolhido ? children : undefined}
      className={({ isActive }) =>
        `flex min-h-9 items-center rounded-lg py-1.5 text-sm transition-colors duration-150 ${
          recolhido ? 'justify-center px-0' : 'gap-2 px-2.5'
        } ${
          isActive
            ? 'bg-destaque-suave font-semibold text-destaque-texto'
            : 'font-medium text-texto-forte-2 hover:bg-hover-neutro'
        }`
      }
    >
      <span aria-hidden="true">{icone}</span>
      <span className={recolhido ? 'sr-only' : ''}>{children}</span>
    </NavLink>
  );
}
