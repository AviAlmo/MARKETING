package com.predictpoints.controller;

import com.predictpoints.dto.AuthResponse;
import com.predictpoints.dto.LoginRequest;
import com.predictpoints.dto.RegisterRequest;
import com.predictpoints.dto.UserDto;
import com.predictpoints.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

/**
 * AuthController — נקודות קצה להרשמה, התחברות, יציאה וקריאת המשתמש המחובר.
 * נתיב בסיס: /api/auth
 */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService auth;

    public AuthController(AuthService auth) {
        this.auth = auth;
    }

    /** POST /api/auth/register — הרשמת משתמש חדש. */
    @PostMapping("/register")
    public AuthResponse register(@Valid @RequestBody RegisterRequest req) {
        return auth.register(req);
    }

    /** POST /api/auth/login — התחברות וקבלת טוקן. */
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest req) {
        return auth.login(req);
    }

    /** POST /api/auth/logout — ביטול הטוקן הנוכחי. */
    @PostMapping("/logout")
    public void logout(@RequestHeader(value = "Authorization", required = false) String token) {
        auth.logout(token == null ? null : token.replace("Bearer ", "").trim());
    }

    /** GET /api/auth/me — פרטי המשתמש המחובר (לפי הטוקן). */
    @GetMapping("/me")
    public UserDto me(@RequestHeader(value = "Authorization", required = false) String token) {
        return UserDto.from(auth.requireUser(token));
    }
}
