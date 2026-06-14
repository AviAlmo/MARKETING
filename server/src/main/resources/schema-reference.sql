-- ============================================================================
--  schema-reference.sql — סכימת MySQL לעיון/הגשה.
-- ----------------------------------------------------------------------------
--  הערה: השרת יוצר את הטבלאות אוטומטית דרך Hibernate (ddl-auto=update),
--  ולכן אין חובה להריץ קובץ זה. הוא מצורף כתיעוד מפורש של הישויות שנדרשו
--  במסמך, וניתן להריץ אותו ידנית אם רוצים ליצור את הסכימה מראש.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS predictpoints
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE predictpoints;

-- ---------- משתמשים (כולל ארנק ומדד אמינות) ----------
CREATE TABLE IF NOT EXISTS users (
  id             BIGINT AUTO_INCREMENT PRIMARY KEY,
  username       VARCHAR(30)  NOT NULL UNIQUE,
  email          VARCHAR(255) NOT NULL UNIQUE,
  password_hash  VARCHAR(255) NOT NULL,             -- BCrypt (לא טקסט גלוי)
  role           VARCHAR(10)  NOT NULL DEFAULT 'USER',
  balance        DOUBLE       NOT NULL DEFAULT 10000,
  reliability    DOUBLE       NOT NULL DEFAULT 0,    -- אחוז דיוק = correct/resolved
  resolved_count INT          NOT NULL DEFAULT 0,
  correct_count  INT          NOT NULL DEFAULT 0,
  created_at     DATETIME(6)  NOT NULL
);

-- ---------- שווקים ----------
CREATE TABLE IF NOT EXISTS markets (
  id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
  title               VARCHAR(500)  NOT NULL,
  description         VARCHAR(2000),
  category            VARCHAR(255),
  status              VARCHAR(10)   NOT NULL DEFAULT 'OPEN', -- OPEN/CLOSED/RESOLVED/CANCELLED
  liquidity           DOUBLE        NOT NULL DEFAULT 100,    -- פרמטר b של LMSR
  close_at            DATETIME(6),
  resolve_at          DATETIME(6),
  resolution_source   VARCHAR(255),
  created_by_id       BIGINT,
  created_at          DATETIME(6)   NOT NULL,
  volume              DOUBLE        NOT NULL DEFAULT 0,
  resolved_outcome_id BIGINT
);

-- ---------- תוצאות אפשריות (q של LMSR בשדה q_shares) ----------
CREATE TABLE IF NOT EXISTS outcomes (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  market_id  BIGINT       NOT NULL,
  label      VARCHAR(255) NOT NULL,
  q_shares   DOUBLE       NOT NULL DEFAULT 0,
  CONSTRAINT fk_outcome_market FOREIGN KEY (market_id) REFERENCES markets(id)
);

-- ---------- עסקאות ----------
CREATE TABLE IF NOT EXISTS trades (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT      NOT NULL,
  market_id     BIGINT      NOT NULL,
  outcome_id    BIGINT      NOT NULL,
  side          VARCHAR(4)  NOT NULL,    -- BUY / SELL
  shares        DOUBLE      NOT NULL,
  price         DOUBLE      NOT NULL,    -- מחיר ממוצע ליחידה
  cost          DOUBLE      NOT NULL,    -- עלות/הכנסה כוללת
  balance_after DOUBLE      NOT NULL,    -- יתרת המשתמש אחרי העסקה
  created_at    DATETIME(6) NOT NULL,
  INDEX idx_trade_market (market_id),
  INDEX idx_trade_user (user_id)
);

-- ---------- פוזיציות (כמות יחידות + בסיס עלות) ----------
CREATE TABLE IF NOT EXISTS positions (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id    BIGINT NOT NULL,
  market_id  BIGINT NOT NULL,
  outcome_id BIGINT NOT NULL,
  shares     DOUBLE NOT NULL DEFAULT 0,
  cost_basis DOUBLE NOT NULL DEFAULT 0,
  CONSTRAINT uq_position UNIQUE (user_id, market_id, outcome_id)
);

-- ---------- תנועות ארנק ----------
CREATE TABLE IF NOT EXISTS wallet_movements (
  id            BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id       BIGINT      NOT NULL,
  type          VARCHAR(10) NOT NULL,    -- INITIAL/BUY/SELL/PAYOUT/REFUND
  amount        DOUBLE      NOT NULL,
  balance_after DOUBLE      NOT NULL,
  ref_market_id BIGINT,
  created_at    DATETIME(6) NOT NULL,
  INDEX idx_wallet_user (user_id)
);

-- ---------- היסטוריית מחירים (לגרפים) ----------
CREATE TABLE IF NOT EXISTS price_history (
  id         BIGINT AUTO_INCREMENT PRIMARY KEY,
  market_id  BIGINT      NOT NULL,
  outcome_id BIGINT      NOT NULL,
  price      DOUBLE      NOT NULL,
  created_at DATETIME(6) NOT NULL,
  INDEX idx_price_market (market_id)
);

-- ---------- הכרעות שווקים ----------
CREATE TABLE IF NOT EXISTS market_resolutions (
  id                 BIGINT AUTO_INCREMENT PRIMARY KEY,
  market_id          BIGINT      NOT NULL,
  winning_outcome_id BIGINT      NOT NULL,
  resolved_by_id     BIGINT,
  created_at         DATETIME(6) NOT NULL
);
