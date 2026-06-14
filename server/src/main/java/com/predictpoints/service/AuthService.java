package com.predictpoints.service;

import com.predictpoints.dto.AuthResponse;
import com.predictpoints.dto.LoginRequest;
import com.predictpoints.dto.RegisterRequest;
import com.predictpoints.dto.UserDto;
import com.predictpoints.exception.ApiException;
import com.predictpoints.model.Role;
import com.predictpoints.model.User;
import com.predictpoints.model.WalletMovement;
import com.predictpoints.model.WalletMovementType;
import com.predictpoints.repository.UserRepository;
import com.predictpoints.repository.WalletMovementRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * AuthService — הרשמה, התחברות, וזיהוי המשתמש המחובר.
 * הסיסמאות מגובבות ב-BCrypt. לאחר התחברות מונפק טוקן (UUID) שנשמר בזיכרון
 * וממופה למזהה המשתמש; הלקוח שולח אותו בכותרת בכל בקשה.
 */
@Service
public class AuthService {

    /** הסכום ההתחלתי שמקבל כל משתמש חדש (דרישת המסמך: 10,000 נקודות). */
    public static final double INITIAL_BALANCE = 10_000;

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final UserRepository users;
    private final WalletMovementRepository wallet;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    /** מאגר טוקנים פעילים: token → userId. */
    private final ConcurrentHashMap<String, Long> tokens = new ConcurrentHashMap<>();

    public AuthService(UserRepository users, WalletMovementRepository wallet) {
        this.users = users;
        this.wallet = wallet;
    }

    /**
     * register — אימות קלט, בדיקת ייחודיות, יצירת משתמש עם ארנק התחלתי, והתחברות.
     */
    @Transactional
    public AuthResponse register(RegisterRequest req) {
        if (!EMAIL.matcher(req.email()).matches())
            throw ApiException.badRequest("כתובת אימייל לא תקינה.");
        validatePasswordStrength(req.password());
        if (users.existsByUsernameIgnoreCase(req.username()))
            throw ApiException.badRequest("שם המשתמש כבר תפוס.");
        if (users.existsByEmailIgnoreCase(req.email()))
            throw ApiException.badRequest("האימייל כבר רשום.");

        User user = new User(req.username(), req.email(),
                encoder.encode(req.password()), Role.USER, INITIAL_BALANCE);
        user = users.save(user);

        // רישום ההפקדה הראשונית כתנועת ארנק
        wallet.save(new WalletMovement(user.getId(), WalletMovementType.INITIAL,
                INITIAL_BALANCE, INITIAL_BALANCE, null));

        return new AuthResponse(issueToken(user.getId()), UserDto.from(user));
    }

    /**
     * login — מאמת שם משתמש/אימייל מול גיבוב הסיסמה, ומנפיק טוקן.
     */
    public AuthResponse login(LoginRequest req) {
        User user = users.findByUsernameIgnoreCase(req.login())
                .or(() -> users.findByEmailIgnoreCase(req.login()))
                .orElseThrow(() -> ApiException.unauthorized("שם משתמש או סיסמה שגויים."));
        if (!encoder.matches(req.password(), user.getPasswordHash()))
            throw ApiException.unauthorized("שם משתמש או סיסמה שגויים.");
        return new AuthResponse(issueToken(user.getId()), UserDto.from(user));
    }

    /** logout — מבטל את הטוקן. */
    public void logout(String token) {
        if (token != null) tokens.remove(token);
    }

    /**
     * requireUser — מאחזר את המשתמש לפי הטוקן שנשלח בכותרת, או זורק 401.
     * משמש את כל הבקרים המוגנים.
     */
    public User requireUser(String token) {
        if (token == null) throw ApiException.unauthorized("נדרשת התחברות.");
        Long userId = tokens.get(token.replace("Bearer ", "").trim());
        if (userId == null) throw ApiException.unauthorized("טוקן לא תקין או שפג.");
        return users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("המשתמש לא נמצא."));
    }

    /** requireAdmin — כמו requireUser, אך מוודא שהמשתמש הוא מנהל מערכת. */
    public User requireAdmin(String token) {
        User user = requireUser(token);
        if (user.getRole() != Role.ADMIN)
            throw ApiException.forbidden("נדרשת הרשאת מנהל מערכת.");
        return user;
    }

    /** issueToken — מייצר ושומר טוקן חדש למשתמש. */
    private String issueToken(Long userId) {
        String token = UUID.randomUUID().toString();
        tokens.put(token, userId);
        return token;
    }

    /**
     * validatePasswordStrength — בדיקת חוזק סיסמה (דרישת המסמך):
     * לפחות 8 תווים, הכוללים אות אחת לפחות וספרה אחת לפחות.
     */
    private void validatePasswordStrength(String pw) {
        if (pw.length() < 8) throw ApiException.badRequest("הסיסמה חייבת להכיל לפחות 8 תווים.");
        if (!pw.matches(".*[A-Za-z\\u05D0-\\u05EA].*"))
            throw ApiException.badRequest("הסיסמה חייבת להכיל לפחות אות אחת.");
        if (!pw.matches(".*[0-9].*"))
            throw ApiException.badRequest("הסיסמה חייבת להכיל לפחות ספרה אחת.");
    }
}
