package com.predictpoints.repository;

import com.predictpoints.model.Position;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** רפוזיטורי פוזיציות. */
public interface PositionRepository extends JpaRepository<Position, Long> {

    /** הפוזיציה הספציפית של משתמש בתוצאה (לעדכון בקנייה/מכירה). */
    Optional<Position> findByUserIdAndMarketIdAndOutcomeId(Long userId, Long marketId, Long outcomeId);

    /** כל הפוזיציות של משתמש (לדשבורד האישי). */
    List<Position> findByUserIdAndSharesGreaterThan(Long userId, double minShares);

    /** כל הפוזיציות בשוק (לחישוב Settlement ומדד אמינות). */
    List<Position> findByMarketId(Long marketId);

    /** הפוזיציות של משתמש בשוק מסוים (לעמוד השוק). */
    List<Position> findByUserIdAndMarketId(Long userId, Long marketId);
}
