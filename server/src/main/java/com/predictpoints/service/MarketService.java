package com.predictpoints.service;

import com.predictpoints.dto.*;
import com.predictpoints.exception.ApiException;
import com.predictpoints.model.*;
import com.predictpoints.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * MarketService — יצירה, שליפה והמרה של שווקים, ניהול היסטוריית מחירים,
 * וסגירה אוטומטית של שווקים שתאריך הסגירה שלהם עבר.
 */
@Service
public class MarketService {

    private final MarketRepository markets;
    private final TradeRepository trades;
    private final PriceHistoryRepository priceHistory;
    private final PricingEngine engine;
    private final SsePublisher sse;

    public MarketService(MarketRepository markets, TradeRepository trades,
                         PriceHistoryRepository priceHistory, PricingEngine engine, SsePublisher sse) {
        this.markets = markets;
        this.trades = trades;
        this.priceHistory = priceHistory;
        this.engine = engine;
        this.sse = sse;
    }

    /**
     * createMarket — יוצר שוק חדש (מנהל בלבד). אם לא סופקו תוצאות — בינארי כן/לא.
     * שומר נקודת מחיר התחלתית (50/50) ומשדר עדכון חי.
     */
    @Transactional
    public MarketDto createMarket(CreateMarketRequest req, Long adminId) {
        Market m = new Market();
        m.setTitle(req.title());
        m.setDescription(req.description() == null ? "" : req.description());
        m.setCategory(req.category() == null || req.category().isBlank() ? "כללי" : req.category());
        m.setLiquidity(req.liquidity() > 0 ? req.liquidity() : 100);
        m.setCloseAt(req.closeAt() != null ? req.closeAt() : Instant.now().plus(14, ChronoUnit.DAYS));
        m.setResolveAt(req.resolveAt() != null ? req.resolveAt() : Instant.now().plus(15, ChronoUnit.DAYS));
        m.setResolutionSource(req.resolutionSource() == null ? "מקור הכרעה רשמי" : req.resolutionSource());
        m.setCreatedById(adminId);
        m.setStatus(MarketStatus.OPEN);

        List<String> labels = (req.outcomes() == null || req.outcomes().size() < 2)
                ? List.of("כן", "לא") : req.outcomes();
        for (String label : labels) m.addOutcome(new Outcome(label));

        Market saved = markets.save(m);
        recordPriceHistory(saved);     // נקודת מחיר התחלתית
        sse.marketChanged(saved.getId());
        return toDto(saved);
    }

    /** listMarkets — כל השווקים מהחדש לישן (לדשבורד השווקים). */
    @Transactional(readOnly = true)
    public List<MarketDto> listMarkets() {
        autoCloseExpired();
        return markets.findAllByOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    /** getMarket — שוק בודד לפי מזהה (לעמוד השוק). */
    @Transactional(readOnly = true)
    public MarketDto getMarket(Long id) {
        return toDto(getEntity(id));
    }

    /** getEntity — שליפת ישות שוק או זריקת 404. שימוש פנימי בשירותים אחרים. */
    public Market getEntity(Long id) {
        return markets.findById(id).orElseThrow(() -> ApiException.notFound("שוק לא נמצא."));
    }

    /**
     * recordPriceHistory — מתעד נקודת מחיר לכל תוצאה (להיסטוריה ולגרפים).
     * נקרא אחרי כל עסקה ובעת יצירת/הכרעת שוק.
     */
    public void recordPriceHistory(Market market) {
        Map<Long, Double> prices = engine.marketPrices(market);
        for (Outcome o : market.getOutcomes()) {
            priceHistory.save(new PriceHistory(market.getId(), o.getId(), prices.get(o.getId())));
        }
    }

    /**
     * autoCloseExpired — סוגר שווקים פתוחים שתאריך הסגירה שלהם עבר.
     * מדמה את "סגירת שוק בזמן אמת"; אחרי סגירה אי אפשר לסחור.
     */
    @Transactional
    public void autoCloseExpired() {
        List<Market> expired = markets.findByStatusAndCloseAtBefore(MarketStatus.OPEN, Instant.now());
        for (Market m : expired) {
            m.setStatus(MarketStatus.CLOSED);
            markets.save(m);
            sse.broadcast("market-closed", Map.of("marketId", m.getId()));
        }
    }

    /** getPriceHistory — נקודות המחיר של שוק לגרף. */
    @Transactional(readOnly = true)
    public List<PricePointDto> getPriceHistory(Long marketId) {
        return priceHistory.findByMarketIdOrderByCreatedAtAsc(marketId).stream()
                .map(p -> new PricePointDto(p.getOutcomeId(), p.getPrice(), p.getCreatedAt()))
                .toList();
    }

    /** getRecentTrades — העסקאות האחרונות בשוק (לתצוגה בעמוד השוק). */
    @Transactional(readOnly = true)
    public List<TradeDto> getRecentTrades(Long marketId) {
        Market m = getEntity(marketId);
        Map<Long, String> labels = outcomeLabels(m);
        return trades.findTop20ByMarketIdOrderByCreatedAtDesc(marketId).stream()
                .map(t -> TradeDto.from(t, labels.getOrDefault(t.getOutcomeId(), "")))
                .toList();
    }

    /** toDto — ממיר ישות שוק ל-DTO כולל מחירים נוכחיים וכמות עסקאות. */
    public MarketDto toDto(Market m) {
        Map<Long, Double> prices = engine.marketPrices(m);
        List<OutcomeDto> outs = m.getOutcomes().stream()
                .map(o -> new OutcomeDto(o.getId(), o.getLabel(),
                        engine.round4(prices.get(o.getId())), o.getQShares()))
                .toList();
        return new MarketDto(m.getId(), m.getTitle(), m.getDescription(), m.getCategory(),
                m.getStatus().name(), m.getLiquidity(), m.getCloseAt(), m.getResolveAt(),
                m.getResolutionSource(), m.getVolume(), trades.countByMarketId(m.getId()),
                m.getCreatedAt(), m.getResolvedOutcomeId(), outs);
    }

    /** outcomeLabels — מפה outcomeId → תווית, לנוחות תצוגה. */
    public Map<Long, String> outcomeLabels(Market m) {
        Map<Long, String> map = new HashMap<>();
        for (Outcome o : m.getOutcomes()) map.put(o.getId(), o.getLabel());
        return map;
    }
}
