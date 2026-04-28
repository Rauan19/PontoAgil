import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export function ProfissionalOnly() {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (role === 'CLIENTE') return <Navigate to="/cliente/agendamentos" replace />;
  return <Outlet />;
}
