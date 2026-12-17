package com.securecode.ai.service;

import com.securecode.ai.dto.SubmissionRequest;
import com.securecode.ai.entity.Challenge;
import com.securecode.ai.entity.Submission;
import com.securecode.ai.entity.User;
import com.securecode.ai.repository.ChallengeRepository;
import com.securecode.ai.repository.SubmissionRepository;
import com.securecode.ai.repository.UserRepository;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Stage 1 of the evaluation pipeline: validates access/code and creates the pending submission in a short transaction. */
@Service
public class SubmissionPreparationService {
    private final ChallengeRepository challengeRepository;
    private final UserRepository userRepository;
    private final SubmissionRepository submissionRepository;
    private final JavaSourceEquivalence javaSourceEquivalence;
    private final PrerequisiteAccessService prerequisiteAccess;
    private final AttemptWindowService attemptWindows;

    public SubmissionPreparationService(ChallengeRepository challengeRepository, UserRepository userRepository,
            SubmissionRepository submissionRepository, JavaSourceEquivalence javaSourceEquivalence,
            PrerequisiteAccessService prerequisiteAccess, AttemptWindowService attemptWindows) {
        this.challengeRepository = challengeRepository;
        this.userRepository = userRepository;
        this.submissionRepository = submissionRepository;
        this.javaSourceEquivalence = javaSourceEquivalence;
        this.prerequisiteAccess = prerequisiteAccess;
        this.attemptWindows = attemptWindows;
    }

    @Transactional
    public PreparedSubmission prepare(Long challengeId, String email, SubmissionRequest request) {
        Challenge challenge = challengeRepository.findById(challengeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Challenge not found"));
        if (!challenge.isActive()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Challenge is no longer in the active catalog");
        }
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authenticated user not found"));
        prerequisiteAccess.requireAccess(user, challenge, Map.of());
        if (isUnchangedStarter(challenge, request.sourceCode())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Starter code cannot be submitted. Modify the code before submitting.");
        }
        int attemptNumber = attemptWindows.consume(user, challengeId);
        Submission submission = new Submission(user, challenge, request.sourceCode(), attemptNumber);
        submission.recordOverallLearningScore(0, null, "PENDING", false, false);
        submission.recordAssessment(0, "PENDING");
        Submission saved = submissionRepository.save(submission);
        List<com.securecode.ai.entity.TestCase> testCases = challenge.getTestCases().stream()
                .sorted(java.util.Comparator.comparingInt(com.securecode.ai.entity.TestCase::getPosition))
                .toList();
        return new PreparedSubmission(saved, challenge.getLanguage(), request.sourceCode(), testCases);
    }

    private boolean isUnchangedStarter(Challenge challenge, String submittedCode) {
        String starterCode = challenge.getStarterCode();
        if (starterCode == null || starterCode.isBlank()) return false;
        return "java".equalsIgnoreCase(challenge.getLanguage())
                ? javaSourceEquivalence.equivalent(starterCode, submittedCode)
                : starterCode.equals(submittedCode);
    }

    public record PreparedSubmission(Submission submission, String language, String sourceCode,
            List<com.securecode.ai.entity.TestCase> testCases) { }
}
