package com.predictpoints.dto;

import java.util.List;

/** סטטיסטיקות לדשבורד הניהול. */
public record AdminStatsDto(
        long totalMarkets, long openMarkets, long needResolve,
        long activeUsers, double totalVolume,
        List<AbnormalMarketDto> abnormalMarkets
) {
    /** שוק חריג: תנודת מחיר חדה (טווח max−min של מחיר "כן"). */
    public record AbnormalMarketDto(Long id, String title, double priceRange) { }
}
