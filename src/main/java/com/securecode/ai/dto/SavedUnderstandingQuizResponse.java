package com.securecode.ai.dto;

public record SavedUnderstandingQuizResponse(
        Long assessmentId,
        String status,
        int score,
        String question,
        String answer,
        int rootCausePoints,
        int mechanismPoints,
        int preventionPoints,
        String rootCauseFeedback,
        String mechanismFeedback,
        String preventionFeedback) {
}
