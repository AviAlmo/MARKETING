package com.predictpoints.dto;

import java.time.Instant;

/** נקודת מחיר לגרף: לאיזו תוצאה, מה המחיר, ומתי. */
public record PricePointDto(Long outcomeId, double price, Instant ts) { }
