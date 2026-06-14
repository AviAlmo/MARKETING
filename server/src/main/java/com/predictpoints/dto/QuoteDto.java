package com.predictpoints.dto;

/**
 * הצעת מחיר לעסקה לפני ביצועה (ה"הסבר" של המנוע):
 *   totalCost   – עלות הקנייה / הכנסת המכירה הכוללת
 *   avgPrice    – מחיר ממוצע ליחידה
 *   newPrice    – מחיר התוצאה אחרי העסקה
 *   priceBefore – מחיר התוצאה לפני העסקה
 */
public record QuoteDto(double totalCost, double avgPrice, double newPrice, double priceBefore) { }
