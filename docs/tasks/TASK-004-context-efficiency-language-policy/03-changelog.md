# Task Changelog: TASK-004

## Summary

Made the minimal-context protocol explicit for new sessions, fixed the English-first service-artifact language policy, translated living service documentation, isolated the historical TASK-003 file-list test, and added the policy guard `TEST-036`.

## Linked requirements

REQ-030, REQ-031, REQ-032 (AC-058, AC-059, AC-060).

## Changed files

| File | Change |
|---|---|
| `.agents/AGENTS.md` | Added `sdd:context-efficiency` and `sdd:language-policy` blocks with rule tokens for new sessions. |
| `.agents/skills/spec-driven-development/SKILL.md` | Added minimal-context and service-language rules to the working model. |
| `README.md` | Documented the context-efficiency protocol, language policy, and restart requirement for updated bootstrap. |
| `docs/CURRENT-STATE.md` | Translated to English, added the resume protocol, and recorded TASK-004 status. |
| `docs/README.md` | Translated the internal documentation entry point to English. |
| `docs/specification-registry.yaml` | Translated requirement titles to English and registered REQ-030–REQ-032. |
| `docs/project-history/CHANGELOG.md` | Translated project history to English and added TASK-004 entries. |
| `docs/tasks/TASK-004-context-efficiency-language-policy/00-task.yaml` | Created TASK-004 metadata and traceability. |
| `docs/tasks/TASK-004-context-efficiency-language-policy/01-spec.md` | Created mini requirements and acceptance criteria for TASK-004. |
| `docs/tasks/TASK-004-context-efficiency-language-policy/03-changelog.md` | Created this task changelog. |
| `test/workflow-docs.test.js` | Scoped `TEST-033` changed-file comparison to `c767cfb..e374cc7` and translated remaining Russian assertions. |
| `test/policy-docs.test.js` | Added `TEST-036` enforcing the protocol markers, living service docs language, registry entries, and English service-file scope. |
| `docs/tasks/TASK-004-context-efficiency-language-policy/approvals/final-approval.yaml` | Recorded human final approval with locked spec and changelog hashes. |

## Decisions

- Treat `01-spec.md` and other explicitly requested human-facing specifications as the allowed Russian artifacts; all other agent/service artifacts stay in English.
- Keep historical approved task artifacts with locked hashes unchanged to preserve approval integrity.
- Use the historical commit range `c767cfb..e374cc7` for the TASK-003 changed-file test instead of comparing against future working-tree changes.

## Verification

- `npm test` — 37/37 (after implementation).
- Service-file Cyrillic guard is exercised by `TEST-036`.

## Final approval

Human final approval received 2026-12-18; task moved to `DONE`. Approval record and locked hashes are stored in `approvals/final-approval.yaml`.
