/* ============================================================================
 *  sse.js — חיבור ל-Server-Sent Events של השרת (עדכונים בזמן אמת).
 *  פותח EventSource לכתובת /api/stream ומאזין לאירועים שהשרת משדר:
 *  עסקאות חדשות, עדכוני מחיר, סגירת/הכרעת שווקים.
 * ==========================================================================*/

import { API_BASE } from './client';

// שמות האירועים שהשרת משדר (SsePublisher בצד Java).
const EVENTS = ['trade', 'market', 'market-closed', 'market-resolved', 'market-cancelled'];

/**
 * openStream — פותח חיבור SSE ומפעיל את onEvent בכל אירוע נכנס.
 * מחזיר את אובייקט ה-EventSource כדי שאפשר יהיה לסגור אותו (close) ב-cleanup.
 *
 *   onEvent(eventName, data) – קולבק שמופעל לכל הודעה.
 */
export function openStream(onEvent) {
  const es = new EventSource(API_BASE + '/stream');
  EVENTS.forEach((name) => {
    es.addEventListener(name, (e) => {
      let data = null;
      try { data = JSON.parse(e.data); } catch { /* הודעה לא-JSON */ }
      onEvent(name, data);
    });
  });
  return es;
}
