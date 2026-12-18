# QA report — TASK-002

**Verdict: pass for AC-040–AC-045 within the approved library scope.** `npm test` passed **21/21** tests. The earlier code review findings were closed by the targeted [CODE-QA recheck](reviews/CODE-QA-RECHECK.md).

| Criterion | Evidence | Result |
|---|---|---|
| AC-040 | Real `00-task.yaml` loads with 7 artifact entries carrying IDs, kinds, paths, statuses, and versions; `TEST-017` validates index metadata. | Pass |
| AC-041 | `TEST-019` and `TEST-022` cover role/stage policy, deny precedence, narrowing, and unknown inputs. On TASK-002, `architect/ARCHITECTURE` with `REQ-017` includes only `ART-002-SPEC` under `examples/context-policy.yaml`. | Pass |
| AC-042 | `TEST-018` covers direct artifact and requirement resolution, including explicit index members. The real TASK-002 manifest hashes only selected `01-spec.md`. | Pass |
| AC-043 | Real `REQ-017` resolves to `AC-040`, `ART-002-SPEC`, and `ART-002-CONTRACT`, with checked existing paths. Targeted recheck confirms reverse lookup from an artifact ID and rejection of dangling IDs. | Pass |
| AC-044 | TASK-002 manifest records `excluded_context` and six excluded artifact IDs; its included paths contain only `01-spec.md`. `TEST-020` checks that an excluded file path is absent from canonical manifest bytes. | Pass |
| AC-045 | `TEST-020`/`TEST-024` cover reproducible bytes and ordering. Two builds from the real TASK-002 inputs produced identical canonical bytes; `verifyContextManifest` returned `current`. | Pass |

The real example used `loadTaskIndex`, `resolveTraceability`, `buildContextManifest`, `canonicalBytes`, and `verifyContextManifest` without writing a generated context package. Scope ends at the context index library and example policy; OpenCode runtime adapter and CLI are outside TASK-002.
