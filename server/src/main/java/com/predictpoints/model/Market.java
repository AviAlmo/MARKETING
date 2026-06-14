package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * ישות שוק — שאלה עם תוצאות אפשריות ומצב מנוע ה-LMSR.
 * וקטור הכמויות q של LMSR נשמר בשדה qShares של כל Outcome (ראו Outcome).
 */
@Entity
@Table(name = "markets")
public class Market {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(length = 2000)
    private String description;

    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private MarketStatus status = MarketStatus.OPEN;

    /** פרמטר הנזילות b של LMSR: גבוה = פחות תנודתיות לעסקה בודדת. */
    @Column(nullable = false)
    private double liquidity = 100;

    private Instant closeAt;     // תאריך סגירת מסחר
    private Instant resolveAt;   // תאריך הכרעה מתוכנן
    private String resolutionSource;

    private Long createdById;
    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    /** נפח מסחר מצטבר (סכום עלויות העסקאות). */
    private double volume = 0;

    /** מזהה התוצאה שזכתה (null עד להכרעה). */
    private Long resolvedOutcomeId;

    /** התוצאות האפשריות (לפחות שתיים: "כן"/"לא"). */
    @OneToMany(mappedBy = "market", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("id ASC")
    private List<Outcome> outcomes = new ArrayList<>();

    public Market() { }

    /** addOutcome — מוסיף תוצאה ומקשר אותה לשוק (לשמירת הקשר הדו-כיווני). */
    public void addOutcome(Outcome o) {
        o.setMarket(this);
        outcomes.add(o);
    }

    // ----- Getters / Setters -----
    public Long getId() { return id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public MarketStatus getStatus() { return status; }
    public void setStatus(MarketStatus status) { this.status = status; }
    public double getLiquidity() { return liquidity; }
    public void setLiquidity(double liquidity) { this.liquidity = liquidity; }
    public Instant getCloseAt() { return closeAt; }
    public void setCloseAt(Instant closeAt) { this.closeAt = closeAt; }
    public Instant getResolveAt() { return resolveAt; }
    public void setResolveAt(Instant resolveAt) { this.resolveAt = resolveAt; }
    public String getResolutionSource() { return resolutionSource; }
    public void setResolutionSource(String resolutionSource) { this.resolutionSource = resolutionSource; }
    public Long getCreatedById() { return createdById; }
    public void setCreatedById(Long createdById) { this.createdById = createdById; }
    public Instant getCreatedAt() { return createdAt; }
    public double getVolume() { return volume; }
    public void setVolume(double volume) { this.volume = volume; }
    public Long getResolvedOutcomeId() { return resolvedOutcomeId; }
    public void setResolvedOutcomeId(Long resolvedOutcomeId) { this.resolvedOutcomeId = resolvedOutcomeId; }
    public List<Outcome> getOutcomes() { return outcomes; }
    public void setOutcomes(List<Outcome> outcomes) { this.outcomes = outcomes; }
}
