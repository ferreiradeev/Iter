import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { usePonte } from './PonteContext';
import { Botao } from '../componentes/ui/Button';

/**
 * Menu à esquerda, conteúdo à direita. A janela não tem barra de título nativa:
 * a faixa de 40px no topo do conteúdo é a área de arrastar e é onde o Windows
 * desenha minimizar, maximizar e fechar. Só o conteúdo abaixo dela rola.
 * (A janela tem largura mínima de 900px, então o menu não precisa passar para cima.)
 */
export function AppShell() {
  const { status, reconectar } = usePonte();

  return (
    <div className="flex h-screen overflow-hidden bg-fundo-app">
      <Sidebar />

      <div className="flex min-w-0 flex-[999_1_560px] flex-col">
        <div aria-hidden="true" className="arrastar-janela h-10 shrink-0" />

        {/* relative: elementos absolutos (ex.: sr-only) ficam presos à área de rolagem e não esticam a janela */}
        <main className="relative flex-1 overflow-y-auto">
          <div className="flex max-w-[1240px] flex-col gap-4 px-8 pb-6 pt-2">
            {status === 'desconectada' && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-falhou-fundo px-4 py-3 text-falhou-texto"
              >
                <p className="text-sm font-medium">A ponte com o Windows não está respondendo.</p>
                <Botao tamanho="compacto" onPress={reconectar}>
                  Reconectar
                </Botao>
              </div>
            )}
            <Outlet />
          </div>
        </main>
      </div>

    </div>
  );
}
