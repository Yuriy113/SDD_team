# Plan Verification Resolution — TASK-005

- Stage: `PLAN_REVIEW`
- Original reports: `reviews/PLAN-VERIFICATION-ARCHITECT.md`, `reviews/PLAN-VERIFICATION-QA.md`
- Updated contract: `02-contract.md` architecture draft v0.2 (sha256 `b319288e6545d1fdf5c32bcbc465030a9eebc11aa1e2904905360172321b136b`)
- Spec: `01-spec.md` v0.2 unchanged (approved/locked at requirements gate)
- Decision owner: product-owner (analyst/architect disposition)
- Summary: all plan-verification findings accepted and resolved in contract v0.2.

## Architect plan-verification findings

| Ref | Severity | Finding summary | Disposition | Resolution in v0.2 |
|---|---|---|---|---|
| ARPV-01 | BLOCKER | Contract mapped library codes verbatim/allowed extra codes, contradicting the closed table. | accepted | Added explicit TASK-002→closed-table mapping table covering `missing_task_directory`, `stale_task_index`, `unknown_artifact`, `missing_base_directory`, `TaskIndexValidationError` path codes and unexpected errors; removed verbatim escape hatch. |
| ARPV-02 | MAJOR | V1 Zod required fields could reject usage errors before `execute`, breaking payload parity. | accepted | CONTRACT-006 makes all schema fields optional strings; core owns requiredness/validation and returns structured `invalid_arguments`; AC-065 usage tests cover missing/empty through the tool definition. |
| ARPV-03 | MAJOR | Literal single-read impossible because TASK-002 hashes internally. | accepted | CONTRACT-005 clarifies the two-read model: library hash read unchanged; core performs one content-read pass and rejects changed content as `invalid_manifest`; TEST-039 adds TOCTOU/hash-mismatch case. Spec wording is interpreted without changing the locked spec. |
| ARPV-04 | MAJOR | Windows drive paths normalized to `C:/` bypassed POSIX `path.isAbsolute`; artifact paths not pre-checked. | accepted | Path rules require host-independent rejection of drive/UNC/leading-`/` forms on any OS for rules and artifact-path validation errors; TEST-038/039 cover `C:/`, `C:\`, `//unc`, `/abs`. |
| ARPV-05 | MAJOR | Path extraction omitted `Path escapes task directory or is not a file:` and step-6 missing path. | accepted | Execution sequence explicitly supports all four library path-message forms and requires `path` for step-6 missing/mismatch/I/O diagnostics; TEST-039 covers symlink escape/non-file forms. |
| ARPV-06 | MAJOR | `invalid_selectors`/`internal_error` unreachable; no fault-injection seam. | accepted | Added `deps` seam (`createRoleContextExecutor`/`executeRoleContext` deps overrides) and per-code `TEST-039` matrix with deterministic triggers/injections for every closed row. |
| ARPV-07 | MAJOR | PLAN-010 included QA evidence while TEST-043 required existing evidence paths, breaking pre-QA `npm test`. | accepted | PLAN-010 no longer creates QA evidence; TEST-043 validates implementation-stage evidence paths that exist then; QA report traceability is validated at QA when `04-qa-report.md` exists. |
| ARPV-08 | MAJOR | TEST-043 omitted QA-report AC↔TEST check and explicit global-history fields. | accepted | TEST-043 requires QA report `## AC–TEST Matrix` when present (required at QA) and explicitly checks global history `Requirements:`, `Tests:`, `Verification:`. |
| ARPV-09 | MAJOR | Policy diagnostic path/message could embed absolute/host-specific values, breaking determinism/no-absolute-path claim. | accepted | Policy diagnostics use raw `--policy` argument value; task-index diagnostics use `path: "00-task.yaml"` with deterministic message overrides; no resolved absolute paths appear in payload. |
| ARPV-10 | MINOR | Policy parseDocument errors/conversion failures not explicitly mapped. | accepted | Step 3 requires `document.errors.length === 0` and try/catch `toJS()`, all mapped to deterministic `invalid_policy`; TEST-039 covers malformed/duplicate-key policy. |
| ARPV-11 | MINOR | `--rules` normalization order and `=` splitting ambiguous. | accepted | Grammar fixes split on first `=`, normalization order trim→separator→validate→dedupe→sort, and tests for values with `=` and `a\b` vs `a/b`. |
| ARPV-12 | MINOR | V2 `registerV2` not specified as awaited/rejection-safe; V2 execute cwd mapping missing. | accepted | CONTRACT-006 requires awaiting `ctx.tool.transform`, catching sync/async rejection, and V2 execute resolving cwd via `context?.directory || process.cwd()`. |
| ARPV-13 | MINOR | CLI module-load failures could bypass structured payload. | accepted | Main-module guard/CLI behavior defined (`process.exitCode`, stdout JSON, empty stderr for handled outcomes); package prerequisites documented; unexpected runtime failures return structured `internal_error`. |
| ARPV-14 | MINOR | TEST-043 baseline precondition undefined for missing/advanced/dirty baseline. | accepted | Baseline finalization prerequisite added; TEST-043 fails explicitly if baseline does not resolve or changed/untracked file is unlisted. |

## QA plan-verification findings

| Ref | Severity | Finding summary | Disposition | Resolution in v0.2 |
|---|---|---|---|---|
| QAPV-01 | MAJOR | `git diff` omits untracked files; baseline dirty with earlier work. | accepted | Implementation prerequisite requires committing TASK-004/TASK-005 planning and updating `framework_baseline`; TEST-043 unions committed diff, working tree diff, and `git ls-files --others --exclude-standard` with explicit baseline failure message. |
| QAPV-02 | MAJOR | Per-code triggers/fault-injection seam and expected fields undefined for many rows. | accepted | Added per-code TEST-039 matrix with trigger, status/exit, expected `ids`/`path`, no-contents assertions, and `deps` injection seam for mapper/I/O/internal cases. |
| QAPV-03 | MAJOR | CLI main guard, process exit, stdout/stderr not specified/tested through spawned process. | accepted | CONTRACT-005 defines main-module guard, `process.exitCode`, single JSON stdout, empty stderr for handled outcomes; TEST-037–TEST-039 explicitly require spawned-process assertions for exits 0/1/2. |
| QAPV-04 | MAJOR | Plugin-level missing-dependency degradation had no test harness. | accepted | TEST-041 copies the plugin to an OS temp directory without adapter/core/SDK and asserts load/setup/hooks/config/skills work without throwing; adapter-level injected import failures also covered. |
| QAPV-05 | MINOR | No repeated-invocation freshness test for AC-064. | accepted | TEST-040 adds repeated invocation in one process after fixture mutation asserting fresh result/diagnostic with no cached/stale payload. |
| QAPV-06 | MINOR | TEST-043 format/evidence/QA ordering underspecified. | accepted | Contract defines exact CURRENT-STATE heading/tokens/`Follow-ups:`, registry fields/evidence rule, matrix sources, and QA-report conditional validation timing. |
| QAPV-07 | MINOR | TEST-043 covering criteria omitted AC-070. | accepted | TEST-043 covering criteria now includes AC-070. |
| QAPV-08 | MINOR | Docs negative checks lacked per-token/per-element coverage, extraction rules, and optional `--ids`/`--rules`. | accepted | CONTRACT-007 adds extraction/checker contracts, required tokens `--ids`/`--rules`, and per-token/per-element removal tests; README exact portability sentence fixed. |
| QAPV-09 | MINOR | Windows drive/UNC absolute rule paths not host-independently rejected/tested. | accepted | Path rules add host-independent drive/UNC/leading-`/` rejection; TEST-038 covers these forms and QA records manual Windows shell evidence. |
| QAPV-10 | SUGGESTION | TEST-041 parity lacked optional args/backslash rules/context.directory cwd. | accepted | TEST-041 extended to success with `ids`/`rules`, backslash rule normalization, and relative paths resolved against `context.directory`. |

## Status

All plan-verification findings are resolved in `02-contract.md` v0.2. Spec v0.2 remains unchanged and its requirements approval stays valid. Awaiting fix-recheck by the independent plan verifiers.
