package com.predictpoints.service;

import com.predictpoints.dto.PositionDto;
import com.predictpoints.dto.TradeDto;
import com.predictpoints.dto.WalletMovementDto;
import com.predictpoints.model.Market;
import com.predictpoints.model.Position;
import com.predictpoints.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * UserDataService — מספק את נתוני הדשבורד האישי: פוזיציות פתוחות (כולל רווח/הפסד
 * משוער), היסטוריית עסקאות, ותנועות ארנק.
 */
@Service
public class UserDataService {

    private final PositionRepository positions;
    private final TradeRepository trades;
    private final WalletMovementRepository wallet;
    private final MarketRepository markets;
    private final PricingEngine engine;

    public UserDataService(PositionRepository positions, TradeRepository trades,
                           WalletMovementRepository wallet, MarketRepository markets,
                           PricingEngine engine) {
        this.positions = positions;
        this.trades = trades;
        this.wallet = wallet;
        this.markets = markets;
        this.engine = engine;
    }

    /**
     * getPositions — הפוזיציות הפתוחות של המשתמש עם שווי נוכחי ורווח/הפסד משוער.
     */
    @Transactional(readOnly = true)
    public List<PositionDto> getPositions(Long userId) {
        return positions.findByUserIdAndSharesGreaterThan(userId, 1e-9).stream().map(p -> {
            Market m = markets.findById(p.getMarketId()).orElse(null);
            if (m == null) return null;
            double price = engine.marketPrices(m).getOrDefault(p.getOutcomeId(), 0.0);
            String label = m.getOutcomes().stream()
                    .filter(o -> o.getId().equals(p.getOutcomeId()))
                    .findFirst().map(o -> o.getLabel()).orElse("");
            double value = engine.round2(p.getShares() * price);   // שווי משוער אם נסגור עכשיו
            double pnl = engine.round2(value - p.getCostBasis());   // רווח/הפסד משוער
            return new PositionDto(m.getId(), m.getTitle(), p.getOutcomeId(), label,
                    p.getShares(), p.getCostBasis(), engine.round4(price), value, pnl);
        }).filter(java.util.Objects::nonNull).toList();
    }

    /** getTrades — היסטוריית העסקאות של המשתמש. */
    @Transactional(readOnly = true)
    public List<TradeDto> getTrades(Long userId) {
        Map<Long, String> labelCache = new HashMap<>();
        return trades.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(t -> TradeDto.from(t, labelFor(t.getMarketId(), t.getOutcomeId(), labelCache)))
                .toList();
    }

    /** getWallet — תנועות הארנק של המשתמש. */
    @Transactional(readOnly = true)
    public List<WalletMovementDto> getWallet(Long userId) {
        return wallet.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(WalletMovementDto::from).toList();
    }

    /** labelFor — מאתר את תווית התוצאה (עם מטמון פשוט להפחתת שאילתות). */
    private String labelFor(Long marketId, Long outcomeId, Map<Long, String> cache) {
        if (cache.containsKey(outcomeId)) return cache.get(outcomeId);
        Market m = markets.findById(marketId).orElse(null);
        String label = m == null ? "" : m.getOutcomes().stream()
                .filter(o -> o.getId().equals(outcomeId)).findFirst()
                .map(o -> o.getLabel()).orElse("");
        cache.put(outcomeId, label);
        return label;
    }
}
