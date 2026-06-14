package com.predictpoints.config;

import com.predictpoints.dto.CreateMarketRequest;
import com.predictpoints.dto.MarketDto;
import com.predictpoints.dto.OutcomeDto;
import com.predictpoints.model.*;
import com.predictpoints.repository.UserRepository;
import com.predictpoints.repository.WalletMovementRepository;
import com.predictpoints.service.AuthService;
import com.predictpoints.service.MarketService;
import com.predictpoints.service.TradingService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * DataSeeder — מאכלס נתוני התחלה בהרצה הראשונה (אם אין משתמשים):
 * מנהל מערכת, שני משתמשי דמו, שלושה שווקים וכמה עסקאות — כדי שהמערכת
 * "תיראה חיה" מיד (מחירים, נפח, היסטוריה וטבלת מובילים).
 */
@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository users;
    private final WalletMovementRepository wallet;
    private final MarketService marketService;
    private final TradingService trading;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();

    public DataSeeder(UserRepository users, WalletMovementRepository wallet,
                      MarketService marketService, TradingService trading) {
        this.users = users;
        this.wallet = wallet;
        this.marketService = marketService;
        this.trading = trading;
    }

    /** run — מופעל אוטומטית בעליית השרת. */
    @Override
    public void run(String... args) {
        if (users.count() > 0) return; // כבר אותחל

        User admin = createUser("admin", "admin@demo.com", "admin123", Role.ADMIN);
        User dana = createUser("dana", "dana@demo.com", "demo1234", Role.USER);
        User noam = createUser("noam", "noam@demo.com", "demo1234", Role.USER);

        MarketDto m1 = marketService.createMarket(new CreateMarketRequest(
                "האם ביטקוין יעבור $150,000 עד סוף 2026?",
                "השוק יוכרע 'כן' אם מחיר הביטקוין יחצה 150 אלף דולר בבורסה מובילה לפני 31.12.2026.",
                "קריפטו", 150, future(30), future(31), "אתר מחירים מוביל", null), admin.getId());

        MarketDto m2 = marketService.createMarket(new CreateMarketRequest(
                "האם האייפון הבא יעלה מעל $1200?",
                "יוכרע לפי המחיר הרשמי שיוכרז באירוע ההשקה של אפל.",
                "טכנולוגיה", 120, future(30), future(31), "הודעת אפל הרשמית", null), admin.getId());

        MarketDto m3 = marketService.createMarket(new CreateMarketRequest(
                "האם קבוצת הבית תזכה באליפות העונה?",
                "יוכרע לפי הטבלה הסופית בתום העונה.",
                "ספורט", 100, future(30), future(31), "הטבלה הרשמית של הליגה", null), admin.getId());

        // עסקאות זרע — מזיזות מחירים ויוצרות היסטוריה ונפח
        buy(dana, m1, "כן", 400);
        buy(noam, m1, "כן", 250);
        buy(dana, m2, "לא", 300);
        buy(noam, m3, "כן", 150);
        buy(dana, m3, "לא", 220);
    }

    /** createUser — יוצר משתמש עם ארנק התחלתי ורושם תנועת ארנק ראשונית. */
    private User createUser(String username, String email, String password, Role role) {
        User u = new User(username, email, encoder.encode(password), role, AuthService.INITIAL_BALANCE);
        u = users.save(u);
        wallet.save(new WalletMovement(u.getId(), WalletMovementType.INITIAL,
                AuthService.INITIAL_BALANCE, AuthService.INITIAL_BALANCE, null));
        return u;
    }

    /** buy — קניית זרע: מאתר את התוצאה לפי התווית ומבצע עסקה. */
    private void buy(User user, MarketDto market, String label, double shares) {
        Long outcomeId = market.outcomes().stream()
                .filter(o -> o.label().equals(label))
                .map(OutcomeDto::id).findFirst().orElseThrow();
        trading.execute(user.getId(), market.id(), outcomeId, shares, TradeSide.BUY);
    }

    /** future — חותמת זמן בעוד מספר ימים. */
    private Instant future(int days) {
        return Instant.now().plus(days, ChronoUnit.DAYS);
    }
}
