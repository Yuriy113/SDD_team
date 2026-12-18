# Delta Review Re-check — Architect (CR-001)

- Reviewer role: architect
- Reviewed versions: 01-spec.md v0.5 (sha256 `1791f7a7d441ec228088d57e69ee425faefdf2868fbe39a85e13c6b300aaa3c8`), 02-contract.md v0.5 (sha256 `b572684c7f462de4004776d89eba8a32b01ca8532987ebaea0acb54caa0903e8`)
- Verdict: `approved`

## Finding Status

| Severity | Location | Problem | Rationale | Expected | Status |
|---|---|---|---|---|---|
| MINOR | 02-contract.md CONTRACT-006 / TEST-035 | Only one negative case (Title Case name) was specified; it conflated regex violation with directory mismatch. | A regression could keep the title-case check but miss name/regex validation paths. | Add isolated negative cases for valid-regex mismatch and invalid characters/hyphens, each asserting code, path, field and actual value. | resolved |
| MINOR | 02-contract.md PLAN-011 | PLAN-011 did not explicitly list synchronization of registry, task changelog, global history and CURRENT-STATE. | AC-057/AC-054 require these artifacts to stay in sync with skill renames and TEST-035. | List these updates explicitly in PLAN-011. | resolved |
| SUGGESTION | 02-contract.md TEST-035 | Test iterated discovered skill directories without requiring a non-empty discovery result. | Empty/misresolved `.agents/skills` could pass vacuously. | Require non-empty discovery without imposing a closed allowlist or hardcoded skill count. | resolved |

## Verification Notes

- AC-056 / CONTRACT-006 now define `checkSkillFrontmatter({ skillsDir })` with deterministic sorted traversal, violation codes, isolated negative cases (`missing/invalid frontmatter`, empty fields, valid-regex mismatch, invalid characters/hyphens, Title Case) and `no_skills_found` for empty discovery without hardcoding 32.
- PLAN-011 now explicitly covers skill names, README rule/example, helper + TEST-035, TEST-033/TEST-034 extension, registry, `00-task.yaml`, `03-changelog.md`, global history, CURRENT-STATE and `npm test`.
- OpenCode V1/V2 compatibility assessment is unchanged: `name === <skill-id>` meets the host naming rule, and `.opencode/plugins/sdd.js` remains unchanged per NFR-011/DEC-009.
- All prior non-blocking findings are resolved; no new architectural findings.
