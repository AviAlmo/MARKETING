# PredictPoints — פלטפורמת שוק תחזיות (Java + React + MySQL)

פרויקט מסכם בסגנון Polymarket. **נקודות וירטואליות בלבד — אין כסף אמיתי.**
ארכיטקטורת שרת/לקוח מלאה:

```
NEWP/
├── server/   → צד שרת:  Java 17 + Spring Boot + JPA/Hibernate + MySQL + SSE
├── client/   → צד לקוח: React (Vite) + React Router
└── (index.html, app.js, engine.js …)  → גרסת דפדפן עצמאית להדגמה מהירה
```

הלוגיקה הקריטית (תמחור, ארנק, עסקאות, הכרעה, מדד אמינות) נמצאת **כולה בשרת**.
הלקוח רק מציג נתונים ושולח בקשות. עדכוני זמן אמת מבוצעים ב-**SSE**.

---

## דרישות מוקדמות (להתקין פעם אחת)
| כלי | גרסה | בדיקה |
|-----|------|--------|
| JDK (Java) | 17 ומעלה | `java -version` |
| Maven | 3.8+ (או השתמשו ב-Maven Wrapper) | `mvn -version` |
| MySQL | 8+ | `mysql --version` |
| Node.js | 18+ (מותקן: v22) | `node -v` |

> ⚠️ במחשב הנוכחי **Java ו-MySQL אינם מותקנים**. אם אינכם רוצים להתקין כלום —
> השתמשו ב-**אפשרות א' (Docker)** למטה, שמריצה הכול בקונטיינרים.

---

## אפשרות א' — הרצה עם Docker (הכי פשוט, ללא התקנות)
דורש רק **Docker Desktop** מותקן. פקודה אחת מהשורש מקימה את MySQL + השרת + הלקוח:
```bash
docker compose up --build
```
- לקוח: **http://localhost:5173**
- שרת: **http://localhost:8080**
- עצירה: `docker compose down` (הוסיפו `-v` כדי למחוק גם את נתוני ה-DB)

---

## אפשרות ב' — הרצה ידנית (JDK + MySQL + Node מותקנים)

### 1) בסיס הנתונים (MySQL)
אין צורך ליצור סכימה ידנית — השרת יוצר את בסיס הנתונים והטבלאות אוטומטית
(`createDatabaseIfNotExist=true` + `ddl-auto=update`).
ודאו רק שפרטי החיבור ב-`server/src/main/resources/application.properties` נכונים:
```properties
spring.datasource.username=root
spring.datasource.password=root   # ← שנו לסיסמת ה-MySQL שלכם
```

### 2) השרת (Java)
```bash
cd server
mvn spring-boot:run
# או בלי להתקין Maven (משתמש ב-Maven Wrapper המצורף — עדיין דורש JDK 17):
#   Windows:  .\mvnw.cmd spring-boot:run
#   Mac/Linux: ./mvnw spring-boot:run
```
השרת יעלה על **http://localhost:8080**. בהרצה הראשונה הוא מאכלס נתוני דמו
(מנהל + משתמשים + שווקים + עסקאות).

### 3) הלקוח (React)
בטרמינל נפרד:
```bash
cd client
npm install      # פעם אחת
npm run dev
```
הלקוח ייפתח על **http://localhost:5173** ויתחבר אוטומטית לשרת.

### משתמשים לדוגמה
| תפקיד | שם משתמש | סיסמה |
|------|-----------|--------|
| מנהל מערכת | `admin` | `admin123` |
| משתמש רגיל | `dana` | `demo1234` |
| משתמש רגיל | `noam` | `demo1234` |

---

## מבנה צד השרת (חבילות ומחלקות)
```
com.predictpoints
├── model/        ישויות JPA: User, Market, Outcome, Trade, Position,
│                 WalletMovement, PriceHistory, MarketResolution + Enums
├── repository/   ממשקי Spring Data JPA לכל ישות
├── dto/          אובייקטי בקשה/תשובה (Request/Response)
├── service/      לוגיקה עסקית:
│      PricingEngine     – מנוע LMSR (תמחור)
│      TradingService    – קנייה/מכירה (@Transactional)
│      SettlementService – הכרעה, חלוקת זכיות, מדד אמינות
│      AuthService       – הרשמה/התחברות (BCrypt + טוקנים)
│      MarketService     – יצירה/שליפה/סגירה אוטומטית
│      AdminService      – סטטיסטיקות ושווקים חריגים
│      LeaderboardService, UserDataService, SsePublisher
├── controller/   נקודות קצה REST + SSE
├── config/       CORS, DataSeeder, Scheduler
└── exception/    טיפול שגיאות אחיד
```
כל מחלקה ומתודה מתועדות בהערות בעברית.

## מבנה צד הלקוח
```
client/src
├── api/        client.js (עטיפת fetch), sse.js (EventSource)
├── context/    AuthContext.jsx (מצב התחברות גלובלי)
├── components/ Navbar, MarketCard, PriceChart, TradePanel, ProtectedRoute
├── pages/      Login, Markets, MarketDetail, Dashboard, Admin, Leaderboard
└── utils/      format.js
```

---

## נקודות קצה עיקריות (API)
| Method | Path | תיאור |
|--------|------|-------|
| POST | `/api/auth/register` · `/login` · `/logout` | אימות |
| GET | `/api/auth/me` | המשתמש המחובר |
| GET | `/api/markets` · `/api/markets/{id}` | שווקים |
| GET | `/api/markets/{id}/history` · `/trades` | גרף ועסקאות |
| POST | `/api/markets/{id}/quote` | הצעת מחיר (לפני עסקה) |
| POST | `/api/markets/{id}/trade` | קנייה/מכירה |
| GET | `/api/me/positions` · `/trades` · `/wallet` | דשבורד אישי |
| POST | `/api/admin/markets` · `/{id}/resolve` · `/{id}/cancel` | ניהול |
| GET | `/api/admin/stats` · `/api/leaderboard` | סטטיסטיקות ומובילים |
| GET | `/api/stream` | זרם SSE (עדכוני זמן אמת) |

---

## הסבר מנוע התמחור (דרישת ההגשה)
מבוסס **LMSR — Logarithmic Market Scoring Rule** (`service/PricingEngine.java`):

- **פרמטרים:** וקטור כמויות `q` (כמה נקנה מכל תוצאה) + פרמטר נזילות `b`
  (גבוה ⇒ עסקה מזיזה את המחיר פחות).
- **פונקציית עלות:** `C(q) = b · ln(Σ exp(q_i / b))`
- **מחיר (=הסתברות):** `p_i = exp(q_i/b) / Σ exp(q_j/b)` — תמיד בין 0 ל-1 וסכום 1.
- **עלות קנייה:** `C(q + Δ·e_i) − C(q)`. מכירה: `C(q) − C(q_new)`.
- **Settlement:** יחידה זוכה = 1 נקודה, מפסידה = 0; הזוכים מזוכים בארנק.
- **מדד אמינות:** אם המשתמש החזיק יותר יחידות בתוצאה הזוכה — "ניחוש נכון";
  אמינות = נכונים / שווקים שהוכרעו. מזין את טבלת המובילים.
- **מניעת מצבים לא תקינים:** אין קנייה ללא יתרה, אין מכירת יחידות שאין,
  והכול עטוף ב-`@Transactional` (rollback מונע יתרה/מחיר לא עקביים).

---

## ישויות בבסיס הנתונים (MySQL)
`users`, `markets`, `outcomes`, `trades`, `positions`, `wallet_movements`,
`price_history`, `market_resolutions` — בדיוק כפי שנדרש במסמך.

---

## גרסת הדפדפן העצמאית (הדגמה מהירה ללא התקנות)
בתיקיית השורש יש גם מימוש מלא בדפדפן בלבד (`index.html` + `app.js` + `engine.js`),
שעובד מיד ללא Java/MySQL. הפעלה: `python -m http.server 5500` ואז
http://localhost:5500. שימושי להדגמה מהירה; הגרסה הרשמית להגשה היא `server/` + `client/`.
