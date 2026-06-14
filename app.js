/* ============================================================================
 *  app.js — ממשק המשתמש, הניתוב, הגרפים והעדכונים החיים.
 * ----------------------------------------------------------------------------
 *  אחראי על:
 *    • ולידציה והרשמה/התחברות
 *    • ניתוב (hash routing) בין המסכים
 *    • רינדור כל המסכים: שווקים, עמוד שוק, דשבורד אישי, דשבורד ניהול, מובילים
 *    • ביצוע קנייה/מכירה דרך המנוע (engine.js)
 *    • גרף מחירים על Canvas
 *    • עדכוני "זמן אמת" דרך BroadcastChannel (מקביל ל-SSE מהמסמך)
 * ==========================================================================*/

(function () {
  'use strict';

  /* ===========================  כלי עזר כלליים  =========================== */

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // escape — מנקה טקסט מהמשתמש למניעת XSS לפני הזרקה ל-HTML.
  function escape(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // fmtPts — עיצוב נקודות (מספרים) בפורמט מקומי עברי.
  const fmtPts = (x) => Number(x || 0).toLocaleString('he-IL', { maximumFractionDigits: 2 });
  // fmtPct — הצגת מחיר כהסתברות באחוזים (לדוגמה 0.63 → "63.0%").
  const fmtPct = (p) => (p * 100).toFixed(1) + '%';

  // timeAgo — ממיר חותמת זמן ל"לפני X" קריא.
  function timeAgo(ts) {
    const d = Math.floor((Date.now() - ts) / 1000);
    if (d < 60) return 'לפני ' + d + ' שניות';
    if (d < 3600) return 'לפני ' + Math.floor(d / 60) + ' דקות';
    if (d < 86400) return 'לפני ' + Math.floor(d / 3600) + ' שעות';
    return 'לפני ' + Math.floor(d / 86400) + ' ימים';
  }
  // fmtDate — תאריך קצר וברור.
  const fmtDate = (ts) => new Date(ts).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' });

  // toast — הודעה צפה קצרה (הצלחה/שגיאה).
  let toastTimer;
  function toast(msg, type) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast ' + (type || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2600);
  }

  /* ===========================  ולידציה  =========================== */

  // validEmail — בדיקת תקינות אימייל בסיסית (דרישת המסמך).
  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }
  // passwordStrength — בדיקת חוזק סיסמה: לפחות 8 תווים, אות וספרה (דרישת המסמך).
  function passwordStrength(pw) {
    if (pw.length < 8) return 'הסיסמה חייבת להכיל לפחות 8 תווים.';
    if (!/[a-zA-Zא-ת]/.test(pw)) return 'הסיסמה חייבת להכיל לפחות אות אחת.';
    if (!/[0-9]/.test(pw)) return 'הסיסמה חייבת להכיל לפחות ספרה אחת.';
    return null; // תקין
  }

  /* ===========================  ערוץ עדכונים חי (SSE-like)  =================
   * BroadcastChannel משדר אירוע לכל הלשוניות הפתוחות בכל שינוי נתונים.
   * כך עדכוני מחיר, עסקאות חדשות וסגירת שווקים מתעדכנים בזמן אמת — בדיוק
   * הרעיון של SSE מהמסמך, רק בצד הלקוח (אין כאן שרת אמיתי).
   * ========================================================================*/
  const channel = ('BroadcastChannel' in window) ? new BroadcastChannel('predictpoints') : null;
  function broadcast() { if (channel) channel.postMessage({ t: Date.now() }); }

  // autoRender — ציור מחדש *אוטומטי* (מטיק/משידור), אך לא בזמן שהמשתמש מקליד
  // בשדה טופס — כדי לא לאפס את מה שהוא כותב. קריאות ידניות משתמשות ב-render רגיל.
  function autoRender() {
    const a = document.activeElement;
    if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
    render();
  }
  if (channel) channel.onmessage = autoRender;          // עדכון מלשונית אחרת
  window.addEventListener('storage', autoRender);       // גיבוי לעדכון חוצה-לשוניות

  /* ===========================  מצב האפליקציה  =========================== */

  let current = null; // המשתמש המחובר כעת (אובייקט)
  let authTab = 'login';

  /* ===========================  זרע נתונים (Seed)  =========================
   * יוצר מנהל מערכת, משתמשי דמו ושווקים לדוגמה בהרצה הראשונה, כדי שהאתר
   * ייראה "חי" מיד עם הכניסה (מחירים, נפח, היסטוריה וטבלת מובילים).
   * ======================================================================*/
  function seedIfNeeded() {
    if (localStorage.getItem(Store.KEYS.seeded)) return;

    // יצירת משתמשים
    const admin = makeUser('admin', 'admin@demo.com', 'admin123', 'admin');
    const dana = makeUser('dana', 'dana@demo.com', 'demo1234', 'user');
    const noam = makeUser('noam', 'noam@demo.com', 'demo1234', 'user');
    Store.setUsers([admin, dana, noam]);
    [admin, dana, noam].forEach(walletInit);

    // יצירת שווקים לדוגמה (בינאריים: כן/לא)
    const m1 = makeMarket(admin.id, {
      title: 'האם ביטקוין יעבור $150,000 עד סוף 2026?',
      description: 'השוק יוכרע "כן" אם מחיר הביטקוין יחצה 150 אלף דולר בבורסה מובילה לפני 31.12.2026.',
      category: 'קריפטו', liquidity: 150,
    });
    const m2 = makeMarket(admin.id, {
      title: 'האם האייפון הבא יעלה מעל $1200?',
      description: 'יוכרע לפי המחיר הרשמי שיוכרז באירוע ההשקה הקרוב של אפל.',
      category: 'טכנולוגיה', liquidity: 120,
    });
    const m3 = makeMarket(admin.id, {
      title: 'האם קבוצת הבית תזכה באליפות העונה?',
      description: 'יוכרע לפי הטבלה הסופית בתום העונה הנוכחית.',
      category: 'ספורט', liquidity: 100,
    });
    Store.setMarkets([m1, m2, m3]);
    [m1, m2, m3].forEach(Engine.recordPrice); // נקודת מחיר התחלתית (50/50)

    // כמה עסקאות זרע כדי להזיז מחירים וליצור היסטוריה ונפח
    seedTrade(dana, m1, 'YES', 400);
    seedTrade(noam, m1, 'YES', 250);
    seedTrade(dana, m2, 'NO', 300);
    seedTrade(noam, m3, 'YES', 150);
    seedTrade(dana, m3, 'NO', 220);

    localStorage.setItem(Store.KEYS.seeded, '1');
  }

  // makeUser — בונה אובייקט משתמש חדש עם ארנק התחלתי ומדדי אמינות מאופסים.
  function makeUser(username, email, password, role) {
    return {
      id: Store.uid('u'), username, email,
      passwordHash: Store.hashPassword(password),
      role: role || 'user',
      balance: Store.INITIAL_BALANCE,
      reliability: 0, resolvedCount: 0, correctCount: 0,
      createdAt: Date.now(),
    };
  }
  // walletInit — רושם תנועת ארנק ראשונית (ההפקדה הווירטואלית הראשונה).
  function walletInit(u) {
    Store.appendWallet({
      id: Store.uid('w'), userId: u.id, type: 'INITIAL',
      amount: Store.INITIAL_BALANCE, balanceAfter: Store.INITIAL_BALANCE,
      ref: null, ts: Date.now(),
    });
  }
  // makeMarket — בונה אובייקט שוק בינארי (כן/לא) עם מצב LMSR התחלתי.
  function makeMarket(creatorId, opts) {
    const yes = { id: Store.uid('o'), label: 'כן' };
    const no = { id: Store.uid('o'), label: 'לא' };
    return {
      id: Store.uid('m'),
      title: opts.title, description: opts.description,
      category: opts.category || 'כללי',
      status: 'OPEN',
      outcomes: [yes, no],
      q: { [yes.id]: 0, [no.id]: 0 }, // וקטור הכמויות של LMSR (מתחיל באפס → 50/50)
      liquidity: opts.liquidity || 100, // פרמטר b: נזילות גבוהה = פחות תנודתיות
      closeAt: opts.closeAt || (Date.now() + 30 * 86400000),
      resolveAt: opts.resolveAt || (Date.now() + 31 * 86400000),
      resolutionSource: opts.resolutionSource || 'מקור הכרעה רשמי',
      createdBy: creatorId, createdAt: Date.now(),
      volume: 0, resolvedOutcomeId: null,
    };
  }
  // seedTrade — מבצע קניית זרע (בלי בדיקות UI) כדי לאכלס נתונים.
  function seedTrade(user, market, which, shares) {
    const o = market.outcomes.find((x) => x.label === (which === 'YES' ? 'כן' : 'לא'));
    try { Engine.buy(Store.findUser(user.id), Store.findMarket(market.id), o.id, shares); } catch (e) {}
  }

  /* ===========================  ניתוב  =========================== */

  // navigate — שינוי כתובת ה-hash → מפעיל render דרך אירוע hashchange.
  function navigate(hash) { location.hash = hash; }
  window.addEventListener('hashchange', render);

  // render — הפונקציה המרכזית: בוחרת מסך לפי ההתחברות וה-hash ומציירת אותו.
  function render() {
    current = Store.getSession();
    autoCloseMarkets(); // לפני כל ציור: סגירת שווקים שעבר זמנם (אירוע "חי")

    if (!current) { renderAuth(); return; }

    $('#topbar').classList.remove('hidden');
    $('#virtual-banner').classList.remove('hidden');
    renderHeader();

    const hash = location.hash || '#/markets';
    const app = $('#app');

    if (hash.startsWith('#/market/')) return renderMarketDetail(hash.split('/')[2], app);
    if (hash === '#/me') return renderMe(app);
    if (hash === '#/admin') return renderAdmin(app);
    if (hash === '#/leaderboard') return renderLeaderboard(app);
    return renderMarkets(app);
  }

  // autoCloseMarkets — סוגר אוטומטית שווקים שתאריך הסגירה שלהם עבר.
  // מדמה את "סגירת שוק בזמן אמת" — אחרי סגירה לא ניתן לסחור.
  function autoCloseMarkets() {
    let changed = false;
    const markets = Store.getMarkets();
    markets.forEach((m) => {
      if (m.status === 'OPEN' && m.closeAt && m.closeAt < Date.now()) {
        m.status = 'CLOSED'; changed = true;
      }
    });
    if (changed) { Store.setMarkets(markets); }
  }

  /* ===========================  כותרת + ניווט  =========================== */

  function renderHeader() {
    const nav = $('#mainnav');
    const links = [
      ['#/markets', 'שווקים'],
      ['#/me', 'הדשבורד שלי'],
      ['#/leaderboard', 'מובילים'],
    ];
    if (current.role === 'admin') links.push(['#/admin', 'ניהול']);

    const hash = location.hash || '#/markets';
    nav.innerHTML = links.map(([h, t]) =>
      `<a data-nav="${h}" class="${hash.startsWith(h) ? 'active' : ''}">${t}</a>`
    ).join('');
    $$('#mainnav a').forEach((a) => a.onclick = () => navigate(a.dataset.nav));

    $('#userbox').innerHTML = `
      <span class="balance-chip">יתרה: <b>${fmtPts(current.balance)}</b> נק׳</span>
      <span class="tag">${escape(current.username)}${current.role === 'admin' ? ' · מנהל' : ''}</span>
      <button class="btn ghost sm" id="logoutBtn">יציאה</button>`;
    $('#logoutBtn').onclick = () => { Store.clearSession(); navigate('#/markets'); render(); };
  }

  /* ===========================  מסך התחברות / הרשמה  =================== */

  function renderAuth() {
    $('#topbar').classList.add('hidden');
    $('#virtual-banner').classList.add('hidden');
    const app = $('#app');
    app.innerHTML = `
      <div class="auth-wrap">
        <div class="auth-card">
          <div class="auth-logo"><span class="logo-dot"></span>PredictPoints</div>
          <div class="auth-sub">שוק תחזיות לימודי · נקודות וירטואליות בלבד</div>
          <div class="tabs">
            <button data-tab="login" class="${authTab === 'login' ? 'active' : ''}">התחברות</button>
            <button data-tab="register" class="${authTab === 'register' ? 'active' : ''}">הרשמה</button>
          </div>
          <div id="authForm"></div>
          <div class="demo-creds">
            כניסת מנהל לדוגמה: <b>admin</b> / <b>admin123</b><br>
            כניסת משתמש לדוגמה: <b>dana</b> / <b>demo1234</b>
          </div>
        </div>
      </div>`;

    $$('.tabs button').forEach((b) => b.onclick = () => { authTab = b.dataset.tab; renderAuth(); });
    renderAuthForm();
  }

  function renderAuthForm() {
    const box = $('#authForm');
    if (authTab === 'login') {
      box.innerHTML = `
        <div class="field"><label>שם משתמש או אימייל</label><input id="li-login" autocomplete="username"></div>
        <div class="field"><label>סיסמה</label><input id="li-pw" type="password" autocomplete="current-password"></div>
        <div class="err hidden" id="li-err"></div>
        <button class="btn block" id="li-btn">התחברות</button>`;
      $('#li-btn').onclick = doLogin;
      $('#li-pw').onkeydown = (e) => { if (e.key === 'Enter') doLogin(); };
    } else {
      box.innerHTML = `
        <div class="field"><label>שם משתמש</label><input id="rg-user"></div>
        <div class="field"><label>אימייל</label><input id="rg-email" type="email"></div>
        <div class="field"><label>סיסמה</label><input id="rg-pw" type="password">
          <div class="hint">לפחות 8 תווים, הכוללים אות וספרה</div></div>
        <div class="err hidden" id="rg-err"></div>
        <button class="btn block" id="rg-btn">צור חשבון</button>`;
      $('#rg-btn').onclick = doRegister;
    }
  }

  // doRegister — אימות הקלט, יצירת משתמש חדש עם ארנק התחלתי, והתחברות אוטומטית.
  function doRegister() {
    const username = $('#rg-user').value.trim();
    const email = $('#rg-email').value.trim();
    const pw = $('#rg-pw').value;
    const err = $('#rg-err');
    const show = (m) => { err.textContent = m; err.classList.remove('hidden'); };

    if (username.length < 3) return show('שם המשתמש חייב להכיל לפחות 3 תווים.');
    if (!validEmail(email)) return show('כתובת אימייל לא תקינה.');
    const pwErr = passwordStrength(pw);
    if (pwErr) return show(pwErr);

    const users = Store.getUsers();
    if (users.some((u) => u.username.toLowerCase() === username.toLowerCase()))
      return show('שם המשתמש כבר תפוס.');
    if (users.some((u) => u.email.toLowerCase() === email.toLowerCase()))
      return show('האימייל כבר רשום.');

    const user = makeUser(username, email, pw, 'user');
    Store.upsertUser(user);
    walletInit(user);
    Store.setSession(user.id);
    toast('נרשמת בהצלחה! קיבלת ' + fmtPts(Store.INITIAL_BALANCE) + ' נקודות', 'ok');
    navigate('#/markets'); render();
  }

  // doLogin — אימות פרטי כניסה והשוואת גיבוב הסיסמה.
  function doLogin() {
    const login = $('#li-login').value.trim();
    const pw = $('#li-pw').value;
    const err = $('#li-err');
    const user = Store.findUserByLogin(login);
    if (!user || user.passwordHash !== Store.hashPassword(pw)) {
      err.textContent = 'שם משתמש או סיסמה שגויים.'; err.classList.remove('hidden'); return;
    }
    Store.setSession(user.id);
    toast('ברוך הבא, ' + user.username + '!', 'ok');
    navigate('#/markets'); render();
  }

  /* ===========================  מסך שווקים (דשבורד שווקים)  ============== */

  function renderMarkets(app) {
    const markets = Store.getMarkets().slice().sort((a, b) => b.createdAt - a.createdAt);
    const trades = Store.getTrades();

    app.innerHTML = `
      <div class="row-between">
        <div>
          <div class="page-title">שווקים <span class="live-dot"></span></div>
          <div class="page-sub">מחיר כל תוצאה משקף את ההסתברות שהשוק מייחס לה</div>
        </div>
      </div>
      <div class="grid cols-auto">
        ${markets.map((m) => marketCardHTML(m, trades)).join('') || '<div class="empty">אין שווקים עדיין</div>'}
      </div>`;

    $$('[data-open]').forEach((c) => c.onclick = () => navigate('#/market/' + c.dataset.open));
  }

  // marketCardHTML — כרטיס שוק לתצוגת הרשימה: שאלה, מחירים, נפח וסטטוס.
  function marketCardHTML(m, trades) {
    const prices = Engine.marketPrices(m);
    const yes = m.outcomes[0], no = m.outcomes[1];
    const yp = prices[yes.id], np = prices[no.id];
    const tradeCount = trades.filter((t) => t.marketId === m.id).length;
    return `
      <div class="card market-card" data-open="${m.id}">
        <div class="row-between">
          <span class="market-cat">${escape(m.category)}</span>
          <span class="status ${m.status}">${statusText(m.status)}</span>
        </div>
        <div class="market-q">${escape(m.title)}</div>
        <div class="odds">
          <div class="odd yes"><div class="label">${escape(yes.label)}</div><div class="pct">${fmtPct(yp)}</div></div>
          <div class="odd no"><div class="label">${escape(no.label)}</div><div class="pct">${fmtPct(np)}</div></div>
        </div>
        <div class="bar"><span style="width:${(yp * 100).toFixed(1)}%"></span></div>
        <div class="meta-row">
          <span>📊 ${tradeCount} עסקאות · נפח ${fmtPts(m.volume)}</span>
          <span>נסגר ${fmtDate(m.closeAt)}</span>
        </div>
      </div>`;
  }

  // statusText — תרגום קוד סטטוס לעברית.
  function statusText(s) {
    return { OPEN: 'פתוח למסחר', CLOSED: 'סגור', RESOLVED: 'הוכרע', CANCELLED: 'בוטל' }[s] || s;
  }

  /* ===========================  עמוד שוק (מסחר + גרף)  =================== */

  function renderMarketDetail(id, app) {
    const m = Store.findMarket(id);
    if (!m) { app.innerHTML = '<div class="empty">שוק לא נמצא</div>'; return; }

    const prices = Engine.marketPrices(m);
    const yes = m.outcomes[0], no = m.outcomes[1];
    const recent = Store.getTrades().filter((t) => t.marketId === m.id).slice(-8).reverse();
    const myPos = m.outcomes.map((o) => Store.getPosition(current.id, m.id, o.id)).filter(Boolean);

    app.innerHTML = `
      <a class="btn ghost sm" data-nav="#/markets">← חזרה לשווקים</a>
      <div class="section-gap"></div>
      <div class="grid cols-2">
        <div>
          <div class="card">
            <div class="row-between">
              <span class="market-cat">${escape(m.category)}</span>
              <span class="status ${m.status}">${statusText(m.status)}</span>
            </div>
            <h2 style="margin:8px 0">${escape(m.title)}</h2>
            <p style="color:var(--muted)">${escape(m.description)}</p>
            <div class="odds" style="margin-top:14px">
              <div class="odd yes"><div class="label">${escape(yes.label)}</div><div class="pct">${fmtPct(prices[yes.id])}</div></div>
              <div class="odd no"><div class="label">${escape(no.label)}</div><div class="pct">${fmtPct(prices[no.id])}</div></div>
            </div>
            <div class="meta-row">
              <span>מקור הכרעה: ${escape(m.resolutionSource)}</span>
              <span>סגירה: ${fmtDate(m.closeAt)}</span>
            </div>
          </div>

          <div class="card section-gap">
            <div class="row-between"><h3>גרף מחיר <span class="live-dot"></span></h3>
              <span class="tag">${escape(yes.label)} לאורך זמן</span></div>
            <div class="chart-wrap"><canvas id="chart" height="220"></canvas></div>
          </div>
        </div>

        <div>
          ${m.status === 'OPEN' ? tradePanelHTML(m, prices) : closedPanelHTML(m)}
          ${myPos.length ? myPositionHTML(m, myPos, prices) : ''}
          <div class="card section-gap">
            <h3>עסקאות אחרונות <span class="live-dot"></span></h3>
            ${recent.length ? `<table><thead><tr><th>תוצאה</th><th>פעולה</th><th>יחידות</th><th>מחיר</th><th>מתי</th></tr></thead>
              <tbody>${recent.map((t) => {
                const o = m.outcomes.find((x) => x.id === t.outcomeId);
                return `<tr><td>${escape(o ? o.label : '')}</td>
                  <td class="${t.side === 'BUY' ? 'pos' : 'neg'}">${t.side === 'BUY' ? 'קנייה' : 'מכירה'}</td>
                  <td>${fmtPts(t.shares)}</td><td>${fmtPct(t.price)}</td><td>${timeAgo(t.ts)}</td></tr>`;
              }).join('')}</tbody></table>` : '<div class="empty">אין עדיין עסקאות</div>'}
          </div>
        </div>
      </div>`;

    $$('[data-nav]').forEach((a) => a.onclick = () => navigate(a.dataset.nav));
    drawPriceChart(m);
    if (m.status === 'OPEN') bindTradePanel(m);
  }

  // tradePanelHTML — פאנל הקנייה/מכירה: בחירת תוצאה, כמות, ותצוגת הצעת מחיר חיה.
  function tradePanelHTML(m, prices) {
    return `
      <div class="card">
        <h3>ביצוע עסקה</h3>
        <div class="field"><label>תוצאה</label>
          <select id="tr-outcome">
            ${m.outcomes.map((o) => `<option value="${o.id}">${escape(o.label)} (${fmtPct(prices[o.id])})</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>כמות יחידות</label>
          <input id="tr-shares" type="number" min="1" step="1" value="100"></div>
        <div class="card" style="background:var(--bg);padding:12px" id="tr-quote"></div>
        <div class="btn-row section-gap">
          <button class="btn yes block" data-side="BUY">קנייה</button>
          <button class="btn ghost block" data-side="SELL">מכירה</button>
        </div>
        <div class="hint">המחיר מחושב בשרת (המנוע) ברגע העסקה לפי נוסחת LMSR.</div>
      </div>`;
  }

  function closedPanelHTML(m) {
    let txt = 'השוק סגור למסחר.';
    if (m.status === 'RESOLVED') {
      const w = m.outcomes.find((o) => o.id === m.resolvedOutcomeId);
      txt = 'השוק הוכרע. התוצאה הזוכה: <b>' + escape(w ? w.label : '') + '</b>. כל יחידה זוכה שולמה כ-1 נקודה.';
    } else if (m.status === 'CANCELLED') {
      txt = 'השוק בוטל וכל ההשקעות הוחזרו למשתתפים.';
    }
    return `<div class="card"><h3>סטטוס</h3><p style="color:var(--muted)">${txt}</p></div>`;
  }

  // myPositionHTML — מציג את הפוזיציה הנוכחית של המשתמש בשוק ורווח/הפסד משוער.
  function myPositionHTML(m, positions, prices) {
    const rows = positions.map((p) => {
      const o = m.outcomes.find((x) => x.id === p.outcomeId);
      const value = p.shares * prices[p.outcomeId];      // שווי משוער אם נסגור עכשיו
      const pnl = value - p.costBasis;                    // רווח/הפסד משוער
      const cls = pnl >= 0 ? 'pos' : 'neg';
      return `<tr><td>${escape(o.label)}</td><td>${fmtPts(p.shares)}</td>
        <td>${fmtPts(p.costBasis)}</td><td>${fmtPts(value)}</td>
        <td class="${cls}">${pnl >= 0 ? '+' : ''}${fmtPts(pnl)}</td></tr>`;
    }).join('');
    return `<div class="card section-gap"><h3>הפוזיציה שלי</h3>
      <table><thead><tr><th>תוצאה</th><th>יחידות</th><th>עלות</th><th>שווי</th><th>רווח/הפסד</th></tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }

  // bindTradePanel — מחבר את לוגיקת הקנייה/מכירה והצעת המחיר החיה לפאנל.
  function bindTradePanel(m) {
    const outcomeSel = $('#tr-outcome');
    const sharesInp = $('#tr-shares');

    // updateQuote — מציג בזמן אמת כמה תעלה/תכניס העסקה והמחיר החדש (לפני אישור).
    function updateQuote() {
      const market = Store.findMarket(m.id);
      const shares = parseFloat(sharesInp.value) || 0;
      const oid = outcomeSel.value;
      const box = $('#tr-quote');
      if (shares <= 0) { box.innerHTML = '<span class="muted">הזן כמות יחידות</span>'; return; }
      const buyQ = Engine.quote(market, oid, shares, 'BUY');
      const sellQ = Engine.quote(market, oid, shares, 'SELL');
      box.innerHTML = `
        <div class="meta-row" style="margin:0"><span>עלות קנייה משוערת</span><b>${fmtPts(buyQ.totalCost)} נק׳</b></div>
        <div class="meta-row" style="margin:6px 0 0"><span>מחיר ממוצע ליחידה</span><b>${fmtPct(buyQ.avgPrice)}</b></div>
        <div class="meta-row" style="margin:6px 0 0"><span>מחיר אחרי הקנייה</span><b>${fmtPct(buyQ.newPrice)}</b></div>
        <div class="meta-row" style="margin:6px 0 0;color:var(--muted)"><span>הכנסה ממכירה (אם קיים)</span><b>${fmtPts(sellQ.totalCost)} נק׳</b></div>`;
    }
    outcomeSel.onchange = updateQuote;
    sharesInp.oninput = updateQuote;
    updateQuote();

    // כפתורי קנייה/מכירה — מבצעים את העסקה דרך המנוע, ואז מרעננים ומשדרים.
    $$('[data-side]').forEach((btn) => btn.onclick = () => {
      const market = Store.findMarket(m.id);
      const user = Store.findUser(current.id);
      const shares = parseFloat(sharesInp.value) || 0;
      const oid = outcomeSel.value;
      try {
        if (btn.dataset.side === 'BUY') Engine.buy(user, market, oid, shares);
        else Engine.sell(user, market, oid, shares);
        toast('העסקה בוצעה בהצלחה', 'ok');
        broadcast(); render();
      } catch (e) {
        toast(e.message, 'err');
      }
    });
  }

  /* ===========================  גרף מחירים (Canvas)  =================== */

  // drawPriceChart — מצייר את התפתחות מחיר התוצאות לאורך זמן על אלמנט canvas.
  // הציר האנכי הוא ההסתברות (0..1), הציר האופקי הוא הזמן.
  function drawPriceChart(m) {
    const canvas = $('#chart');
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const W = canvas.clientWidth || 600, H = 220; // ברירת מחדל אם הפריסה עוד לא חושבה
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const pad = { l: 38, r: 10, t: 10, b: 22 };
    const plotW = W - pad.l - pad.r, plotH = H - pad.t - pad.b;

    // קווי רשת אופקיים + תוויות אחוזים
    ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.fillStyle = '#94a3b8';
    ctx.font = '11px Segoe UI'; ctx.textAlign = 'right';
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
      const y = pad.t + plotH * (1 - v);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke();
      ctx.fillText((v * 100) + '%', pad.l - 6, y + 4);
    });

    // אוסף את ההיסטוריה ומצייר קו לכל תוצאה
    const hist = Store.getPriceHistory().filter((p) => p.marketId === m.id);
    const colors = ['#22c55e', '#ef4444', '#6366f1', '#f59e0b'];
    const tsAll = hist.map((p) => p.ts);
    const tMin = Math.min.apply(null, tsAll), tMax = Math.max.apply(null, tsAll);
    const xOf = (ts) => tMax === tMin ? pad.l + plotW : pad.l + plotW * ((ts - tMin) / (tMax - tMin));
    const yOf = (pr) => pad.t + plotH * (1 - pr);

    m.outcomes.forEach((o, i) => {
      const series = hist.filter((p) => p.outcomeId === o.id).sort((a, b) => a.ts - b.ts);
      if (!series.length) return;
      ctx.strokeStyle = colors[i % colors.length]; ctx.lineWidth = 2;
      ctx.beginPath();
      series.forEach((pt, idx) => {
        const x = xOf(pt.ts), y = yOf(pt.price);
        if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    });
  }

  /* ===========================  דשבורד אישי  =========================== */

  function renderMe(app) {
    const user = Store.findUser(current.id);
    const positions = Store.userPositions(user.id);
    const trades = Store.getTrades().filter((t) => t.userId === user.id).slice().reverse();

    // חישוב שווי פוזיציות פתוחות ורווח/הפסד משוער כולל
    let openValue = 0, openCost = 0;
    const posRows = positions.map((p) => {
      const m = Store.findMarket(p.marketId);
      const price = Engine.marketPrices(m)[p.outcomeId];
      const o = m.outcomes.find((x) => x.id === p.outcomeId);
      const value = p.shares * price; const pnl = value - p.costBasis;
      openValue += value; openCost += p.costBasis;
      return `<tr><td>${escape(m.title)}</td><td>${escape(o.label)}</td>
        <td>${fmtPts(p.shares)}</td><td>${fmtPct(price)}</td>
        <td>${fmtPts(value)}</td><td class="${pnl >= 0 ? 'pos' : 'neg'}">${pnl >= 0 ? '+' : ''}${fmtPts(pnl)}</td></tr>`;
    }).join('');
    const totalPnl = openValue - openCost;

    app.innerHTML = `
      <div class="page-title">הדשבורד שלי</div>
      <div class="grid cols-3">
        <div class="card kpi"><div class="num">${fmtPts(user.balance)}</div><div class="lbl">יתרת ארנק (נק׳)</div></div>
        <div class="card kpi"><div class="num">${fmtPts(openValue)}</div><div class="lbl">שווי פוזיציות פתוחות</div></div>
        <div class="card kpi"><div class="num ${totalPnl >= 0 ? 'pos' : 'neg'}">${totalPnl >= 0 ? '+' : ''}${fmtPts(totalPnl)}</div><div class="lbl">רווח/הפסד משוער</div></div>
      </div>

      <div class="card section-gap"><h3>פוזיציות פתוחות</h3>
        ${positions.length ? `<table><thead><tr><th>שוק</th><th>תוצאה</th><th>יחידות</th><th>מחיר</th><th>שווי</th><th>רווח/הפסד</th></tr></thead>
          <tbody>${posRows}</tbody></table>` : '<div class="empty">אין פוזיציות פתוחות. עבור לשווקים כדי להתחיל.</div>'}
      </div>

      <div class="card section-gap"><h3>היסטוריית עסקאות</h3>
        ${trades.length ? `<table><thead><tr><th>שוק</th><th>תוצאה</th><th>פעולה</th><th>יחידות</th><th>מחיר</th><th>סכום</th><th>יתרה אחרי</th><th>מתי</th></tr></thead>
          <tbody>${trades.slice(0, 30).map((t) => {
            const m = Store.findMarket(t.marketId); const o = m && m.outcomes.find((x) => x.id === t.outcomeId);
            return `<tr><td>${escape(m ? m.title : '')}</td><td>${escape(o ? o.label : '')}</td>
              <td class="${t.side === 'BUY' ? 'pos' : 'neg'}">${t.side === 'BUY' ? 'קנייה' : 'מכירה'}</td>
              <td>${fmtPts(t.shares)}</td><td>${fmtPct(t.price)}</td><td>${fmtPts(t.cost)}</td>
              <td>${fmtPts(t.balanceAfter)}</td><td>${timeAgo(t.ts)}</td></tr>`;
          }).join('')}</tbody></table>` : '<div class="empty">אין עדיין עסקאות</div>'}
      </div>`;
  }

  /* ===========================  טבלת מובילים (מדד אמינות)  ============== */

  function renderLeaderboard(app) {
    // מדרגים את המשתמשים לפי מדד האמינות; שובר שוויון = מספר הכרעות.
    const users = Store.getUsers().slice()
      .sort((a, b) => (b.reliability - a.reliability) || (b.resolvedCount - a.resolvedCount));

    app.innerHTML = `
      <div class="page-title">טבלת המובילים 🏆</div>
      <div class="page-sub">מדד האמינות מחושב לאחר הכרעת שווקים: כמה פעמים המשתמש חזה נכון מתוך אלה שהשתתף בהם</div>
      <div class="card">
        <table><thead><tr><th>#</th><th>משתמש</th><th>מדד אמינות</th><th>חיזויים נכונים</th><th>שווקים שהוכרעו</th><th>יתרה</th></tr></thead>
        <tbody>${users.map((u, i) => `
          <tr><td>${i + 1}</td>
            <td>${escape(u.username)}${u.role === 'admin' ? ' <span class="tag">מנהל</span>' : ''}${u.id === current.id ? ' <span class="tag">אתה</span>' : ''}</td>
            <td><b>${u.resolvedCount ? fmtPct(u.reliability) : '—'}</b></td>
            <td>${u.correctCount || 0}</td><td>${u.resolvedCount || 0}</td>
            <td>${fmtPts(u.balance)}</td></tr>`).join('')}</tbody></table>
      </div>`;
  }

  /* ===========================  דשבורד ניהול (מנהל מערכת)  ============== */

  function renderAdmin(app) {
    if (current.role !== 'admin') { app.innerHTML = '<div class="empty">אין הרשאת ניהול</div>'; return; }

    const markets = Store.getMarkets();
    const trades = Store.getTrades();
    const users = Store.getUsers();
    const needResolve = markets.filter((m) => m.status === 'CLOSED' ||
      (m.status === 'OPEN' && m.resolveAt && m.resolveAt < Date.now()));
    const activeUsers = new Set(trades.map((t) => t.userId)).size;
    const totalVolume = markets.reduce((s, m) => s + (m.volume || 0), 0);
    const abnormal = markets.filter(isAbnormal); // שווקים עם תנודת מחיר חדה

    app.innerHTML = `
      <div class="page-title">דשבורד ניהול</div>
      <div class="grid cols-3">
        <div class="card kpi"><div class="num">${markets.length}</div><div class="lbl">סה״כ שווקים</div></div>
        <div class="card kpi"><div class="num">${markets.filter((m) => m.status === 'OPEN').length}</div><div class="lbl">פתוחים למסחר</div></div>
        <div class="card kpi"><div class="num">${needResolve.length}</div><div class="lbl">ממתינים להכרעה</div></div>
        <div class="card kpi"><div class="num">${activeUsers}</div><div class="lbl">משתמשים פעילים</div></div>
        <div class="card kpi"><div class="num">${fmtPts(totalVolume)}</div><div class="lbl">נפח עסקאות</div></div>
        <div class="card kpi"><div class="num ${abnormal.length ? 'neg' : ''}">${abnormal.length}</div><div class="lbl">שווקים חריגים</div></div>
      </div>

      <div class="card section-gap"><h3>יצירת שוק חדש</h3>${createMarketFormHTML()}</div>

      <div class="card section-gap"><h3>ניהול שווקים</h3>
        <table><thead><tr><th>שאלה</th><th>קטגוריה</th><th>סטטוס</th><th>מחיר כן</th><th>נפח</th><th>פעולות</th></tr></thead>
        <tbody>${markets.map((m) => adminMarketRow(m)).join('')}</tbody></table>
      </div>

      ${abnormal.length ? `<div class="card section-gap"><h3>⚠️ שווקים חריגים (תנודת מחיר חדה)</h3>
        <ul>${abnormal.map((m) => `<li>${escape(m.title)} — טווח מחיר של ${fmtPct(volatility(m))}</li>`).join('')}</ul></div>` : ''}`;

    bindAdmin();
  }

  // createMarketFormHTML — טופס יצירת שוק חדש (כותרת, תיאור, קטגוריה, תאריכים, נזילות).
  function createMarketFormHTML() {
    const inDays = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 16);
    return `
      <div class="grid cols-2">
        <div class="field"><label>שאלת השוק</label><input id="cm-title" placeholder="האם ... יקרה?"></div>
        <div class="field"><label>קטגוריה</label><input id="cm-cat" value="כללי"></div>
      </div>
      <div class="field"><label>תיאור מפורט</label><textarea id="cm-desc" rows="2"></textarea></div>
      <div class="grid cols-3">
        <div class="field"><label>תאריך סגירת מסחר</label><input id="cm-close" type="datetime-local" value="${inDays(14)}"></div>
        <div class="field"><label>תאריך הכרעה</label><input id="cm-resolve" type="datetime-local" value="${inDays(15)}"></div>
        <div class="field"><label>נזילות (b) — גבוה=יציב יותר</label><input id="cm-liq" type="number" value="120" min="10"></div>
      </div>
      <div class="field"><label>מקור הכרעה</label><input id="cm-source" placeholder="לדוגמה: אתר חדשות רשמי"></div>
      <button class="btn" id="cm-btn">צור שוק</button>`;
  }

  // adminMarketRow — שורת ניהול לשוק בודד: כולל בחירת תוצאה זוכה והכרעה/ביטול.
  function adminMarketRow(m) {
    const prices = Engine.marketPrices(m);
    const yesPrice = fmtPct(prices[m.outcomes[0].id]);
    let actions = '';
    if (m.status === 'OPEN' || m.status === 'CLOSED') {
      actions = `
        <select data-win="${m.id}">
          ${m.outcomes.map((o) => `<option value="${o.id}">${escape(o.label)}</option>`).join('')}
        </select>
        <button class="btn sm" data-resolve="${m.id}">הכרע</button>
        <button class="btn ghost sm" data-cancel="${m.id}">בטל</button>`;
    } else {
      const w = m.outcomes.find((o) => o.id === m.resolvedOutcomeId);
      actions = `<span class="tag">${m.status === 'RESOLVED' ? 'זכתה: ' + escape(w ? w.label : '') : 'בוטל'}</span>`;
    }
    return `<tr><td>${escape(m.title)}</td><td>${escape(m.category)}</td>
      <td><span class="status ${m.status}">${statusText(m.status)}</span></td>
      <td>${yesPrice}</td><td>${fmtPts(m.volume)}</td><td>${actions}</td></tr>`;
  }

  // bindAdmin — מחבר את כל פעולות הניהול (יצירה, הכרעה, ביטול).
  function bindAdmin() {
    const btn = $('#cm-btn');
    if (btn) btn.onclick = () => {
      const title = $('#cm-title').value.trim();
      if (title.length < 5) return toast('כותרת השוק קצרה מדי', 'err');
      const m = makeMarket(current.id, {
        title, description: $('#cm-desc').value.trim() || 'אין תיאור',
        category: $('#cm-cat').value.trim() || 'כללי',
        liquidity: parseFloat($('#cm-liq').value) || 120,
        closeAt: new Date($('#cm-close').value).getTime(),
        resolveAt: new Date($('#cm-resolve').value).getTime(),
        resolutionSource: $('#cm-source').value.trim() || 'מקור הכרעה רשמי',
      });
      Store.upsertMarket(m); Engine.recordPrice(m);
      toast('השוק נוצר בהצלחה', 'ok'); broadcast(); render();
    };

    // הכרעת שוק — קוראת ל-Engine.resolveMarket ומחלקת זכיות + מעדכנת אמינות.
    $$('[data-resolve]').forEach((b) => b.onclick = () => {
      const id = b.dataset.resolve;
      const winId = $(`[data-win="${id}"]`).value;
      try {
        Engine.resolveMarket(Store.findMarket(id), winId, current.id);
        toast('השוק הוכרע והזכיות חולקו', 'ok'); broadcast(); render();
      } catch (e) { toast(e.message, 'err'); }
    });

    // ביטול שוק — מחזיר את ההשקעות למשתתפים.
    $$('[data-cancel]').forEach((b) => b.onclick = () => {
      try {
        Engine.cancelMarket(Store.findMarket(b.dataset.cancel));
        toast('השוק בוטל וההשקעות הוחזרו', 'ok'); broadcast(); render();
      } catch (e) { toast(e.message, 'err'); }
    });
  }

  /* ---------------------------------------------------------------------------
   * volatility / isAbnormal — זיהוי "שווקים חריגים": טווח מחיר (max−min) גדול
   * של תוצאת "כן" בהיסטוריה. מסומן כחריג אם הטווח עולה על 40%.
   * ------------------------------------------------------------------------- */
  function volatility(m) {
    const yesId = m.outcomes[0].id;
    const series = Store.getPriceHistory().filter((p) => p.marketId === m.id && p.outcomeId === yesId);
    if (series.length < 2) return 0;
    const prices = series.map((p) => p.price);
    return Math.max.apply(null, prices) - Math.min.apply(null, prices);
  }
  function isAbnormal(m) { return volatility(m) > 0.4; }

  /* ===========================  אתחול + עדכון תקופתי  =================== */

  seedIfNeeded();
  render();

  // טיק תקופתי כל 5 שניות: מרענן זמנים יחסיים, סוגר שווקים שתמו, ומצייר מחדש.
  // זהו רכיב ה"חי" שמשלים את BroadcastChannel גם בלשונית בודדת.
  setInterval(() => {
    const before = Store.getMarkets().filter((m) => m.status === 'OPEN').length;
    autoCloseMarkets();
    const after = Store.getMarkets().filter((m) => m.status === 'OPEN').length;
    if (after !== before) { toast('שוק נסגר אוטומטית למסחר', ''); broadcast(); }
    autoRender();
  }, 5000);

})();
