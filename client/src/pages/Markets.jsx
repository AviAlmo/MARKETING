import { useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';
import { openStream } from '../api/sse';
import MarketCard from '../components/MarketCard.jsx';

/**
 * Markets — דשבורד השווקים: רשת כרטיסים של כל השווקים.
 * נרשם ל-SSE כדי לרענן את הרשימה בזמן אמת בעת עסקאות/שינויי סטטוס.
 */
export default function Markets() {
  const [markets, setMarkets] = useState([]);
  const [loading, setLoading] = useState(true);

  // load — מאחזר את כל השווקים מהשרת.
  const load = useCallback(async () => {
    try {
      const data = await api('/markets');
      setMarkets(data);
    } finally {
      setLoading(false);
    }
  }, []);

  // טעינה ראשונית + הרשמה לעדכונים חיים (SSE).
  useEffect(() => {
    load();
    const es = openStream(() => load()); // כל אירוע מהשרת → רענון הרשימה
    return () => es.close();
  }, [load]);

  if (loading) return <div className="empty">טוען שווקים…</div>;

  return (
    <>
      <div className="page-title">שווקים <span className="live-dot" /></div>
      <div className="page-sub">מחיר כל תוצאה משקף את ההסתברות שהשוק מייחס לה</div>

      <div className="grid cols-auto">
        {markets.length
          ? markets.map((m) => <MarketCard key={m.id} market={m} />)
          : <div className="empty">אין שווקים עדיין</div>}
      </div>
    </>
  );
}
