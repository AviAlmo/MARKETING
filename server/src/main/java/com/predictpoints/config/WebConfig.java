package com.predictpoints.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * WebConfig — הגדרת CORS כדי שלקוח ה-React (פורט 5173) יוכל לקרוא ל-API (פורט 8080).
 * בסביבת פיתוח מתירים את כל המקורות; בפרודקשן כדאי לצמצם לכתובת הלקוח בלבד.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns("*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .exposedHeaders("*");
    }
}
