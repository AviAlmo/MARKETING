import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { fmtPts } from '../utils/format';

/**
 * Navbar — סרגל הניווט העליון: לוגו, קישורים, יתרת הארנק, וכפתור יציאה.
 * הקישור לניהול מוצג רק למנהל מערכת.
 */
export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  // handleLogout — מנתק את המשתמש ומחזיר לדף ההתחברות.
  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      <div className="brand" onClick={() => navigate('/markets')}>
        <span className="logo-dot" /> PredictPoints
        <span className="brand-sub">שוק תחזיות לימודי</span>
      </div>

      <nav className="mainnav">
        <NavLink to="/markets">שווקים</NavLink>
        <NavLink to="/me">הדשבורד שלי</NavLink>
        <NavLink to="/leaderboard">מובילים</NavLink>
        {user.role === 'ADMIN' && <NavLink to="/admin">ניהול</NavLink>}
      </nav>

      <div className="userbox">
        <span className="balance-chip">יתרה: <b>{fmtPts(user.balance)}</b> נק׳</span>
        <span className="tag">{user.username}{user.role === 'ADMIN' ? ' · מנהל' : ''}</span>
        <button className="btn ghost sm" onClick={handleLogout}>יציאה</button>
      </div>
    </header>
  );
}
