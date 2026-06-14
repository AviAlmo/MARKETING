package com.predictpoints.dto;

import com.predictpoints.model.WalletMovement;

import java.time.Instant;

/** ייצוג תנועת ארנק ללקוח. */
public record WalletMovementDto(
        Long id, String type, double amount, double balanceAfter,
        Long refMarketId, Instant createdAt
) {
    public static WalletMovementDto from(WalletMovement w) {
        return new WalletMovementDto(w.getId(), w.getType().name(), w.getAmount(),
                w.getBalanceAfter(), w.getRefMarketId(), w.getCreatedAt());
    }
}
