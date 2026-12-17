package com.securecode.ai.service;

import com.securecode.ai.dto.FunctionalEvaluationResponse;
import com.securecode.ai.dto.SecurityEvaluationResponse;
import com.securecode.ai.entity.FunctionalEvaluation;
import com.securecode.ai.entity.FunctionalEvaluationStatus;
import com.securecode.ai.entity.Submission;
import com.securecode.ai.evaluation.SecurityCorrectnessStatus;
import com.securecode.ai.repository.FunctionalEvaluationRepository;
import com.securecode.ai.repository.SubmissionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Stage 4 of the evaluation pipeline: persists functional results and computes all four learning score components atomically. */
@Service
public class SubmissionScoringService {
    private final FunctionalEvaluationRepository evaluationRepository;
    private final SubmissionRepository submissionRepository;
    private final SecurityEvaluationService securityEvaluationService;
    private final SecurityCorrectnessScoringService securityCorrectnessScoringService;
    private final IndependentProblemSolvingService independentProblemSolvingService;
    private final OverallLearningScoreService overallLearningScoreService;

    public SubmissionScoringService(FunctionalEvaluationRepository evaluationRepository,
            SubmissionRepository submissionRepository, SecurityEvaluationService securityEvaluationService,
            SecurityCorrectnessScoringService securityCorrectnessScoringService,
            IndependentProblemSolvingService independentProblemSolvingService,
            OverallLearningScoreService overallLearningScoreService) {
        this.evaluationRepository = evaluationRepository;
        this.submissionRepository = submissionRepository;
        this.securityEvaluationService = securityEvaluationService;
        this.securityCorrectnessScoringService = securityCorrectnessScoringService;
        this.independentProblemSolvingService = independentProblemSolvingService;
        this.overallLearningScoreService = overallLearningScoreService;
    }

    @Transactional
    public FunctionalEvaluationResponse finalizeSubmission(Submission submission, FunctionalEvaluationStatus status,
            int passed, int total, String details, SecurityEvaluationResponse securityEvaluation) {
        FunctionalEvaluation evaluation = evaluationRepository
                .save(new FunctionalEvaluation(submission, status, passed, total, details));

        SecurityCorrectnessResult securityCorrectness = securityEvaluation == null ? null
                : securityCorrectnessScoringService.score(submission.getChallenge(),
                        securityEvaluationService.evaluationsFor(submission.getId()));
        if (securityCorrectness != null) {
            submission.recordSecurityCorrectness(securityCorrectness.score(), securityCorrectness.status().name());
        } else {
            submission.recordSecurityCorrectness(null, SecurityCorrectnessStatus.NOT_RUN.name());
        }

        IndependentProblemSolvingResult independent = independentProblemSolvingService.score(
                submission.getUser().getId(), submission.getChallenge().getId());
        submission.recordIndependentProblemSolving(independent.score(),
                independent.highestAssistance() == null ? "NONE" : independent.highestAssistance().name());

        int functionalScore = functionalScore(status, passed, total);
        // Understanding belongs to this exact submission. Never carry a prior answer forward.
        submission.recordUnderstanding(null, "UNASSESSED");

        SecurityCorrectnessStatus securityStatus = securityCorrectness == null
                ? SecurityCorrectnessStatus.NOT_RUN
                : securityCorrectness.status();
        var overall = overallLearningScoreService.calculate(status, functionalScore, submission.getSecurityScore(),
                securityStatus, null, null, independent.score());
        submission.recordOverallLearningScore(overall.displayedScore(), overall.verifiedFinalScore(), overall.scoreState(),
                overall.challengeCompleted(), overall.challengeMastered());
        submission.recordAssessment(overall.displayedScore(), rawAssessment(status, securityCorrectness));
        submissionRepository.save(submission);

        return new FunctionalEvaluationResponse(evaluation.getSubmissionId(), evaluation.getStatus().name(),
                evaluation.getPassedTests(), evaluation.getTotalTests(), securityEvaluation, submission.getAttemptNumber(),
                5 - submission.getAttemptNumber(), overall.displayedScore(), submission.getSecurityScore(),
                submission.getSecurityCorrectnessStatus(), submission.getIndependentProblemSolvingScore(),
                submission.getHighestHintAssistance(), submission.getUnderstandingScore(),
                submission.getUnderstandingAssessmentStatus(), overall.verifiedFinalScore(), overall.provisional(),
                overall.scoreState(), overall.challengeCompleted(), overall.challengeMastered(),
                submission.getUnderstandingAssessmentSessionToken());
    }

    private int functionalScore(FunctionalEvaluationStatus status, int passed, int total) {
        if ((status != FunctionalEvaluationStatus.PASS && status != FunctionalEvaluationStatus.FAIL) || total <= 0) {
            return 0;
        }
        return (int) Math.round(OverallLearningScoreService.FUNCTIONAL_MAX * (double) passed / total);
    }

    private String rawAssessment(FunctionalEvaluationStatus functional, SecurityCorrectnessResult securityCorrectness) {
        if (functional != FunctionalEvaluationStatus.PASS) return "FAIL";
        if (securityCorrectness == null) return "NOT_AVAILABLE";
        return switch (securityCorrectness.status()) {
            case VERIFIED_SAFE, AVAILABLE_EVIDENCE_SAFE -> "STRONG SAFE";
            case TARGETED_VULNERABILITY -> "STRONG VULNERABILITY";
            case CONFLICTING_EVIDENCE -> "CONFLICTING";
            case UNVERIFIED, NOT_RUN -> "NOT_AVAILABLE";
        };
    }
}
