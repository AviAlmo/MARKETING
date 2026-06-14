package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * ישות היסטוריית מחירים — נקודת מחיר לתוצאה בזמן נתון. משמשת לגרפי המחיר.
 * נרשמת לאחר כל עסקה ובעת יצירת/הכרעת שוק.
 */
@Entity
@Table(name = "price_history",
       indexes = @Index(name = "idx_price_market", columnList = "marketId"))
public class PriceHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long marketId;
    private Long outcomeId;
    private double price;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public PriceHistory() { }

    public PriceHistory(Long marketId, Long outcomeId, double price) {
        this.marketId = marketId;
        this.outcomeId = outcomeId;
        this.price = price;
    }

    public Long getId() { return id; }
    public Long getMarketId() { return marketId; }
    public Long getOutcomeId() { return outcomeId; }
    public double getPrice() { return price; }
    public Instant getCreatedAt() { return createdAt; }
}
