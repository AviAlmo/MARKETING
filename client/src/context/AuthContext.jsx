import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, setToken, getToken } from '../api/client';

/**
 * AuthContext — מצב ההתחברות הגלובלי: המשתמש המחובר ופעולות login/register/logout.
 * נטען פעם אחת בעליית האפליקציה (אם קיים טוקן שמור — מאחזר את המשתמש מהשרת).
 */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // refreshUser — מאחזר מחדש את פרטי המשתמש (לדוגמה אחרי עסקה, לעדכון היתרה).
  const refreshUser = useCallback(async () => {
    if (!getToken()) { setUser(null); return; }
    try {
      const me = await api('/auth/me');
      setUser(me);
    } catch {
      setToken(null);
      setUser(null);
    }
  }, []);

  // בעת טעינה ראשונית — מנסה לשחזר התחברות קיימת.
  useEffect(() => {
    refreshUser().finally(() => setLoading(false));
  }, [refreshUser]);

  /** login — מתחבר, שומר טוקן, ומאחסן את המשתמש. */
  const login = async (loginName, password) => {
    const res = await api('/auth/login', { method: 'POST', body: { login: loginName, password } });
    setToken(res.token);
    setUser(res.user);
  };

  /** register — נרשם, שומר טוקן, ומאחסן את המשתמש. */
  const register = async (username, email, password) => {
    const res = await api('/auth/register', { method: 'POST', body: { username, email, password } });
    setToken(res.token);
    setUser(res.user);
  };

  /** logout — מנתק את המשתמש ומוחק את הטוקן. */
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* לא קריטי */ }
    setToken(null);
    setUser(null);
  };

  const value = { user, loading, login, register, logout, refreshUser };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** useAuth — הוק נוחות לגישה למצב ההתחברות. */
export function useAuth() {
  return useContext(AuthContext);
}
