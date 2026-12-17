---
name: Spec-Driven Development
description: Use for any feature, bugfix, or change that should follow Spec-Driven Development: requirements, contracts, independent review, QA verification, approvals, traceability and change history. Acts as the entry skill for the SDD workflow.
---

# Spec-Driven Development

## Core Principle

Code does not start until requirements, architecture, contracts and the implementation plan are sufficiently complete, consistent, verified and approved.

After implementation, results are verified against the specification, and documentation reflects the actual state of the project.

Never change behavior in code first and adapt the specification afterward.

## When to Use

Use this skill when a user asks to implement a feature, change a scenario, fix a non-trivial bug, or establish SDD artifacts for a task. For a tiny local fix, use the `small` level inside this skill; do not skip history and verification.

## Task Levels

Classify the task before starting:

| Level | Typical scope | Lifecycle |
|---|---|---|
| `small` | Local bugfix, docs/config fix | Mini requirements → implementation → verification → docs/history sync → human final approval |
| `medium` | Change to an existing scenario or small module | Requirements → profile review by affected roles → refinement → contract if needed → human approval (when plan/contract produced) → implementation → independent code review → scoped QA → docs/history sync → human final approval |
| `large` | New functionality across modules/layers, contract/DB/security changes | Full 11-stage lifecycle: requirements → risk-based cross-functional review → refinement → architecture/contracts → plan verification → human approval → implementation → independent code review → QA → docs/history sync → final approval |

Classify as `large` if the change affects public contracts, database schema, security-sensitive behavior, or spans backend and frontend. Ask the user to confirm level when ambiguous. Raising the level is always allowed; lowering requires explicit human approval.

## Roles and Skills

Roles describe **who is responsible**; skills describe **how to do the work**. Adopt the role for the current stage, and load only its relevant skills.

| Role | Responsibility | Relevant skills |
|---|---|---|
| Owner / Analyst | Requirements, acceptance criteria, refinement, traceability, decisions | `requirements-elicitation`, `user-story-writing`, `acceptance-criteria`, `spec-refinement`, `spec-writing`, `traceability-management`, `decision-records`, `changelog-maintenance` |
| Architect | Architecture, API/DTO/data contracts, plan, technical decisions | `system-design`, `api-contract`, `database-design`, `architecture-review`, `spec-writing`, `traceability-management`, `decision-records` |
| Backend Developer | Backend implementation and tests | `backend-implementation`, `backend-tdd`, `database-migrations`, `api-development`, `changelog-maintenance` |
| Frontend Developer | Frontend implementation and tests | `frontend-implementation`, `react-patterns`, `ui-accessibility`, `frontend-testing`, `changelog-maintenance` |
| QA Engineer | Independent verification against requirements | `test-strategy`, `test-case-design`, `exploratory-testing`, `acceptance-testing`, `traceability-management` |
| Backend Reviewer | Independent backend code review | `backend-code-review`, `security-review`, `performance-review` |
| Frontend Reviewer | Independent frontend code review | `frontend-code-review`, `accessibility-review`, `frontend-performance-review` |

Common rules:
- A skill never expands role authority.
- Reviewers and QA never fix implementation code they review.
- The reviewer must not be an author of the reviewed code.
- Cross-functional reviewers and plan verifiers work independently on the same pinned document versions and write separate review files before aggregation.
- Human approvals must never be fabricated by the agent.

## Lifecycle and Gates

Use `quality-gates` skill when evaluating any gate. A gate passes only when required artifacts exist, blocking findings are closed, approvals exist where required, and expert criteria are satisfied.

1. **Requirements** (Owner/Analyst) → `01-spec.md` with `REQ-###`, `AC-###`, constraints, edge cases, open questions. Gate: clear enough for independent review.
2. **Cross-Functional Review** (roles selected by affected areas and risk) or **Profile Review** (only affected roles for `medium`). Same spec version, independent reports under `reviews/`. Before review, record a review-scope artifact with affected risk areas, selected and excluded roles, rationale, decision owner and coverage status. A large task must cover every material risk area, but does not require unused roles. For a substantial refinement, use a delta-review of changed sections and an input manifest. Prior conclusions may be reused only when the manifest, linked requirements/criteria, constraints, risk profile and referenced rules are unchanged. Gate: scope, manifest and all required conclusions are present and classified.
3. **Requirements Refinement** (Owner/Analyst). Resolve every finding: accept, reject with rationale, or request information. Update spec version; re-review affected parts for substantial changes. Gate: no unresolved `BLOCKER`; blocking `MAJOR` resolved.
4. **Architecture & Technical Contracts** (Architect) → `02-contract.md` with `CONTRACT-###`, DTOs, data model, interfaces, dependencies, task decomposition, testing requirements, risks. Gate: requirements mapped, contracts sufficiently defined.
5. **Plan Verification** (independent reviewers). Adversarial check: requirements coverage, consistency, edge cases, architecture, contracts, dependencies, testability, traceability, risks. Gate: no unresolved `BLOCKER`/`MAJOR`.
6. **Human Approval** (required for `large`, and for `medium` when a contract/plan is produced). Human reviews spec, architecture, contracts, decomposition and plan verification. Record approval with approver, timestamp and locked artifact versions/hashes. Only after explicit approval start implementation.
7. **Implementation** (Backend/Frontend). Implement only approved behavior; write and run tests; update `03-changelog.md` with changed files and requirement links. Never change contracts silently. If change is needed, pause affected work and create a change request.
8. **Independent Code Review** (Backend Reviewer / Frontend Reviewer). Inputs: spec, contract, decisions, task changelog, diff, test results. Findings contain severity, location, description, rationale, expected result. Reviewers do not edit code. `BLOCKER`/`MAJOR` block; developer fixes and reviewer re-checks.
9. **QA Verification** (QA). Verify acceptance criteria, positive/negative scenarios, edge cases, integration and regressions against the integrated build. Produce `04-qa-report.md` with tests, results, evidence, defects, limitations and verdict. `passed` only when required criteria are confirmed and blocking defects are closed.
10. **Documentation & History Sync**. Update permanent specs, architecture docs, specification registry, task changelog, global project history, Git references and traceability.
11. **Final Approval** (human). Review implementation, code review reports, QA report, change history, updated docs and remaining limitations. Record final approval; then task is `DONE`.

## Finding Severities

- `BLOCKER` — continuation impossible; blocks all gates.
- `MAJOR` — significant problem; blocks gates.
- `MINOR` — local clarification; may be deferred with rationale.
- `SUGGESTION` — recommendation; may be deferred or rejected.

## Change Requests

If implementation reveals that requirements or contracts must change:

1. Pause affected work.
2. Create `change-requests/CR-###.md` with reason and impact.
3. Analyst refines requirements; Architect assesses technical impact.
4. Affected experts re-review.
5. Substantial changes are approved by a human.
6. Update spec, contract and plan before continuing implementation.

## Traceability and History

- Maintain `docs/specification-registry.yaml` linking `REQ` → tasks → contracts → tests → evidence.
- Detect gaps: requirements without tasks/tests, tasks without requirements, open blocking findings, failed QA, undocumented code changes.
- Every codebase change (feature, bugfix, refactor, chore, deps, config, migration, test, infra) must be recorded in both:
  - task changelog `03-changelog.md`;
  - global `docs/project-history/CHANGELOG.md` (entry per `TASK-###`).
- Git stores actual code history; project change history stores the meaning: why, which requirements, decisions and verification.

## Working Model

- You may act as multiple roles across stages, but preserve independence where required: perform Cross-Functional Review and Code Review in separate fresh contexts/subagents (or separate explicit passes with no shared mutable context), and write independent review files before merging. Select review roles by affected areas and risk, and record the selection in the review-scope artifact. Use automated structural checks before expert review, and pass each reviewer only the relevant context and changed sections when a delta-review is sufficient. Context minimization here is a review-package procedure; it does not define the deferred Context Management feature.
- Ask the human at approval gates and for substantial contract changes.
- Keep artifacts concise and useful; adapt depth to task level without dropping mandatory quality checks.
- Templates and artifact formats: read `references/artifacts.md` in this skill directory.
- Gate checklist details: load the `quality-gates` skill.

## Task Folder

Default layout:

```text
docs/tasks/TASK-###-slug/
├── 00-task.yaml
├── 01-spec.md
├── 02-contract.md
├── 03-changelog.md
├── 04-qa-report.md
├── approvals/
├── change-requests/
└── reviews/
```

See `references/artifacts.md` for ready-to-copy templates.
