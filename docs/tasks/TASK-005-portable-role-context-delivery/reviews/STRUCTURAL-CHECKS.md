# Structural Checks — TASK-005

- Check set / version: SDD structural checks v1 (YAML validity, task index schema, REQ/AC continuity and uniqueness, traceability match, spec/task-index parity, artifact path existence, SHA-256 recording)
- Scope: `docs/tasks/TASK-005-portable-role-context-delivery/01-spec.md` v0.2 and `00-task.yaml`
- Command: `node -e` inline check importing `src/context/artifact-resolver.js` and `src/context/task-index.js`, validating `validateTaskIndex(index, { baseDirectory, checkPaths: true })`, regex-continuity of `REQ-033`–`REQ-038` and `AC-061`–`AC-073`, and traceability equality
- Exit code: `0`
- Spec SHA-256 (v0.1): `bb37bd982b0de943a7f0f56b50e744dcb8133f7243f2440dcc153a43ded9a0db`
- Spec SHA-256 (v0.2): `8145f3fac76f22abe5c7d898fa756796937e1526af564bee8fa15cb64484e626`
- Task index SHA-256 (v0.2): `b4cfe8ff652eb2cd453dc29e28c53be09fa045820bc24400e01ff473f161e239`
- Result: valid; 6 requirements, 13 acceptance criteria, no errors
- Saved evidence: `.agents/skills/spec-driven-development/SKILL.md` and `src/context/task-index.js` (check semantics); this file records the outcome
- Additional automated check: `npm test` — 37/37 passed after adding TASK-005 draft artifacts (no code changes)
