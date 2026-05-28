import { useEffect, useState } from 'react';
import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import AppShell from '@/components/AppShell';
import WelcomeTour from '@/components/WelcomeTour';
import DashboardPage from '@/pages/DashboardPage';
import LivePage from '@/pages/LivePage';
import IntelligencePage from '@/pages/IntelligencePage';
import ShiftsPage from '@/pages/ShiftsPage';
import SimulatePage from '@/pages/SimulatePage';
import UploadPage from '@/pages/UploadPage';
import HelpPage from '@/pages/HelpPage';

function App() {
  const [tourForceOpen, setTourForceOpen] = useState(false);

  useEffect(() => {
    document.title = 'ProcessPilot AI — Industrial Process Stability';
  }, []);

  // Expose a global function so AppShell's Help button can re-open the tour
  useEffect(() => {
    window.__openWelcomeTour = () => setTourForceOpen(true);
    return () => { delete window.__openWelcomeTour; };
  }, []);

  return (
    <div className="App">
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/live" element={<LivePage />} />
            <Route path="/intelligence" element={<IntelligencePage />} />
            <Route path="/shifts" element={<ShiftsPage />} />
            <Route path="/simulate" element={<SimulatePage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
        <WelcomeTour forceOpen={tourForceOpen} onClose={() => setTourForceOpen(false)} />
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </div>
  );
}

export default App;
