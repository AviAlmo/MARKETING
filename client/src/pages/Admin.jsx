import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { fmtPts, fmtPct, statusText, toLocalInput } from '../utils/format';

/**
 * Admin — דשבורד הניהול (מנהל בלבד): מדדים, יצירת שוק, והכרעה/ביטול שווקים.
 */
export default function Admin() {
  const [stats, setStats] = useState(null);
  const [markets, setMarkets] = useState([]);
  const [msg, setMsg] = useState('');

  // load — מאחזר סטטיסטיקות ורשימת שווקים.
  const load = useCallback(async () => {
    const [s, m] = await Promise.all([api('/admin/stats'), api('/markets')]);
    setStats(s);
    setMarkets(m);
  }, []);

  useEffect(() => { load(); }, [load]);

  if (!stats) return <div className="empty">טוען…</div>;

  return (
    <>
      <div className="page-title">דשבורד ניהול</div>

      <div className="grid cols-3">
        <Kpi num={stats.totalMarkets} lbl="סה״כ שווקים" />
        <Kpi num={stats.openMarkets} lbl="פתוחים למסחר" />
        <Kpi num={stats.needResolve} lbl="ממתינים להכרעה" />
        <Kpi num={stats.activeUsers} lbl="משתמשים פעילים" />
        <Kpi num={fmtPts(stats.totalVolume)} lbl="נפח עסקאות" />
        <Kpi num={stats.abnormalMarkets.length} lbl="שווקים חריגים"
             cls={stats.abnormalMarkets.length ? 'neg' : ''} />
      </div>

      <CreateMarketForm onCreated={(t) => { setMsg(t); load(); }} />

      {msg && <div className="toast ok" style={{ position: 'static', margin: '12px 0' }}>{msg}</div>}

      <div className="card section-gap">
        <h3>ניהול שווקים</h3>
        <table>
          <thead><tr><th>שאלה</th><th>קטגוריה</th><th>סטטוס</th><th>מחיר כן</th><th>נפח</th><th>פעולות</th></tr></thead>
          <tbody>
            {markets.map((m) => (
              <MarketRow key={m.id} market={m} onChanged={load} />
            ))}
          </tbody>
        </table>
      </div>

      {stats.abnormalMarkets.length > 0 && (
        <div className="card section-gap">
          <h3>⚠️ שווקים חריגים (תנודת מחיר חדה)</h3>
          <ul>
            {stats.abnormalMarkets.map((a) => (
              <li key={a.id}>{a.title} — טווח מחיר של {fmtPct(a.priceRange)}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

/** Kpi — כרטיס מדד בודד. */
function Kpi({ num, lbl, cls = '' }) {
  return <div className="card kpi"><div className={'num ' + cls}>{num}</div><div className="lbl">{lbl}</div></div>;
}

/** CreateMarketForm — טופס יצירת שוק חדש. */
function CreateMarketForm({ onCreated }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('כללי');
  const [description, setDescription] = useState('');
  const [liquidity, setLiquidity] = useState(120);
  const [closeAt, setCloseAt] = useState(toLocalInput(Date.now() + 14 * 86400000));
  const [resolveAt, setResolveAt] = useState(toLocalInput(Date.now() + 15 * 86400000));
  const [source, setSource] = useState('');
  const [error, setError] = useState('');

  // submit — שולח בקשת יצירת שוק לשרת.
  const submit = async () => {
    setError('');
    try {
      await api('/admin/markets', {
        method: 'POST',
        body: {
          title, description, category, liquidity: Number(liquidity),
          closeAt: new Date(closeAt).toISOString(),
          resolveAt: new Date(resolveAt).toISOString(),
          resolutionSource: source, outcomes: null,
        },
      });
      setTitle(''); setDescription(''); setSource('');
      onCreated('השוק נוצר בהצלחה');
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="card section-gap">
      <h3>יצירת שוק חדש</h3>
      <div className="grid cols-2">
        <div className="field"><label>שאלת השוק</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="האם ... יקרה?" /></div>
        <div className="field"><label>קטגוריה</label>
          <input value={category} onChange={(e) => setCategory(e.target.value)} /></div>
      </div>
      <div className="field"><label>תיאור מפורט</label>
        <textarea rows="2" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      <div className="grid cols-3">
        <div className="field"><label>תאריך סגירת מסחר</label>
          <input type="datetime-local" value={closeAt} onChange={(e) => setCloseAt(e.target.value)} /></div>
        <div className="field"><label>תאריך הכרעה</label>
          <input type="datetime-local" value={resolveAt} onChange={(e) => setResolveAt(e.target.value)} /></div>
        <div className="field"><label>נזילות (b) — גבוה=יציב יותר</label>
          <input type="number" value={liquidity} min="10" onChange={(e) => setLiquidity(e.target.value)} /></div>
      </div>
      <div className="field"><label>מקור הכרעה</label>
        <input value={source} onChange={(e) => setSource(e.target.value)} placeholder="לדוגמה: אתר חדשות רשמי" /></div>
      {error && <div className="err">{error}</div>}
      <button className="btn" onClick={submit}>צור שוק</button>
    </div>
  );
}

/** MarketRow — שורת ניהול לשוק: כולל בחירת תוצאה זוכה והכרעה/ביטול. */
function MarketRow({ market, onChanged }) {
  const [winId, setWinId] = useState(market.outcomes[0].id);
  const canManage = market.status === 'OPEN' || market.status === 'CLOSED';

  // resolve — שולח בקשת הכרעה עם התוצאה הזוכה שנבחרה.
  const resolve = async () => {
    await api(`/admin/markets/${market.id}/resolve`, { method: 'POST', body: { winningOutcomeId: winId } });
    onChanged();
  };
  // cancel — שולח בקשת ביטול שוק.
  const cancel = async () => {
    await api(`/admin/markets/${market.id}/cancel`, { method: 'POST' });
    onChanged();
  };

  const winner = market.outcomes.find((o) => o.id === market.resolvedOutcomeId);

  return (
    <tr>
      <td>{market.title}</td>
      <td>{market.category}</td>
      <td><span className={'status ' + market.status}>{statusText(market.status)}</span></td>
      <td>{fmtPct(market.outcomes[0].price)}</td>
      <td>{fmtPts(market.volume)}</td>
      <td>
        {canManage ? (
          <div className="btn-row">
            <select value={winId} onChange={(e) => setWinId(Number(e.target.value))}>
              {market.outcomes.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
            <button className="btn sm" onClick={resolve}>הכרע</button>
            <button className="btn ghost sm" onClick={cancel}>בטל</button>
          </div>
        ) : (
          <span className="tag">{market.status === 'RESOLVED' ? 'זכתה: ' + (winner ? winner.label : '') : 'בוטל'}</span>
        )}
      </td>
    </tr>
  );
}
