package com.securecode.ai.repository;

import com.securecode.ai.entity.UnderstandingAssessment;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UnderstandingAssessmentRepository extends JpaRepository<UnderstandingAssessment, Long> {
    Optional<UnderstandingAssessment> findFirstByUser_IdAndSubmission_IdOrderByIdDesc(Long userId, Long submissionId);
}
