import { useState, useCallback, lazy, Suspense, Component, type ReactNode, type ErrorInfo } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Layout from '@/components/Layout';
import ProtectedRoute from '@/components/ProtectedRoute';
import { initDarkMode, setDarkMode } from '@/lib/darkMode';

const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Machines = lazy(() => import('./pages/Machines'));
const Clients = lazy(() => import('./pages/Clients'));
const WhatsApp = lazy(() => import('./pages/WhatsApp'));
const IVR = lazy(() => import('./pages/IVR'));
const Statistics = lazy(() => import('./pages/Statistics'));
const Agents = lazy(() => import('./pages/Agents'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/machines': 'Machines',
  '/clients': 'Clients',
  '/whatsapp': 'WhatsApp Simulation',
  '/ivr': 'IVR Simulation',
  '/statistics': 'Statistics',
  '/agents': 'AI Agents',
  '/settings': 'Settings',
};

/* ------------------------------------------------------------------ */
/*  Error Boundary                                                    */
/* ------------------------------------------------------------------ */

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center p-6 text-center bg-white dark:bg-dark-bg">
          <h1 className="text-2xl font-bold text-text-primary dark:text-dark-text mb-2">Something went wrong</h1>
          <p className="text-text-muted dark:text-dark-muted mb-6 max-w-md">
            {this.state.error?.message || 'An unexpected error occurred.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-brand-teal text-white rounded-button font-medium hover:brightness-95 transition-all"
          >
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ------------------------------------------------------------------ */
/*  App                                                               */
/* ------------------------------------------------------------------ */

function AppContent() {
  const [darkMode, setDarkModeState] = useState(() => initDarkMode());

  const toggleDarkMode = useCallback(() => {
    const next = !darkMode;
    setDarkMode(next);
    setDarkModeState(next);
  }, [darkMode]);

  return (
    <ErrorBoundary>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/login" element={
          <Suspense fallback={<div className="min-h-[100dvh] flex items-center justify-center"><div className="w-8 h-8 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" /></div>}>
            <Login darkMode={darkMode} onToggleDarkMode={toggleDarkMode} />
          </Suspense>
        } />
        <Route path="/*" element={
          <ProtectedRoute>
            <LayoutWrapper darkMode={darkMode} onToggleDarkMode={toggleDarkMode} />
          </ProtectedRoute>
        } />
      </Routes>
    </ErrorBoundary>
  );
}

function LayoutWrapper({ darkMode, onToggleDarkMode }: { darkMode: boolean; onToggleDarkMode: () => void }) {
  const location = useLocation();
  const title = pageTitles[location.pathname] || 'Dashboard';

  return (
    <Layout darkMode={darkMode} onToggleDarkMode={onToggleDarkMode} pageTitle={title}>
      <Suspense fallback={
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-brand-teal border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/machines" element={<Machines />} />
          <Route path="/clients" element={<Clients />} />
          <Route path="/whatsapp" element={<WhatsApp />} />
          <Route path="/ivr" element={<IVR />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="/agents" element={<Agents />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  return <AppContent />;
}
