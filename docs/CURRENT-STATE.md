# SDD_team Current State

Updated: 2026-12-18. Working branch at time of writing: `main`.

## Active task

- `TASK-004` — `Context Efficiency and Language Policy`, level `small`, state `DONE`; human final approval recorded 2026-12-18 in [`approvals/final-approval.yaml`](tasks/TASK-004-context-efficiency-language-policy/approvals/final-approval.yaml). Canonical status is in [`tasks/TASK-004-context-efficiency-language-policy/00-task.yaml`](tasks/TASK-004-context-efficiency-language-policy/00-task.yaml); specification is [`01-spec.md`](tasks/TASK-004-context-efficiency-language-policy/01-spec.md) v1.0; changelog is [`03-changelog.md`](tasks/TASK-004-context-efficiency-language-policy/03-changelog.md).
- Scope: explicit minimal-context protocol for new sessions, English-first service-artifact language policy (Russian only for human-facing artifacts on explicit request), translation of living service docs, and historical scoping of `TEST-033`.
- Implemented: `sdd:context-efficiency` and `sdd:language-policy` markers in `.agents/AGENTS.md`, matching rules in `SKILL.md`, `README.md`, `CURRENT-STATE.md`; `TEST-036` policy guard; `TEST-033` scoped to `c767cfb..e374cc7`; living service docs translated to English; `npm test` — 37/37.

## Context-efficiency protocol for new sessions

- Start from this file (`docs/CURRENT-STATE.md`) or the active `00-task.yaml`, not from historical specs, contracts, reviews, or changelogs.
- Read only the files and sections needed for the current stage; use `grep`, `offset`, and `limit` for large documents.
- Delegate broad exploration to an explore subagent and consume its concise summary instead of loading raw files.
- Do not load full historical artifacts unless the current stage requires them; use targeted web fetches only when needed.
- Do not reload a skill that is already loaded in the session.
- After changing `.agents/AGENTS.md` or the plugin bootstrap, restart OpenCode (or run `opencode service restart` for V2) so new sessions receive the updated injected instructions; the plugin caches bootstrap content per process.

## Language policy

- Service and agent-facing artifacts are written in English: skills, bootstrap, code, comments, tests, `README.md`, registry, current state, project history, task metadata, changelogs, and review/QA/approval records.
- Human-facing artifacts such as the specification (`01-spec.md`) are written in Russian only on explicit human request; otherwise use English.
- Existing living service documentation is translated to English; historical approved artifacts with locked hashes remain unchanged unless a change request explicitly updates approvals.

## Where previous tasks stopped

- `TASK-003` is `DONE`; human final approval was recorded on 2026-12-18. Canonical status is in [`tasks/TASK-003-simplified-workflow-skills/00-task.yaml`](tasks/TASK-003-simplified-workflow-skills/00-task.yaml); spec/contract are v0.5; approvals include [`approvals/architecture-gate.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/architecture-gate.yaml) and [`approvals/CR-001-approval.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/CR-001-approval.yaml) (REQ-029). QA passed with 0 defects; `npm test` — 36/36; code review re-check approved. The CR-001 work fixed skill names for all 32 skills.
- `TASK-002` is `DONE`; human final approval is recorded in [`tasks/TASK-002-context-index/approvals/final-approval.yaml`](tasks/TASK-002-context-index/approvals/final-approval.yaml). It implemented the task index library, role/stage artifact selection, reproducible manifests, and freshness verification.
- The plugin still handles skills and bootstrap only; the context library is not yet wired into live role-package delivery.

## Next step

Open steps for `TASK-004` are complete. The next task is wiring the context library into live role-package delivery in OpenCode (V1 and V2), with boundaries and IDs to be agreed before implementation.

To resume in a new chat, say: "Open `docs/CURRENT-STATE.md` and continue SDD_team planning for the next step."
