package com.securecode.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.securecode.ai.entity.Submission;
import com.securecode.ai.repository.ChallengeRepository;
import com.securecode.ai.repository.SubmissionRepository;
import com.securecode.ai.repository.UserRepository;
import com.securecode.ai.service.ChallengeService;
import com.securecode.ai.service.SubmissionAnalysisService;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import javax.tools.ToolProvider;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class CatalogPreservationIntegrationTests {
    private static final List<String> ACTIVE_TYPES = List.of(
            "SQL Injection", "NoSQL Injection", "Command Injection", "LDAP Injection",
            "XPath Injection", "XML Injection", "CRLF Injection", "Template/SSTI Injection",
            "Code Injection", "Email Header Injection", "XXE Injection", "GraphQL Injection");

    @Autowired private ChallengeRepository challenges;
    @Autowired private SubmissionRepository submissions;
    @Autowired private UserRepository users;
    @Autowired private SubmissionAnalysisService analysis;
    @Autowired private ChallengeService challengeService;
    @TempDir Path temporaryDirectory;

    @Test
    void exposesTheOriginalInjectionCatalogAndTwelveBasicPrerequisites() {
        var seeded = challenges.findByActiveTrueOrderByChallengeNumberAsc().stream()
                .filter(challenge -> challenge.getChallengeNumber() >= 13L && challenge.getChallengeNumber() <= 57L)
                .toList();

        assertThat(seeded).hasSize(45);
        assertThat(seeded).allSatisfy(challenge -> {
            assertThat(challenge.getDescription()).isNotBlank();
            assertThat(challenge.getStarterCode()).isNotBlank();
            assertThat(challenge.getSecureReferenceCode()).isNotBlank();
            assertThat(challenge.getTestCases()).isNotEmpty();
        });
        assertThat(seeded).extracting(challenge -> challenge.getVulnerabilitySubtype())
                .containsAll(ACTIVE_TYPES);
        assertThat(seeded).filteredOn(challenge -> challenge.getDifficulty().name().equals("BASIC"))
                .hasSize(16);
    }

    @Test
    void activeCatalogUsesDisplayNumbersOneThroughFortyFiveWithoutChangingStoredNumbers() {
        String email = users.findAll().getFirst().getEmail();
        var catalog = challengeService.getAllForStudent(email);
        var expectedDisplayNumbers = java.util.stream.IntStream.rangeClosed(1, catalog.size()).boxed().toList();

        assertThat(catalog).hasSizeGreaterThanOrEqualTo(45);
        assertThat(catalog).extracting(response -> response.catalogNumber())
                .containsExactlyElementsOf(expectedDisplayNumbers);
        assertThat(catalog.subList(0, 45)).extracting(response -> response.challengeNumber())
                .containsExactly(13L, 14L, 15L, 16L, 17L, 18L, 19L, 20L, 21L, 22L, 23L, 24L, 25L, 26L, 27L, 28L, 29L, 30L, 31L, 32L, 33L, 34L, 35L, 36L, 37L, 38L, 39L, 40L, 41L, 42L, 43L, 44L, 45L, 46L, 47L, 48L, 49L, 50L, 51L, 52L, 53L, 54L, 55L, 56L, 57L);
    }

    @Test
    void secureReferenceSolutionsCompileAndPassTheirConfiguredCases() throws Exception {
        var withReference = challenges.findByActiveTrueOrderByChallengeNumberAsc().stream()
                .filter(challenge -> challenge.getSecureReferenceCode() != null && !challenge.getSecureReferenceCode().isBlank())
                .toList();
        assertThat(withReference).hasSizeGreaterThanOrEqualTo(45);

        for (var challenge : withReference) {
            Path challengeDirectory = Files.createDirectory(temporaryDirectory.resolve("challenge-" + challenge.getId()));
            Path source = challengeDirectory.resolve("Main.java");
            Files.writeString(source, challenge.getSecureReferenceCode());
            int compilation = ToolProvider.getSystemJavaCompiler().run(null, null, null,
                    "-d", challengeDirectory.toString(), source.toString());
            assertThat(compilation).as(challenge.getTitle()).isZero();
            for (var testCase : challenge.getTestCases()) {
                Process process = new ProcessBuilder(javaExecutable(), "-cp", challengeDirectory.toString(), "Main")
                        .redirectErrorStream(true).start();
                try (var input = process.getOutputStream()) {
                    input.write(testCase.getInputData().getBytes());
                    input.write(System.lineSeparator().getBytes());
                }
                String output = new String(process.getInputStream().readAllBytes()).trim();
                assertThat(process.waitFor()).as(challenge.getTitle()).isZero();
                assertThat(output).as(challenge.getTitle() + " case " + testCase.getPosition())
                        .isEqualTo(testCase.getExpectedOutput());
            }
        }
    }

    private String javaExecutable() {
        return Path.of(System.getProperty("java.home"), "bin", "java.exe").toString();
    }

    @Test
    void historicalSubmissionAnalysisUsesItsOriginalInactiveChallenge() {
        Submission historicalSubmission = submissions.findAll().stream()
                .filter(submission -> !submission.getChallenge().isActive())
                .findFirst()
                .orElseThrow();

        var response = analysis.getForStudent(historicalSubmission.getId(), historicalSubmission.getUser().getEmail());

        assertThat(response.submissionContext().challengeTitle()).isEqualTo(historicalSubmission.getChallenge().getTitle());
        assertThat(response.submissionContext().challengeDescription()).isEqualTo(historicalSubmission.getChallenge().getDescription());
        assertThat(response.submissionContext().submittedCode()).isEqualTo(historicalSubmission.getSourceCode());
    }
}
