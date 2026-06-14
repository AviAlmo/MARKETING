package com.predictpoints.controller;

import com.predictpoints.dto.LeaderboardEntryDto;
import com.predictpoints.service.LeaderboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * LeaderboardController — טבלת המובילים לפי מדד האמינות.
 * נתיב בסיס: /api/leaderboard
 */
@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    private final LeaderboardService leaderboard;

    public LeaderboardController(LeaderboardService leaderboard) {
        this.leaderboard = leaderboard;
    }

    /** GET /api/leaderboard — רשימת המובילים. */
    @GetMapping
    public List<LeaderboardEntryDto> get() {
        return leaderboard.getLeaderboard();
    }
}
