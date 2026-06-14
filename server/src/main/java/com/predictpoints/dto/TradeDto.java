package com.predictpoints.dto;

import com.predictpoints.model.Trade;

import java.time.Instant;

/** ייצוג עסקה ללקוח (כולל תווית התוצאה לנוחות התצוגה). */
public record TradeDto(
        Long id, Long marketId, Long outcomeId, String outcomeLabel,
        String side, double shares, double price, double cost,
        double balanceAfter, Instant createdAt
) {
    public static TradeDto from(Trade t, String outcomeLabel) {
        return new TradeDto(t.getId(), t.getMarketId(), t.getOutcomeId(), outcomeLabel,
                t.getSide().name(), t.getShares(), t.getPrice(), t.getCost(),
                t.getBalanceAfter(), t.getCreatedAt());
    }
}
