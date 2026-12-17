package com.securecode.ai.dto;

public record UserSummaryResponse(String name, String username, String email, long challengesSolved,
        long challengesAttempted, long totalSubmissions, double averageLearningScore) {
    public UserSummaryResponse(String name, String email, long challengesSolved, long challengesAttempted,
            long totalSubmissions, double averageLearningScore) {
        this(name, null, email, challengesSolved, challengesAttempted, totalSubmissions, averageLearningScore);
    }
}
