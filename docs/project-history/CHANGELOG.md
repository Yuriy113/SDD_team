# SDD_team Change History

## TASK-005 — Final approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** the human approved the TASK-005 result; the task moved to `DONE`, and final approval with locked hashes for the approved spec/contract, task changelog, QA report, and code review report was recorded in `approvals/final-approval.yaml`; `CURRENT-STATE.md`, task metadata, and history were synchronized.
- **Requirements:** REQ-033–REQ-038 (AC-061–AC-073).
- **Tests:** TEST-037–TEST-043.
- **Verification:** `npm test` — 47/47; independent code review — `approved` (0 findings); independent QA — `passed` (0 defects); final approval — `approved`.

## TASK-005 — Independent QA passed and docs sync

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** independent QA verified AC-061–AC-073 and returned `passed` with 0 defects in `04-qa-report.md`; synchronized task changelog, `00-task.yaml` QA artifact and `FINAL_APPROVAL` state, `CURRENT-STATE.md`, and global history; recorded limitations (V2 mock-only evidence, no live OpenCode host or Windows shell execution).
- **Requirements:** REQ-033–REQ-038 (AC-061–AC-073).
- **Tests:** TEST-037–TEST-043.
- **Verification:** `npm test` — 47/47; `04-qa-report.md` — `passed` (0 defects).

## TASK-005 — Independent code review approved

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** independent backend code review of the implementation found no findings (0 BLOCKER, 0 MAJOR, 0 MINOR) and returned `approved`; the report was recorded in `reviews/CODE-REVIEW.md`, the task changelog lists the review artifact, and the task moved to `QA`.
- **Requirements:** REQ-033–REQ-038 (AC-061–AC-073).
- **Tests:** TEST-037–TEST-043.
- **Verification:** `npm test` — 47/47; `reviews/CODE-REVIEW.md` — `approved` (0 findings).

## TASK-005 — Portable role context delivery implementation

- **Date:** 2026-12-18
- **Type:** `FEATURE`
- **Summary:** implemented the portable role-context CLI and core executor in `src/context/role-context.js`, the OpenCode V1/V2 adapter in `src/context/opencode-adapter.js` with lazy plugin wiring, agent-facing markers and README instructions, and tests `TEST-037`–`TEST-043`; synchronized registry entries `REQ-033`–`REQ-038`, `CURRENT-STATE.md`, task changelog, history, task baseline `cc003b0`, and task state `CODE_REVIEW`.
- **Requirements:** REQ-033–REQ-038 (AC-061–AC-073).
- **Decisions:** DEC-005–DEC-008.
- **Tests:** TEST-037–TEST-043 (`test/role-context.test.js`, `test/opencode-role-context.test.js`, `test/role-context-docs.test.js`).
- **Verification:** `npm test` — 47/47; `TEST-037`–`TEST-043`; independent code review pending.

## TASK-004 — Final approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** the human approved the TASK-004 result; the task moved to `DONE`, and final approval with locked spec/changelog hashes was recorded in `approvals/final-approval.yaml`.
- **Requirements:** REQ-030–REQ-032 (accepted), AC-058–AC-060.
- **Verification:** `npm test` — 37/37; `TEST-036` policy guard; `TEST-033` historical range.

## TASK-004 — Context-efficiency protocol, language policy, docs sync

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** made the minimal-context protocol explicit in the injected bootstrap and resume entry point, fixed the English-first service-artifact language policy, translated living service docs, isolated `TEST-033` to the TASK-003 historical range, and added `TEST-036`. Task is in `FINAL_APPROVAL`; human final approval is pending.
- **Requirements:** REQ-030, REQ-031, REQ-032, AC-058–AC-060.
- **Verification:** `npm test` — 37/37; `test/policy-docs.test.js` (`TEST-036`); `test/workflow-docs.test.js` (`TEST-033` historical range).

## TASK-004 — Implementation of context-efficiency and language policy

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** added `sdd:context-efficiency` and `sdd:language-policy` markers to `.agents/AGENTS.md`, synchronized skill/README/CURRENT-STATE instructions, translated `docs/CURRENT-STATE.md`, `docs/README.md`, `docs/specification-registry.yaml`, and `docs/project-history/CHANGELOG.md` to English, registered REQ-030–REQ-032, fixed the TASK-003 file-list test baseline, and added `TEST-036`.
- **Requirements:** REQ-030–REQ-032.
- **Verification:** `npm test` — 37/37; service-file Cyrillic guard passed.

## TASK-003 — Final approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** the human approved the TASK-003 result (including CR-001: skill-name fixes for all 32 skills and automated test `TEST-035`); the task moved to `DONE`, and the approval with locked hashes was recorded in `approvals/final-approval.yaml`.
- **Requirements:** REQ-023–REQ-029, AC-046–AC-057 (accepted).
- **Verification:** `npm test` — 36/36; QA `passed` (0 defects); code review re-check (CR-001) `approved`.

## TASK-003 — CR-001 code review approved, QA addendum passed, docs sync

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** CR-001 code review completed with findings fixed and re-check `approved`; the QA addendum in `04-qa-report.md` confirmed AC-056/AC-057 and `TEST-035` (`passed`, 0 defects, `npm test` 36/36); `CURRENT-STATE.md`, changelog, and traceability were synchronized. The task is in `FINAL_APPROVAL`, awaiting human final approval.
- **Requirements:** REQ-029, AC-056, AC-057.
- **Verification:** `npm test` — 36/36; `reviews/CR-001-CODE-REVIEW-RECHECK.md`; `04-qa-report.md` (CR-001 QA Addendum).

## TASK-003 — CR-001 skill naming and automated validation

- **Date:** 2026-12-18
- **Type:** `BUGFIX`
- **Summary:** per CR-001 (human request during final approval), frontmatter `name` of all 32 skills was aligned with the directory id (lowercase-hyphen), the README rule and example were updated, `test/helpers/skill-frontmatter.js` and `test/skill-frontmatter.test.js` (`TEST-035` with negative cases) were added, `TEST-033`/`TEST-034` were extended to REQ-029/AC-056/AC-057, and the registry and traceability were updated.
- **Requirements:** REQ-029, AC-056, AC-057, NFR-011.
- **Decisions:** DEC-009.
- **Verification:** `npm test` — 36/36; CR-001 delta-review approved; code review re-check and QA addendum pending.

## TASK-003 — Independent QA passed and docs sync

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** independent code review re-check confirmed the fixes (`approved`); independent QA confirmed AC-046–AC-055 (`passed`, 0 defects, `npm test` 33/33); documentation, registry, history, and changelog were synchronized. The task is in `FINAL_APPROVAL`, awaiting human final approval.
- **Requirements:** REQ-023–REQ-028, NFR-009–NFR-011.
- **Verification:** `04-qa-report.md`; `reviews/CODE-REVIEW-RECHECK.md`; `npm test` — 33/33.

## TASK-003 — Code review fixes

- **Date:** 2026-12-18
- **Type:** `REFACTOR`
- **Summary:** per independent code review findings, checks were strengthened: `checkRolePackage` verifies ID/path mapping, file SHA-256, and `current` status; negative checks for paths and tampered manifests were added; TEST-033 compares the exact set of changelog files without depending on verification artifacts; synthetic approval validation, `SKILL.md`, and `CURRENT-STATE.md` were updated. Finding F-08 (draft status in locked spec/contract) was rejected with rationale to preserve approval hashes.
- **Requirements:** REQ-023–REQ-028, NFR-010.
- **Verification:** `npm test` — 33/33; code review re-check pending.

## TASK-003 — Implementation PLAN-006–PLAN-009

- **Date:** 2026-12-18
- **Type:** `FEATURE`
- **Summary:** updated workflow skills (`sdd:review-cycle`, `sdd:task-states`, `sdd:lifecycle`, `sdd:extensibility`, role-package procedure), artifact templates, and related skills; created the synthetic fixture `examples/simplified-workflow/` with policy, rules, sample approvals, and pinned manifests; added helpers and tests `TEST-025`–`TEST-034`.
- **Requirements:** REQ-023–REQ-028, NFR-009–NFR-011.
- **Decisions:** DEC-005–DEC-008.
- **Verification:** `npm test` — 33/33 (21 existing TASK-002 tests + 12 new workflow/fixture/extensibility checks); independent code review found issues, fixes were applied and verified.

## TASK-003 — Plan verification and contract v0.3

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** performed lightweight plan verification (`CHANGES_REQUIRED`); findings F-01–F-09 and residual gaps were resolved in `02-contract.md` v0.3 and `01-spec.md` v0.3 (AC-055 compatibility with `validateTaskIndex`, fixture artifact IDs `CONTRACT-FX-001`/`TEST-FX-001`, TEST-032 extensibility, `baseDirectory`, time/locale determinism, helper code priority, lifecycle markers, selectors). Target re-check: `READY_FOR_HUMAN_APPROVAL`.
- **Requirements:** REQ-023–REQ-028 (draft v0.3), NFR-009–NFR-011.
- **Verification:** human approval not yet obtained; implementation not started.

## TASK-003 — Architecture contract and implementation plan

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** created `02-contract.md` v0.1: contracts for normative review/state blocks, role-package procedure on existing APIs, fixture structure `examples/simplified-workflow/`, helper contracts, `TEST-025`–`TEST-034` matrix, plan PLAN-006–PLAN-010, and decisions DEC-005–DEC-008.
- **Requirements:** REQ-023–REQ-028 (draft v0.2), NFR-009–NFR-011.
- **Verification:** lightweight plan verification planned; human approval absent.

## TASK-003 — Review resolution and requirements v0.2

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** performed one focused profile review (system-analyst, architect, qa); findings were resolved in `reviews/RESOLUTION.md`; requirements were updated to v0.2: level matrix and one-review rule, substantial-change threshold and delta-review, role package via existing `TASK-002` APIs/statuses, canonical states, fixture structure and negative checks, extensibility, TEST-ID traceability.
- **Requirements:** REQ-023–REQ-028 (draft v0.2).
- **Verification:** repeated full review not launched; lightweight plan verification and human approval required.

## TASK-003 — Draft simplified workflow requirements

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** created draft TASK-003 requirements: simplified review and approval cycle, context-minimal artifact delivery in the workflow, unified state names, end-to-end fixture and automated check, role and skill extensibility, documentation synchronization.
- **Requirements:** REQ-023–REQ-028 (draft v0.1).
- **Verification:** task created in `REQUIREMENTS_DRAFT`; human approval absent.

## TASK-002 — Handoff after completion

- **Date:** 2026-12-18
- **Type:** `DOCS`
- **Summary:** added entry point `docs/CURRENT-STATE.md` with TASK-002 status and a suggested next step for resuming work without chat history.
- **Verification:** next step is explicitly marked as a suggestion, not an approved task.

## TASK-002 — Final approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** the human approved the TASK-002 result; the task moved to `DONE`.
- **Requirements:** REQ-017–REQ-022 (accepted).
- **Verification:** final approval and hashes recorded in `approvals/final-approval.yaml`; QA for AC-040–AC-045 passed, `npm test` — 21/21.

## TASK-002 — Draft task index and context manifests

- **Date:** 2026-12-17
- **Type:** `FEATURE`
- **Summary:** created draft requirements and technical contract for the machine-readable task index, traceability, and role-specific context manifests.
- **Requirements:** REQ-017–REQ-022 (draft v0.1).
- **Verification:** contract contains components, interfaces, failure modes, implementation plan, and testing requirements; human approval absent.

## TASK-002 — Refinement of context selection contract

- **Date:** 2026-12-17
- **Type:** `CHORE`
- **Summary:** focused review findings were resolved in draft v0.2 through versioned role/stage policy, explicit semantics of file/index artifacts, extended traceability, and deterministic manifests.
- **Requirements:** REQ-017–REQ-022 (draft v0.2).
- **Verification:** System Analyst, Architect, and QA completed one focused review; all findings received dispositions in `reviews/RESOLUTION.md`; human approval absent.

## TASK-002 — Requirements gate approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** the requirements gate for TASK-002 was approved by the human; the task moved from `REQUIREMENTS` to `ARCHITECTURE`.
- **Requirements:** REQ-017–REQ-022 (draft v0.2).
- **Verification:** approval recorded in `approvals/requirements-gate.yaml`; implementation not authorized until architecture, plan verification, and the next human approval complete.

## TASK-002 — Lightweight architecture plan verification

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** performed one simplified technical check of the architecture contract and implementation plan without a repeated requirements review.
- **Requirements:** REQ-017–REQ-022 (draft v0.2).
- **Verification:** all REQ/AC mapped to components, plan, and tests; YAML, IDs, and registry paths valid; no blocking findings. Human architecture approval required before implementation.

## TASK-002 — Architecture gate approval

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** TASK-002 architecture and implementation plan approved by the human; the task moved to `IMPLEMENTATION`.
- **Requirements:** REQ-017–REQ-022 (draft v0.2).
- **Verification:** approval recorded in `approvals/architecture-gate.yaml`; implementation limited to PLAN-001–PLAN-005.

## TASK-002 — PLAN-001 task index validator

- **Date:** 2026-12-18
- **Type:** `FEATURE`
- **Summary:** implemented a dependency-free validator for canonical `00-task.yaml` and basic negative checks.
- **Requirements:** REQ-017.
- **Verification:** `npm test` — 5 tests passed; required fields, schema version, duplicate IDs, path traversal, missing paths, and traceability references verified.

## TASK-002 — PLAN-002 artifact resolver

- **Date:** 2026-12-18
- **Type:** `FEATURE`
- **Summary:** implemented YAML task index reading and targeted artifact lookup by ID and traceability; adjusted paths in the TASK-002 index.
- **Requirements:** REQ-017, REQ-019, REQ-020.
- **Verification:** `npm test` — 11 tests passed; real TASK-002 index loads and resolves REQ-017.

## TASK-002 — Context selection and manifests

- **Date:** 2026-12-18
- **Type:** `FEATURE`
- **Summary:** implemented PLAN-003–PLAN-005: role/stage policy, artifact selection, and reproducible context manifest with freshness verification.
- **Requirements:** REQ-018, REQ-021, REQ-022.
- **Verification:** `npm test` — 21 tests passed; real TASK-002 architect manifest for REQ-017 includes only `01-spec.md` and has `current` status; approval gate hashes verified against files. Three findings from one independent CODE-QA fixed and covered with regression tests.

## TASK-002 — QA and docs sync

- **Date:** 2026-12-18
- **Type:** `CHORE`
- **Summary:** targeted CODE-QA recheck and QA for AC-040–AC-045 completed; index and registry synchronized; task handed off for final human approval.
- **Requirements:** REQ-017–REQ-022.
- **Verification:** `npm test` — 21/21; `04-qa-report.md` — pass within the approved library scope; OpenCode adapter and CLI out of TASK-002 scope.

## TASK-001 — Review depth refinement

- **Date:** 2026-12-17
- **Type:** `CHORE`
- **Summary:** lifecycle and TASK-001 moved from five fixed reviewers to risk-based area coverage with delta-review for local changes and preliminary automated checks.
- **Requirements:** REQ-001–REQ-015 (draft v0.9).
- **Verification:** document consistency and identifier uniqueness checks run before the next Cross-Functional Review.

## TASK-001 — Formalization of risk-based review

- **Date:** 2026-12-17
- **Type:** `CHORE`
- **Summary:** independent review findings for draft v0.9 were resolved in draft v1.0 through mandatory scope and input manifest, a risk-area matrix, and automated check evidence.
- **Requirements:** REQ-001–REQ-015 (draft v1.0).
- **Verification:** four independent reports reviewed draft v0.9 at SHA-256 `cb58cca7c2db07720669761517a2f86c157887a298193800138edce1708413c3`; all requested changes; draft v1.0 review required after refinement.

## TASK-001 — Binding review policy to the gate

- **Date:** 2026-12-17
- **Type:** `CHORE`
- **Summary:** draft v1.0 review findings were resolved in draft v1.1 via REQ-016/AC-039, review-scope hash, and reproducible command/version evidence.
- **Requirements:** REQ-001–REQ-016 (draft v1.1).
- **Verification:** three independent reports and Framework Manager review checked draft v1.0; two MAJOR and several MINOR closed in refinement; draft v1.1 review required.

## TASK-001 — Requirements Gate v1.1

- **Date:** 2026-12-17
- **Type:** `CHORE`
- **Summary:** final risk-based review confirmed reproducibility of review policy; TASK-001 requirements accepted for transition to architecture design.
- **Requirements:** REQ-001–REQ-016 (draft v1.1).
- **Verification:** System Analyst, Framework Manager, Framework Reviewer, and QA completed review; targeted QA confirmed scope hash match, YAML parsing, and AC-039; Requirements Gate `PASS`.

## TASK-001 — Bootstrap & Skill Compatibility

- **Date:** 2026-12-17
- **Type:** `FEATURE`
- **Summary:** started requirements formalization for SDD_team's own SDD development and built-in skill compatibility; prepared the specification draft.
- **Requirements:** REQ-001–REQ-015 (draft v0.8; AC-001–AC-038).
- **Changes:** created TASK-001 artifacts, `docs/README.md`, `docs/specifications/product-vision.md`, `docs/specification-registry.yaml`, five independent reports, and the findings resolution table `reviews/RESOLUTION.md` under `docs/tasks/TASK-001-bootstrap-skill-compatibility/reviews/`.
- **Decisions:** scope, organizational decisions, temporary SDD_team role set, and independent Cross-Functional Review roles are recorded in draft TASK-001; `sdd-framework-overview.md` is used as the source concept and remains unchanged; agreed to apply SDD to all work in an activated project without creating a task for a pure informational request, and to pass minimal role context to child agents without other reviewers' results; on instruction conflict, mandatory SDD guarantees take precedence and an unresolved conflict goes to the Product Owner; V1 verification is pinned to OpenCode `1.19.6`; real verification of other platforms runs only under a separate issue; interactive questions with text fallback, blocking only dependent work on skill ID conflict, and no legacy aliases were agreed; human approval before implementation was not provided.
- **Git:** baseline `827a02c`; no task commits.
- **Verification:** five independent reviewers checked the same draft v0.2 (`9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`); all requested changes (1 BLOCKER, 22 MAJOR, 11 MINOR, 4 SUGGESTION). The task returned to requirements refinement; draft v0.8 resolved all findings (BLOCKER AR-002 closed by splitting AC-011/AC-012); a new independent review of draft v0.8 was required (`f1ced07b41fbd5dd309cbd95c741a733f8391f01a2dcaf3670496e9a4f926edd`).
- **Task documents:** `docs/tasks/TASK-001-bootstrap-skill-compatibility/`.
