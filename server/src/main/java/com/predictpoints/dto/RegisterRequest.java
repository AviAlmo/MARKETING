package com.predictpoints.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * בקשת הרשמה. אנוטציות הוולידציה נאכפות אוטומטית ע"י @Valid בבקר.
 * (ולידציית חוזק סיסמה מתבצעת בנוסף בשירות AuthService.)
 */
public record RegisterRequest(
        @NotBlank @Size(min = 3, max = 30) String username,
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 100) String password
) { }
