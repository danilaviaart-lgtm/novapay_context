import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './api/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import PendingTransactions from './pages/PendingTransactions';
import FraudTransactions from './pages/FraudTransactions';
import TransactionDetail from './pages/TransactionDetail';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Cargando...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="transactions/pending" element={<PendingTransactions />} />
        <Route path="transactions/fraud" element={<FraudTransactions />} />
        <Route path="transactions/:id" element={<TransactionDetail />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:id" element={<ClientDetail />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
