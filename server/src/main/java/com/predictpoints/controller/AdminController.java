package com.predictpoints.controller;

import com.predictpoints.dto.AdminStatsDto;
import com.predictpoints.dto.CreateMarketRequest;
import com.predictpoints.dto.MarketDto;
import com.predictpoints.dto.ResolveRequest;
import com.predictpoints.model.User;
import com.predictpoints.service.AdminService;
import com.predictpoints.service.AuthService;
import com.predictpoints.service.MarketService;
import com.predictpoints.service.SettlementService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * AdminController — פעולות ניהול (מנהל מערכת בלבד): יצירת שוק, הכרעה, ביטול וסטטיסטיקות.
 * כל נקודת קצה מאמתת הרשאת מנהל דרך AuthService.requireAdmin.
 * נתיב בסיס: /api/admin
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AuthService auth;
    private final MarketService marketService;
    private final SettlementService settlement;
    private final AdminService adminService;

    public AdminController(AuthService auth, MarketService marketService,
                          SettlementService settlement, AdminService adminService) {
        this.auth = auth;
        this.marketService = marketService;
        this.settlement = settlement;
        this.adminService = adminService;
    }

    /** GET /api/admin/stats — מדדי דשבורד הניהול. */
    @GetMapping("/stats")
    public AdminStatsDto stats(@RequestHeader(value = "Authorization", required = false) String token) {
        auth.requireAdmin(token);
        return adminService.getStats();
    }

    /** POST /api/admin/markets — יצירת שוק חדש. */
    @PostMapping("/markets")
    public MarketDto createMarket(@Valid @RequestBody CreateMarketRequest req,
                                  @RequestHeader(value = "Authorization", required = false) String token) {
        User admin = auth.requireAdmin(token);
        return marketService.createMarket(req, admin.getId());
    }

    /** POST /api/admin/markets/{id}/resolve — הכרעת שוק וחלוקת זכיות. */
    @PostMapping("/markets/{id}/resolve")
    public MarketDto resolve(@PathVariable Long id, @Valid @RequestBody ResolveRequest req,
                             @RequestHeader(value = "Authorization", required = false) String token) {
        User admin = auth.requireAdmin(token);
        settlement.resolve(id, req.winningOutcomeId(), admin.getId());
        return marketService.getMarket(id);
    }

    /** POST /api/admin/markets/{id}/cancel — ביטול שוק והחזר השקעות. */
    @PostMapping("/markets/{id}/cancel")
    public MarketDto cancel(@PathVariable Long id,
                            @RequestHeader(value = "Authorization", required = false) String token) {
        auth.requireAdmin(token);
        settlement.cancel(id);
        return marketService.getMarket(id);
    }
}
