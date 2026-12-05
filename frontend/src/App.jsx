import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './App.css';
import Layout from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import AgentManagement from './pages/AgentManagement';
import CreateTicket from './pages/CreateTicket';
import Dashboard from './pages/Dashboard';
import Feedback from './pages/Feedback';
import Login from './pages/Login';
import Register from './pages/Register';
import SlaMonitor from './pages/SlaMonitor';
import TicketDetail from './pages/TicketDetail';
import Tickets from './pages/Tickets';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, token, initializing } = useAuth();

  if (initializing) {
    return (
      <div className="login-page">
        <div className="loading-state">
          <div className="spinner" />
          <p>Restoring session...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function PublicOnlyRoute({ children }) {
  const { user, token, initializing } = useAuth();
  if (initializing) return null;
  if (token && user) return <Navigate to="/dashboard" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <Login />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <Register />
          </PublicOnlyRoute>
        }
      />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route
          path="tickets/new"
          element={
            <ProtectedRoute allowedRoles={['EMPLOYEE']}>
              <CreateTicket />
            </ProtectedRoute>
          }
        />
        <Route path="tickets" element={<Tickets />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="sla" element={<SlaMonitor />} />
        <Route path="feedback" element={<Feedback />} />
        <Route
          path="agents"
          element={
            <ProtectedRoute allowedRoles={['ADMIN']}>
              <AgentManagement />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
