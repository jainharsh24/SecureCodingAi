package com.securecode.ai.dto;

import java.util.List;

public record SubmissionAnalysisResponse(Long submissionId, String overallDecision, List<EvaluatorResultResponse> evaluators,
        EvidenceSummaryResponse evidenceSummary, AssessmentResponse assessment, List<EvaluatorFindingsResponse> findings,
        LearningFeedbackResponse learningFeedback, SubmissionContextResponse submissionContext,
        LearningScoreBreakdownResponse learningScore, String submittedExplanation,
        SavedUnderstandingQuizResponse understandingQuiz) {
    public SubmissionAnalysisResponse(Long submissionId, String overallDecision, List<EvaluatorResultResponse> evaluators,
            EvidenceSummaryResponse evidenceSummary, AssessmentResponse assessment, List<EvaluatorFindingsResponse> findings,
            LearningFeedbackResponse learningFeedback, SubmissionContextResponse submissionContext,
            LearningScoreBreakdownResponse learningScore, String submittedExplanation) {
        this(submissionId, overallDecision, evaluators, evidenceSummary, assessment, findings, learningFeedback,
                submissionContext, learningScore, submittedExplanation, null);
    }

    public SubmissionAnalysisResponse {
        evaluators = List.copyOf(evaluators);
        findings = List.copyOf(findings);
    }
}
