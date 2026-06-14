/* ============================================================================
 *  store.js — שכבת הנתונים (Data Layer)
 * ----------------------------------------------------------------------------
 *  אחראית על שמירה וטעינה של כל הישויות מ-localStorage, שמשמש כאן כתחליף
 *  ל-MySQL מהמסמך. כל ישות נשמרת כמערך JSON תחת מפתח משלה.
 *
 *  הישויות (בדיוק כפי שנדרש במסמך "כללי"):
 *    users         – משתמשים (כולל ארנק ומדד אמינות)
 *    markets       – שווקים (כולל תוצאות אפשריות ומצב מנוע ה-LMSR)
 *    trades        – עסקאות (מי קנה/מכר, באיזה שוק, איזו תוצאה, כמות, מחיר, יתרה)
 *    positions     – פוזיציות משתמשים (כמה יחידות מחזיק כל משתמש בכל תוצאה)
 *    wallet        – תנועות ארנק (הפקדה ראשונית, קנייה, מכירה, זכייה, החזר)
 *    priceHistory  – היסטוריית מחירים (לגרפים)
 *    resolutions   – הכרעות שווקים (איזו תוצאה ניצחה ומי הכריע)
 * ==========================================================================*/

const Store = (function () {
  'use strict';

  // מפתחות ה-localStorage לכל "טבלה"
  const KEYS = {
    users: 'pm_users',
    markets: 'pm_markets',
    trades: 'pm_trades',
    positions: 'pm_positions',
    wallet: 'pm_wallet',
    priceHistory: 'pm_pricehist',
    resolutions: 'pm_resolutions',
    session: 'pm_session',
    seeded: 'pm_seeded',
  };

  // הסכום ההתחלתי שמקבל כל משתמש חדש (דרישת המסמך: לדוגמה 10,000 נקודות)
  const INITIAL_BALANCE = 10000;

  /* ---------------------------------------------------------------------------
   * uid — מחולל מזהים ייחודיים פשוט (תחליף ל-AUTO_INCREMENT / UUID).
   * משלב חותמת זמן, מונה ומספר אקראי כדי להבטיח ייחודיות בתוך הדפדפן.
   * ------------------------------------------------------------------------- */
  let _counter = 0;
  function uid(prefix) {
    _counter += 1;
    return (prefix || 'id') + '_' + Date.now().toString(36) + _counter.toString(36) +
           Math.floor(Math.random() * 1e6).toString(36);
  }

  /* ---------------------------------------------------------------------------
   * load / save — קריאה וכתיבה גנריות של "טבלה" שלמה ל-localStorage.
   * כל פעולת שמירה גם משדרת אירוע (ראו broadcast) לעדכון חי של לשוניות אחרות.
   * ------------------------------------------------------------------------- */
  function load(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch (e) {
      return [];
    }
  }
  function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  /* ---------------------------------------------------------------------------
   * גישה נוחה לכל ישות: getX מחזיר את המערך, setX שומר אותו.
   * ------------------------------------------------------------------------- */
  const api = {
    KEYS,
    INITIAL_BALANCE,
    uid,

    getUsers: () => load(KEYS.users),
    setUsers: (v) => save(KEYS.users, v),

    getMarkets: () => load(KEYS.markets),
    setMarkets: (v) => save(KEYS.markets, v),

    getTrades: () => load(KEYS.trades),
    setTrades: (v) => save(KEYS.trades, v),

    getPositions: () => load(KEYS.positions),
    setPositions: (v) => save(KEYS.positions, v),

    getWallet: () => load(KEYS.wallet),
    setWallet: (v) => save(KEYS.wallet, v),

    getPriceHistory: () => load(KEYS.priceHistory),
    setPriceHistory: (v) => save(KEYS.priceHistory, v),

    getResolutions: () => load(KEYS.resolutions),
    setResolutions: (v) => save(KEYS.resolutions, v),

    /* -------------------------------------------------------------------------
     * findUser / findMarket — אחזור ישות בודדת לפי מזהה.
     * ----------------------------------------------------------------------- */
    findUser(id) {
      return api.getUsers().find((u) => u.id === id) || null;
    },
    findUserByLogin(login) {
      // מאפשר התחברות לפי שם משתמש או אימייל (לא תלוי רישיות)
      const l = String(login || '').trim().toLowerCase();
      return api.getUsers().find(
        (u) => u.username.toLowerCase() === l || u.email.toLowerCase() === l
      ) || null;
    },
    findMarket(id) {
      return api.getMarkets().find((m) => m.id === id) || null;
    },

    /* -------------------------------------------------------------------------
     * upsertUser / upsertMarket — שמירת ישות בודדת (עדכון אם קיימת, אחרת הוספה).
     * מדמה INSERT ... ON DUPLICATE KEY UPDATE.
     * ----------------------------------------------------------------------- */
    upsertUser(user) {
      const arr = api.getUsers();
      const i = arr.findIndex((u) => u.id === user.id);
      if (i >= 0) arr[i] = user; else arr.push(user);
      api.setUsers(arr);
    },
    upsertMarket(market) {
      const arr = api.getMarkets();
      const i = arr.findIndex((m) => m.id === market.id);
      if (i >= 0) arr[i] = market; else arr.push(market);
      api.setMarkets(arr);
    },

    /* -------------------------------------------------------------------------
     * getPosition — מאחזר את הפוזיציה של משתמש בתוצאה מסוימת (או יוצר ריקה).
     * פוזיציה = כמות היחידות שהמשתמש מחזיק + בסיס העלות (לחישוב רווח/הפסד).
     * ----------------------------------------------------------------------- */
    getPosition(userId, marketId, outcomeId) {
      return api.getPositions().find(
        (p) => p.userId === userId && p.marketId === marketId && p.outcomeId === outcomeId
      ) || null;
    },
    userPositions(userId) {
      return api.getPositions().filter((p) => p.userId === userId && p.shares > 1e-9);
    },

    /* -------------------------------------------------------------------------
     * appendTrade / appendWallet / appendPrice — הוספת רשומות לוג (append-only).
     * דרישת המסמך: לשמור ב-DB את כל העסקאות ותנועות הארנק.
     * ----------------------------------------------------------------------- */
    appendTrade(trade) {
      const arr = api.getTrades();
      arr.push(trade);
      api.setTrades(arr);
    },
    appendWallet(movement) {
      const arr = api.getWallet();
      arr.push(movement);
      api.setWallet(arr);
    },
    appendPrice(point) {
      const arr = api.getPriceHistory();
      arr.push(point);
      api.setPriceHistory(arr);
    },

    /* -------------------------------------------------------------------------
     * session — שמירת המשתמש המחובר (מזהה בלבד) כדי לשמר התחברות בין רענונים.
     * ----------------------------------------------------------------------- */
    setSession(userId) {
      localStorage.setItem(KEYS.session, userId || '');
    },
    getSession() {
      const id = localStorage.getItem(KEYS.session);
      return id ? api.findUser(id) : null;
    },
    clearSession() {
      localStorage.removeItem(KEYS.session);
    },

    /* -------------------------------------------------------------------------
     * hashPassword — גיבוב פשוט של סיסמה (דמו בלבד!).
     * בשרת אמיתי היינו משתמשים ב-bcrypt/argon2. כאן רק כדי לא לשמור טקסט גלוי.
     * ----------------------------------------------------------------------- */
    hashPassword(pw) {
      let h = 5381;
      const salt = 'predictpoints_demo_salt';
      const s = salt + pw;
      for (let i = 0; i < s.length; i++) {
        h = ((h << 5) + h + s.charCodeAt(i)) | 0; // h*33 + c
      }
      return 'h' + (h >>> 0).toString(16);
    },
  };

  return api;
})();
