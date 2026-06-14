package com.predictpoints;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * נקודת הכניסה של השרת.
 * מפעילה את Spring Boot, שמרים שרת Tomcat מובנה, מתחבר ל-MySQL, ויוצר את
 * הטבלאות אוטומטית לפי המחלקות בחבילת model.
 * @EnableScheduling — מאפשר משימות מתוזמנות (סגירת שווקים אוטומטית).
 */
@SpringBootApplication
@EnableScheduling
public class PredictPointsApplication {

    /** main — הפעלת האפליקציה. */
    public static void main(String[] args) {
        SpringApplication.run(PredictPointsApplication.class, args);
    }
}
