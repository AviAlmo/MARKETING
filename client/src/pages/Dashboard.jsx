import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { fmtPts, fmtPct, timeAgo } from '../utils/format';

/**
 * Dashboard — הדשבורד האישי: יתרת ארנק, שווי פוזיציות, רווח/הפסד משוער,
 * פוזיציות פתוחות והיסטוריית עסקאות.
 */
export default function Dashboard() {
  const { user, refreshUser } = useAuth();
  const [positions, setPositions] = useState([]);
  const [trades, setTrades] = useState([]);

  // load — מאחזר פוזיציות ועסקאות, ומרענן את יתרת המשתמש.
  const load = useCallback(async () => {
    const [pos, tr] = await Promise.all([api('/me/positions'), api('/me/trades')]);
    setPositions(pos);
    setTrades(tr);
    await refreshUser();
  }, [refreshUser]);

  useEffect(() => { load(); }, [load]);

  // חישוב שווי כולל ורווח/הפסד משוער מסך הפוזיציות
  const openValue = positions.reduce((s, p) => s + p.currentValue, 0);
  const openCost = positions.reduce((s, p) => s + p.costBasis, 0);
  const totalPnl = openValue - openCost;

  return (
    <>
      <div className="page-title">הדשבורד שלי</div>

      <div className="grid cols-3">
        <div className="card kpi"><div className="num">{fmtPts(user.balance)}</div><div className="lbl">יתרת ארנק (נק׳)</div></div>
        <div className="card kpi"><div className="num">{fmtPts(openValue)}</div><div className="lbl">שווי פוזיציות פתוחות</div></div>
        <div className="card kpi">
          <div className={'num ' + (totalPnl >= 0 ? 'pos' : 'neg')}>{totalPnl >= 0 ? '+' : ''}{fmtPts(totalPnl)}</div>
          <div className="lbl">רווח/הפסד משוער</div>
        </div>
      </div>

      <div className="card section-gap">
        <h3>פוזיציות פתוחות</h3>
        {positions.length ? (
          <table>
            <thead><tr><th>שוק</th><th>תוצאה</th><th>יחידות</th><th>מחיר</th><th>שווי</th><th>רווח/הפסד</th></tr></thead>
            <tbody>
              {positions.map((p) => (
                <tr key={p.marketId + '-' + p.outcomeId}>
                  <td>{p.marketTitle}</td>
                  <td>{p.outcomeLabel}</td>
                  <td>{fmtPts(p.shares)}</td>
                  <td>{fmtPct(p.currentPrice)}</td>
                  <td>{fmtPts(p.currentValue)}</td>
                  <td className={p.pnl >= 0 ? 'pos' : 'neg'}>{p.pnl >= 0 ? '+' : ''}{fmtPts(p.pnl)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="empty">אין פוזיציות פתוחות. עבור לשווקים כדי להתחיל.</div>}
      </div>

      <div className="card section-gap">
        <h3>היסטוריית עסקאות</h3>
        {trades.length ? (
          <table>
            <thead><tr><th>שוק</th><th>תוצאה</th><th>פעולה</th><th>יחידות</th><th>מחיר</th><th>סכום</th><th>יתרה אחרי</th><th>מתי</th></tr></thead>
            <tbody>
              {trades.slice(0, 30).map((t) => (
                <tr key={t.id}>
                  <td>#{t.marketId}</td>
                  <td>{t.outcomeLabel}</td>
                  <td className={t.side === 'BUY' ? 'pos' : 'neg'}>{t.side === 'BUY' ? 'קנייה' : 'מכירה'}</td>
                  <td>{fmtPts(t.shares)}</td>
                  <td>{fmtPct(t.price)}</td>
                  <td>{fmtPts(t.cost)}</td>
                  <td>{fmtPts(t.balanceAfter)}</td>
                  <td>{timeAgo(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <div className="empty">אין עדיין עסקאות</div>}
      </div>
    </>
  );
}
