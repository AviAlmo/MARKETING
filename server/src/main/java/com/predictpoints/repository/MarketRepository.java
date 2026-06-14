package com.predictpoints.repository;

import com.predictpoints.model.Market;
import com.predictpoints.model.MarketStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

/** רפוזיטורי שווקים. */
public interface MarketRepository extends JpaRepository<Market, Long> {

    /** רשימת שווקים מהחדש לישן (לדשבורד השווקים). */
    List<Market> findAllByOrderByCreatedAtDesc();

    List<Market> findByStatus(MarketStatus status);

    /** שווקים פתוחים שתאריך הסגירה שלהם כבר עבר — לסגירה אוטומטית. */
    List<Market> findByStatusAndCloseAtBefore(MarketStatus status, Instant time);
}
