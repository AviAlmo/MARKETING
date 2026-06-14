package com.predictpoints.dto;

import java.time.Instant;
import java.util.List;

/** ייצוג שוק מלא ללקוח (כולל מחירי התוצאות, נפח, וכמות עסקאות). */
public record MarketDto(
        Long id, String title, String description, String category, String status,
        double liquidity, Instant closeAt, Instant resolveAt, String resolutionSource,
        double volume, long tradeCount, Instant createdAt, Long resolvedOutcomeId,
        List<OutcomeDto> outcomes
) { }
