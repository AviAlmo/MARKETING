package com.predictpoints.dto;

import com.predictpoints.model.User;

/** ייצוג ציבורי של משתמש (ללא גיבוב הסיסמה!) להחזרה ללקוח. */
public record UserDto(
        Long id, String username, String email, String role,
        double balance, double reliability, int resolvedCount, int correctCount
) {
    /** from — ממיר ישות User ל-DTO בטוח לשליחה. */
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name(),
                u.getBalance(), u.getReliability(), u.getResolvedCount(), u.getCorrectCount());
    }
}
