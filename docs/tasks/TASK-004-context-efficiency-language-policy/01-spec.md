# Specification: Context Efficiency and Language Policy

**Status:** implemented v1.0; human final approval pending  
**Task:** TASK-004  
**Level:** small  
**Framework baseline:** `027597b`  
**Autonomy:** Supervised

## Goal

Make the minimal-context working protocol explicit in the bootstrap and resume entry point for every new session, fix the language policy (English service artifacts, Russian only for human-facing artifacts on explicit request), translate existing living service documentation, and isolate the historical TASK-003 file-list test from later changes.

## Scope

### In scope

- Context-efficiency and language-policy instructions in `.agents/AGENTS.md`, `docs/CURRENT-STATE.md`, `.agents/skills/spec-driven-development/SKILL.md`, and `README.md`.
- Translation of living service documents: `docs/CURRENT-STATE.md`, `docs/README.md`, `docs/specification-registry.yaml`, `docs/project-history/CHANGELOG.md`.
- Automated policy guard and task traceability (`TEST-036`, registry, task changelog).
- Historical scoping of `TEST-033` file-list comparison to `c767cfb..e374cc7` so later tasks do not break `npm test`.
- Task artifacts under `docs/tasks/TASK-004-context-efficiency-language-policy/`.

### Out of scope

- Context library behavior (`src/context/*`).
- Runtime delivery of role packages in OpenCode V1/V2 (separate task).
- Translation of historical approved task artifacts with locked hashes; those remain historical records unless a change request explicitly updates approvals.

## Requirements

### REQ-030: Explicit context-efficiency protocol for new sessions

Every new session must see an explicit minimal-context protocol in the injected bootstrap and resume entry point.

#### AC-058: Protocol is present and machine-checked

Given the bootstrap and resume files, when the automated policy test runs, then `.agents/AGENTS.md` contains marked blocks `sdd:context-efficiency` and `sdd:language-policy` with the required rule tokens, and `docs/CURRENT-STATE.md`, `.agents/skills/spec-driven-development/SKILL.md`, and `README.md` contain the corresponding minimal-context and language-policy instructions.

### REQ-031: English service artifacts and Russian human artifacts on request

Service and agent-facing artifacts must be in English. Human-facing artifacts such as `01-spec.md` may be Russian only on explicit human request. Existing living service documentation is translated to English.

#### AC-059: Living service docs are English and guarded

Given the approved service-file scope, when the automated policy test scans it, then no Cyrillic characters are present in the living service files, the living docs are translated, and the language policy is documented in the bootstrap and README.

### REQ-032: Historical file-list test isolation

The TASK-003 changed-file check must remain valid after later tasks change repository files.

#### AC-060: TEST-033 uses the TASK-003 historical range

Given `TEST-033` in `test/workflow-docs.test.js`, when `npm test` runs after TASK-004 changes, then the changed-file comparison uses the historical range `c767cfb..e374cc7` and the test remains green.

## Verification

- `npm test` (includes `TEST-033`, `TEST-036`).
- Policy guard scans the approved service-file scope for Cyrillic characters.
- Manual check that a restarted OpenCode session receives the updated bootstrap text.

## Edge cases

- A future task changes files outside the TASK-003 range; `TEST-033` must still pass because it checks the fixed historical range.
- A historical approved artifact contains Russian text; it is outside the living-service scan and is not modified.
- Bootstrap content is cached by the plugin process; a restart (or `opencode service restart`) is required for new sessions to receive the updated instructions.
