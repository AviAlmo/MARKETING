package com.predictpoints.repository;

import com.predictpoints.model.Trade;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** רפוזיטורי עסקאות. */
public interface TradeRepository extends JpaRepository<Trade, Long> {

    /** עסקאות אחרונות בשוק (לתצוגת "עסקאות אחרונות"). */
    List<Trade> findTop20ByMarketIdOrderByCreatedAtDesc(Long marketId);

    /** היסטוריית עסקאות של משתמש (לדשבורד האישי). */
    List<Trade> findByUserIdOrderByCreatedAtDesc(Long userId);

    long countByMarketId(Long marketId);

    /** ספירת משתמשים פעילים ייחודיים (לסטטיסטיקות ניהול). */
    long count();
}
