package com.predictpoints.controller;

import com.predictpoints.dto.PositionDto;
import com.predictpoints.dto.TradeDto;
import com.predictpoints.dto.WalletMovementDto;
import com.predictpoints.model.User;
import com.predictpoints.service.AuthService;
import com.predictpoints.service.UserDataService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * UserController — נתוני הדשבורד האישי של המשתמש המחובר.
 * נתיב בסיס: /api/me
 */
@RestController
@RequestMapping("/api/me")
public class UserController {

    private final AuthService auth;
    private final UserDataService userData;

    public UserController(AuthService auth, UserDataService userData) {
        this.auth = auth;
        this.userData = userData;
    }

    /** GET /api/me/positions — פוזיציות פתוחות + רווח/הפסד משוער. */
    @GetMapping("/positions")
    public List<PositionDto> positions(@RequestHeader(value = "Authorization", required = false) String token) {
        User u = auth.requireUser(token);
        return userData.getPositions(u.getId());
    }

    /** GET /api/me/trades — היסטוריית עסקאות. */
    @GetMapping("/trades")
    public List<TradeDto> trades(@RequestHeader(value = "Authorization", required = false) String token) {
        User u = auth.requireUser(token);
        return userData.getTrades(u.getId());
    }

    /** GET /api/me/wallet — תנועות ארנק. */
    @GetMapping("/wallet")
    public List<WalletMovementDto> wallet(@RequestHeader(value = "Authorization", required = false) String token) {
        User u = auth.requireUser(token);
        return userData.getWallet(u.getId());
    }
}
