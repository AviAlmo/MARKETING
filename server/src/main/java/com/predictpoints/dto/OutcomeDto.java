package com.predictpoints.dto;

/** ייצוג תוצאה ללקוח: כולל המחיר הנוכחי (ההסתברות) הנגזר מ-LMSR. */
public record OutcomeDto(Long id, String label, double price, double qShares) { }
