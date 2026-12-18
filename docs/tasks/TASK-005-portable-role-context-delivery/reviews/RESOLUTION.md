# Review Resolution — Requirements Review v0.1

- Task: TASK-005
- Spec: `01-spec.md` v0.1 reviewed, updated to v0.2 (sha256 `8145f3fac76f22abe5c7d898fa756796937e1526af564bee8fa15cb64484e626`)
- Decision owner: product-owner (analyst disposition)
- Reviewers: system-analyst, architect, qa (independent reports under `reviews/`)
- Disposition summary: all findings accepted and resolved in v0.2; no rejected, deferred, or open findings.

## System Analyst findings

| Ref | Severity | Finding summary | Disposition | Resolution in v0.2 |
|---|---|---|---|---|
| SA-F01 | MAJOR | Rule-path behavior had no positive/negative AC coverage. | accepted | `Deliverable Contract Summary` defines `--rules`; AC-061 covers valid rules, AC-063/table covers missing/invalid/traversal rule paths, AC-069 covers the categories. |
| SA-F02 | MAJOR | "Relevant role skill guidance" was unenumerated and unverified. | accepted | Scope and REQ-036 limit instructions to exactly `.agents/AGENTS.md`, `.agents/skills/spec-driven-development/SKILL.md`, root `README.md`; AC-067 checks the exact files. |
| SA-F03 | MAJOR | Exit-code determinism was promised but undefined. | accepted | Contract summary fixes `0` success, `2` usage/invalid, `1` blocked; AC-062/AC-063 assert exact codes; AC-069 tests stability. |
| SA-F04 | MAJOR | Success status was undefined ("current/valid"). | accepted | Contract summary fixes success `status: "current"` and payload fields; AC-061 asserts the exact value. |
| SA-F05 | MAJOR | AC-062 omitted bootstrap cache and config files from forbidden inference sources. | accepted | REQ-033 and AC-062 list all four forbidden sources and require sentinel negative tests. |
| SA-F06 | MINOR | "The README" path was ambiguous. | accepted | Scope, REQ-036, AC-068 name root `README.md` and its role-context section. |
| SA-F07 | MINOR | Documentation guard integration and negative coverage were implicit. | accepted | AC-067/AC-068 require failure when a token is removed; AC-070 and `TEST-042` require the guard in `npm test`. |
| SA-F08 | MINOR | Missing/unreadable policy diagnostic code was ambiguous. | accepted | Diagnostic table maps missing/unreadable/malformed policy to `invalid_policy`; AC-063/AC-069 cover it. |
| SA-F09 | MINOR | Open questions were unowned and lacked script/argument/exit-code coverage. | accepted | Script path, argument names, and exit codes fixed in the contract summary; OQ-001–OQ-003 now have owner `architect` and target `02-contract.md` for formatting/mock details only. |
| SA-F10 | MINOR | Windows path normalization was circular and untested. | accepted | Path rules normalize backslashes only for task-relative rule arguments, keep manifest paths POSIX, and `TEST-038` covers both separators. |
| SA-F11 | SUGGESTION | "Other independent role packages are unaffected" was unclear. | accepted | Edge cases and AC-064 state that failed delivery does not modify the task index or other artifacts; no cross-package behavior is claimed. |
| SA-F12 | SUGGESTION | "On demand" and "stale package" wording was ambiguous. | accepted | Contract summary defines on-demand per invocation with no persistence; AC-064 states live delivery emits only fresh `current` or failure payloads and never `stale`. |

## Architect findings

| Ref | Severity | Finding summary | Disposition | Resolution in v0.2 |
|---|---|---|---|---|
| AR-F01 | MAJOR | Path resolution and containment for policy and rule paths conflicted with TASK-002. | accepted | Contract summary defines `--task`/`--policy` as explicit host paths (policy may be external) and rule paths as task-contained relative POSIX paths; table maps missing/invalid/traversal/IO failures. |
| AR-F02 | MAJOR | OpenCode V2 tool API, detection, and mock contract were undefined. | accepted | REQ-035 and AC-066 fix the `ctx.tool.transform` predicate, skipped registration when absent, and label V2 as mock-adapter evidence; OQ-003 targets the mock shape in `02-contract.md`. |
| AR-F03 | MAJOR | Plugin dependency and loadability boundary was unresolved. | accepted | REQ-035/AC-066 require lazy guarded adapter imports, loadability without `yaml`/core/SDK, and existing skill/bootstrap behavior; NFR fixes the dependency policy; `TEST-041` covers loadability. |
| AR-F04 | MAJOR | Windows separator behavior was undefined. | accepted | Path rules normalize `\` to `/` for task-relative `--rules` before containment and keep manifest paths normalized POSIX; `TEST-038` covers this. |
| AR-F05 | MINOR | Success status vocabulary, output streams, exit codes, and tool payload mapping were ambiguous. | accepted | Contract summary fixes status values, single JSON on stdout, empty stderr on handled outcomes, exit-code mapping, and AC-065 requires tool payload parity without exit codes. |
| AR-F06 | MINOR | Content-to-hash composition, TOCTOU, and non-library I/O error mapping were unspecified. | accepted | Contract summary requires reading selected files once through containment and verifying against `artifact_hashes`; table includes `invalid_manifest`, `io_error`, and `internal_error`. |
| AR-F07 | MINOR | Argument grammar edge cases were uncovered. | accepted | Contract summary fixes `--name value`/`--name=value`, single occurrence, no positionals/empty values, comma-list rules, `invalid_arguments`; AC-062/AC-065 require identical tool semantics. |

## QA findings

| Ref | Severity | Finding summary | Disposition | Resolution in v0.2 |
|---|---|---|---|---|
| QA-F01 | MAJOR | Blocking-diagnostic matrix was open-ended. | accepted | Closed diagnostic table in the contract summary maps every trigger to code/status/exit/fields; AC-063 and AC-069 bind coverage to the table. |
| QA-F02 | MAJOR | Acceptance criteria depended on an unspecified payload schema. | accepted | Contract summary fixes payload fields (`status`, `manifest`, `artifacts`, `diagnostics`), exact success status, diagnostic fields, and no-contents-on-failure; OQ-001 covers exact serialization only. |
| QA-F03 | MINOR | Exit-code determinism and tool equivalent were unverified. | accepted | Exit mapping `0/2/1` fixed; AC-062/AC-063 assert exact codes; AC-065 maps tool failures to `status`/`diagnostics` payload, not exit codes. |
| QA-F04 | MAJOR | No-write assertions conflicted and had no measurement procedure. | accepted | AC-069 defines tree snapshots (paths, content hashes, mtimes) before/after success and failure, fixtures are not exempt, and temporary writes are allowed only under OS temp outside repo/fixtures; NFR aligned. |
| QA-F05 | MAJOR | Documentation acceptance was incomplete and not machine-checkable. | accepted | REQ-036 fixes exact files and `sdd:role-context-delivery` marked blocks; AC-067/AC-068 enumerate required tokens and negative cases in `TEST-042`. |
| QA-F06 | MAJOR | Registry/current-state/history checks were subjective. | accepted | AC-072/AC-073 define machine-checkable registry fields, current-state capability/follow-ups section, changelog file table, and history entry fields; `TEST-043` verifies them. |
| QA-F07 | MAJOR | No TEST traceability plan existed. | accepted | Testing plan `TEST-037`–`TEST-043` added; new AC-071 requires every AC to map to a TEST in contract, QA report, and registry; `TEST-043` checks the mapping. |
| QA-F08 | MAJOR | Integrity, partial/stale, and rule-path paths were uncovered. | accepted | AC-061 covers positive rules; AC-063/table and edge cases cover hash mismatch/`io_error`/rule failures; AC-064 forbids partial/stale output; AC-069 covers categories. |
| QA-F09 | MAJOR | Cross-platform and path-containment behavior was not testable. | accepted | Contract summary path/containment rules distinguish policy from task-contained paths; edge cases list exact codes; `TEST-038`/`TEST-039` cover separators, absolute paths, traversal, and sentinel fixtures. |
| QA-F10 | MINOR | Adapter criteria were vague and degradation assertions weak. | accepted | AC-065 enumerates parity cases; AC-066 asserts exact absence behavior (no throw, skills/hooks registered, no tool); V1/V2 use separate load paths with no overlap. |
| QA-F11 | MINOR | Determinism statement was self-contradictory and narrow. | accepted | NFR and AC-069 require byte-identical payloads/diagnostics/exit codes across runs, cwd, env, and selector/rule permutations; selector sorting is defined. |
| QA-F12 | MINOR | AC-062 did not cover argument boundary forms or verification setup. | accepted | Contract summary fixes argument grammar and `invalid_arguments`; AC-062 includes duplicate/empty/positional forms and sentinel non-inference test setup; `TEST-038` covers them. |

## Status

All 31 findings are resolved in `01-spec.md` v0.2. A wording follow-up from the architect recheck (AR-F04 edge-case clarification) was applied to v0.2 without changing requirement or acceptance-criterion meaning. Changed sections (Deliverable Contract Summary, Requirements, NFR, Edge Cases, Open Questions) are listed in `reviews/REVIEW-INPUT-MANIFEST.yaml` for fix-recheck/delta-review.
