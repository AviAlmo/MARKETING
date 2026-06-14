package com.predictpoints.repository;

import com.predictpoints.model.WalletMovement;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** רפוזיטורי תנועות ארנק. */
public interface WalletMovementRepository extends JpaRepository<WalletMovement, Long> {

    /** תנועות הארנק של משתמש (להצגה בדשבורד האישי). */
    List<WalletMovement> findByUserIdOrderByCreatedAtDesc(Long userId);
}
