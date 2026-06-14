package com.predictpoints.service;

import com.predictpoints.dto.LeaderboardEntryDto;
import com.predictpoints.model.User;
import com.predictpoints.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

/**
 * LeaderboardService — בונה את טבלת המובילים לפי מדד האמינות.
 */
@Service
public class LeaderboardService {

    private final UserRepository users;

    public LeaderboardService(UserRepository users) {
        this.users = users;
    }

    /**
     * getLeaderboard — מחזיר את המשתמשים מדורגים לפי אמינות (שובר שוויון: מספר הכרעות).
     */
    @Transactional(readOnly = true)
    public List<LeaderboardEntryDto> getLeaderboard() {
        List<User> sorted = users.findAllByOrderByReliabilityDescResolvedCountDesc();
        List<LeaderboardEntryDto> result = new ArrayList<>();
        int rank = 1;
        for (User u : sorted) {
            result.add(new LeaderboardEntryDto(rank++, u.getId(), u.getUsername(), u.getRole().name(),
                    u.getReliability(), u.getCorrectCount(), u.getResolvedCount(), u.getBalance()));
        }
        return result;
    }
}
