import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { OtpPage } from './pages/OtpPage';
import { MapPage } from './pages/MapPage';
import { ComplaintsPage } from './pages/ComplaintsPage';
import { ComplaintDetailPage } from './pages/ComplaintDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { OperatorDashboard } from './pages/OperatorDashboard';
import { PrivacyPage } from './pages/PrivacyPage';
import { authService } from './services/authService';
import type { AuthMe } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const [user, setUser] = useState<AuthMe | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token) { setLoading(false); return; }
    authService.me()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#4A90E2] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login"    element={user ? <Navigate to="/" replace /> : <LoginPage onLogin={(u) => setUser(u)} />} />
          <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />
          <Route path="/otp"      element={<OtpPage />} />
          <Route path="/"               element={user ? <MapPage user={user} /> : <Navigate to="/login" replace />} />
          <Route path="/complaints"     element={user ? <ComplaintsPage /> : <Navigate to="/login" replace />} />
          <Route path="/complaints/:id" element={user ? <ComplaintDetailPage user={user} /> : <Navigate to="/login" replace />} />
          <Route path="/profile"        element={user ? <ProfilePage user={user} onLogout={() => setUser(null)} /> : <Navigate to="/login" replace />} />
          <Route
            path="/dashboard"
            element={
              !user
                ? <Navigate to="/login" replace />
                : (user.role === 'operator' || user.role === 'admin')
                  ? <OperatorDashboard user={user} />
                  : <Navigate to="/" replace />
            }
          />
          <Route path="/privacy"        element={user ? <PrivacyPage /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<Navigate to={user ? '/' : '/login'} replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
