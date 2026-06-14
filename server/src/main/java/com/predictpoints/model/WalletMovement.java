package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * ישות תנועת ארנק — רשומת לוג לכל שינוי ביתרה (הפקדה, קנייה, מכירה, זכייה, החזר).
 */
@Entity
@Table(name = "wallet_movements")
public class WalletMovement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;

    @Enumerated(EnumType.STRING)
    private WalletMovementType type;

    private double amount;        // חיובי = זיכוי, שלילי = חיוב
    private double balanceAfter;  // היתרה לאחר התנועה
    private Long refMarketId;     // השוק הקשור (אם רלוונטי)

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public WalletMovement() { }

    public WalletMovement(Long userId, WalletMovementType type, double amount,
                          double balanceAfter, Long refMarketId) {
        this.userId = userId;
        this.type = type;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.refMarketId = refMarketId;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public WalletMovementType getType() { return type; }
    public double getAmount() { return amount; }
    public double getBalanceAfter() { return balanceAfter; }
    public Long getRefMarketId() { return refMarketId; }
    public Instant getCreatedAt() { return createdAt; }
}
