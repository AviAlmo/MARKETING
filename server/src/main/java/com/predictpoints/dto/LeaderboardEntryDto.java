package com.predictpoints.dto;

/** שורה בטבלת המובילים — מדורגת לפי מדד האמינות. */
public record LeaderboardEntryDto(
        int rank, Long userId, String username, String role,
        double reliability, int correctCount, int resolvedCount, double balance
) { }
