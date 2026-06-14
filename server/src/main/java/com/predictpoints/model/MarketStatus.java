package com.predictpoints.model;

/** מצב השוק. אחרי CLOSED אי אפשר לסחור; RESOLVED/CANCELLED הם מצבים סופיים. */
public enum MarketStatus {
    OPEN,       // פתוח למסחר
    CLOSED,     // סגור למסחר (ממתין להכרעה)
    RESOLVED,   // הוכרע — חולקו זכיות
    CANCELLED   // בוטל — הוחזרו ההשקעות
}
