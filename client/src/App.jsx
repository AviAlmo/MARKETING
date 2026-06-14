import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Markets from './pages/Markets.jsx';
import MarketDetail from './pages/MarketDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import Leaderboard from './pages/Leaderboard.jsx';

/**
 * App — שלד האפליקציה: סרגל ניווט + טבלת הנתיבים.
 * נתיבים מוגנים (ProtectedRoute) מפנים לדף ההתחברות אם אין משתמש מחובר.
 */
export default function App() {
  const { user } = useAuth();

  return (
    <>
      {user && <Navbar />}
      {user && (
        <div className="virtual-banner">
          ⚠️ מערכת הדגמה — <b>נקודות וירטואליות בלבד</b>. אין כסף אמיתי, הפקדות או משיכות.
        </div>
      )}

      <main className="app">
        <Routes>
          <Route path="/login" element={user ? <Navigate to="/markets" /> : <Login />} />
          <Route path="/markets" element={<ProtectedRoute><Markets /></ProtectedRoute>} />
          <Route path="/markets/:id" element={<ProtectedRoute><MarketDetail /></ProtectedRoute>} />
          <Route path="/me" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<ProtectedRoute><Leaderboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to={user ? '/markets' : '/login'} />} />
        </Routes>
      </main>

      <footer className="footer">
        PredictPoints · פרויקט לימודי · שרת Java + React + MySQL · מנוע תמחור LMSR
      </footer>
    </>
  );
}
