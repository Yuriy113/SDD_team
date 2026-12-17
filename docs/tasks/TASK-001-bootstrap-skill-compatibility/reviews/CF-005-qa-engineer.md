# Cross-Functional Review — QA Engineer

- **Reviewer role:** QA Engineer
- **Author role(s):** System Analyst
- **Reviewed version / SHA-256:** draft v0.2 / `9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`
- **Verdict:** `changes-requested`
- **Independence:** separate review context; no other review findings were provided.

## Findings

### QA-001 — V1 discovery and loading lack a reproducible test contract

- **Severity:** MAJOR
- **Location:** REQ-005, AC-009–AC-010
- **Rationale:** “Standard discovery” and “skill listing/loading tool” do not specify command/API, exact expected ID set, or a successful load assertion. AC-010 mixes V1 integration with V2 mocks.
- **Expected:** Define setup, command/API, expected IDs, at least one actual skill load, and separate V1/V2 assertions.
- **Evidence:** Integration run on OpenCode V1 1.19.6 with configuration, discovered IDs and load result; a project fixture demonstrates preservation of its own path/skill.
- **Status:** open

### QA-002 — Duplicate-bootstrap matrix is unspecified

- **Severity:** MAJOR
- **Location:** AC-011; open questions
- **Rationale:** It is unclear what counts as an existing bootstrap and which event/session combinations are covered.
- **Expected:** Define event/session matrix and measurable count/presence assertion before implementation.
- **Evidence:** Repeat hook, repeat message and child-session tests; mocks support adapter behavior only, while platform assertions require V1 evidence.
- **Status:** open

### QA-003 — Child-agent context isolation has no observation boundary

- **Severity:** MAJOR
- **Location:** REQ-009, AC-020–AC-021
- **Rationale:** The spec lists required and excluded context items but does not state how to observe what was transmitted, what constitutes the recorded own conclusion, or whether indirect references count.
- **Expected:** Define the observed context boundary, required fields, prohibited findings and moment after which findings may be disclosed; identify TASK-001 scope versus TASK-002.
- **Evidence:** Capture handoff context, assert SDD/role/task/stage are present and peer review output absent before the reviewer's own report.
- **Status:** open

### QA-004 — Change requests and informational queries lack boundary examples

- **Severity:** MAJOR
- **Location:** REQ-008, AC-018–AC-019
- **Rationale:** Analysis without edits, suggested patches, config changes, mixed question/action requests, and requests without an active task may be classified differently by testers.
- **Expected:** Define classification by whether project artifacts/behavior are to change and expected action when no applicable task exists; include boundary cases.
- **Evidence:** Positive change, pure question, and mixed/ambiguous request scenarios.
- **Status:** open

### QA-005 — Validator scope and diagnostics are insufficiently specified

- **Severity:** MAJOR
- **Location:** REQ-003–REQ-006; AC-005–AC-008 and AC-013–AC-014
- **Rationale:** The scan scope, required links, missing target behavior, absent/empty/non-string frontmatter fields, and minimum diagnostic information are undefined.
- **Expected:** Define scanned files, mandatory reference rules, error classes and minimum output (path, defect type, non-zero status), including malformed/missing frontmatter behavior.
- **Evidence:** Separate fixtures for malformed YAML, bad/duplicate ID, missing target skill, empty/non-string name and description; verify exit code and path; pass on the full repository set.
- **Status:** open

### QA-006 — V2 mock does not yet test a defined adapter contract

- **Severity:** MAJOR
- **Location:** REQ-005, AC-010, AC-012, AC-014
- **Rationale:** No API input/output, expected calls, errors or project-path preservation contract is stated. AC-012 checks labeling rather than the completeness of mock assertions.
- **Expected:** Specify mock API behavior and required success, preservation, repeated-registration and error scenarios; label results as adapter/mock and explicitly note V2 integration is unverified.
- **Evidence:** Mock suite for each scenario and report containing fixture/API version and test type.
- **Status:** open

### QA-007 — Internal-document exclusion has no precise test boundary

- **Severity:** MAJOR
- **Location:** REQ-002, AC-003–AC-004; NFR-002
- **Rationale:** The spec does not define whether “bootstrap” means only direct injected content or transitive loads/links, or which artifacts to inspect.
- **Expected:** Define bootstrap/context artifacts and acceptable vs forbidden links/content, plus a testable independence criterion.
- **Evidence:** Inspect generated bootstrap/context and verify internal role names and internal paths/content are not loaded, while consumer instructions do not require internal documents.
- **Status:** open

### QA-008 — Registry and history completeness are ambiguous

- **Severity:** MAJOR
- **Location:** REQ-007, AC-016; REQ-011, AC-023
- **Rationale:** Required schema, duplicate detection, unresolved links, absent vs empty fields, evidence format and the set of changed files are not defined.
- **Expected:** Specify minimal schema and completeness rules for REQ/TASK/paths and history/evidence entries.
- **Evidence:** Validator fixtures for missing path/ID, duplicate, unregistered requirement, blank optional fields and changelog omissions; verify evidence IDs/results.
- **Status:** open

### QA-009 — Unavailable or mismatched V1 status is unclear

- **Severity:** MINOR
- **Location:** AC-001, AC-009, AC-012, AC-014; NFR-003–NFR-004; open questions
- **Rationale:** The spec does not define the result when V1 1.19.6 or a skill-listing facility is unavailable or mismatched, nor which local/CI checks remain mandatory.
- **Expected:** Define that unsupported/unavailable V1 cannot yield a compatibility PASS, record reason/version, and identify mandatory platform-independent checks.
- **Evidence:** Simulate or document unavailable/mismatched environment and confirm no false PASS.
- **Status:** open

### QA-010 — AC-001 does not identify canonical task metadata fields

- **Severity:** MINOR
- **Location:** REQ-001, AC-001
- **Rationale:** The artifact, field names, value rules and point-in-time for baseline/stage/autonomy are unspecified.
- **Expected:** Name the canonical artifact, field names/value rules, and when they must be recorded.
- **Evidence:** Schema validation for missing/invalid task metadata.
- **Status:** open

### QA-011 — Product-vision and docs-entry criteria contain subjective terms

- **Severity:** MINOR
- **Location:** AC-017, AC-024
- **Rationale:** “Clearly marked draft” and “compact entry point” are partly subjective; the set of required links and way to verify an untracked source was unchanged are not fully defined.
- **Expected:** Enumerate required draft markers/links and define how the source file's unchanged status is verified.
- **Evidence:** Content/link check plus a recorded comparison or hash for the source document.
- **Status:** open

## Coverage summary

Positive cases exist for valid IDs/frontmatter, skill discovery, preservation of extensions, child-agent handoff and documentation. Negative coverage exists for bad IDs, duplicates and invalid YAML. Missing/underspecified boundaries include malformed/missing fields, broken skill links, registration conflicts and partial failures, session/hook variants, mixed requests, corrupt/incomplete registry/history entries, and unsupported or unavailable V1 environments.
