package com.predictpoints.model;

import jakarta.persistence.*;

/**
 * ישות פוזיציה — כמה יחידות מחזיק משתמש בתוצאה מסוימת, ומה בסיס העלות שלהן.
 * בסיס העלות (costBasis) משמש לחישוב רווח/הפסד משוער.
 * אילוץ ייחודיות: שורה אחת לכל (משתמש, שוק, תוצאה).
 */
@Entity
@Table(name = "positions",
       uniqueConstraints = @UniqueConstraint(columnNames = {"userId", "marketId", "outcomeId"}))
public class Position {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long userId;
    private Long marketId;
    private Long outcomeId;

    private double shares = 0;     // כמות יחידות מוחזקת
    private double costBasis = 0;  // סך הנקודות ששולמו עבור היחידות המוחזקות

    public Position() { }

    public Position(Long userId, Long marketId, Long outcomeId) {
        this.userId = userId;
        this.marketId = marketId;
        this.outcomeId = outcomeId;
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public Long getMarketId() { return marketId; }
    public Long getOutcomeId() { return outcomeId; }
    public double getShares() { return shares; }
    public void setShares(double shares) { this.shares = shares; }
    public double getCostBasis() { return costBasis; }
    public void setCostBasis(double costBasis) { this.costBasis = costBasis; }
}
