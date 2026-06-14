import { useNavigate } from 'react-router-dom';
import { fmtPts, fmtPct, statusText, fmtDate } from '../utils/format';

/**
 * MarketCard — כרטיס שוק לתצוגת הרשימה: קטגוריה, שאלה, מחירי "כן"/"לא",
 * פס סיכויים, נפח, וסטטוס. לחיצה מנווטת לעמוד השוק.
 */
export default function MarketCard({ market }) {
  const navigate = useNavigate();
  const [yes, no] = market.outcomes;          // שוק בינארי: תוצאה ראשונה=כן, שנייה=לא
  const yesPct = (yes.price * 100).toFixed(1);

  return (
    <div className="card market-card" onClick={() => navigate('/markets/' + market.id)}>
      <div className="row-between">
        <span className="market-cat">{market.category}</span>
        <span className={'status ' + market.status}>{statusText(market.status)}</span>
      </div>

      <div className="market-q">{market.title}</div>

      <div className="odds">
        <div className="odd yes">
          <div className="label">{yes.label}</div>
          <div className="pct">{fmtPct(yes.price)}</div>
        </div>
        <div className="odd no">
          <div className="label">{no.label}</div>
          <div className="pct">{fmtPct(no.price)}</div>
        </div>
      </div>

      <div className="bar"><span style={{ width: yesPct + '%' }} /></div>

      <div className="meta-row">
        <span>📊 {market.tradeCount} עסקאות · נפח {fmtPts(market.volume)}</span>
        <span>נסגר {fmtDate(market.closeAt)}</span>
      </div>
    </div>
  );
}
