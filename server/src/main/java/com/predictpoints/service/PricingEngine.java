package com.predictpoints.service;

import com.predictpoints.dto.QuoteDto;
import com.predictpoints.model.Market;
import com.predictpoints.model.Outcome;
import com.predictpoints.model.TradeSide;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * ============================================================================
 *  PricingEngine — מנוע התמחור האלגוריתמי (החלק המרכזי בפרויקט).
 * ----------------------------------------------------------------------------
 *  מבוסס LMSR (Logarithmic Market Scoring Rule). שירות "טהור" וחסר-מצב:
 *  אינו ניגש ל-DB, רק מבצע חישובים — וכך קל לבדוק אותו וגם להסביר.
 *
 *  המתמטיקה:
 *    וקטור כמויות  q = (q_0, q_1, ...) — כמה יחידות נקנו נטו מכל תוצאה.
 *    פונקציית עלות:   C(q) = b · ln( Σ exp(q_i / b) )
 *    מחיר תוצאה i:    p_i  = exp(q_i/b) / Σ exp(q_j/b)
 *    עלות קניית Δ של תוצאה i = C(q + Δ·e_i) − C(q)
 *    b = פרמטר נזילות: גבוה ⇒ עסקה מזיזה את המחיר פחות.
 * ============================================================================
 */
@Component
public class PricingEngine {

    /**
     * cost — פונקציית העלות של LMSR: C(q) = b·ln(Σ exp(q_i/b)).
     * משתמשת בטריק logsumexp (חיסור המקסימום) למניעת גלישה נומרית.
     */
    public double cost(double[] q, double b) {
        double max = Double.NEGATIVE_INFINITY;
        for (double x : q) max = Math.max(max, x / b);
        double sum = 0;
        for (double x : q) sum += Math.exp(x / b - max);
        return b * (max + Math.log(sum));
    }

    /**
     * prices — מחזיר וקטור מחירים (הסתברויות) לכל התוצאות. הסכום תמיד = 1.
     */
    public double[] prices(double[] q, double b) {
        double max = Double.NEGATIVE_INFINITY;
        for (double x : q) max = Math.max(max, x / b);
        double[] exps = new double[q.length];
        double sum = 0;
        for (int i = 0; i < q.length; i++) { exps[i] = Math.exp(q[i] / b - max); sum += exps[i]; }
        double[] p = new double[q.length];
        for (int i = 0; i < q.length; i++) p[i] = exps[i] / sum;
        return p;
    }

    /** qVector — מחלץ את וקטור הכמויות q מתוך שדות qShares של התוצאות, לפי הסדר. */
    public double[] qVector(Market market) {
        List<Outcome> outs = market.getOutcomes();
        double[] q = new double[outs.size()];
        for (int i = 0; i < outs.size(); i++) q[i] = outs.get(i).getQShares();
        return q;
    }

    /** marketPrices — מפה נוחה outcomeId → מחיר נוכחי, להצגה ללקוח. */
    public Map<Long, Double> marketPrices(Market market) {
        double[] p = prices(qVector(market), market.getLiquidity());
        Map<Long, Double> result = new LinkedHashMap<>();
        List<Outcome> outs = market.getOutcomes();
        for (int i = 0; i < outs.size(); i++) result.put(outs.get(i).getId(), p[i]);
        return result;
    }

    /**
     * quote — מחשב הצעת מחיר לעסקה *לפני* ביצועה, בלי לשנות דבר.
     * זהו ה"הסבר" שדורש המסמך: כיצד מחושבת עלות הקנייה לפני ואחרי עסקה.
     */
    public QuoteDto quote(Market market, Long outcomeId, double shares, TradeSide side) {
        double b = market.getLiquidity();
        List<Outcome> outs = market.getOutcomes();
        int idx = indexOf(outs, outcomeId);

        double[] q = qVector(market);
        double before = cost(q, b);
        double priceBefore = prices(q, b)[idx];

        double delta = (side == TradeSide.SELL) ? -shares : shares; // מכירה מורידה את q
        double[] qNew = q.clone();
        qNew[idx] += delta;
        double after = cost(qNew, b);

        // עלות קנייה = הפרש העלויות; הכנסה ממכירה = ההפרש החיובי שמקבל המוכר.
        double totalCost = (side == TradeSide.SELL) ? before - after : after - before;
        if (totalCost < 0) totalCost = 0;
        double avgPrice = shares > 0 ? totalCost / shares : 0;
        double newPrice = prices(qNew, b)[idx];

        return new QuoteDto(round2(totalCost), round4(avgPrice), round4(newPrice), round4(priceBefore));
    }

    /** indexOf — מאתר את מיקום התוצאה בווקטור לפי המזהה. */
    private int indexOf(List<Outcome> outs, Long outcomeId) {
        for (int i = 0; i < outs.size(); i++) {
            if (outs.get(i).getId().equals(outcomeId)) return i;
        }
        throw new IllegalArgumentException("תוצאה לא נמצאה בשוק: " + outcomeId);
    }

    // ----- עיגול עזר למניעת שגיאות נקודה צפה -----
    public double round2(double x) { return Math.round(x * 100.0) / 100.0; }
    public double round4(double x) { return Math.round(x * 10000.0) / 10000.0; }
}
