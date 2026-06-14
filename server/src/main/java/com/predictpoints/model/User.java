package com.predictpoints.model;

import jakarta.persistence.*;
import java.time.Instant;

/**
 * ישות משתמש — מחזיקה את פרטי ההתחברות, יתרת הארנק הווירטואלי, ומדד האמינות.
 * ממופה לטבלת users ב-MySQL.
 */
@Entity
@Table(name = "users",
       uniqueConstraints = {
           @UniqueConstraint(columnNames = "username"),
           @UniqueConstraint(columnNames = "email")
       })
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String username;

    @Column(nullable = false)
    private String email;

    /** סיסמה מגובבת ב-BCrypt — לעולם לא נשמרת כטקסט גלוי. */
    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    /** יתרת הנקודות הווירטואלית (מתחילה ב-10,000). */
    @Column(nullable = false)
    private double balance;

    // ----- מדד האמינות / הדיוק ההיסטורי -----
    private double reliability = 0;   // אחוז דיוק = correctCount / resolvedCount
    private int resolvedCount = 0;    // בכמה שווקים שהוכרעו השתתף
    private int correctCount = 0;     // בכמה מהם ניחש נכון

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    public User() { }

    public User(String username, String email, String passwordHash, Role role, double balance) {
        this.username = username;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.balance = balance;
    }

    // ----- Getters / Setters -----
    public Long getId() { return id; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public double getBalance() { return balance; }
    public void setBalance(double balance) { this.balance = balance; }
    public double getReliability() { return reliability; }
    public void setReliability(double reliability) { this.reliability = reliability; }
    public int getResolvedCount() { return resolvedCount; }
    public void setResolvedCount(int resolvedCount) { this.resolvedCount = resolvedCount; }
    public int getCorrectCount() { return correctCount; }
    public void setCorrectCount(int correctCount) { this.correctCount = correctCount; }
    public Instant getCreatedAt() { return createdAt; }
}
