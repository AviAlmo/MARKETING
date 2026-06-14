/* ============================================================================
 *  engine.js — מנוע התמחור האלגוריתמי (החלק המרכזי בפרויקט)
 * ----------------------------------------------------------------------------
 *  המנוע מבוסס על LMSR (Logarithmic Market Scoring Rule) — נוסחה מקובלת
 *  לשוקי תחזיות (Hanson). היא מבטיחה שלוש תכונות שנדרשו במסמך:
 *    1. המחירים תמיד בטווח (0,1) וסכומם בדיוק 1  → ניתנים לפירוש כהסתברויות.
 *    2. המחיר עולה כשקונים תוצאה, ויורד כשמוכרים/קונים תוצאה אחרת (ביקוש/היצע).
 *    3. פרמטר נזילות b: ככל ש-b גדול יותר, עסקה בודדת מזיזה את המחיר פחות.
 *
 *  ----- המתמטיקה -----
 *  לכל שוק יש וקטור כמויות  q = (q_yes, q_no, ...) — כמה יחידות "נקנו" מכל צד.
 *
 *  פונקציית העלות (Cost Function):
 *        C(q) = b * ln( Σ_i exp(q_i / b) )
 *
 *  מחיר (= הסתברות) של תוצאה i:
 *        p_i = exp(q_i / b) / Σ_j exp(q_j / b)
 *
 *  עלות קניית Δ יחידות מתוצאה i  =  C(q + Δ·e_i) − C(q)
 *  (e_i = וקטור יחידה בכיוון i). מכירה = Δ שלילי, וההכנסה = C(q) − C(q_new).
 *
 *  בהכרעה: כל יחידה של התוצאה המנצחת שווה 1 נקודה; יחידות מפסידות שוות 0.
 * ==========================================================================*/

const Engine = (function () {
  'use strict';

  /* ---------------------------------------------------------------------------
   * qVector — ממיר את מצב השוק (map של outcomeId→shares) למערך מסודר לפי
   * סדר התוצאות של השוק. כך הנוסחאות עובדות בצורה אחידה גם לשווקים לא-בינאריים.
   * ------------------------------------------------------------------------- */
  function qVector(market) {
    return market.outcomes.map((o) => market.q[o.id] || 0);
  }

  /* ---------------------------------------------------------------------------
   * cost — פונקציית העלות של LMSR:  C(q) = b·ln(Σ exp(q_i/b)).
   * משתמשים בטריק "logsumexp" (חיסור המקסימום) למניעת גלישה נומרית (overflow)
   * כאשר q_i/b גדול.
   * ------------------------------------------------------------------------- */
  function cost(q, b) {
    const max = Math.max.apply(null, q.map((x) => x / b));
    let sum = 0;
    for (const x of q) sum += Math.exp(x / b - max);
    return b * (max + Math.log(sum));
  }

  /* ---------------------------------------------------------------------------
   * prices — מחזיר וקטור מחירים (הסתברויות) לכל התוצאות.
   * p_i = exp(q_i/b) / Σ exp(q_j/b). שוב עם ייצוב נומרי. הסכום תמיד = 1.
   * ------------------------------------------------------------------------- */
  function prices(q, b) {
    const max = Math.max.apply(null, q.map((x) => x / b));
    const exps = q.map((x) => Math.exp(x / b - max));
    const sum = exps.reduce((a, c) => a + c, 0);
    return exps.map((e) => e / sum);
  }

  /* ---------------------------------------------------------------------------
   * marketPrices — נוחות: מקבל שוק ומחזיר אובייקט { outcomeId: price }.
   * זה המחיר ה"נוכחי" שמוצג למשתמש (לפי המסמך: המחיר ≈ ההסתברות).
   * ------------------------------------------------------------------------- */
  function marketPrices(market) {
    const p = prices(qVector(market), market.liquidity);
    const out = {};
    market.outcomes.forEach((o, i) => { out[o.id] = p[i]; });
    return out;
  }

  /* ---------------------------------------------------------------------------
   * quote — מחשב הצעת מחיר לעסקה *לפני* ביצועה, מבלי לשנות דבר.
   * מחזיר: עלות/הכנסה כוללת, מחיר ממוצע ליחידה, והמחיר החדש של התוצאה אחרי העסקה.
   * זהו ה"הסבר" שדרש המסמך: כיצד מחושבת עלות הקנייה לפני ואחרי עסקה.
   *
   *   market     – אובייקט השוק
   *   outcomeId  – התוצאה שקונים/מוכרים
   *   shares     – כמות יחידות (חיובי = קנייה, ולמכירה נשתמש ב-side)
   *   side       – 'BUY' או 'SELL'
   * ------------------------------------------------------------------------- */
  function quote(market, outcomeId, shares, side) {
    const b = market.liquidity;
    const idx = market.outcomes.findIndex((o) => o.id === outcomeId);
    const q = qVector(market);

    const before = cost(q, b);
    const delta = side === 'SELL' ? -shares : shares; // מכירה מורידה את q
    const qNew = q.slice();
    qNew[idx] += delta;
    const after = cost(qNew, b);

    // עלות קנייה = הפרש העלויות; הכנסה ממכירה = ההפרש החיובי שמתקבל למוכר.
    const totalCost = side === 'SELL' ? before - after : after - before;
    const avgPrice = shares > 0 ? totalCost / shares : 0;
    const newPrice = prices(qNew, b)[idx];

    return {
      totalCost: Math.max(0, totalCost), // אף פעם לא שלילי
      avgPrice,
      newPrice,
      priceBefore: prices(q, b)[idx],
    };
  }

  /* ---------------------------------------------------------------------------
   * recordPrice — מתעד נקודת מחיר עבור כל תוצאה (להיסטוריה ולגרפים).
   * נקרא אחרי כל עסקה ובעת יצירת/הכרעת שוק.
   * ------------------------------------------------------------------------- */
  function recordPrice(market) {
    const p = marketPrices(market);
    const ts = Date.now();
    market.outcomes.forEach((o) => {
      Store.appendPrice({ marketId: market.id, outcomeId: o.id, price: p[o.id], ts });
    });
  }

  /* ===========================================================================
   *  buy — ביצוע עסקת קנייה.
   *  שלבים (מומשים כ"טרנזקציה" לוגית: בודקים הכל, ורק אז משנים מצב יחד):
   *    1. ולידציות: שוק פתוח, כמות חוקית, יתרה מספקת.
   *    2. חישוב עלות ומחיר חדש דרך quote.
   *    3. עדכון: יתרת המשתמש, וקטור q של השוק, פוזיציה, ובסיס העלות.
   *    4. רישום: עסקה (trade), תנועת ארנק, נקודת מחיר חדשה.
   *  ב-JavaScript הריצה היא חד-תהליכית ולכן הפעולה אטומית מטבעה (אין מצב ביניים
   *  גלוי), בדיוק כפי שטרנזקציה במסד הנתונים מבטיחה בצד השרת.
   * =========================================================================*/
  function buy(user, market, outcomeId, shares) {
    if (market.status !== 'OPEN') throw new Error('השוק אינו פתוח למסחר.');
    if (!(shares > 0)) throw new Error('כמות היחידות חייבת להיות חיובית.');

    const qt = quote(market, outcomeId, shares, 'BUY');
    if (qt.totalCost > user.balance + 1e-9) {
      throw new Error('אין יתרה מספקת לביצוע הקנייה.'); // מניעת יתרה שלילית
    }

    // (3) עדכון מצב השוק: מוסיפים את היחידות שנקנו לווקטור q
    const idx = market.outcomes.findIndex((o) => o.id === outcomeId);
    market.q[outcomeId] = (market.q[outcomeId] || 0) + shares;
    market.volume = (market.volume || 0) + qt.totalCost; // נפח מסחר מצטבר

    // עדכון יתרת המשתמש
    user.balance = round2(user.balance - qt.totalCost);

    // עדכון/יצירת פוזיציה + בסיס עלות (לחישוב רווח/הפסד עתידי)
    upsertPosition(user.id, market.id, outcomeId, shares, qt.totalCost);

    // (4) רישומי לוג
    const trade = {
      id: Store.uid('t'),
      userId: user.id, marketId: market.id, outcomeId,
      side: 'BUY', shares, price: round4(qt.avgPrice), cost: round2(qt.totalCost),
      balanceAfter: user.balance, ts: Date.now(),
    };
    Store.appendTrade(trade);
    Store.appendWallet({
      id: Store.uid('w'), userId: user.id, type: 'BUY',
      amount: -round2(qt.totalCost), balanceAfter: user.balance,
      ref: market.id, ts: Date.now(),
    });

    Store.upsertUser(user);
    Store.upsertMarket(market);
    recordPrice(market);
    return trade;
  }

  /* ===========================================================================
   *  sell — ביצוע עסקת מכירה (סוגר חלק מהפוזיציה).
   *  לא ניתן למכור יותר יחידות ממה שמחזיקים (דרישת המסמך).
   * =========================================================================*/
  function sell(user, market, outcomeId, shares) {
    if (market.status !== 'OPEN') throw new Error('השוק אינו פתוח למסחר.');
    if (!(shares > 0)) throw new Error('כמות היחידות חייבת להיות חיובית.');

    const pos = Store.getPosition(user.id, market.id, outcomeId);
    if (!pos || pos.shares + 1e-9 < shares) {
      throw new Error('אין לך מספיק יחידות למכירה.'); // מניעת מכירת מה שאין
    }

    const qt = quote(market, outcomeId, shares, 'SELL');

    // עדכון מצב השוק: מורידים את היחידות שנמכרו
    market.q[outcomeId] = (market.q[outcomeId] || 0) - shares;
    market.volume = (market.volume || 0) + qt.totalCost;

    // המוכר מקבל את ההכנסה לארנק
    user.balance = round2(user.balance + qt.totalCost);

    // הקטנת הפוזיציה ובסיס העלות באופן יחסי
    reducePosition(pos, shares);

    const trade = {
      id: Store.uid('t'),
      userId: user.id, marketId: market.id, outcomeId,
      side: 'SELL', shares, price: round4(qt.avgPrice), cost: round2(qt.totalCost),
      balanceAfter: user.balance, ts: Date.now(),
    };
    Store.appendTrade(trade);
    Store.appendWallet({
      id: Store.uid('w'), userId: user.id, type: 'SELL',
      amount: round2(qt.totalCost), balanceAfter: user.balance,
      ref: market.id, ts: Date.now(),
    });

    Store.upsertUser(user);
    Store.upsertMarket(market);
    recordPrice(market);
    return trade;
  }

  /* ---------------------------------------------------------------------------
   * upsertPosition — מוסיף יחידות לפוזיציה קיימת או יוצר חדשה, וצובר בסיס עלות.
   * בסיס העלות (costBasis) הוא סך הנקודות ששולמו על היחידות שמוחזקות כעת —
   * משמש לחישוב רווח/הפסד.
   * ------------------------------------------------------------------------- */
  function upsertPosition(userId, marketId, outcomeId, shares, cost) {
    const arr = Store.getPositions();
    let p = arr.find((x) => x.userId === userId && x.marketId === marketId && x.outcomeId === outcomeId);
    if (!p) {
      p = { id: Store.uid('p'), userId, marketId, outcomeId, shares: 0, costBasis: 0 };
      arr.push(p);
    }
    p.shares += shares;
    p.costBasis += cost;
    Store.setPositions(arr);
  }

  /* ---------------------------------------------------------------------------
   * reducePosition — מקטין פוזיציה במכירה. בסיס העלות יורד באופן יחסי לכמות
   * הנמכרת, כך שהממוצע נשמר. נשמר חזרה ל-DB.
   * ------------------------------------------------------------------------- */
  function reducePosition(pos, shares) {
    const arr = Store.getPositions();
    const p = arr.find((x) => x.id === pos.id);
    const ratio = shares / p.shares;
    p.costBasis = round2(p.costBasis * (1 - ratio));
    p.shares = round4(p.shares - shares);
    if (p.shares < 1e-6) { p.shares = 0; p.costBasis = 0; }
    Store.setPositions(arr);
  }

  /* ===========================================================================
   *  resolveMarket — הכרעת שוק (Settlement) ע"י מנהל מערכת.
   *  שלבים:
   *    1. מסמנים את השוק כ-RESOLVED ושומרים את התוצאה המנצחת.
   *    2. לכל פוזיציה: יחידות של התוצאה המנצחת משלמות 1 נקודה ליחידה; מפסידות 0.
   *    3. מזכים את הזוכים בארנק + רושמים תנועת ארנק מסוג PAYOUT.
   *    4. מעדכנים את מדד האמינות של כל משתתף (ראו updateReliability).
   * =========================================================================*/
  function resolveMarket(market, winningOutcomeId, adminId) {
    if (market.status !== 'OPEN' && market.status !== 'CLOSED') {
      throw new Error('ניתן להכריע רק שוק פתוח או סגור.');
    }
    market.status = 'RESOLVED';
    market.resolvedOutcomeId = winningOutcomeId;
    market.resolvedAt = Date.now();
    Store.upsertMarket(market);

    Store.setResolutions(
      Store.getResolutions().concat([{
        id: Store.uid('r'), marketId: market.id, outcomeId: winningOutcomeId,
        resolvedBy: adminId, ts: Date.now(),
      }])
    );

    // טוענים את כל הפוזיציות *פעם אחת* ומשנים את אותם אובייקטים, כדי שהאיפוס
    // אכן יישמר בסוף (setPositions על אותו מערך). זו ה"טרנזקציה" של ההכרעה.
    const allPositions = Store.getPositions();
    const byUser = {};
    allPositions
      .filter((p) => p.marketId === market.id)
      .forEach((p) => { (byUser[p.userId] = byUser[p.userId] || []).push(p); });

    Object.keys(byUser).forEach((userId) => {
      const user = Store.findUser(userId);
      if (!user) return;
      const userPos = byUser[userId];

      // (2)+(3) תשלום זכייה: יחידה מנצחת = 1 נקודה, יחידה מפסידה = 0.
      let payout = 0;
      userPos.forEach((p) => {
        p.origShares = p.shares; // נשמר לחישוב מדד האמינות לפני האיפוס
        if (p.outcomeId === winningOutcomeId) payout += p.shares * 1.0;
        p.shares = 0; p.costBasis = 0; // היחידות מומשו עם ההכרעה
      });
      if (payout > 0) {
        user.balance = round2(user.balance + payout);
        Store.appendWallet({
          id: Store.uid('w'), userId, type: 'PAYOUT',
          amount: round2(payout), balanceAfter: user.balance,
          ref: market.id, ts: Date.now(),
        });
      }

      // (4) עדכון מדד האמינות לפי האם המשתמש "צדק"
      updateReliability(user, userPos, winningOutcomeId);
      Store.upsertUser(user);
    });

    Store.setPositions(allPositions); // שמירת הפוזיציות המאופסות
    recordPrice(market);
  }

  /* ===========================================================================
   *  updateReliability — מדד האמינות / הדיוק ההיסטורי ("הטוויסט החישובי").
   *  הרעיון: לאחר הכרעה בודקים אם המשתמש "חזה נכון" — כלומר אם החזיק יותר
   *  יחידות בתוצאה המנצחת מאשר בתוצאות המפסידות.
   *    resolvedCount – בכמה שווקים שהוכרעו השתתף.
   *    correctCount  – בכמה מהם ניחש נכון.
   *    reliability   – אחוז הדיוק = correctCount / resolvedCount.
   *  כך נבנית טבלת המובילים של "המשתמשים החזקים".
   * =========================================================================*/
  function updateReliability(user, userPositions, winningOutcomeId) {
    // משתמשים ב-origShares שנשמר ב-resolveMarket רגע לפני איפוס הפוזיציות.
    let winShares = 0, loseShares = 0;
    userPositions.forEach((p) => {
      const s = p.origShares || 0;
      if (p.outcomeId === winningOutcomeId) winShares += s; else loseShares += s;
    });

    user.resolvedCount = (user.resolvedCount || 0) + 1;
    // "ניחוש נכון" = החזיק יותר יחידות בתוצאה המנצחת מאשר במפסידות.
    if (winShares > loseShares) user.correctCount = (user.correctCount || 0) + 1;
    user.reliability = user.resolvedCount > 0
      ? user.correctCount / user.resolvedCount : 0;
  }

  /* ===========================================================================
   *  cancelMarket — ביטול שוק. כל המשתתפים מקבלים החזר של בסיס העלות שלהם
   *  (מה שהוציאו נטו), והפוזיציות מתאפסות. השוק עובר למצב CANCELLED.
   * =========================================================================*/
  function cancelMarket(market) {
    if (market.status === 'RESOLVED') throw new Error('לא ניתן לבטל שוק שכבר הוכרע.');
    market.status = 'CANCELLED';
    market.resolvedAt = Date.now();
    Store.upsertMarket(market);

    const allPositions = Store.getPositions();
    const byUser = {};
    allPositions
      .filter((p) => p.marketId === market.id)
      .forEach((p) => { (byUser[p.userId] = byUser[p.userId] || []).push(p); });

    Object.keys(byUser).forEach((userId) => {
      const user = Store.findUser(userId);
      if (!user) return;
      let refund = 0;
      byUser[userId].forEach((p) => { refund += p.costBasis; p.shares = 0; p.costBasis = 0; });
      if (refund > 0) {
        user.balance = round2(user.balance + refund);
        Store.appendWallet({
          id: Store.uid('w'), userId, type: 'REFUND',
          amount: round2(refund), balanceAfter: user.balance, ref: market.id, ts: Date.now(),
        });
        Store.upsertUser(user);
      }
    });
    Store.setPositions(allPositions); // שמירת הפוזיציות המאופסות
  }

  /* ---------------------------------------------------------------------------
   * round2 / round4 — עיגול עזר למניעת שגיאות נקודה צפה (נקודות / מחירים).
   * ------------------------------------------------------------------------- */
  function round2(x) { return Math.round(x * 100) / 100; }
  function round4(x) { return Math.round(x * 10000) / 10000; }

  // ממשק ציבורי של המנוע
  return {
    cost, prices, marketPrices, quote, recordPrice,
    buy, sell, resolveMarket, cancelMarket, updateReliability,
    round2, round4,
  };
})();
