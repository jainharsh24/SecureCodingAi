-- Reconcile historical security correctness and learning scores so functional-only
-- submissions never carry a 100/100 score and completed security scans expose their score.

WITH security_agg AS (
    SELECT
        se.submission_id,
        SUM(CASE
            WHEN UPPER(se.evaluator_name) IN ('SEMGREP', 'SPOTBUGS', 'GROQ')
             AND se.evaluator_status = 'COMPLETED'
             AND (se.evaluator_error IS NULL OR btrim(se.evaluator_error) = '')
             AND (
                 (UPPER(se.evaluator_name) = 'GROQ' AND se.assessment = 'SAFE')
                 OR (UPPER(se.evaluator_name) IN ('SEMGREP', 'SPOTBUGS') AND se.detected = FALSE)
             )
            THEN 1 ELSE 0
        END)::INTEGER AS safe_count,
        SUM(CASE
            WHEN UPPER(se.evaluator_name) IN ('SEMGREP', 'SPOTBUGS', 'GROQ')
             AND se.evaluator_status = 'COMPLETED'
             AND (se.evaluator_error IS NULL OR btrim(se.evaluator_error) = '')
             AND (
                 (UPPER(se.evaluator_name) = 'GROQ' AND se.assessment = 'VULNERABLE')
                 OR (UPPER(se.evaluator_name) IN ('SEMGREP', 'SPOTBUGS') AND se.detected = TRUE)
             )
            THEN 1 ELSE 0
        END)::INTEGER AS vuln_count
    FROM security_evaluations se
    GROUP BY se.submission_id
)
UPDATE submissions s
SET
    security_score = CASE
        WHEN COALESCE(fe.status, '') <> 'PASS' THEN NULL
        WHEN (COALESCE(sa.safe_count, 0) + COALESCE(sa.vuln_count, 0)) > 0
            THEN LEAST(45, GREATEST(0, ROUND(sa.safe_count * 45.0 / (sa.safe_count + sa.vuln_count))::INTEGER))
        ELSE NULL
    END,
    security_correctness_status = CASE
        WHEN COALESCE(fe.status, '') <> 'PASS' THEN 'NOT_RUN'
        WHEN COALESCE(sa.vuln_count, 0) > 0 THEN 'TARGETED_VULNERABILITY'
        WHEN COALESCE(sa.safe_count, 0) > 0 THEN 'VERIFIED_SAFE'
        ELSE 'UNVERIFIED'
    END
FROM functional_evaluations fe
LEFT JOIN security_agg sa ON sa.submission_id = fe.submission_id
WHERE fe.submission_id = s.id
  AND (
      s.security_correctness_status IS NULL
      OR (s.security_score IS NULL AND COALESCE(sa.safe_count, 0) + COALESCE(sa.vuln_count, 0) > 0)
  );

WITH recomputed AS (
    SELECT
        s.id AS submission_id,
        CASE
            WHEN fe.status IN ('PASS', 'FAIL') AND fe.total_tests > 0
                THEN LEAST(25, GREATEST(0, ROUND(25.0 * fe.passed_tests / fe.total_tests)::INTEGER))
            ELSE 0
        END AS func_pts,
        CASE
            WHEN fe.status = 'PASS' AND s.security_correctness_status IN ('VERIFIED_SAFE', 'TARGETED_VULNERABILITY')
                THEN LEAST(45, GREATEST(0, COALESCE(s.security_score, 0)))
            ELSE 0
        END AS sec_pts,
        CASE
            WHEN s.understanding_assessment_status = 'ASSESSED'
                THEN LEAST(15, GREATEST(0, COALESCE(s.understanding_score, 0)))
            ELSE 0
        END AS und_pts,
        LEAST(15, GREATEST(0, COALESCE(s.independent_problem_solving_score, 0))) AS ind_pts,
        fe.status AS functional_status,
        s.security_correctness_status AS security_status,
        s.understanding_assessment_status AS understanding_status,
        s.independent_problem_solving_score AS raw_ind_score
    FROM submissions s
    LEFT JOIN functional_evaluations fe ON fe.submission_id = s.id
),
scored AS (
    SELECT
        r.submission_id,
        CASE
            WHEN r.functional_status = 'PASS' AND r.security_status = 'TARGETED_VULNERABILITY'
                THEN LEAST(49, r.func_pts + r.sec_pts + r.und_pts + r.ind_pts)
            ELSE LEAST(100, r.func_pts + r.sec_pts + r.und_pts + r.ind_pts)
        END AS total_score,
        (r.functional_status = 'PASS' AND r.func_pts = 25
            AND r.security_status = 'VERIFIED_SAFE' AND r.sec_pts = 45
            AND (r.func_pts + r.sec_pts + r.und_pts + r.ind_pts) >= 70) AS completed_flag,
        r.functional_status,
        r.security_status,
        r.understanding_status,
        r.und_pts,
        r.raw_ind_score,
        r.ind_pts
    FROM recomputed r
)
UPDATE submissions s
SET
    learning_score = sc.total_score,
    verified_final_score = CASE
        WHEN sc.functional_status = 'PASS' AND sc.security_status = 'VERIFIED_SAFE' THEN sc.total_score
        ELSE NULL
    END,
    learning_score_state = CASE
        WHEN sc.functional_status = 'PASS' AND sc.security_status = 'TARGETED_VULNERABILITY' THEN 'TARGETED_VULNERABILITY'
        WHEN sc.security_status = 'CONFLICTING_EVIDENCE' THEN 'CONFLICTING_EVIDENCE'
        WHEN sc.security_status IS NULL OR sc.security_status IN ('UNVERIFIED', 'NOT_RUN') THEN 'UNVERIFIED'
        WHEN sc.functional_status = 'PASS' AND sc.security_status = 'VERIFIED_SAFE' THEN 'VERIFIED'
        ELSE 'PROVISIONAL'
    END,
    challenge_completed = sc.completed_flag,
    challenge_mastered = (
        sc.completed_flag
        AND sc.total_score >= 90
        AND sc.understanding_status = 'ASSESSED'
        AND sc.und_pts > 10
        AND sc.raw_ind_score IS NOT NULL
        AND sc.ind_pts > 10
    )
FROM scored sc
WHERE sc.submission_id = s.id
  AND (s.learning_score_state IS NULL OR s.learning_score <> sc.total_score);
