import { HashRouter } from 'react-router';
import { Toaster } from 'sonner';
import { EstadoAppProvider } from './app/EstadoApp';
import { GravacaoProvider } from './app/GravacaoContext';
import { PonteProvider } from './app/PonteContext';
import { Rotas } from './app/rotas';
import { TesteProvider } from './app/TesteContext';

export function App() {
  return (
    // HashRouter: o Electron empacotado serve por file://, sem servidor para rotas.
    <HashRouter>
      <PonteProvider>
        <EstadoAppProvider>
          <GravacaoProvider>
            <TesteProvider>
              <Rotas />
              <Toaster position="bottom-right" />
            </TesteProvider>
          </GravacaoProvider>
        </EstadoAppProvider>
      </PonteProvider>
    </HashRouter>
  );
}
