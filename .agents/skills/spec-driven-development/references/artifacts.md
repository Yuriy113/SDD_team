# SDD Artifact Templates

Copy and adapt these templates when creating task artifacts.

## 00-task.yaml

```yaml
id: TASK-001
title: Short task title
level: large          # small | medium | large
state: REQUIREMENTS_DRAFT   # see canonical states below
owner: owner-analyst
requirements: [REQ-001]
created: 2026-01-01
updated: 2026-01-01
```

Canonical states (must match `TASK_STATES` in `src/context/task-index.js`):

<!-- sdd:task-states-template -->
States: `INTAKE`, `REQUIREMENTS_DRAFT`, `REQUIREMENTS_REVIEW`, `COMMENT_RESOLUTION`, `HUMAN_APPROVAL`, `ARCHITECTURE`, `PLAN_REVIEW`, `IMPLEMENTATION`, `CODE_REVIEW`, `QA`, `DOCS_SYNC`, `FINAL_APPROVAL`, `DONE`, `BLOCKED`, `CHANGE_REQUESTED`, `CANCELLED`
<!-- /sdd:task-states-template -->

## 01-spec.md

```markdown
# Specification: <Title>

## Goal
## Context and Scope
## User Scenarios
## Requirements

### REQ-001: <Title>

Description of required behavior.

#### AC-001: <Title>

Given <context>, when <action>, then <expected result>.

#### AC-002: <Negative / edge case>

## Non-Functional Requirements
## Edge Cases
## Open Questions
```

## 02-contract.md

```markdown
# Architecture, Contracts and Plan

## Architecture Overview
## Contracts

### CONTRACT-001: <Interface>

- Operation / endpoint:
- Request / DTO:
- Response / DTO:
- Validation rules:
- Errors / status codes:
- Auth / authorization:
- Requirements: REQ-001

## Data Model
## Frontend / Backend Interfaces
## Dependencies and Implementation Order
## Testing Requirements (`TEST-###`)
## Risks and Decisions (`DEC-###`)
```

## 03-changelog.md

```markdown
# Task Changelog

## Summary
## Requirement Links
## File Changes

| File | Change |
|---|---|

## Decisions
## Verification
## Git References
```

Also keep a machine-readable list of changed files if useful, and ensure every changed file is listed.

## Review report (`reviews/*.md`)

```markdown
# <Review Type> — <Role>

- Reviewer role:
- Author role(s):
- Reviewed versions / commit / diff:
- Verdict: `approved | changes-requested | rejected | complete`
- Findings:

| Severity | Location | Problem | Rationale | Expected | Status |
|---|---|---|---|---|---|

Status: `open | resolved | deferred | rejected`
```

Severities: `BLOCKER`, `MAJOR`, `MINOR`, `SUGGESTION`.

## Review scope (`reviews/REVIEW-SCOPE.yaml`)

```yaml
task: TASK-001
spec_version: 1.0
spec_sha256: <sha256>
decision_owner: owner-analyst
areas:
  - id: requirements
    trigger: requirements or acceptance criteria changed
    selected_roles: [analyst]
    status: covered
    rationale: <reason>
excluded_roles: []
delta_sections: []
reused_reports: []
```

For every large task, record affected areas, selected and excluded roles, rationale and coverage status before review. A delta-review also records changed sections and linked `REQ`/`AC` identifiers.

## Review input manifest (`reviews/REVIEW-INPUT-MANIFEST.yaml`)

```yaml
spec_sha256: <sha256>
inputs:
  - path: docs/tasks/TASK-001-slug/01-spec.md
    sha256: <sha256>
    requirements: [REQ-001]
    criteria: [AC-001]
    constraints: []
referenced_rules:
  - path: .agents/skills/spec-driven-development/SKILL.md
    sha256: <sha256>
delta_sections:
  - section: Requirements
    requirements: [REQ-001]
    criteria: [AC-001]
    sha256: <sha256 of changed section>
reuse:
  - report: reviews/CF-001-analyst.md
    status: reused
    reason: <why the prior conclusion remains valid>
```

One focused review runs per review stage; after findings are resolved there is no automatic full re-review. For a substantial change (changed `REQ`/`AC` identifiers or meaning, scope, constraints, contract/interface/data model, or locked gate artifacts), run a delta-review of only the changed sections and linked IDs and fill `delta_sections` in this manifest. Non-substantial edits are recorded in the resolution only. Reuse is invalidated by a change to a linked requirement, acceptance criterion, constraint, referenced rule, risk profile or input hash. Store the manifest with the review artifacts.

## 04-qa-report.md

```markdown
# QA Report

## Scope and Environment
## Test Cases and Results

| Test ID | Requirement | Scenario | Result | Evidence |
|---|---|---|---|---|

## Acceptance Criteria Verification

| Criterion | Status | Evidence |
|---|---|---|

## Defects
## Limitations
## Verdict

`passed` or `failed` with rationale.
```

## Approval (`approvals/APPROVAL-###.md`)

```markdown
# Approval Record

- Task:
- Gate: `human-approval | final-approval`
- Approver (human):
- Approved at:
- Approved artifact versions / SHA-256:

## Decision and conditions
```

Any change to an approved artifact invalidates the approval and requires a new human approval. Example fixtures must not fabricate real approvals: mark them `synthetic: true`, `authoritative: false`, use fixed dates, and keep them outside `docs/tasks/` and the specification registry.

## Change request (`change-requests/CR-###.md`)

```markdown
# Change Request: <Title>

- Requested by:
- Requirements:
- Status: `open | approved | rejected`

## Reason
## Current vs Proposed Behavior
## Impact Assessment
## Decision (approver, rationale)
```

## Specification Registry (`docs/specification-registry.yaml`)

```yaml
version: 1
specifications:
  - id: SPEC-001
    title: Authentication
    path: docs/specifications/auth.md
    version: 1
    status: active
requirements:
  - id: REQ-001
    title: User can log in
    status: approved          # draft | approved | changed | deprecated
    specs:
      - docs/tasks/TASK-001-user-login/01-spec.md
    tasks: [TASK-001]
    contracts: [CONTRACT-001]
    tests: [TEST-001]
    evidence:
      - docs/tasks/TASK-001-user-login/04-qa-report.md
```

## Global Change History (`docs/project-history/CHANGELOG.md`)

```markdown
## TASK-001 — Title

- **Date:** 2026-01-01
- **Type:** FEATURE
- **Summary:** What changed and why.
- **Requirements:** REQ-001
- **Changes:** Main code changes with paths.
- **Decisions:** DEC-001 (or none)
- **Git:** commit SHA / MR / PR
- **Verification:** Tests, code review, QA.
- **Task docs:** docs/tasks/TASK-001-slug/
```

Types: `FEATURE`, `BUGFIX`, `REFACTOR`, `CHORE`, `DEPS`, `CONFIG`, `MIGRATION`, `TEST`, `INFRA`.
