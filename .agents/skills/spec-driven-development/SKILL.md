---
name: spec-driven-development
description: "Use for any feature, bugfix, or change that should follow Spec-Driven Development: requirements, contracts, independent review, QA verification, approvals, traceability and change history. Acts as the entry skill for the SDD workflow."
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
| `medium` | Change to an existing scenario or small module | Requirements → one focused profile review → analyst resolution → contract if needed → one-pass plan verification → human approval → implementation → one-pass independent code review → scoped QA → docs/history sync → human final approval |
| `large` | New functionality across modules/layers, contract/DB/security changes | Full lifecycle with one cross-functional requirements review, architecture/contracts, one-pass plan verification, human approval, implementation, one-pass independent code review, QA, docs/history sync, final approval |

Classify as `large` if the change affects public contracts, database schema, security-sensitive behavior, or spans backend and frontend. Ask the user to confirm level when ambiguous. Raising the level is always allowed; lowering requires explicit human approval.

## Simplified Review Cycle

Review at each check stage is focused and single-pass. After the first review the analyst or author resolves every finding, then the human decides at the gate. A cyclic full review is not launched automatically.

<!-- sdd:review-cycle -->
| level | requirements_review | human_approval | code_review | final |
|---|---|---|---|---|
| small | none | final-only | none | human-final-approval |
| medium | one-profile-review | requirements-and-architecture | one-pass-with-fix-recheck | scoped-qa-then-human-final-approval |
| large | one-cross-functional-review | requirements-and-architecture | one-pass-with-fix-recheck | qa-then-human-final-approval |
Rules:
- one-focused-review
- analyst-resolution-before-human-approval
- no-auto-full-rereview
- fix-recheck-only
- delta-review-substantial-change
<!-- /sdd:review-cycle -->

- Every review stage (`REQUIREMENTS_REVIEW`, `PLAN_REVIEW`, `CODE_REVIEW`) runs as one focused pass; after fixes the reviewer re-checks only the fixes/findings (`fix-recheck-only`).
- After the first review, the analyst or author records a disposition for every finding in `reviews/RESOLUTION.md` before human approval (`analyst-resolution-before-human-approval`).
- Plan verification is one pass. Human approval gates remain: requirements gate after resolution for `medium`/`large`, architecture/plan gate when a contract/plan is produced, and final approval for every level.
- A change after review is substantial when it changes `REQ`/`AC` identifiers or meaning, scope boundaries, constraints, `CONTRACT`/interfaces/data model, or locked gate artifacts. Substantial changes trigger a delta-review of only the changed sections and linked `REQ`/`AC`, updating `reviews/REVIEW-INPUT-MANIFEST.yaml` (`delta_sections`, linked IDs, sha256 of inputs).
- Non-substantial edits (typos, formatting, meaning-preserving clarification) are recorded in the resolution and do not trigger re-review.
- Key decisions are discussed in dialogue; roles and skills remain extensible.

## Task States

The canonical state names live in `src/context/task-index.js` (`TASK_STATES`).

<!-- sdd:task-states -->
INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION, HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW, QA, DOCS_SYNC, FINAL_APPROVAL, DONE, BLOCKED, CHANGE_REQUESTED, CANCELLED
<!-- /sdd:task-states -->

Simplified lifecycle per level (only canonical states):

<!-- sdd:lifecycle -->
small: INTAKE, REQUIREMENTS_DRAFT, IMPLEMENTATION, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
medium: INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION, HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
large: INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION, HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
exceptions: BLOCKED, CHANGE_REQUESTED, CANCELLED
<!-- /sdd:lifecycle -->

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
- Constraints on independence apply to the first focused review and to plan verification; reviewers write separate review files before aggregation.
- Human approvals must never be fabricated by the agent. Synthetic example fixtures must be marked `synthetic: true` and `authoritative: false`.

## Extensibility

<!-- sdd:extensibility -->
- filesystem-skills: OpenCode discovers every `.agents/skills/<skill-id>/SKILL.md`; no framework code changes are required.
- data-driven-role-stage-policy: roles and stages are declared in versioned context policy YAML; a new role or stage is added as data.
- no-closed-role-allowlist
<!-- /sdd:extensibility -->

Project-local roles and skills extend the framework through these points; the role table above lists the built-in roles, not a closed allowlist. Platform runtime adapters are separate integration points.

## Role Context Package

A role receives only the task index, its role/stage manifest and the selected artifact files, not the full conversation or unrelated artifacts. Use the existing libraries from `TASK-002`:

1. Read and validate `00-task.yaml` with `loadTaskIndex` and `validateTaskIndex`.
2. Resolve linked artifacts with `resolveArtifacts` and build the manifest with `buildContextManifest` using the versioned context policy and rule paths.
3. Validate with `validateContextManifest` and verify freshness with `verifyContextManifest`; pass the package only when the status is `current`.
4. Read only `include.paths` and confirm each file matches `artifact_hashes`.
5. Block on errors and report the diagnostic instead of widening the package:
   - `unknown_role_stage` — no policy rule for role/stage;
   - `invalid_selectors` / `unknown_id` — bad selector or unknown ID;
   - `missing_artifact_path` — missing artifact file;
   - `stale` — manifest is outdated after an input changed;
   - `invalid` / `blocked` — malformed manifest or verification cannot proceed.

Manifest fields used by the workflow: `include.artifact_ids`, `include.paths`, `excluded_context`, `excluded_artifact_ids`, `artifact_hashes`, `snapshot`. `excluded_context` includes `full_conversation` and `unrelated_artifacts`; other roles' review reports are excluded by policy deny rules and listed in `excluded_artifact_ids` when not selected. Do not add new manifest fields or pass the whole task directory as a fallback.

<!-- sdd:role-context-delivery -->
Role context delivery:
- Call `node <framework>/src/context/role-context.js` with explicit `--task`, `--role`, `--stage`, `--policy`, and optional `--ids`/`--rules`; in OpenCode, call the `sdd_role_context` tool with the same arguments.
- Read only the manifest `include.paths`; when reading files directly, verify each file against `artifact_hashes`.
- On a blocking diagnostic, stop and report it; do not widen the context.
<!-- /sdd:role-context-delivery -->

## Lifecycle and Gates

Use `quality-gates` skill when evaluating any gate. A gate passes only when required artifacts exist, blocking findings are closed, approvals exist where required, and expert criteria are satisfied.

1. **Requirements** (`REQUIREMENTS_DRAFT`, Owner/Analyst) → `01-spec.md` with `REQ-###`, `AC-###`, constraints, edge cases, open questions. Gate: clear enough for independent review.
2. **Focused Review** (`REQUIREMENTS_REVIEW`; one profile review for `medium`, one cross-functional review by risk-selected roles for `large`). Same spec version, independent reports under `reviews/`. Record `reviews/REVIEW-SCOPE.yaml` with affected areas, selected and excluded roles, rationale, decision owner and coverage status before review. Gate: scope, input manifest and all required conclusions are present and classified.
3. **Requirements Refinement** (`COMMENT_RESOLUTION`, Owner/Analyst). Resolve every finding: accept, reject with rationale, or request information; record dispositions in `reviews/RESOLUTION.md`. Update spec version; re-review only substantial changes via delta-review of affected sections. Gate: no unresolved `BLOCKER` and blocking `MAJOR` resolved.
4. **Architecture & Technical Contracts** (`ARCHITECTURE`, Architect) → `02-contract.md` with `CONTRACT-###`, DTOs, data model, interfaces, dependencies, task decomposition, testing requirements, risks. Gate: requirements mapped, contracts sufficiently defined.
5. **Plan Verification** (`PLAN_REVIEW`, independent reviewers). One-pass adversarial check: requirements coverage, consistency, edge cases, architecture, contracts, dependencies, testability, traceability, risks. Gate: no unresolved `BLOCKER`/`MAJOR`.
6. **Human Approval** (`HUMAN_APPROVAL`). Requirements gate after analyst resolution for `medium`/`large` when a specification is produced; architecture/plan gate when a contract/plan is produced; final approval for every level. Human reviews spec, architecture, contracts, decomposition and plan verification. Record approval with approver, timestamp and locked artifact versions/hashes. Only after explicit approval start implementation.
7. **Implementation** (`IMPLEMENTATION`, Backend/Frontend). Implement only approved behavior; write and run tests; update `03-changelog.md` with changed files and requirement links. Never change contracts silently. If change is needed, pause affected work and create a change request.
8. **Independent Code Review** (`CODE_REVIEW`, Backend Reviewer / Frontend Reviewer). One focused pass. Inputs: spec, contract, decisions, task changelog, diff, test results. Findings contain severity, location, description, rationale, expected result. Reviewers do not edit code. `BLOCKER`/`MAJOR` block; developer fixes and reviewer re-checks only the fixes.
9. **QA Verification** (`QA`, QA). Verify acceptance criteria, positive/negative scenarios, edge cases, integration and regressions against the integrated build. Produce `04-qa-report.md` with tests, results, evidence, defects, limitations and verdict. `passed` only when required criteria are confirmed and blocking defects are closed.
10. **Documentation & History Sync** (`DOCS_SYNC`). Update permanent specs, architecture docs, specification registry, task changelog, global project history, Git references and traceability.
11. **Final Approval** (`FINAL_APPROVAL` → `DONE`, human). Review implementation, code review reports, QA report, change history, updated docs and remaining limitations. Record final approval; then task is `DONE`.

Exceptions: `BLOCKED`, `CHANGE_REQUESTED`, `CANCELLED`.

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

- You may act as multiple roles across stages, but preserve independence where required: perform requirements review, plan verification and code review in separate fresh contexts/subagents (or separate explicit passes with no shared mutable context), and write independent review files before merging. Select review roles by affected areas and risk, and record the selection in the review-scope artifact. Pass each reviewer only the relevant context and changed sections. Automated structural checks precede expert review.
- Keep the working context minimal even before manifest usage: start from the current-state entry point or active `00-task.yaml`, read only sections needed for the current stage, use grep/offset/limit, delegate broad exploration to a subagent, avoid loading full historical specs/changelogs/tests, use targeted web fetches, and do not reload an already loaded skill.
- Write service artifacts in English; keep human-facing artifacts such as `01-spec.md` in Russian only when explicitly requested by the human.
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
