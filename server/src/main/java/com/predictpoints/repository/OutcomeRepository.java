package com.predictpoints.repository;

import com.predictpoints.model.Outcome;
import org.springframework.data.jpa.repository.JpaRepository;

/** רפוזיטורי תוצאות אפשריות. */
public interface OutcomeRepository extends JpaRepository<Outcome, Long> {
}
