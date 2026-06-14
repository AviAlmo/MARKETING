package com.predictpoints.repository;

import com.predictpoints.model.PriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** רפוזיטורי היסטוריית מחירים (לגרפים ולזיהוי שווקים חריגים). */
public interface PriceHistoryRepository extends JpaRepository<PriceHistory, Long> {

    /** כל נקודות המחיר של שוק, מסודרות בזמן. */
    List<PriceHistory> findByMarketIdOrderByCreatedAtAsc(Long marketId);

    /** נקודות המחיר של תוצאה ספציפית (לחישוב תנודתיות). */
    List<PriceHistory> findByMarketIdAndOutcomeIdOrderByCreatedAtAsc(Long marketId, Long outcomeId);
}
