# CODE-QA — TASK-002

## Verdict

**Changes required.** The happy path and existing tests pass, but two major validation gaps affect traceability correctness and path containment. Review performed once against `01-spec.md`, `02-contract.md`, the implementation, tests, and consumer example.

## Findings

| Severity | Location | Finding |
|---|---|---|
| **Major** | `src/context/task-index.js:175-185`; `src/context/artifact-resolver.js:74-82,97-101` | Non-artifact traceability references are not validated against declared objects. `buildLinks` turns every referenced ID into a known object, so a dangling `decisions: [DEC-MISSING]` passes index validation and `resolveArtifacts(index, ['DEC-MISSING'])` returns an artifact instead of reporting an unresolved ID. This violates AC-043 and NFR-008; malformed link fields can also cause runtime exceptions rather than diagnostics. Validate link arrays and their targets before graph construction. |
| **Major** | `src/context/task-index.js:149-153`; `src/context/artifact-resolver.js:133-140` | Optional path checks follow symlinks outside the task directory. A `linked.txt` symlink to an external regular file passes both `validateTaskIndex(..., {checkPaths:true})` and `resolveArtifacts(..., {checkPaths:true})`. Consumers using the resolver's validated path can then load data outside the task. Resolve real paths and require containment, as `readContainedFile` does. |
| **Moderate** | `src/context/context-manifest.js:94-105,113-117` | `validateContextManifest` checks that include paths are nonempty strings, but accepts `../private.txt` (and absolute paths) in `include.paths` and `artifact_hashes`; `writeContextManifest` serializes it. This weakens TEST-023's malformed-manifest validation and the manifest's promised normalized relative paths. Validate path syntax, containment semantics, and canonical ordering for externally supplied manifests. |

## Acceptance criteria

| Criterion | Result |
|---|---|
| AC-040, AC-042 | Pass for declared file/index metadata and addressable resolution. |
| AC-041 | Pass for policy allow/deny and unknown role/stage/kind/selector errors in covered cases. |
| AC-043 | **Fail** for dangling traceability IDs. |
| AC-044 | Pass for manifests produced by the builder; excluded paths are absent. |
| AC-045 | Pass for repeated builds with identical inputs in covered cases. |

## Verification

`npm test`: **18 passed, 0 failed**. Additional read-only Node probes reproduced all three findings: dangling ID accepted and resolved; external symlink accepted by both optional path checks; manifest with `../private.txt` accepted by validator. No code or tests were edited during this review.
