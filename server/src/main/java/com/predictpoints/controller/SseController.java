package com.predictpoints.controller;

import com.predictpoints.service.SsePublisher;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

/**
 * SseController — נקודת הקצה לעדכונים בזמן אמת (Server-Sent Events).
 * הלקוח (React) פותח EventSource לכתובת זו ומקבל אירועים: עסקאות חדשות,
 * עדכוני מחיר, סגירת/הכרעת שווקים — בדיוק כפי שנדרש במסמך.
 * נתיב: /api/stream
 */
@RestController
@RequestMapping("/api/stream")
public class SseController {

    private final SsePublisher sse;

    public SseController(SsePublisher sse) {
        this.sse = sse;
    }

    /** GET /api/stream — פתיחת חיבור SSE קבוע. */
    @GetMapping(produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        return sse.subscribe();
    }
}
