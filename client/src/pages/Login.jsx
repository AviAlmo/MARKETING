import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * Login — מסך התחברות/הרשמה עם שתי לשוניות.
 * הוולידציה הסופית מתבצעת בשרת; כאן רק מציגים את הודעות השגיאה שמוחזרות.
 */
export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // שדות הטפסים
  const [loginName, setLoginName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // submit — שולח התחברות או הרשמה לפי הלשונית הפעילה.
  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (tab === 'login') await login(loginName, password);
      else await register(username, email, password);
      navigate('/markets');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div className="auth-logo"><span className="logo-dot" />PredictPoints</div>
        <div className="auth-sub">שוק תחזיות לימודי · נקודות וירטואליות בלבד</div>

        <div className="tabs">
          <button className={tab === 'login' ? 'active' : ''}
                  onClick={() => { setTab('login'); setError(''); }}>התחברות</button>
          <button className={tab === 'register' ? 'active' : ''}
                  onClick={() => { setTab('register'); setError(''); }}>הרשמה</button>
        </div>

        <form onSubmit={submit}>
          {tab === 'login' ? (
            <div className="field">
              <label>שם משתמש או אימייל</label>
              <input value={loginName} onChange={(e) => setLoginName(e.target.value)} />
            </div>
          ) : (
            <>
              <div className="field">
                <label>שם משתמש</label>
                <input value={username} onChange={(e) => setUsername(e.target.value)} />
              </div>
              <div className="field">
                <label>אימייל</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </>
          )}

          <div className="field">
            <label>סיסמה</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {tab === 'register' && <div className="hint">לפחות 8 תווים, הכוללים אות וספרה</div>}
          </div>

          {error && <div className="err">{error}</div>}

          <button className="btn block" type="submit" disabled={busy}>
            {tab === 'login' ? 'התחברות' : 'צור חשבון'}
          </button>
        </form>

        <div className="demo-creds">
          כניסת מנהל לדוגמה: <b>admin</b> / <b>admin123</b><br />
          כניסת משתמש לדוגמה: <b>dana</b> / <b>demo1234</b>
        </div>
      </div>
    </div>
  );
}
