package com.securecode.ai.service;

import com.securecode.ai.dto.FunctionalEvaluationResponse;
import com.securecode.ai.dto.SecurityEvaluationResponse;
import com.securecode.ai.dto.SubmissionRequest;
import com.securecode.ai.entity.FunctionalEvaluationStatus;
import com.securecode.ai.entity.TestCase;
import com.securecode.ai.evaluation.judge0.Judge0Client;
import com.securecode.ai.evaluation.judge0.Judge0ExecutionResult;
import com.securecode.ai.evaluation.judge0.Judge0UnavailableException;
import com.securecode.ai.repository.ChallengeRepository;
import com.securecode.ai.repository.FunctionalEvaluationRepository;
import com.securecode.ai.repository.SubmissionRepository;
import com.securecode.ai.repository.UnderstandingAssessmentRepository;
import com.securecode.ai.repository.UserRepository;
import java.util.List;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

/**
 * Orchestrates the submission evaluation pipeline without holding a database transaction open across
 * external Judge0, Semgrep, SpotBugs, or LLM execution stages.
 */
@Service
public class FunctionalEvaluationService {
    private static final Logger log = LoggerFactory.getLogger(FunctionalEvaluationService.class);
    private final SubmissionPreparationService preparationService;
    private final Judge0Client judge0Client;
    private final SecurityEvaluationService securityEvaluationService;
    private final SubmissionScoringService scoringService;

    @Autowired
    public FunctionalEvaluationService(SubmissionPreparationService preparationService, Judge0Client judge0Client,
            SecurityEvaluationService securityEvaluationService, SubmissionScoringService scoringService) {
        this.preparationService = preparationService;
        this.judge0Client = judge0Client;
        this.securityEvaluationService = securityEvaluationService;
        this.scoringService = scoringService;
    }

    public FunctionalEvaluationService(ChallengeRepository challengeRepository, UserRepository userRepository,
            SubmissionRepository submissionRepository, FunctionalEvaluationRepository evaluationRepository, Judge0Client judge0Client,
            SecurityEvaluationService securityEvaluationService, JavaSourceEquivalence javaSourceEquivalence,
            PrerequisiteAccessService prerequisiteAccess, AttemptWindowService attemptWindows,
            SecurityCorrectnessScoringService securityCorrectnessScoringService,
            IndependentProblemSolvingService independentProblemSolvingService,
            UnderstandingAssessmentRepository understandingAssessments, OverallLearningScoreService overallLearningScoreService) {
        this(
                new SubmissionPreparationService(challengeRepository, userRepository, submissionRepository,
                        javaSourceEquivalence, prerequisiteAccess, attemptWindows),
                judge0Client,
                securityEvaluationService,
                new SubmissionScoringService(evaluationRepository, submissionRepository, securityEvaluationService,
                        securityCorrectnessScoringService, independentProblemSolvingService, overallLearningScoreService));
    }

    public FunctionalEvaluationResponse submitAndEvaluate(Long challengeId, String email, SubmissionRequest request) {
        long overallStarted = System.nanoTime();
        var prepared = preparationService.prepare(challengeId, email, request);
        List<TestCase> testCases = prepared.testCases();
        if (testCases.isEmpty()) {
            return scoringService.finalizeSubmission(prepared.submission(), FunctionalEvaluationStatus.EVALUATION_ERROR,
                    0, 0, "This challenge has no test cases configured", null);
        }

        FunctionalOutcome functionalOutcome = executeFunctionalTests(prepared.submission().getId(),
                prepared.language(), prepared.sourceCode(), testCases);

        SecurityEvaluationResponse securityEvaluation = functionalOutcome.status() == FunctionalEvaluationStatus.PASS
                && "java".equalsIgnoreCase(prepared.language())
                ? securityEvaluationService.evaluateJava(prepared.submission(), prepared.sourceCode())
                : null;

        FunctionalEvaluationResponse response = scoringService.finalizeSubmission(prepared.submission(),
                functionalOutcome.status(), functionalOutcome.passed(), testCases.size(),
                functionalOutcome.details(), securityEvaluation);
        log.info("submission evaluation completed submissionId={} status={} durationMs={}",
                prepared.submission().getId(), functionalOutcome.status(), elapsedMs(overallStarted));
        return response;
    }

    private FunctionalOutcome executeFunctionalTests(Long submissionId, String language, String sourceCode,
            List<TestCase> testCases) {
        int passed = 0;
        String firstFailure = null;
        try {
            for (TestCase testCase : testCases) {
                long judge0Started = System.nanoTime();
                Judge0ExecutionResult result = judge0Client.execute(language, sourceCode, testCase.getInputData());
                log.info("functional evaluator completed evaluator=JUDGE0 submissionId={} status={} durationMs={}",
                        submissionId, result.completed() && result.accepted() ? "COMPLETED" : "FAILED",
                        elapsedMs(judge0Started));
                if (result.unverified()) {
                    return new FunctionalOutcome(FunctionalEvaluationStatus.UNVERIFIED, passed, result.details());
                }
                if (result.compilationFailed()) {
                    return new FunctionalOutcome(FunctionalEvaluationStatus.COMPILATION_ERROR, passed, result.details());
                }
                String expected = normalizeOutput(testCase.getExpectedOutput());
                String actual = normalizeOutput(result.stdout());
                boolean testPassed = result.completed() && result.accepted() && expected.equals(actual);
                if (testPassed) {
                    passed++;
                } else if (firstFailure == null) {
                    firstFailure = result.details() == null || result.details().isBlank()
                            ? "Expected output: " + expected + "; actual output: " + actual
                            : result.details();
                }
            }
        } catch (Judge0UnavailableException | IllegalArgumentException exception) {
            return new FunctionalOutcome(FunctionalEvaluationStatus.UNVERIFIED, passed, exception.getMessage());
        }
        FunctionalEvaluationStatus status = passed == testCases.size()
                ? FunctionalEvaluationStatus.PASS
                : FunctionalEvaluationStatus.FAIL;
        return new FunctionalOutcome(status, passed, firstFailure);
    }

    private String normalizeOutput(String output) {
        if (output == null) return "";
        String normalized = output.replace("\r\n", "\n").replace('\r', '\n');
        String[] lines = normalized.split("\n", -1);
        for (int index = 0; index < lines.length; index++) lines[index] = lines[index].replaceFirst("[ \\t]+$", "");
        int last = lines.length;
        while (last > 0 && lines[last - 1].isEmpty()) last--;
        return String.join("\n", java.util.Arrays.copyOf(lines, last));
    }

    private long elapsedMs(long started) { return TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - started); }

    private record FunctionalOutcome(FunctionalEvaluationStatus status, int passed, String details) { }
}
