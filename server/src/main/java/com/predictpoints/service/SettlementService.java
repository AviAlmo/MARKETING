package com.predictpoints.service;

import com.predictpoints.exception.ApiException;
import com.predictpoints.model.*;
import com.predictpoints.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * SettlementService — הכרעת שווקים, חלוקת זכיות, ועדכון מדד האמינות,
 * וכן ביטול שווקים והחזר ההשקעות. כל פעולה רצה כטרנזקציה אחת.
 */
@Service
public class SettlementService {

    private final MarketService marketService;
    private final PricingEngine engine;
    private final MarketRepository markets;
    private final UserRepository users;
    private final PositionRepository positions;
    private final WalletMovementRepository wallet;
    private final MarketResolutionRepository resolutions;
    private final SsePublisher sse;

    public SettlementService(MarketService marketService, PricingEngine engine,
                             MarketRepository markets, UserRepository users,
                             PositionRepository positions, WalletMovementRepository wallet,
                             MarketResolutionRepository resolutions, SsePublisher sse) {
        this.marketService = marketService;
        this.engine = engine;
        this.markets = markets;
        this.users = users;
        this.positions = positions;
        this.wallet = wallet;
        this.resolutions = resolutions;
        this.sse = sse;
    }

    /**
     * resolve — הכרעת שוק (Settlement):
     *   1. סימון השוק כ-RESOLVED ושמירת התוצאה הזוכה.
     *   2. לכל פוזיציה: יחידות התוצאה הזוכה משלמות 1 נקודה ליחידה; מפסידות 0.
     *   3. זיכוי הזוכים בארנק + רישום תנועת PAYOUT.
     *   4. עדכון מדד האמינות של כל משתתף.
     */
    @Transactional
    public void resolve(Long marketId, Long winningOutcomeId, Long adminId) {
        Market m = marketService.getEntity(marketId);
        if (m.getStatus() != MarketStatus.OPEN && m.getStatus() != MarketStatus.CLOSED)
            throw ApiException.badRequest("ניתן להכריע רק שוק פתוח או סגור.");
        boolean validOutcome = m.getOutcomes().stream().anyMatch(o -> o.getId().equals(winningOutcomeId));
        if (!validOutcome) throw ApiException.badRequest("התוצאה הזוכה אינה שייכת לשוק.");

        m.setStatus(MarketStatus.RESOLVED);
        m.setResolvedOutcomeId(winningOutcomeId);
        markets.save(m);
        resolutions.save(new MarketResolution(marketId, winningOutcomeId, adminId));

        // קיבוץ כל הפוזיציות בשוק לפי משתמש (כולל מפסידות — לצורך מדד האמינות)
        Map<Long, List<Position>> byUser = positions.findByMarketId(marketId).stream()
                .collect(Collectors.groupingBy(Position::getUserId));

        for (Map.Entry<Long, List<Position>> e : byUser.entrySet()) {
            User user = users.findById(e.getKey()).orElse(null);
            if (user == null) continue;
            List<Position> userPositions = e.getValue();

            double payout = 0, winShares = 0, loseShares = 0;
            for (Position p : userPositions) {
                if (p.getOutcomeId().equals(winningOutcomeId)) {
                    payout += p.getShares() * 1.0; // יחידה זוכה = 1 נקודה
                    winShares += p.getShares();
                } else {
                    loseShares += p.getShares();
                }
                p.setShares(0); p.setCostBasis(0); // היחידות מומשו
                positions.save(p);
            }

            if (payout > 0) {
                user.setBalance(engine.round2(user.getBalance() + payout));
                wallet.save(new WalletMovement(user.getId(), WalletMovementType.PAYOUT,
                        engine.round2(payout), user.getBalance(), marketId));
            }
            updateReliability(user, winShares, loseShares);
            users.save(user);
        }

        marketService.recordPriceHistory(m);
        sse.broadcast("market-resolved", Map.of("marketId", marketId, "winningOutcomeId", winningOutcomeId));
    }

    /**
     * cancel — ביטול שוק: החזר בסיס העלות לכל המשתתפים, ואיפוס הפוזיציות.
     */
    @Transactional
    public void cancel(Long marketId) {
        Market m = marketService.getEntity(marketId);
        if (m.getStatus() == MarketStatus.RESOLVED)
            throw ApiException.badRequest("לא ניתן לבטל שוק שכבר הוכרע.");
        m.setStatus(MarketStatus.CANCELLED);
        markets.save(m);

        Map<Long, List<Position>> byUser = positions.findByMarketId(marketId).stream()
                .collect(Collectors.groupingBy(Position::getUserId));

        for (Map.Entry<Long, List<Position>> e : byUser.entrySet()) {
            User user = users.findById(e.getKey()).orElse(null);
            if (user == null) continue;
            double refund = 0;
            for (Position p : e.getValue()) {
                refund += p.getCostBasis();
                p.setShares(0); p.setCostBasis(0);
                positions.save(p);
            }
            if (refund > 0) {
                user.setBalance(engine.round2(user.getBalance() + refund));
                wallet.save(new WalletMovement(user.getId(), WalletMovementType.REFUND,
                        engine.round2(refund), user.getBalance(), marketId));
                users.save(user);
            }
        }
        sse.broadcast("market-cancelled", Map.of("marketId", marketId));
    }

    /**
     * updateReliability — מדד האמינות / הדיוק ההיסטורי ("הטוויסט החישובי").
     * "ניחוש נכון" = החזיק יותר יחידות בתוצאה הזוכה מאשר במפסידות.
     * אמינות = חיזויים נכונים / שווקים שהוכרעו בהם השתתף.
     */
    private void updateReliability(User user, double winShares, double loseShares) {
        user.setResolvedCount(user.getResolvedCount() + 1);
        if (winShares > loseShares) user.setCorrectCount(user.getCorrectCount() + 1);
        user.setReliability(user.getResolvedCount() > 0
                ? (double) user.getCorrectCount() / user.getResolvedCount() : 0);
    }
}
