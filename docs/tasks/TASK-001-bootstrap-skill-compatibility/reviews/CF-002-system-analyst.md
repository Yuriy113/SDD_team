# Cross-Functional Review — System Analyst

- **Reviewer role:** System Analyst (independent reviewer)
- **Author role(s):** System Analyst
- **Reviewed version / SHA-256:** draft v0.2 / `9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`
- **Verdict:** `changes-requested`
- **Independence:** fresh independent review; no findings from other reviewers were shared.

## Findings

### SA-001 — SDD activation conditions are undefined

- **Severity:** MAJOR
- **Location:** REQ-008, AC-018–AC-019
- **Rationale:** “Installed and activated” and “other behavior change” do not define how activation is detected, what constitutes the project, or how analysis, draft-patch and mixed requests are classified.
- **Expected:** Define observable installation/activation signals, project boundary and request classification, including changes to existing work and requests without an active task.
- **Status:** open

### SA-002 — Conflicting instruction sources have no precedence rule

- **Severity:** MAJOR
- **Location:** REQ-002 and REQ-008
- **Rationale:** The spec requires universal SDD instructions while excluding internal SDD_team materials, but does not specify how consumer-local instructions relate to framework instructions or how conflicts are handled.
- **Expected:** Define source boundaries and conflict-resolution precedence without exposing internal SDD_team documentation.
- **Status:** open

### SA-003 — Child-agent handoff and reviewer independence are underspecified

- **Severity:** MAJOR
- **Location:** REQ-009, AC-020–AC-021; review plan
- **Rationale:** The spec does not define who assigns role/stage, the minimum content of “SDD instructions,” what counts as a completed independent conclusion, or when peer review findings can be shared.
- **Expected:** Define the minimum verifiable handoff and the boundary that withholds peer reviews until the reviewer has recorded their own conclusion; explicitly defer only the fuller context-selection mechanism to TASK-002.
- **Status:** open

### SA-004 — Failure and partial-registration behavior is missing

- **Severity:** MAJOR
- **Location:** REQ-005–REQ-006, AC-009–AC-014
- **Rationale:** The spec covers successful registration and selected validator errors but not unavailable/unsupported OpenCode, a failed skill, partial registration, path conflicts or hook errors.
- **Expected:** Define expected outcomes for failures that affect registration guarantees and whether each blocks use, fails validation or is an explicitly accepted limitation.
- **Status:** open

### SA-005 — Skill-link validation scope is undefined

- **Severity:** MAJOR
- **Location:** REQ-003, AC-006
- **Rationale:** “References” and “required skills” do not define scanned files, formats, or what makes a reference mandatory.
- **Expected:** Specify scan scope and how required references are distinguished from optional references.
- **Status:** open

### SA-006 — Backward compatibility has no explicit baseline

- **Severity:** MAJOR
- **Location:** REQ-005, REQ-007, compatibility section
- **Rationale:** The spec does not identify which existing IDs/configurations are compatibility inputs or define breaking changes and expected transition behavior.
- **Expected:** State the compatibility baseline and expected behavior for existing configurations and renamed IDs.
- **Status:** open

### SA-007 — “Built-in” and “shipped” skill sets are not defined

- **Severity:** MINOR
- **Location:** REQ-003–REQ-004
- **Rationale:** The checked files may differ depending on whether user examples or other `SKILL.md` files count as built-in/shipped.
- **Expected:** Define terms and the exact set of files checked by each validator.
- **Status:** open

### SA-008 — Registry and history checks are not fully operational

- **Severity:** MINOR
- **Location:** REQ-007/REQ-011, AC-016/AC-023
- **Rationale:** Completeness of registry links and evidence-to-requirement links is not defined; changelog evidence is not tied to verification IDs/results.
- **Expected:** Define minimum link structure and validation of registry paths, IDs and task history.
- **Status:** open

### SA-009 — Open-question status is inconsistent

- **Severity:** MINOR
- **Location:** Open Questions section
- **Rationale:** “No open product questions” conflicts with retained open questions affecting test coverage and initial docs.
- **Expected:** Clarify which questions remain and whether they block approval or implementation.
- **Status:** open

### SA-010 — Internal-document isolation is not testably bounded

- **Severity:** SUGGESTION
- **Location:** REQ-002, AC-003–AC-004
- **Rationale:** It is unclear whether the prohibition covers only direct bootstrap content or also transitive links and loaded files.
- **Expected:** Define the tested boundary between acceptable universal references and internal content that must not enter consumer context.
- **Status:** open
