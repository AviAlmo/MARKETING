package com.predictpoints.config;

import com.predictpoints.service.MarketService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * MarketScheduler — משימה מתוזמנת שסוגרת אוטומטית שווקים שתאריך הסגירה שלהם עבר,
 * ומשדרת על כך אירוע SSE. כך הסגירה מתרחשת "בזמן אמת" גם ללא פעולה של משתמש.
 */
@Component
public class MarketScheduler {

    private final MarketService marketService;

    public MarketScheduler(MarketService marketService) {
        this.marketService = marketService;
    }

    /** רץ כל 30 שניות. */
    @Scheduled(fixedRate = 30_000)
    public void closeExpiredMarkets() {
        marketService.autoCloseExpired();
    }
}
