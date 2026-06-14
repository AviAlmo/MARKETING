package com.predictpoints.dto;

import com.predictpoints.model.TradeSide;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** בקשת קנייה/מכירה (וגם בקשת הצעת מחיר). */
public record TradeRequest(
        @NotNull Long outcomeId,
        @Positive double shares,
        @NotNull TradeSide side
) { }
