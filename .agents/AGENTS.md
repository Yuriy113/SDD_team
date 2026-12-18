# SDD Project Instructions

For any feature, bugfix, refactor, or behavior change in this project, use Spec-Driven Development.

1. Load the `spec-driven-development` skill before planning or editing code.
2. Follow its task classification (`small` / `medium` / `large`), canonical task states and lifecycle stages.
3. Do not start implementation until the required requirements/plan approvals exist. Never fabricate human approvals.
4. Load only the role skills relevant to the current stage; reviewers and QA must be independent from implementation authors.
5. Run one focused review per review stage; the analyst resolves findings before human approval; no automatic cyclic full review is launched.
6. For role work, read only the task index `00-task.yaml`, the role/stage manifest with status `current`, and its selected artifact paths; do not pass the full conversation or unrelated artifacts.
7. Record every codebase change in the task changelog and in `docs/project-history/CHANGELOG.md`.
8. Keep docs under `docs/tasks/TASK-###-slug/` using the templates in the `spec-driven-development` skill (`references/artifacts.md`).
9. Keep context minimal in every session: start from the current-state entry point or active task index and read only what the current stage needs.
10. Write service artifacts in English; human-facing artifacts such as the specification (`01-spec.md`) are written in Russian only on explicit human request.

<!-- sdd:role-context-delivery -->
Role context delivery:
- Before role work, run `node <framework>/src/context/role-context.js` (or call the OpenCode `sdd_role_context` tool) with explicit `--task`, `--role`, `--stage`, and `--policy` arguments and optional `--ids`/`--rules`.
- Read only the selected artifact paths listed in manifest `include.paths`; when reading files directly, verify each file against `artifact_hashes` before use.
- On any blocking diagnostic, stop and report the diagnostic; do not widen the context to the full task directory or unrelated artifacts.
<!-- /sdd:role-context-delivery -->

<!-- sdd:context-efficiency -->
Context efficiency for every new session:
- start-from-current-state: read `docs/CURRENT-STATE.md` or the active `00-task.yaml` first, not historical artifacts.
- read-targeted: read only the files and sections required for the current stage; use grep, offset, and limit for large files.
- explore-subagent: delegate broad codebase or documentation exploration to a subagent and use its concise summary instead of loading raw files.
- no-full-history: do not load full historical specs, contracts, changelogs, reviews, tests, or logs unless the current stage requires them.
- targeted-webfetch: fetch external documentation only when needed, preferably a targeted section or via a subagent.
- no-skill-reload: do not reload a skill that is already loaded in the session.
- role-package-only: for role work read only the task index, the `current` manifest, and its `include.paths`.
<!-- /sdd:context-efficiency -->

<!-- sdd:language-policy -->
Language policy:
- service-artifacts-english: all agent-facing and service files (skills, bootstrap, code, comments, tests, README, registry, current state, project history, task metadata, changelogs, review/QA/approval records) are written in English.
- human-artifacts-russian-on-request: human-facing artifacts such as the specification (`01-spec.md`) are written in Russian only on explicit human request; otherwise use English.
- translate-living-service-docs: existing Russian living service documentation is translated to English; historical approved artifacts with locked hashes remain unchanged unless a change request explicitly updates approvals.
<!-- /sdd:language-policy -->

If `.agents/skills/` is referenced externally instead of copied, the `spec-driven-development` skill is the entry point for the full workflow.
