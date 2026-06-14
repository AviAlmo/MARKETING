/* ============================================================================
 *  client.js — עטיפת fetch לקריאות ל-API של השרת (Spring Boot).
 *  מוסיף אוטומטית את טוקן ההתחברות לכל בקשה, ומטפל בשגיאות בצורה אחידה.
 * ==========================================================================*/

// כתובת בסיס ל-API. ניתן לעקוף עם משתנה סביבה VITE_API_BASE.
export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api';

const TOKEN_KEY = 'pp_token';

/** getToken — קורא את הטוקן השמור בדפדפן. */
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}
/** setToken — שומר/מוחק את הטוקן. */
export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

/**
 * api — מבצע בקשת HTTP ל-API ומחזיר את גוף התשובה כ-JSON.
 * זורק Error עם הודעת השרת אם הסטטוס אינו תקין (לטיפול ב-UI).
 *
 *   path   – הנתיב היחסי (לדוגמה "/markets")
 *   method – שיטת HTTP (ברירת מחדל GET)
 *   body   – גוף הבקשה (יומר ל-JSON)
 */
export async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;

  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error((data && data.error) || ('שגיאת שרת (' + res.status + ')'));
  }
  return data;
}
