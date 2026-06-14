import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api/client';
import { openStream } from '../api/sse';
import { useAuth } from '../context/AuthContext.jsx';
import TradePanel from '../components/TradePanel.jsx';
import PriceChart from '../components/PriceChart.jsx';
import { fmtPct, fmtPts, statusText, fmtDate, timeAgo } from '../utils/format';

/**
 * MarketDetail — עמוד השוק: שאלה, תיאור, מחירים, גרף, פאנל מסחר, הפוזיציה שלי,
 * ועסקאות אחרונות. מתעדכן בזמן אמת דרך SSE.
 */
export default function MarketDetail() {
  const { id } = useParams();
  const { refreshUser } = useAuth();
  const [market, setMarket] = useState(null);
  const [history, setHistory] = useState([]);
  const [trades, setTrades] = useState([]);
  const [positions, setPositions] = useState([]);

  // load — מאחזר את כל נתוני העמוד (שוק, גרף, עסקאות, פוזיציות שלי).
  const load = useCallback(async () => {
    const [m, h, t, pos] = await Promise.all([
      api('/markets/' + id),
      api('/markets/' + id + '/history'),
      api('/markets/' + id + '/trades'),
      api('/me/positions'),
    ]);
    setMarket(m);
    setHistory(h);
    setTrades(t);
    setPositions(pos.filter((p) => p.marketId === Number(id)));
  }, [id]);

  // טעינה + הרשמה לעדכונים חיים.
  useEffect(() => {
    load();
    const es = openStream(() => load());
    return () => es.close();
  }, [load]);

  // onTraded — אחרי עסקה: מרענן נתונים ויתרת המשתמש.
  const onTraded = useCallback(async () => {
    await load();
    await refreshUser();
  }, [load, refreshUser]);

  if (!market) return <div className="empty">טוען…</div>;
  const [yes, no] = market.outcomes;

  return (
    <>
      <Link className="btn ghost sm" to="/markets">← חזרה לשווקים</Link>
      <div className="section-gap" />

      <div className="grid cols-2">
        {/* עמודה ימנית: פרטי השוק + גרף */}
        <div>
          <div className="card">
            <div className="row-between">
              <span className="market-cat">{market.category}</span>
              <span className={'status ' + market.status}>{statusText(market.status)}</span>
            </div>
            <h2 style={{ margin: '8px 0' }}>{market.title}</h2>
            <p style={{ color: 'var(--muted)' }}>{market.description}</p>

            <div className="odds" style={{ marginTop: 14 }}>
              <div className="odd yes"><div className="label">{yes.label}</div><div className="pct">{fmtPct(yes.price)}</div></div>
              <div className="odd no"><div className="label">{no.label}</div><div className="pct">{fmtPct(no.price)}</div></div>
            </div>
            <div className="meta-row">
              <span>מקור הכרעה: {market.resolutionSource}</span>
              <span>סגירה: {fmtDate(market.closeAt)}</span>
            </div>
          </div>

          <div className="card section-gap">
            <div className="row-between">
              <h3>גרף מחיר <span className="live-dot" /></h3>
              <span className="tag">{yes.label} לאורך זמן</span>
            </div>
            <PriceChart history={history} outcomes={market.outcomes} />
          </div>
        </div>

        {/* עמודה שמאלית: מסחר / סטטוס + פוזיציה + עסקאות */}
        <div>
          {market.status === 'OPEN'
            ? <TradePanel market={market} onTraded={onTraded} />
            : <ClosedPanel market={market} />}

          {positions.length > 0 && <MyPosition positions={positions} />}

          <div className="card section-gap">
            <h3>עסקאות אחרונות <span className="live-dot" /></h3>
            {trades.length ? (
              <table>
                <thead><tr><th>תוצאה</th><th>פעולה</th><th>יחידות</th><th>מחיר</th><th>מתי</th></tr></thead>
                <tbody>
                  {trades.map((t) => (
                    <tr key={t.id}>
                      <td>{t.outcomeLabel}</td>
                      <td className={t.side === 'BUY' ? 'pos' : 'neg'}>{t.side === 'BUY' ? 'קנייה' : 'מכירה'}</td>
                      <td>{fmtPts(t.shares)}</td>
                      <td>{fmtPct(t.price)}</td>
                      <td>{timeAgo(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="empty">אין עדיין עסקאות</div>}
          </div>
        </div>
      </div>
    </>
  );
}

/** ClosedPanel — מוצג כשהשוק אינו פתוח למסחר (סגור/הוכרע/בוטל). */
function ClosedPanel({ market }) {
  let txt = 'השוק סגור למסחר.';
  if (market.status === 'RESOLVED') {
    const w = market.outcomes.find((o) => o.id === market.resolvedOutcomeId);
    txt = `השוק הוכרע. התוצאה הזוכה: "${w ? w.label : ''}". כל יחידה זוכה שולמה כ-1 נקודה.`;
  } else if (market.status === 'CANCELLED') {
    txt = 'השוק בוטל וכל ההשקעות הוחזרו למשתתפים.';
  }
  return <div className="card"><h3>סטטוס</h3><p style={{ color: 'var(--muted)' }}>{txt}</p></div>;
}

/** MyPosition — מציג את הפוזיציות של המשתמש בשוק זה ורווח/הפסד משוער. */
function MyPosition({ positions }) {
  return (
    <div className="card section-gap">
      <h3>הפוזיציה שלי</h3>
      <table>
        <thead><tr><th>תוצאה</th><th>יחידות</th><th>עלות</th><th>שווי</th><th>רווח/הפסד</th></tr></thead>
        <tbody>
          {positions.map((p) => (
            <tr key={p.outcomeId}>
              <td>{p.outcomeLabel}</td>
              <td>{fmtPts(p.shares)}</td>
              <td>{fmtPts(p.costBasis)}</td>
              <td>{fmtPts(p.currentValue)}</td>
              <td className={p.pnl >= 0 ? 'pos' : 'neg'}>{p.pnl >= 0 ? '+' : ''}{fmtPts(p.pnl)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
