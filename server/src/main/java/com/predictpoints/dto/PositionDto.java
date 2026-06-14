package com.predictpoints.dto;

/**
 * ייצוג פוזיציה ללקוח, כולל שווי נוכחי ורווח/הפסד משוער:
 *   currentValue = shares × מחיר נוכחי
 *   pnl          = currentValue − costBasis
 */
public record PositionDto(
        Long marketId, String marketTitle, Long outcomeId, String outcomeLabel,
        double shares, double costBasis, double currentPrice,
        double currentValue, double pnl
) { }
