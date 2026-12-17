# Cross-Functional Review — Architect

- **Reviewer role:** Architect
- **Author role(s):** System Analyst
- **Reviewed version / SHA-256:** draft v0.2 / `9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`
- **Verdict:** `changes-requested`
- **Independence:** separate review context; no other review findings were provided.

## Findings

### AR-001 — Product portability goal exceeds TASK-001 verification

- **Severity:** MAJOR
- **Location:** Agreed organizational decisions; REQ-005, AC-009–AC-012; NFR-001
- **Rationale:** Product direction names OpenCode V1/V2, Claude Code and Codex CLI, and cross-platform handoff as a product goal, while TASK-001 verifies only V1 integration and a V2 mock. There are no acceptance criteria for Claude Code, Codex CLI or cross-platform handoff.
- **Expected:** State whether portability/handoff is only future product context or a TASK-001 requirement, and limit claims or add testable criteria accordingly.
- **Status:** open

### AR-002 — AC-010 combines distinct V1 and V2 evidence

- **Severity:** BLOCKER
- **Location:** AC-010
- **Rationale:** A single criterion combines V1 integration and V2 adapter mocks without identifying where or how paths/skills are observed. It does not specify whether preservation must be independently demonstrated for both adapters.
- **Expected:** Separate platform criteria and define pre/post observations for project paths and skills, with evidence type explicit for each.
- **Status:** open

### AR-003 — Duplicate-bootstrap behavior is not observable enough

- **Severity:** MAJOR
- **Location:** AC-011 and open questions
- **Rationale:** “Already present” and “not duplicated” are not defined against a measurable bootstrap marker or event matrix.
- **Expected:** Define observable presence and event/session cases for the pinned OpenCode version and the evidence expected for each.
- **Status:** open

### AR-004 — V1 integration environment is not reproducibly provisioned

- **Severity:** MAJOR
- **Location:** AC-009 and open questions
- **Rationale:** Version 1.19.6 is pinned, but no reproducible source or identification step is specified. The contingency for unavailable V1 remains open.
- **Expected:** Specify how the test environment obtains and confirms the version and what happens if unavailable, without substituting a mock for integration evidence.
- **Status:** open

### AR-005 — Platform evidence does not identify the tested adapter/configuration

- **Severity:** MINOR
- **Location:** Baseline and AC-009–AC-014
- **Rationale:** The framework baseline is recorded, but the tested adapter/configuration and test set are not tied to reported evidence.
- **Expected:** Specify the version and test-set identifiers recorded with V1/V2 evidence.
- **Status:** open

### AR-006 — Core and adapter responsibilities should be distinguished in contracts

- **Severity:** SUGGESTION
- **Location:** REQ-005 and NFR-001
- **Rationale:** Portable behavior and OpenCode-specific hooks are not yet distinguished in acceptance statements.
- **Expected:** At contract design, mark portable invariants separately from adapter-specific responsibilities.
- **Status:** open
