# Delta Review — Architect (CR-001)

- Reviewer role: architect
- Reviewed versions: 01-spec.md v0.4, 02-contract.md v0.4
- Verdict: `approved`

## Feasibility and Compatibility Summary

- OpenCode naming rule is satisfied by REQ-029 / CONTRACT-006: `name` equals folder id and matches `^[a-z0-9]+(?:-[a-z0-9]+)*$`. All 32 existing frontmatter names (Title Case) map unambiguously to their folder ids.
- OpenCode V1: the plugin `config` hook registers `.agents/skills` as `config.skills.paths`; the host discovers each `SKILL.md` and validates frontmatter `name` against the naming/folder rule. Normalizing `name` removes the host-level rejection described in CR-001.
- OpenCode V2: plugin `setup` enumerates `.agents/skills/<dir>/SKILL.md` and calls `ctx.skill.transform` with `{ id: entry.name, name: frontmatter.name || entry.name }`. After the fix `name === id`; no plugin change is needed, consistent with NFR-011 and DEC-009. A mismatched/Title Case `name` could be rejected by host validation and skipped by the plugin's per-skill catch, so fixing the metadata is the correct root fix.
- README customization example (`name: UI/UX Design`) and missing naming rule are correctly identified; CONTRACT-006/PLAN-011 update both to `ui-ux-design` / lowercase-hyphen rule.
- The contract and test plan are sufficient for approval; findings below are non-blocking refinements for implementation/QA.

## Findings

| Severity | Location | Problem | Rationale | Expected | Status |
|---|---|---|---|---|---|
| MINOR | 02-contract.md CONTRACT-006 / TEST-035 | Only one negative case (Title Case name) is specified; it conflates regex violation with directory mismatch, so neither failure mode is isolated. | A regression could keep the title-case check but miss name/regex validation paths (e.g., `quality-gate` in `quality-gates/`, or `quality_gates/` with matching name). | Add negative cases isolating: (a) valid regex but `name !== <skill-id>`; (b) invalid `<skill-id>`/`name` characters (uppercase, underscore, leading/trailing/double hyphen). Each asserts path, field and actual value. | open |
| MINOR | 02-contract.md PLAN-011 | PLAN-011 does not explicitly list synchronization of `docs/specification-registry.yaml`, `03-changelog.md`, `docs/project-history/CHANGELOG.md` and `docs/CURRENT-STATE.md` after skill renames. | AC-057 requires TEST-035 in registry and traceability; AC-054 and the workflow require task/global history and current-state updates for every change. "Расширить проверку матрицы/трассировки" is implicit and could leave artifacts stale. | State these documentation/history updates explicitly in PLAN-011 or its verification criteria, alongside the frontmatter changes, README update and TEST-035. | open |
| SUGGESTION | 02-contract.md TEST-035 | The test iterates discovered skill directories without requiring a non-empty discovery result. | An empty or misresolved `.agents/skills` path could make the test pass vacuously without checking the 32 built-in skills. | Assert that at least one built-in skill is discovered (or that the known built-in skill set is non-empty) before per-skill validation; avoid imposing a closed role/skill allowlist. | open |

## Delta Scope Check

- CONTRACT-006, TEST-035, PLAN-011 and DEC-009 cover REQ-029 and AC-056/AC-057; mapping in the coverage table is consistent.
- No changes to `src/context/*`, plugin code, workflow behavior or external dependencies are introduced; NFR-011 remains satisfied.
- Implementation for CR-001 has not started, so findings are advisory for PLAN-011 execution and QA verification.
