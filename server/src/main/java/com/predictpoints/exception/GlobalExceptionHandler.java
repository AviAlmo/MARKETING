package com.predictpoints.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.HashMap;
import java.util.Map;

/**
 * מטפל שגיאות גלובלי — ממיר חריגות לתשובות JSON אחידות עם הודעה וקוד סטטוס.
 * כך הלקוח (React) מקבל תמיד { "error": "..." } וכותרת סטטוס מתאימה.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** טיפול בחריגות עסקיות מפורשות (ApiException). */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Map<String, Object>> handleApi(ApiException ex) {
        return build(ex.getStatus(), ex.getMessage());
    }

    /** טיפול בכשלי ולידציה של @Valid (אימייל לא תקין, שדה חסר וכו'). */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(e -> e.getField() + ": " + e.getDefaultMessage())
                .orElse("קלט לא תקין");
        return build(HttpStatus.BAD_REQUEST, msg);
    }

    /** רשת ביטחון לכל שגיאה לא צפויה (500). */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> handleOther(Exception ex) {
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "שגיאת שרת: " + ex.getMessage());
    }

    /** build — בונה גוף תשובת שגיאה אחיד. */
    private ResponseEntity<Map<String, Object>> build(HttpStatus status, String message) {
        Map<String, Object> body = new HashMap<>();
        body.put("error", message);
        body.put("status", status.value());
        return ResponseEntity.status(status).body(body);
    }
}
