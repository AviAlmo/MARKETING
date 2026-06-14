package com.predictpoints.dto;

/** תשובת הרשמה/התחברות: טוקן לשימוש בבקשות הבאות + פרטי המשתמש. */
public record AuthResponse(String token, UserDto user) { }
