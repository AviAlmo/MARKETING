package com.predictpoints.service;

import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

/**
 * SsePublisher — מימוש העדכון בזמן אמת (SSE) שנדרש במסמך.
 * מחזיק את כל החיבורים הפתוחים (SseEmitter) ומשדר אליהם אירועים:
 * עדכוני מחיר, עסקאות חדשות, וסגירת/הכרעת שווקים.
 */
@Service
public class SsePublisher {

    /** רשימת מנויים בטוחה לשימוש מרובה-תהליכים. */
    private final List<SseEmitter> emitters = new CopyOnWriteArrayList<>();

    /**
     * subscribe — יוצר חיבור SSE חדש ללקוח ומוסיף אותו לרשימת המנויים.
     * מסיר את החיבור אוטומטית כשהוא נסגר/נכשל/פג.
     */
    public SseEmitter subscribe() {
        SseEmitter emitter = new SseEmitter(Long.MAX_VALUE); // ללא timeout
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> emitters.remove(emitter));
        emitter.onError(e -> emitters.remove(emitter));
        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException ignored) { }
        return emitter;
    }

    /**
     * broadcast — שולח אירוע לכל הלקוחות המחוברים.
     * @param event שם האירוע (לדוגמה "trade", "market", "price")
     * @param data  המטען (יומר ל-JSON אוטומטית)
     */
    public void broadcast(String event, Object data) {
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(event).data(data));
            } catch (Exception e) {
                emitters.remove(emitter); // חיבור מת — מסירים
            }
        }
    }

    /** הודעת עזר: שינוי שדורש מהלקוח לרענן את נתוני השוק. */
    public void marketChanged(Long marketId) {
        broadcast("market", Map.of("marketId", marketId));
    }
}
