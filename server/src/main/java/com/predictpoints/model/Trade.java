package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * ישות עסקה — רשומת לוג (append-only) של כל קנייה/מכירה.
 * דרישת המסמך: לשמור מי קנה, באיזה שוק, איזו תוצאה, כמה יחידות, באיזה מחיר,
 * ומה הייתה היתרה לאחר העסקה.
 */
@Entity
@Table(name = "trades")
public class Trade {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private Long marketId;
    private Long outcomeId;

    @Enumerated(EnumType.STRING)
    private TradeSide side;

    private double shares;        // כמות היחידות
    private double price;         // מחיר ממוצע ליחידה בעסקה
    private double cost;          // עלות/הכנסה כוללת
    private double balanceAfter;  // יתרת המשתמש לאחר העסקה

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public Trade() { }

    public Trade(Long userId, Long marketId, Long outcomeId, TradeSide side,
                 double shares, double price, double cost, double balanceAfter) {
        this.userId = userId;
        this.marketId = marketId;
        this.outcomeId = outcomeId;
        this.side = side;
        this.shares = shares;
        this.price = price;
        this.cost = cost;
        this.balanceAfter = balanceAfter;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getMarketId() { return marketId; }
    public Long getOutcomeId() { return outcomeId; }
    public TradeSide getSide() { return side; }
    public double getShares() { return shares; }
    public double getPrice() { return price; }
    public double getCost() { return cost; }
    public double getBalanceAfter() { return balanceAfter; }
    public Instant getCreatedAt() { return createdAt; }
}
