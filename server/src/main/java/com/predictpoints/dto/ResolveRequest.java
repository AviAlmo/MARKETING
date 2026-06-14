package com.predictpoints.dto;

import jakarta.validation.constraints.NotNull;

/** בקשת הכרעת שוק — מזהה התוצאה הזוכה. */
public record ResolveRequest(@NotNull Long winningOutcomeId) { }
