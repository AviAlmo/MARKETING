import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * ProtectedRoute — עוטף מסך שמחייב התחברות.
 * אם אין משתמש מחובר → מפנה לדף ההתחברות.
 * אם adminOnly=true והמשתמש אינו מנהל → מפנה לדף השווקים.
 */
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading } = useAuth();

  if (loading) return <div className="empty">טוען…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'ADMIN') return <Navigate to="/markets" replace />;
  return children;
}
