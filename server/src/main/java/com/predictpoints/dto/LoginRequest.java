package com.predictpoints.dto;

import jakarta.validation.constraints.NotBlank;

/** בקשת התחברות — שם משתמש או אימייל + סיסמה. */
public record LoginRequest(
        @NotBlank String login,
        @NotBlank String password
) { }
