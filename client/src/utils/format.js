/* ============================================================================
 *  format.js — פונקציות עזר לעיצוב מספרים, אחוזים ותאריכים בעברית.
 * ==========================================================================*/

/** fmtPts — עיצוב נקודות (מספרים) בפורמט מקומי. */
export const fmtPts = (x) =>
  Number(x || 0).toLocaleString('he-IL', { maximumFractionDigits: 2 });

/** fmtPct — הצגת מחיר כהסתברות באחוזים (0.63 → "63.0%"). */
export const fmtPct = (p) => (Number(p || 0) * 100).toFixed(1) + '%';

/** statusText — תרגום קוד סטטוס שוק לעברית. */
export const statusText = (s) =>
  ({ OPEN: 'פתוח למסחר', CLOSED: 'סגור', RESOLVED: 'הוכרע', CANCELLED: 'בוטל' }[s] || s);

/** timeAgo — ממיר חותמת זמן (ISO) ל"לפני X" קריא. */
export function timeAgo(iso) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (d < 60) return 'לפני ' + d + ' שניות';
  if (d < 3600) return 'לפני ' + Math.floor(d / 60) + ' דקות';
  if (d < 86400) return 'לפני ' + Math.floor(d / 3600) + ' שעות';
  return 'לפני ' + Math.floor(d / 86400) + ' ימים';
}

/** fmtDate — תאריך ושעה קצרים. */
export const fmtDate = (iso) =>
  new Date(iso).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' });

/** toLocalInput — ממיר תאריך לפורמט המתאים לשדה datetime-local. */
export function toLocalInput(date) {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}
