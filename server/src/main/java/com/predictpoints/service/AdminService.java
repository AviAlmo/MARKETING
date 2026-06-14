package com.predictpoints.service;

import com.predictpoints.dto.AdminStatsDto;
import com.predictpoints.model.Market;
import com.predictpoints.model.MarketStatus;
import com.predictpoints.model.PriceHistory;
import com.predictpoints.repository.MarketRepository;
import com.predictpoints.repository.PriceHistoryRepository;
import com.predictpoints.repository.TradeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * AdminService — סטטיסטיקות לדשבורד הניהול: מספרי שווקים, נפח, משתמשים פעילים,
 * ושווקים חריגים (תנודת מחיר חדה).
 */
@Service
public class AdminService {

    /** סף לזיהוי שוק חריג: טווח מחיר (max−min) של תוצאה ראשונה מעל 40%. */
    private static final double ABNORMAL_THRESHOLD = 0.40;

    private final MarketRepository markets;
    private final TradeRepository trades;
    private final PriceHistoryRepository priceHistory;

    public AdminService(MarketRepository markets, TradeRepository trades,
                        PriceHistoryRepository priceHistory) {
        this.markets = markets;
        this.trades = trades;
        this.priceHistory = priceHistory;
    }

    /**
     * getStats — מאסף את כל מדדי הניהול לדשבורד המנהל.
     */
    @Transactional(readOnly = true)
    public AdminStatsDto getStats() {
        List<Market> all = markets.findAll();
        long open = all.stream().filter(m -> m.getStatus() == MarketStatus.OPEN).count();

        // שווקים שצריך להכריע: סגורים, או פתוחים שתאריך ההכרעה שלהם עבר
        long needResolve = all.stream().filter(m ->
                m.getStatus() == MarketStatus.CLOSED ||
                (m.getStatus() == MarketStatus.OPEN && m.getResolveAt() != null
                        && m.getResolveAt().isBefore(Instant.now()))).count();

        double totalVolume = all.stream().mapToDouble(Market::getVolume).sum();

        // משתמשים פעילים = מספר ה-userId הייחודיים שביצעו עסקה
        long activeUsers = trades.findAll().stream().map(t -> t.getUserId()).distinct().count();

        // שווקים חריגים לפי תנודתיות מחיר התוצאה הראשונה
        List<AdminStatsDto.AbnormalMarketDto> abnormal = new ArrayList<>();
        for (Market m : all) {
            double range = priceRange(m);
            if (range > ABNORMAL_THRESHOLD)
                abnormal.add(new AdminStatsDto.AbnormalMarketDto(m.getId(), m.getTitle(), round2(range)));
        }

        return new AdminStatsDto(all.size(), open, needResolve, activeUsers, round2(totalVolume), abnormal);
    }

    /** priceRange — טווח (max−min) של מחיר התוצאה הראשונה בשוק (מדד תנודתיות). */
    private double priceRange(Market m) {
        if (m.getOutcomes().isEmpty()) return 0;
        Long firstOutcome = m.getOutcomes().get(0).getId();
        List<PriceHistory> series =
                priceHistory.findByMarketIdAndOutcomeIdOrderByCreatedAtAsc(m.getId(), firstOutcome);
        if (series.size() < 2) return 0;
        double min = Double.MAX_VALUE, max = -Double.MAX_VALUE;
        for (PriceHistory p : series) { min = Math.min(min, p.getPrice()); max = Math.max(max, p.getPrice()); }
        return max - min;
    }

    private double round2(double x) { return Math.round(x * 100.0) / 100.0; }
}
