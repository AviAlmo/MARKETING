import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { fmtPts, fmtPct } from '../utils/format';

/**
 * Leaderboard — טבלת המובילים לפי מדד האמינות (הדיוק ההיסטורי).
 */
export default function Leaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);

  // טעינת טבלת המובילים מהשרת.
  useEffect(() => {
    api('/leaderboard').then(setRows);
  }, []);

  return (
    <>
      <div className="page-title">טבלת המובילים 🏆</div>
      <div className="page-sub">
        מדד האמינות מחושב לאחר הכרעת שווקים: כמה פעמים המשתמש חזה נכון מתוך אלה שהשתתף בהם
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>#</th><th>משתמש</th><th>מדד אמינות</th><th>חיזויים נכונים</th><th>שווקים שהוכרעו</th><th>יתרה</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.userId}>
                <td>{r.rank}</td>
                <td>
                  {r.username}
                  {r.role === 'ADMIN' && <span className="tag"> מנהל</span>}
                  {user && r.userId === user.id && <span className="tag"> אתה</span>}
                </td>
                <td><b>{r.resolvedCount ? fmtPct(r.reliability) : '—'}</b></td>
                <td>{r.correctCount}</td>
                <td>{r.resolvedCount}</td>
                <td>{fmtPts(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
