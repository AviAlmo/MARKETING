package com.predictpoints.service;

import com.predictpoints.dto.QuoteDto;
import com.predictpoints.dto.TradeDto;
import com.predictpoints.exception.ApiException;
import com.predictpoints.model.*;
import com.predictpoints.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;

/**
 * TradingService — ביצוע קנייה ומכירה דרך מנוע ה-LMSR.
 * כל עסקה רצה בתוך @Transactional: אם משהו נכשל באמצע, כל השינויים מתבטלים
 * יחד (rollback), כדי למנוע יתרה שגויה או מחיר לא עקבי (דרישת המסמך).
 */
@Service
public class TradingService {

    private final MarketService marketService;
    private final PricingEngine engine;
    private final UserRepository users;
    private final MarketRepository markets;
    private final OutcomeRepository outcomes;
    private final PositionRepository positions;
    private final TradeRepository trades;
    private final WalletMovementRepository wallet;
    private final SsePublisher sse;

    public TradingService(MarketService marketService, PricingEngine engine, UserRepository users,
                          MarketRepository markets, OutcomeRepository outcomes,
                          PositionRepository positions, TradeRepository trades,
                          WalletMovementRepository wallet, SsePublisher sse) {
        this.marketService = marketService;
        this.engine = engine;
        this.users = users;
        this.markets = markets;
        this.outcomes = outcomes;
        this.positions = positions;
        this.trades = trades;
        this.wallet = wallet;
        this.sse = sse;
    }

    /**
     * quote — הצעת מחיר לעסקה לפני ביצועה (לתצוגה ללקוח). אינה משנה מצב.
     */
    @Transactional(readOnly = true)
    public QuoteDto quote(Long marketId, Long outcomeId, double shares, TradeSide side) {
        Market m = marketService.getEntity(marketId);
        return engine.quote(m, outcomeId, shares, side);
    }

    /**
     * execute — מנתב לקנייה או מכירה לפי הצד המבוקש.
     */
    @Transactional
    public TradeDto execute(Long userId, Long marketId, Long outcomeId, double shares, TradeSide side) {
        return side == TradeSide.BUY
                ? buy(userId, marketId, outcomeId, shares)
                : sell(userId, marketId, outcomeId, shares);
    }

    /**
     * buy — קניית יחידות:
     *   1. ולידציות (שוק פתוח, כמות חוקית, יתרה מספקת)
     *   2. חישוב עלות ומחיר חדש דרך LMSR
     *   3. עדכון q של השוק, יתרת המשתמש, והפוזיציה (כולל בסיס עלות)
     *   4. רישום עסקה, תנועת ארנק, ונקודת מחיר; ושידור עדכון חי
     */
    private TradeDto buy(Long userId, Long marketId, Long outcomeId, double shares) {
        User user = getUser(userId);
        Market m = marketService.getEntity(marketId);
        requireOpen(m);
        requirePositive(shares);
        Outcome outcome = findOutcome(m, outcomeId);

        QuoteDto q = engine.quote(m, outcomeId, shares, TradeSide.BUY);
        if (q.totalCost() > user.getBalance() + 1e-9)
            throw ApiException.badRequest("אין יתרה מספקת לביצוע הקנייה.");

        // (3) עדכון מצב השוק והמשתמש
        outcome.setQShares(outcome.getQShares() + shares);
        m.setVolume(engine.round2(m.getVolume() + q.totalCost()));
        user.setBalance(engine.round2(user.getBalance() - q.totalCost()));

        upsertPosition(userId, marketId, outcomeId, shares, q.totalCost());

        // (4) שמירה ורישומים
        outcomes.save(outcome);
        markets.save(m);
        users.save(user);
        Trade trade = trades.save(new Trade(userId, marketId, outcomeId, TradeSide.BUY,
                shares, q.avgPrice(), q.totalCost(), user.getBalance()));
        wallet.save(new WalletMovement(userId, WalletMovementType.BUY,
                -q.totalCost(), user.getBalance(), marketId));
        marketService.recordPriceHistory(m);

        broadcastTrade(m, trade, outcome.getLabel());
        return TradeDto.from(trade, outcome.getLabel());
    }

    /**
     * sell — מכירת יחידות (סגירת חלק מהפוזיציה). אי אפשר למכור יחידות שאין.
     */
    private TradeDto sell(Long userId, Long marketId, Long outcomeId, double shares) {
        User user = getUser(userId);
        Market m = marketService.getEntity(marketId);
        requireOpen(m);
        requirePositive(shares);
        Outcome outcome = findOutcome(m, outcomeId);

        Position pos = positions.findByUserIdAndMarketIdAndOutcomeId(userId, marketId, outcomeId)
                .orElse(null);
        if (pos == null || pos.getShares() + 1e-9 < shares)
            throw ApiException.badRequest("אין לך מספיק יחידות למכירה.");

        QuoteDto q = engine.quote(m, outcomeId, shares, TradeSide.SELL);

        // עדכון מצב השוק והמשתמש
        outcome.setQShares(outcome.getQShares() - shares);
        m.setVolume(engine.round2(m.getVolume() + q.totalCost()));
        user.setBalance(engine.round2(user.getBalance() + q.totalCost()));

        reducePosition(pos, shares);

        outcomes.save(outcome);
        markets.save(m);
        users.save(user);
        Trade trade = trades.save(new Trade(userId, marketId, outcomeId, TradeSide.SELL,
                shares, q.avgPrice(), q.totalCost(), user.getBalance()));
        wallet.save(new WalletMovement(userId, WalletMovementType.SELL,
                q.totalCost(), user.getBalance(), marketId));
        marketService.recordPriceHistory(m);

        broadcastTrade(m, trade, outcome.getLabel());
        return TradeDto.from(trade, outcome.getLabel());
    }

    /**
     * upsertPosition — מוסיף יחידות לפוזיציה (או יוצר חדשה) וצובר בסיס עלות.
     */
    private void upsertPosition(Long userId, Long marketId, Long outcomeId, double shares, double cost) {
        Position p = positions.findByUserIdAndMarketIdAndOutcomeId(userId, marketId, outcomeId)
                .orElseGet(() -> new Position(userId, marketId, outcomeId));
        p.setShares(engine.round4(p.getShares() + shares));
        p.setCostBasis(engine.round2(p.getCostBasis() + cost));
        positions.save(p);
    }

    /**
     * reducePosition — מקטין פוזיציה במכירה; בסיס העלות יורד באופן יחסי לכמות.
     */
    private void reducePosition(Position p, double shares) {
        double ratio = shares / p.getShares();
        p.setCostBasis(engine.round2(p.getCostBasis() * (1 - ratio)));
        p.setShares(engine.round4(p.getShares() - shares));
        if (p.getShares() < 1e-6) { p.setShares(0); p.setCostBasis(0); }
        positions.save(p);
    }

    // ----- עזרי ולידציה -----
    private void requireOpen(Market m) {
        if (m.getStatus() != MarketStatus.OPEN) throw ApiException.badRequest("השוק אינו פתוח למסחר.");
    }
    private void requirePositive(double shares) {
        if (!(shares > 0)) throw ApiException.badRequest("כמות היחידות חייבת להיות חיובית.");
    }
    private User getUser(Long userId) {
        return users.findById(userId).orElseThrow(() -> ApiException.notFound("משתמש לא נמצא."));
    }
    private Outcome findOutcome(Market m, Long outcomeId) {
        return m.getOutcomes().stream().filter(o -> o.getId().equals(outcomeId)).findFirst()
                .orElseThrow(() -> ApiException.badRequest("תוצאה לא נמצאה בשוק."));
    }

    /** broadcastTrade — משדר ללקוחות את העסקה והמחירים החדשים (SSE). */
    private void broadcastTrade(Market m, Trade trade, String label) {
        sse.broadcast("trade", Map.of(
                "marketId", m.getId(),
                "outcomeLabel", label,
                "side", trade.getSide().name(),
                "shares", trade.getShares(),
                "prices", engine.marketPrices(m)));
    }
}
