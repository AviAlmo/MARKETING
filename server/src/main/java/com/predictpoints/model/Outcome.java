package com.predictpoints.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

/**
 * ישות תוצאה אפשרית (לדוגמה "כן" או "לא") של שוק.
 * השדה qShares הוא הרכיב המתאים בווקטור q של LMSR — כמות היחידות שנקנו נטו
 * מאותה תוצאה. ממנו נגזר המחיר (ההסתברות) של התוצאה.
 */
@Entity
@Table(name = "outcomes")
public class Outcome {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "market_id")
    @JsonIgnore // מונע לולאה אינסופית בהמרה ל-JSON
    private Market market;

    @Column(nullable = false)
    private String label;

    /** רכיב q של LMSR עבור תוצאה זו (מתחיל ב-0 → התחלה 50/50 בשוק בינארי). */
    @Column(nullable = false)
    private double qShares = 0;

    public Outcome() { }
    public Outcome(String label) { this.label = label; }

    // ----- Getters / Setters -----
    public Long getId() { return id; }
    public Market getMarket() { return market; }
    public void setMarket(Market market) { this.market = market; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public double getQShares() { return qShares; }
    public void setQShares(double qShares) { this.qShares = qShares; }
}
