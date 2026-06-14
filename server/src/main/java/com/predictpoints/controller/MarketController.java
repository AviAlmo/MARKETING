package com.predictpoints.controller;

import com.predictpoints.dto.*;
import com.predictpoints.model.TradeSide;
import com.predictpoints.service.AuthService;
import com.predictpoints.service.MarketService;
import com.predictpoints.service.TradingService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * MarketController — צפייה בשווקים, גרף מחירים, עסקאות אחרונות, הצעת מחיר וביצוע עסקה.
 * נתיב בסיס: /api/markets
 */
@RestController
@RequestMapping("/api/markets")
public class MarketController {

    private final MarketService marketService;
    private final TradingService tradingService;
    private final AuthService auth;

    public MarketController(MarketService marketService, TradingService tradingService, AuthService auth) {
        this.marketService = marketService;
        this.tradingService = tradingService;
        this.auth = auth;
    }

    /** GET /api/markets — כל השווקים (לדשבורד השווקים). */
    @GetMapping
    public List<MarketDto> list() {
        return marketService.listMarkets();
    }

    /** GET /api/markets/{id} — שוק בודד. */
    @GetMapping("/{id}")
    public MarketDto get(@PathVariable Long id) {
        return marketService.getMarket(id);
    }

    /** GET /api/markets/{id}/history — נקודות מחיר לגרף. */
    @GetMapping("/{id}/history")
    public List<PricePointDto> history(@PathVariable Long id) {
        return marketService.getPriceHistory(id);
    }

    /** GET /api/markets/{id}/trades — עסקאות אחרונות בשוק. */
    @GetMapping("/{id}/trades")
    public List<TradeDto> recentTrades(@PathVariable Long id) {
        return marketService.getRecentTrades(id);
    }

    /**
     * POST /api/markets/{id}/quote — הצעת מחיר לעסקה לפני ביצועה (לא משנה מצב).
     */
    @PostMapping("/{id}/quote")
    public QuoteDto quote(@PathVariable Long id, @Valid @RequestBody TradeRequest req) {
        return tradingService.quote(id, req.outcomeId(), req.shares(), req.side());
    }

    /**
     * POST /api/markets/{id}/trade — ביצוע קנייה/מכירה. דורש התחברות.
     */
    @PostMapping("/{id}/trade")
    public TradeDto trade(@PathVariable Long id,
                          @Valid @RequestBody TradeRequest req,
                          @RequestHeader(value = "Authorization", required = false) String token) {
        Long userId = auth.requireUser(token).getId();
        return tradingService.execute(userId, id, req.outcomeId(), req.shares(), req.side());
    }
}
