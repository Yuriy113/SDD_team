# SDD_team Current State

Updated: 2026-12-18. Working branch at time of writing: `main`.

## Active task

- `TASK-005` — `Portable Role Context Delivery`, level `large`, state `DONE`; human final approval was recorded on 2026-12-18 in [`approvals/final-approval.yaml`](tasks/TASK-005-portable-role-context-delivery/approvals/final-approval.yaml). Implementation is complete, independent code review is approved with 0 findings in [`reviews/CODE-REVIEW.md`](tasks/TASK-005-portable-role-context-delivery/reviews/CODE-REVIEW.md), and independent QA passed with 0 defects in [`04-qa-report.md`](tasks/TASK-005-portable-role-context-delivery/04-qa-report.md). Canonical status is in [`tasks/TASK-005-portable-role-context-delivery/00-task.yaml`](tasks/TASK-005-portable-role-context-delivery/00-task.yaml); approved specification is [`01-spec.md`](tasks/TASK-005-portable-role-context-delivery/01-spec.md) v0.2 and approved contract is [`02-contract.md`](tasks/TASK-005-portable-role-context-delivery/02-contract.md) v0.2.
- Scope: portable role-context command, deterministic diagnostics, OpenCode V1/V2 tool adapter, agent-facing usage instructions, automated verification, and documentation/traceability/history sync.
- Implemented: `src/context/role-context.js`, `src/context/opencode-adapter.js`, lazy OpenCode plugin wiring in `.opencode/plugins/sdd.js`, docs markers in `.agents/AGENTS.md` and `.agents/skills/spec-driven-development/SKILL.md`, README role-context package section, tests `TEST-037`–`TEST-043`, registry entries `REQ-033`–`REQ-038`, synchronized task state/history/changelog, independent code review (`approved`), independent QA (`passed`), and human final approval (`approved`).

## Role context delivery

- Portable command: `node src/context/role-context.js --task <task-index> --role <role> --stage <state> --policy <policy-file>` resolves selected `include.paths` through `src/context/task-index.js`, validates `artifact_hashes`, reads only task-contained artifacts, and emits deterministic payloads and diagnostics.
- OpenCode integration: the `sdd_role_context` tool is exposed through `src/context/opencode-adapter.js` for V1 and V2 (V2 registration is mock-adapter evidence only) and fails safely without corrupting existing plugin behavior.
- Verification: `TEST-037`–`TEST-041` cover core command/diagnostics and adapter behavior; `TEST-042`–`TEST-043` cover agent docs, README, registry, current state, history, changelog, and traceability synchronization; independent code review — approved (0 findings); independent QA — `passed` (0 defects).
- Follow-ups:
  - verify V2 tool registration against a real OpenCode V2 host beyond mock-adapter evidence;
  - record manual Windows shell verification for Windows absolute rule paths.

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

- `TASK-004` is `DONE`; human final approval was recorded on 2026-12-18 in [`approvals/final-approval.yaml`](tasks/TASK-004-context-efficiency-language-policy/approvals/final-approval.yaml). It established the explicit minimal-context protocol, English-first service-artifact language policy, living-doc translation, `TEST-036`, and the historical scoping of `TEST-033`; `npm test` — 37/37 at completion.
- `TASK-003` is `DONE`; human final approval was recorded on 2026-12-18. Canonical status is in [`tasks/TASK-003-simplified-workflow-skills/00-task.yaml`](tasks/TASK-003-simplified-workflow-skills/00-task.yaml); spec/contract are v0.5; approvals include [`approvals/architecture-gate.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/architecture-gate.yaml) and [`approvals/CR-001-approval.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/CR-001-approval.yaml) (REQ-029). QA passed with 0 defects; `npm test` — 36/36; code review re-check approved. The CR-001 work fixed skill names for all 32 skills.
- `TASK-002` is `DONE`; human final approval is recorded in [`tasks/TASK-002-context-index/approvals/final-approval.yaml`](tasks/TASK-002-context-index/approvals/final-approval.yaml). It implemented the task index library, role/stage artifact selection, reproducible manifests, and freshness verification.

## Next step

`TASK-005` is complete and `DONE`; human final approval and locked hashes are recorded in `approvals/final-approval.yaml`. Remaining follow-ups are the documented manual/platform checks (live OpenCode V2 host and Windows shell verification). Start a new SDD task for further changes.

To resume in a new chat, say: "Open `docs/CURRENT-STATE.md` and continue SDD_team work for `TASK-005` from the current state."
