import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { FeatureFlagsProvider } from './context/FeatureFlagsContext';
import { Layout } from './components/Layout';
import { FlagsPage } from './pages/FlagsPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { DemoAppPage } from './pages/DemoAppPage';

export default function App() {
  return (
    <BrowserRouter>
      <FeatureFlagsProvider>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<FlagsPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/demo" element={<DemoAppPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </FeatureFlagsProvider>
    </BrowserRouter>
  );
}
