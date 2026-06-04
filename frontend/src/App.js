import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage    from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import AgentsPage   from './pages/AgentsPage';
import ListsPage    from './pages/ListsPage';
import Layout       from './components/Layout';

// ── Protected route wrapper ───────────────────────────────────────────────────
const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// ── Public route (redirect if logged in) ─────────────────────────────────────
const PublicRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : children;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route
        path="/login"
        element={<PublicRoute><LoginPage /></PublicRoute>}
      />

      <Route
        path="/"
        element={<PrivateRoute><Layout /></PrivateRoute>}
      >
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="agents"    element={<AgentsPage />} />
        <Route path="lists"     element={<ListsPage />} />
      </Route>

      {/* 404 fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1a1d23',
              color: '#f0f1f3',
              border: '1px solid #2a2d35',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#34d399', secondary: '#0c0d0f' } },
            error:   { iconTheme: { primary: '#f87171', secondary: '#0c0d0f' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  );
}
