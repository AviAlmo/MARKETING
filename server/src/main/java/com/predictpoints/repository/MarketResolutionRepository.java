package com.predictpoints.repository;

import com.predictpoints.model.MarketResolution;
import org.springframework.data.jpa.repository.JpaRepository;

/** רפוזיטורי הכרעות שווקים. */
public interface MarketResolutionRepository extends JpaRepository<MarketResolution, Long> {
}
