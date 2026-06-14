import { useState, useEffect } from 'react';
import { api } from '../api/client';
import { fmtPts, fmtPct } from '../utils/format';

/**
 * TradePanel — פאנל ביצוע עסקה: בחירת תוצאה, כמות, הצעת מחיר חיה, וכפתורי קנייה/מכירה.
 * הצעת המחיר מחושבת בשרת (LMSR) ומוצגת לפני האישור.
 *
 *   market    – אובייקט השוק
 *   onTraded  – קולבק שמופעל אחרי עסקה מוצלחת (לרענון נתונים)
 */
export default function TradePanel({ market, onTraded }) {
  const [outcomeId, setOutcomeId] = useState(market.outcomes[0].id);
  const [shares, setShares] = useState(100);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // טוען הצעת מחיר (BUY) בכל שינוי של תוצאה/כמות — עם דיליי קצר (debounce).
  useEffect(() => {
    if (!(shares > 0)) { setQuote(null); return; }
    const t = setTimeout(async () => {
      try {
        const q = await api(`/markets/${market.id}/quote`, {
          method: 'POST',
          body: { outcomeId, shares: Number(shares), side: 'BUY' },
        });
        setQuote(q);
      } catch { setQuote(null); }
    }, 200);
    return () => clearTimeout(t);
  }, [outcomeId, shares, market.id]);

  // trade — מבצע קנייה או מכירה ומרענן את ההורה בסיום.
  const trade = async (side) => {
    setError('');
    setBusy(true);
    try {
      await api(`/markets/${market.id}/trade`, {
        method: 'POST',
        body: { outcomeId, shares: Number(shares), side },
      });
      onTraded && (await onTraded());
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <h3>ביצוע עסקה</h3>

      <div className="field">
        <label>תוצאה</label>
        <select value={outcomeId} onChange={(e) => setOutcomeId(Number(e.target.value))}>
          {market.outcomes.map((o) => (
            <option key={o.id} value={o.id}>{o.label} ({fmtPct(o.price)})</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label>כמות יחידות</label>
        <input type="number" min="1" step="1" value={shares}
               onChange={(e) => setShares(e.target.value)} />
      </div>

      {quote && (
        <div className="card" style={{ background: 'var(--bg)', padding: 12 }}>
          <div className="meta-row" style={{ margin: 0 }}>
            <span>עלות קנייה משוערת</span><b>{fmtPts(quote.totalCost)} נק׳</b>
          </div>
          <div className="meta-row" style={{ margin: '6px 0 0' }}>
            <span>מחיר ממוצע ליחידה</span><b>{fmtPct(quote.avgPrice)}</b>
          </div>
          <div className="meta-row" style={{ margin: '6px 0 0' }}>
            <span>מחיר אחרי הקנייה</span><b>{fmtPct(quote.newPrice)}</b>
          </div>
        </div>
      )}

      {error && <div className="err">{error}</div>}

      <div className="btn-row section-gap">
        <button className="btn yes block" disabled={busy} onClick={() => trade('BUY')}>קנייה</button>
        <button className="btn ghost block" disabled={busy} onClick={() => trade('SELL')}>מכירה</button>
      </div>
      <div className="hint">המחיר מחושב בשרת (LMSR) ברגע העסקה.</div>
    </div>
  );
}
