package com.predictpoints.model;

/** סוג תנועת ארנק — מתעד כל שינוי ביתרת הנקודות הווירטואלית. */
public enum WalletMovementType {
    INITIAL,  // הפקדה ראשונית בהרשמה
    BUY,      // חיוב על קניית יחידות
    SELL,     // זיכוי ממכירת יחידות
    PAYOUT,   // זכייה לאחר הכרעת שוק
    REFUND    // החזר לאחר ביטול שוק
}
