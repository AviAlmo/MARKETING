package com.predictpoints.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

/**
 * בקשת יצירת שוק (מנהל בלבד).
 * אם outcomes ריק/חסר — ייווצר שוק בינארי "כן"/"לא" כברירת מחדל.
 */
public record CreateMarketRequest(
        @NotBlank @Size(min = 5, max = 500) String title,
        String description,
        String category,
        @Positive double liquidity,
        Instant closeAt,
        Instant resolveAt,
        String resolutionSource,
        List<String> outcomes
) { }
