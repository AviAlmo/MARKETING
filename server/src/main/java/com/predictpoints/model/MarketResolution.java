package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * ישות הכרעת שוק — מתעדת איזו תוצאה זכתה, מי הכריע, ומתי.
 */
@Entity
@Table(name = "market_resolutions")
public class MarketResolution {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long marketId;
    private Long winningOutcomeId;
    private Long resolvedById;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public MarketResolution() { }

    public MarketResolution(Long marketId, Long winningOutcomeId, Long resolvedById) {
        this.marketId = marketId;
        this.winningOutcomeId = winningOutcomeId;
        this.resolvedById = resolvedById;
    }

    public Long getId() { return id; }
    public Long getMarketId() { return marketId; }
    public Long getWinningOutcomeId() { return winningOutcomeId; }
    public Long getResolvedById() { return resolvedById; }
    public Instant getCreatedAt() { return createdAt; }
}
