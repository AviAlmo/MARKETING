package com.predictpoints.repository;

import com.predictpoints.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/**
 * רפוזיטורי משתמשים. Spring Data JPA מייצר אוטומטית את המימוש לפי שמות המתודות.
 */
public interface UserRepository extends JpaRepository<User, Long> {

    /** חיפוש לפי שם משתמש (להתחברות ולבדיקת ייחודיות). */
    Optional<User> findByUsernameIgnoreCase(String username);

    /** חיפוש לפי אימייל (להתחברות ולבדיקת ייחודיות). */
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);
    boolean existsByEmailIgnoreCase(String email);

    /** למיון טבלת המובילים לפי מדד האמינות (ושובר שוויון לפי כמות הכרעות). */
    List<User> findAllByOrderByReliabilityDescResolvedCountDesc();
}
