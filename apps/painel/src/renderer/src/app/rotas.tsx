import { Route, Routes } from 'react-router';
import { AppShell } from './AppShell';
import { ExecutarTela } from '../telas/Executar/ExecutarTela';
import { SistemasTela } from '../telas/Sistemas/SistemasTela';
import { MapaTela } from '../telas/Mapa/MapaTela';
import { HistoricoTela } from '../telas/Historico/HistoricoTela';

export function Rotas() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<ExecutarTela />} />
        <Route path="sistemas" element={<SistemasTela />} />
        <Route path="mapa" element={<MapaTela />} />
        <Route path="historico" element={<HistoricoTela />} />
      </Route>
    </Routes>
  );
}
