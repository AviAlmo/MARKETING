import { useEffect, useRef } from 'react';

// צבעים לכל תוצאה (ירוק=כן, אדום=לא, ואחר כך נוספים).
const COLORS = ['#22c55e', '#ef4444', '#6366f1', '#f59e0b'];

/**
 * PriceChart — מצייר על Canvas את התפתחות מחירי התוצאות לאורך זמן.
 * הציר האנכי = הסתברות (0..1), הציר האופקי = זמן.
 *
 *   history  – מערך נקודות { outcomeId, price, ts }
 *   outcomes – רשימת התוצאות (לקביעת סדר/צבע)
 */
export default function PriceChart({ history, outcomes }) {
  const canvasRef = useRef(null);

  // draw — לוגיקת הציור; מופעלת מחדש בכל שינוי בהיסטוריה.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth || 600;
    const H = 220;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const pad = { l: 38, r: 10, t: 10, b: 22 };
    const plotW = W - pad.l - pad.r;
    const plotH = H - pad.t - pad.b;

    // קווי רשת + תוויות אחוזים
    ctx.strokeStyle = 'rgba(255,255,255,.08)';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Segoe UI';
    ctx.textAlign = 'right';
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      const y = pad.t + plotH * (1 - v);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
      ctx.fillText(v * 100 + '%', pad.l - 6, y + 4);
    });

    if (!history || history.length === 0) return;

    const times = history.map((p) => new Date(p.ts).getTime());
    const tMin = Math.min(...times);
    const tMax = Math.max(...times);
    const xOf = (t) => (tMax === tMin ? pad.l + plotW : pad.l + plotW * ((t - tMin) / (tMax - tMin)));
    const yOf = (price) => pad.t + plotH * (1 - price);

    // קו נפרד לכל תוצאה
    outcomes.forEach((o, i) => {
      const series = history
        .filter((p) => p.outcomeId === o.id)
        .sort((a, b) => new Date(a.ts) - new Date(b.ts));
      if (series.length === 0) return;
      ctx.strokeStyle = COLORS[i % COLORS.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = xOf(new Date(pt.ts).getTime());
        const y = yOf(pt.price);
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
  }, [history, outcomes]);

  return <canvas ref={canvasRef} height={220} style={{ width: '100%', display: 'block' }} />;
}
