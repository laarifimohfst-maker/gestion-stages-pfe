import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types/domain';

export function ProtectedRoute({ roles }: { roles: Role[] }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user)
    return <Navigate to="/connexion" replace state={{ from: location.pathname, expired: true }} />;
  if (user.status !== 'ACTIVE') return <Navigate to="/compte-indisponible" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/acces-refuse" replace />;
  return <Outlet />;
}
