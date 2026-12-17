package com.securecode.ai.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.securecode.ai.entity.Challenge;
import com.securecode.ai.entity.Difficulty;
import com.securecode.ai.entity.FunctionalEvaluation;
import com.securecode.ai.entity.FunctionalEvaluationStatus;
import com.securecode.ai.entity.Role;
import com.securecode.ai.entity.SecurityEvaluation;
import com.securecode.ai.entity.Submission;
import com.securecode.ai.entity.User;
import com.securecode.ai.repository.FunctionalEvaluationRepository;
import com.securecode.ai.repository.SecurityEvaluationRepository;
import com.securecode.ai.repository.SubmissionRepository;
import com.securecode.ai.repository.UserRepository;
import com.securecode.ai.repository.ChallengeRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

class StudentDataServiceTests {

    @Test
    void analyticsForANewUserHasZeroProgressAndZeroAttemptAccuracy() {
        UserRepository users = Mockito.mock(UserRepository.class);
        SubmissionRepository submissions = Mockito.mock(SubmissionRepository.class);
        FunctionalEvaluationRepository functionals = Mockito.mock(FunctionalEvaluationRepository.class);
        SecurityEvaluationRepository securities = Mockito.mock(SecurityEvaluationRepository.class);
        ChallengeRepository challenges = Mockito.mock(ChallengeRepository.class);
        Challenge challenge = Mockito.mock(Challenge.class);
        when(users.findByEmail("new@example.test")).thenReturn(Optional.of(new User("new@example.test", "hash", Role.STUDENT)));
        when(submissions.findByUser_EmailOrderBySubmittedAtDesc("new@example.test")).thenReturn(List.of());
        when(functionals.findBySubmission_User_Email("new@example.test")).thenReturn(List.of());
        when(challenge.getId()).thenReturn(1L);
        when(challenge.getTitle()).thenReturn("Start here");
        when(challenge.getDifficulty()).thenReturn(Difficulty.BASIC);
        when(challenge.getPrerequisites()).thenReturn(List.of());
        when(challenge.getVulnerabilitySubtype()).thenReturn("SQL basics");
        when(challenges.findByActiveTrueOrderByChallengeNumberAsc()).thenReturn(List.of(challenge));

        var analytics = new StudentDataService(users, submissions, functionals, securities, challenges).analytics("new@example.test");

        assertThat(analytics.totalActiveChallenges()).isEqualTo(1);
        assertThat(analytics.challengesAttempted()).isZero();
        assertThat(analytics.totalQuestionsSolved()).isZero();
        assertThat(analytics.completionPercent()).isZero();
        assertThat(analytics.accuracyByDifficulty()).allSatisfy(item -> assertThat(item.accuracyPercent()).isZero());
        assertThat(analytics.challengeProgress()).singleElement().satisfies(item -> assertThat(item.status()).isEqualTo("NOT_STARTED"));
    }

    @Test
    void reportsConflictingEvidenceForAnEvenSafeVulnerableSplit() {
        UserRepository users = Mockito.mock(UserRepository.class);
        SubmissionRepository submissions = Mockito.mock(SubmissionRepository.class);
        FunctionalEvaluationRepository functionals = Mockito.mock(FunctionalEvaluationRepository.class);
        SecurityEvaluationRepository securities = Mockito.mock(SecurityEvaluationRepository.class);
        Submission submission = Mockito.mock(Submission.class);
        Challenge challenge = Mockito.mock(Challenge.class);
        when(users.findByEmail("student@example.test")).thenReturn(Optional.of(new User("student@example.test", "hash", Role.STUDENT)));
        when(submission.getId()).thenReturn(22L);
        when(submission.getChallenge()).thenReturn(challenge);
        when(challenge.getId()).thenReturn(4L);
        when(challenge.getTitle()).thenReturn("Conflict challenge");
        when(challenge.getDifficulty()).thenReturn(Difficulty.MEDIUM);
        when(submissions.findByUser_EmailOrderBySubmittedAtDesc("student@example.test")).thenReturn(List.of(submission));
        when(functionals.findBySubmission_Id(22L)).thenReturn(Optional.of(new FunctionalEvaluation(submission, FunctionalEvaluationStatus.PASS, 1, 1, null)));
        when(securities.findBySubmission_Id(22L)).thenReturn(List.of(
                new SecurityEvaluation(submission, "SEMGREP", false, null, null, "INFO", null, "{}", "COMPLETED", null),
                new SecurityEvaluation(submission, "SPOTBUGS", true, "Injection", "CWE-89", "HIGH", null, "{}", "COMPLETED", null)));

        var history = new StudentDataService(users, submissions, functionals, securities).history("student@example.test");

        assertThat(history).singleElement().satisfies(item -> {
            assertThat(item.safeEvidencePercent()).isEqualTo(50);
            assertThat(item.evidenceState()).isEqualTo("CONFLICTING EVIDENCE");
        });
    }

    @Test
    void doesNotCountAHighButUnverifiedHistoricalScoreAsSolved() {
        UserRepository users = Mockito.mock(UserRepository.class);
        SubmissionRepository submissions = Mockito.mock(SubmissionRepository.class);
        FunctionalEvaluationRepository functionals = Mockito.mock(FunctionalEvaluationRepository.class);
        SecurityEvaluationRepository securities = Mockito.mock(SecurityEvaluationRepository.class);
        Submission submission = Mockito.mock(Submission.class);
        Challenge challenge = Mockito.mock(Challenge.class);
        when(users.findByEmail("student@example.test")).thenReturn(Optional.of(new User("student@example.test", "hash", Role.STUDENT)));
        when(submission.getChallenge()).thenReturn(challenge);
        when(submission.getLearningScore()).thenReturn(100);
        when(challenge.getId()).thenReturn(4L);
        when(submissions.findByUser_EmailOrderBySubmittedAtDesc("student@example.test")).thenReturn(List.of(submission));

        var summary = new StudentDataService(users, submissions, functionals, securities).summary("student@example.test");

        assertThat(summary.challengesAttempted()).isEqualTo(1);
        assertThat(summary.challengesSolved()).isZero();
        assertThat(summary.averageLearningScore()).isEqualTo(100.0);
    }

    @Test
    void historyIncludesSavedUnderstandingQuizWhenUserSubmittedOne() {
        UserRepository users = Mockito.mock(UserRepository.class);
        SubmissionRepository submissions = Mockito.mock(SubmissionRepository.class);
        FunctionalEvaluationRepository functionals = Mockito.mock(FunctionalEvaluationRepository.class);
        SecurityEvaluationRepository securities = Mockito.mock(SecurityEvaluationRepository.class);
        ChallengeRepository challenges = Mockito.mock(ChallengeRepository.class);
        var assessments = Mockito.mock(com.securecode.ai.repository.UnderstandingAssessmentRepository.class);
        User user = new User("student@example.test", "hash", Role.STUDENT);
        Challenge challenge = Mockito.mock(Challenge.class);
        Submission submission = Mockito.mock(Submission.class);
        when(users.findByEmail("student@example.test")).thenReturn(Optional.of(user));
        when(submission.getId()).thenReturn(31L);
        when(submission.getChallenge()).thenReturn(challenge);
        when(challenge.getId()).thenReturn(5L);
        when(challenge.getTitle()).thenReturn("SQL Injection");
        when(challenge.getDifficulty()).thenReturn(Difficulty.EASY);
        when(submissions.findByUser_EmailOrderBySubmittedAtDesc("student@example.test")).thenReturn(List.of(submission));
        when(functionals.findBySubmission_Id(31L)).thenReturn(Optional.of(new FunctionalEvaluation(submission, FunctionalEvaluationStatus.PASS, 1, 1, null)));
        when(securities.findBySubmission_Id(31L)).thenReturn(List.of());
        var quiz = new com.securecode.ai.entity.UnderstandingAssessment(user, challenge, "Why does SQL injection happen?",
                "String concatenation mixes code and data; use prepared statements.", 4, 5, 4,
                com.securecode.ai.entity.UnderstandingAssessmentStatus.ASSESSED, "Good root cause", "Good mechanism", "Good prevention", null);
        quiz.associateWith(submission);
        when(assessments.findByUser_EmailOrderByIdDesc("student@example.test")).thenReturn(List.of(quiz));

        var history = new StudentDataService(users, submissions, functionals, securities, challenges, assessments).history("student@example.test");

        assertThat(history).singleElement().satisfies(item -> {
            assertThat(item.understandingAssessmentStatus()).isEqualTo("ASSESSED");
            assertThat(item.understandingScore()).isEqualTo(13);
            assertThat(item.understandingQuiz()).isNotNull();
            assertThat(item.understandingQuiz().question()).isEqualTo("Why does SQL injection happen?");
            assertThat(item.understandingQuiz().answer()).contains("prepared statements");
        });
    }

    @Test
    void updatesUsernameAndRejectsDuplicateUsernames() {
        UserRepository users = Mockito.mock(UserRepository.class);
        SubmissionRepository submissions = Mockito.mock(SubmissionRepository.class);
        FunctionalEvaluationRepository functionals = Mockito.mock(FunctionalEvaluationRepository.class);
        SecurityEvaluationRepository securities = Mockito.mock(SecurityEvaluationRepository.class);
        User user = new User("Harsh Jain", "harsh_old", "harsh@example.test", "hash", Role.STUDENT);
        when(users.findByEmail("harsh@example.test")).thenReturn(Optional.of(user));
        when(submissions.findByUser_EmailOrderBySubmittedAtDesc("harsh@example.test")).thenReturn(List.of());
        when(users.existsByUsernameIgnoreCase("harsh_new")).thenReturn(false);
        when(users.existsByUsernameIgnoreCase("taken_name")).thenReturn(true);

        var service = new StudentDataService(users, submissions, functionals, securities);
        var updated = service.updateProfile("harsh@example.test", new com.securecode.ai.dto.UpdateProfileRequest(null, "harsh_new"));
        assertThat(updated.username()).isEqualTo("harsh_new");
        assertThat(updated.name()).isEqualTo("Harsh Jain");

        org.assertj.core.api.Assertions.assertThatThrownBy(() ->
                service.updateProfile("harsh@example.test", new com.securecode.ai.dto.UpdateProfileRequest(null, "taken_name")))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("already taken");
    }
}
