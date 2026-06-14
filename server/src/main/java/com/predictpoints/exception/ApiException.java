package com.predictpoints.exception;

import org.springframework.http.HttpStatus;

/**
 * חריגה עסקית עם קוד סטטוס HTTP. נזרקת מהשירותים (לדוגמה "אין יתרה מספקת")
 * ומתורגמת לתשובת שגיאה ע"י GlobalExceptionHandler.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    /** badRequest — קיצור לשגיאת קלט/חוקיות (400). */
    public static ApiException badRequest(String msg) {
        return new ApiException(HttpStatus.BAD_REQUEST, msg);
    }

    /** unauthorized — אין הרשאה / טוקן לא תקין (401). */
    public static ApiException unauthorized(String msg) {
        return new ApiException(HttpStatus.UNAUTHORIZED, msg);
    }

    /** forbidden — פעולה אסורה למשתמש זה (403). */
    public static ApiException forbidden(String msg) {
        return new ApiException(HttpStatus.FORBIDDEN, msg);
    }

    /** notFound — משאב לא נמצא (404). */
    public static ApiException notFound(String msg) {
        return new ApiException(HttpStatus.NOT_FOUND, msg);
    }

    public HttpStatus getStatus() { return status; }
}
