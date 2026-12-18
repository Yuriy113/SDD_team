# Architecture, Contracts and Implementation Plan

**Status:** architecture draft v0.2  
**Task:** TASK-005  
**Specification:** `01-spec.md` v0.2 (approved at requirements gate 2026-12-18)  
**Implementation authorization:** pending architecture/plan human approval

## Architecture Overview

TASK-005 adds two thin layers over the existing TASK-002 context library; it does not change the library, manifest schema, policy schema, or task index schema.

| Component | File | Responsibility |
|---|---|---|
| Portable role-context core | `src/context/role-context.js` | Parse explicit arguments, load index and policy, build/validate manifest with the TASK-002 library, verify artifact hashes, emit JSON payload and exit code. Also importable as a module by the adapter. |
| OpenCode adapter | `src/context/opencode-adapter.js` | Create the `sdd_role_context` V1 tool definition, register the V2 tool through `ctx.tool.transform` when available, delegate execution to the core, degrade safely on missing dependencies. |
| OpenCode plugin wiring | `.opencode/plugins/sdd.js` | Lazily import the adapter; attach the V1 tool hook when available; call V2 registration during `setup`; preserve existing skills/bootstrap/child-session behavior. |
| Agent instructions | `.agents/AGENTS.md`, `.agents/skills/spec-driven-development/SKILL.md`, `README.md` | Marked `sdd:role-context-delivery` blocks and README usage section. |
| Automated checks | `test/role-context.test.js`, `test/opencode-role-context.test.js`, `test/role-context-docs.test.js` | `TEST-037`–`TEST-043`. |

Data flow:

```text
CLI argv ──► parseArguments ──┐
OpenCode tool args ───────────┴─► executeRoleContext(rawOptions, { cwd, deps? })
                                   ├─ load task index  (loadTaskIndex)
                                   ├─ load policy YAML (yaml parseDocument + validateContextPolicy)
                                   ├─ build manifest   (buildContextManifest)
                                   ├─ validate manifest(validateContextManifest)
                                   ├─ read each selected file once + verify SHA-256
                                   └─ payload { status, manifest?, artifacts? | diagnostics }
                                                       │
CLI: JSON to stdout + exit code 0/1/2                 │
OpenCode tool: JSON string payload (no exit code) ────┘
```

## Contracts

### CONTRACT-005: Portable role-context core

**Entry:** `src/context/role-context.js` (Node ESM, invoked as `node <framework>/src/context/role-context.js ...`).

#### Exported API

```js
parseCliArguments(argv) // -> raw options object; throws RoleContextArgumentError on usage errors
executeRoleContext(rawOptions, { cwd = process.cwd(), deps = {} } = {})
  // -> { exitCode, payload }  (never throws for handled failures)
runRoleContextCli(argv, { cwd = process.cwd(), stdout = process.stdout } = {})
  // -> { exitCode, payload }; writes exactly one JSON object + "\n" to stdout
createRoleContextExecutor(deps) // -> (rawOptions, { cwd } = {}) => { exitCode, payload }
```

`rawOptions` shape (same for CLI and OpenCode tool): `{ task, role, stage, policy, ids?, rules? }`, all strings; `ids` and `rules` are comma-separated strings.

`deps` is the test/fault-injection seam. Optional overrides of `loadTaskIndex`, `readPolicyFile`, `buildContextManifest`, `validateContextManifest`, `readArtifactFile`; defaults are the real TASK-002 library calls and contained filesystem readers. CLI and tool always use defaults.

#### Argument grammar

- Options: `--task`, `--role`, `--stage`, `--policy` (required); `--ids`, `--rules` (optional).
- Forms: `--name value` and `--name=value`. `--name=value` splits on the first `=`, so values may contain `=`. Any option may appear at most once. No positional arguments. Unknown options are usage errors.
- Missing value or a following token starting with `-` is a usage error; values starting with `-` must use `--name=value`. Empty values (`--name=` or `--name ""`) are usage errors.
- Comma lists (`--ids`, `--rules`): split on `,`, trim entries, every entry must be non-empty; empty entries are usage errors.
- `--ids`: duplicates are rejected as `invalid_arguments`; sorted ascending before use.
- `--rules`: entries are normalized in this order: trim → replace `\` with `/` → validate path form (see Path rules) → deduplicate → sort ascending. `a\b` and `a/b` therefore normalize to the same entry and deduplicate.
- All usage errors produce `status: "invalid"`, code `invalid_arguments`, exit `2`, and no contents.
- The main-module guard detects direct CLI execution (`import.meta.url === pathToFileURL(process.argv[1]).href`), calls `runRoleContextCli`, sets `process.exitCode`, and prints nothing on stderr for handled outcomes. Module-load failures of direct dependencies (`yaml`) are documented package prerequisites (`npm install`); unexpected runtime failures inside the CLI are caught and emitted as the structured `internal_error` payload with exit `1`.

#### Options normalization and path rules

- `taskDirectory`: `path.resolve(cwd, rawOptions.task)`; must resolve to a directory containing `00-task.yaml`.
- `policyPath`: `path.resolve(cwd, rawOptions.policy)`; may be inside or outside the task directory; must be a readable file.
- `selectors`: `{}` when `ids` is absent; `{ ids: sortedIds }` when supplied. The manifest `selectors` field stores this normalized object.
- `rulePaths`: normalized relative POSIX paths; passed to `buildContextManifest` relative to `taskDirectory`.
- Task-local path validation (applies to every `--rules` entry before library calls and to artifact paths extracted from task-index validation errors):
  - Reject as `invalid_path`: leading `/`, UNC `//...`, or Windows drive form `^[A-Za-z]:/` on every host OS; empty or `.` result; any remaining `\`.
  - After `path.posix.normalize`, reject as `path_traversal`: `..`, `../...`, or any result that would resolve outside `taskDirectory`.
  - Contained `a/../b` normalizes to `b` and is accepted.
- Artifact paths inside `00-task.yaml` are validated by `validateTaskIndex`; `TaskIndexValidationError.errors` entries with code `invalid_path` or `path_traversal` map to those diagnostic codes (with the offending path), while all other index validation errors map to `invalid_task_yaml`.
- Manifest paths remain normalized POSIX relative paths; no resolved absolute or host-separator path appears in the manifest or payload for task-local data.
- Policy error diagnostics use the raw `--policy` argument string as `path` (exactly as supplied), never a resolved absolute path, so output stays deterministic across cwd/env for identical explicit inputs. Task-index diagnostics use `path: "00-task.yaml"`; library messages that embed resolved absolute paths are replaced with deterministic messages defined below.

#### Execution sequence

1. Validate raw options (same rules as CLI grammar; `ids`/`rules` splitting, trimming, validation, normalization, duplicate rules deduplicated, `ids` duplicates rejected, sorting). Usage failure → `invalid_arguments`, exit `2`.
2. `loadTaskIndex(taskDirectory)`:
   - `ContextResolutionError` `missing_task_index` or fs ENOENT/ENOTDIR → deterministic `missing_task_index` with message `Task index does not exist: 00-task.yaml` and `path: "00-task.yaml"`.
   - `TaskIndexValidationError`: if any error has code `invalid_path`/`path_traversal`, map the first such error to that code with its offending path; otherwise → `invalid_task_yaml` with `path: "00-task.yaml"` and a deterministic message from error locations/messages (no absolute paths).
   - `ContextResolutionError` `invalid_task_yaml` or YAML parse errors → `invalid_task_yaml` with `path: "00-task.yaml"`.
   - Other fs errors → `io_error` with `path: "00-task.yaml"`.
3. Read `policyPath` (UTF-8) with `readPolicyFile`; parse with `yaml` `parseDocument(source, { uniqueKeys: true, strict: true })`, require `document.errors.length === 0`, convert with `toJS()` inside try/catch, and validate with `validateContextPolicy`. Missing/unreadable/malformed/duplicate-key/schema-invalid policy → `invalid_policy` (`status: "blocked"`, exit `1`, `path` = raw policy argument; deterministic message). No default policy is used.
4. `buildContextManifest({ index, role, stage, selectors, policy, taskDirectory, rulePaths })`. `ContextResolutionError` codes are mapped by the explicit table below; unexpected error types map to `internal_error`. Diagnostic `message` is preserved except the `missing_task_index` override and path normalization; `ids` are copied from `error.ids` when non-empty; `path` is extracted from library messages matching `Missing file: <path>`, `Invalid relative path: <path>`, `Path escapes task directory: <path>`, or `Path escapes task directory or is not a file: <path>`, normalized to POSIX.
5. `validateContextManifest(manifest)`; invalid → `invalid_manifest`, exit `1`, `path` = first offending path when present in the validation message.
6. Content read pass (TASK-002 library has already read selected files internally to compute `artifact_hashes`; the spec's "read once" refers to this single core content-read pass, the library is unchanged): for each `include.paths` entry in order, read the file once via the contained reader (realpath containment inside `taskDirectory`, regular file), compute SHA-256 of bytes, and compare with the matching `artifact_hashes` entry. Missing between steps → `missing_artifact_path` with `path`; mismatch or changed content between library hash read and content read → `invalid_manifest` with `path`; other fs error → `io_error` with `path`.
7. Build and return the success payload without writing any files.
8. Any unexpected thrown error from any step is caught and returned as `status: "blocked"`, code `internal_error`, exit `1`, with no contents (message normalized to a string, no stack trace).

#### Library-to-closed-table error mapping

No library code is emitted verbatim outside the closed table.

| Source error code | Closed code | Notes |
|---|---|---|
| `missing_task_index` | `missing_task_index` | Deterministic message/path override. |
| `invalid_task_yaml`, `TaskIndexValidationError` (non-path) | `invalid_task_yaml` | `path: "00-task.yaml"`. |
| `invalid_path`, `path_traversal` (index validation or path checks) | same code | Includes offending task-local path. |
| `invalid_policy` | `invalid_policy` | Also all policy file read/parse/validation failures. |
| `unknown_role_stage` | `unknown_role_stage` | Message contains role/stage. |
| `unknown_kind` | `unknown_kind` | Message lists unknown kinds. |
| `invalid_selectors` | `invalid_selectors` | Reached via `deps` injection test; core's own normalization maps grammar errors to `invalid_arguments`. |
| `unknown_id` | `unknown_id` | `ids` copied from `error.ids`. |
| `missing_artifact_path` | `missing_artifact_path` | `path` extracted/stated. |
| `invalid_path`, `path_traversal` (library readers) | same code | All four library path message forms supported. |
| `cyclic_members` | `cyclic_members` | `ids` copied. |
| `invalid_manifest` | `invalid_manifest` | Validation or hash mismatch. |
| `missing_task_directory` | `internal_error` | Core always supplies `taskDirectory`. |
| `stale_task_index` | `invalid_manifest` | Index changed between load and manifest build; deterministic message. |
| `unknown_artifact` | `invalid_task_yaml` | Dangling artifact reference. |
| `missing_base_directory` | `internal_error` | Core always supplies `taskDirectory`. |
| any other/unexpected error | `internal_error` | No stack trace. |

#### Diagnostic payload and exit codes

Success (`exitCode: 0`):

```json
{
  "status": "current",
  "manifest": { "...": "canonical TASK-002 manifest object" },
  "artifacts": [
    { "path": "01-spec.md", "sha256": "<64 hex>", "content": "<UTF-8 file content>" }
  ]
}
```

Failure (`exitCode: 2` for `invalid_arguments`; `exitCode: 1` otherwise):

```json
{
  "status": "blocked",
  "diagnostics": [
    { "code": "unknown_id", "message": "Unknown IDs: REQ-999", "ids": ["REQ-999"], "path": "optional/path" }
  ]
}
```

- `status` is `"invalid"` only for `invalid_arguments`; `"blocked"` for every other failure.
- `diagnostics[0]` carries `code` and `message`; `ids` and `path` are optional and included only when identified. `diagnostics` always has exactly one element for live delivery failures.
- Failure payloads never contain `manifest` or `artifacts` keys.
- Closed code set: `invalid_arguments`, `missing_task_index`, `invalid_task_yaml`, `invalid_policy`, `unknown_role_stage`, `unknown_kind`, `invalid_selectors`, `unknown_id`, `missing_artifact_path`, `invalid_path`, `path_traversal`, `cyclic_members`, `invalid_manifest`, `io_error`, `internal_error`.

### CONTRACT-006: OpenCode tool adapter `sdd_role_context`

**Module:** `src/context/opencode-adapter.js`.

```js
createRoleContextAdapter({
  importCore = () => import('./role-context.js'),
  importPluginSdk = () => import('@opencode-ai/plugin'),
  logger = console,
} = {}) -> {
  createV1Tool(): Promise<ToolDefinition | null>,
  registerV2(ctx): Promise<boolean>,
  invoke(rawArgs, { cwd } = {}): Promise<string>,
}
```

- `invoke(rawOptions, { cwd })`: loads the core via `importCore`; calls `executeRoleContext(rawOptions, { cwd })`; returns `JSON.stringify(payload)`. If core loading or execution unexpectedly fails, returns `JSON.stringify({ status: 'blocked', diagnostics: [{ code: 'internal_error', message }] })`; never rejects.
- Tool arguments object: `{ task, role, stage, policy, ids?, rules? }` — all strings, same semantics as CLI options (without `--`). `ids`/`rules` accept comma-separated strings; optional values may be omitted or empty strings, which core validation maps to `invalid_arguments`.
- Schema/validation ownership: the Zod schema uses `tool.schema.string().optional()` for every field so the host cannot reject missing/empty arguments before `execute`; the core owns requiredness and all semantic validation and returns the structured `invalid_arguments` payload. Non-string values are outside the tool contract (the host schema validates strings). Unknown object keys are not a CLI concept; tool keys are fixed to the six argument names.
- Relative paths passed to the tool resolve against the OpenCode tool `context.directory` when provided, else `process.cwd()`.
- Tool result: a single string containing the JSON payload; handled failures are payloads, not thrown errors. The adapter adds no exit code field.
- `createV1Tool()`: lazy-loads `@opencode-ai/plugin`; on failure logs and returns `null` (plugin loads without tool). On success returns `{ description, args, execute }` via the `tool()` helper; `execute(args, context)` calls `invoke(args || {}, { cwd: context?.directory || process.cwd() })` inside try/catch mapping unexpected errors to an `internal_error` JSON payload.
- `registerV2(ctx)`: if `typeof ctx?.tool?.transform !== 'function'` returns `false` without error. Otherwise it awaits `ctx.tool.transform((draft) => { draft.add({ id: 'sdd_role_context', name: 'sdd_role_context', description, args, execute }); })`; the V2 `execute(args, context)` resolves `cwd` the same way (`context?.directory || process.cwd()`). Any synchronous or asynchronous rejection is caught/logged and returns `false`; returns `true` when the awaited transform completes. V2 registration is verified only by a mock host (evidence labeled mock-only).
- Plugin `.opencode/plugins/sdd.js`:
  - V1 `SddPlugin`: after constructing base hooks, lazily `import('../../src/context/opencode-adapter.js')`; on success call `createV1Tool()`; if non-null, return hooks with `tool: { sdd_role_context: toolDefinition }`. Any import/creation failure is caught, logged, and hooks are returned without `tool`. `config` and `experimental.chat.messages.transform` behavior is unchanged.
  - V2 `setup(ctx)`: after skills and session hooks, if adapter import succeeds await `registerV2(ctx)`; wrap in try/catch; setup always resolves. Existing skill registration and `context`/`compaction`/`generate` hooks are unchanged and registered before tool registration.
- Dependency policy: `package.json` adds `@opencode-ai/plugin` (`^1.19.6`) as a runtime dependency because the V1 tool definition requires its `tool` helper/Zod schema; imports remain lazy and guarded so missing module resolution degrades gracefully. `yaml` remains the core library dependency, imported only by `src/context/*` (and therefore only lazily by the plugin via the adapter).

### CONTRACT-007: Instruction markers and documentation checks

- Marked blocks in `.agents/AGENTS.md` and `.agents/skills/spec-driven-development/SKILL.md`:

```markdown
<!-- sdd:role-context-delivery -->
... instructions ...
<!-- /sdd:role-context-delivery -->
```

Required tokens inside both blocks (checked by `TEST-042`): `role-context.js`, `sdd_role_context`, `--task`, `--role`, `--stage`, `--policy`, `--ids`, `--rules`, `include.paths`, `artifact_hashes`, and a stop/no-widening statement containing `stop` and `widen`. Instruction text must require: invoking `node <framework>/src/context/role-context.js` (or `sdd_role_context` in OpenCode) with explicit arguments; reading only manifest `include.paths`; verifying content against `artifact_hashes` when reading files directly; stopping and reporting diagnostics on blocking errors instead of widening context.

- Root `README.md` contains a `### Role context package` section (from that heading to the next heading of level `##`/`###`) with: a runnable `node .../src/context/role-context.js` example containing all required flags `--task`, `--role`, `--stage`, `--policy` (and optional `--ids`/`--rules` documented); the `sdd_role_context` tool name; and the exact portability statement `No platform-specific files or plugins are required for Codex, Claude Code, or Cursor.`
- Checker contract (`test/role-context-docs.test.js`): `extractMarkedBlock(text, 'sdd:role-context-delivery')` requires both opening and closing markers and returns the inner text; `extractReadmeSection(text)` returns the `### Role context package` section; `checkAgentDocs({ agentsText, skillText, readmeText })` returns `{ ok, errors }`. Negative tests remove each required token/element individually from copied text and assert `ok === false` with an error naming the missing element.

## Data Model

No new persistent data model. The manifest is the TASK-002 context manifest (`schema_version: 1`) with existing fields only. Delivery payloads are ephemeral JSON on stdout/tool result. Diagnostics are ephemeral objects in the payload.

## Dependencies and Implementation Order

Implementation prerequisite (before PLAN-006): finalize TASK-004/TASK-005 planning artifacts with human approval for git operations, commit them, update `framework_baseline` in `00-task.yaml` to that clean commit, and verify `git rev-parse --verify <framework_baseline>` succeeds.

| ID | Work | Files | Depends on | Verification |
|---|---|---|---|---|
| PLAN-006 | Portable role-context core: args, policy loading, manifest build/validate, hash-verified reads, mapping/diagnostics, fault-injection seam | `src/context/role-context.js`, `test/role-context.test.js` | Approved requirements + clean baseline | `TEST-037`, `TEST-038`, `TEST-039`, `TEST-040` |
| PLAN-007 | OpenCode adapter module, plugin V1/V2 wiring, dependency policy | `src/context/opencode-adapter.js`, `.opencode/plugins/sdd.js`, `package.json`, `package-lock.json`, `test/opencode-role-context.test.js` | PLAN-006 | `TEST-041` |
| PLAN-008 | Agent instructions and README markers; documentation guard test | `.agents/AGENTS.md`, `.agents/skills/spec-driven-development/SKILL.md`, `README.md`, `test/role-context-docs.test.js` | PLAN-006, PLAN-007 | `TEST-042` |
| PLAN-009 | Registry, current state, task changelog, global history, traceability sync checks (implementation-stage artifacts; QA report traceability is validated at QA) | `docs/specification-registry.yaml`, `docs/CURRENT-STATE.md`, `docs/tasks/TASK-005-portable-role-context-delivery/03-changelog.md`, `docs/project-history/CHANGELOG.md`, `test/role-context-docs.test.js` | PLAN-006–PLAN-008 | `TEST-043` |
| PLAN-010 | Integrated verification and traceability closure: full `npm test`, task index updates (`00-task.yaml` state/artifacts/tests evidence links), docs sync; no QA report creation | task artifacts, `00-task.yaml` | PLAN-006–PLAN-009 | `npm test`, `TEST-037`–`TEST-043` |

## Testing Requirements

| Test ID | File | Requirements | Covering criteria | Scope |
|---|---|---|---|---|
| `TEST-037` | `test/role-context.test.js` | REQ-033, REQ-034 | AC-061, AC-064, AC-069 | CLI success via spawned process and API: manifest, artifacts, selectors, rules, excluded IDs absent from artifacts, POSIX manifest paths, exactly one JSON object on stdout, empty stderr, exit `0`; fixtures created under OS temp from read-only test fixtures. |
| `TEST-038` | `test/role-context.test.js` | REQ-033, REQ-034 | AC-062, AC-064, AC-069 | Explicit argument grammar via spawned CLI: missing/unknown/duplicate/empty/positional, value starting `-`, `--name=value` with values containing `=`; exit `2`, structured payload, empty stderr; sentinel env/cwd/config/cache non-inference; backslash rule normalization and dedupe (`a\b` == `a/b`); Windows drive/UNC/absolute rule paths rejected platform-independently. |
| `TEST-039` | `test/role-context.test.js` | REQ-034 | AC-063, AC-064, AC-069 | Per-code matrix below covering every closed diagnostic row: exact status/code/exit, expected `ids`/`path` presence/value, no `manifest`/`artifacts`; CLI spawn for real triggers and `deps` fault injection for library-mapper/TOCTOU/I/O/internal cases; no widening; hash mismatch, policy/rule failures, traversal, symlink/non-file path forms. |
| `TEST-040` | `test/role-context.test.js` | REQ-033, REQ-034, REQ-037 | AC-061, AC-063, AC-064, AC-069 | Determinism across repeated runs, cwd/env changes, selector/rule permutations (byte-identical payloads/exit/diagnostics); repeated invocation in one process after fixture mutation returns fresh result or diagnostic (no cached/stale payload); no-write snapshots of fixture and repository trees (paths, content hashes, mtimes) before/after success and failure; temp fixtures only in OS temp outside repository. |
| `TEST-041` | `test/opencode-role-context.test.js` | REQ-035 | AC-065, AC-066, AC-070 | V1 mock host tool registration and payload parity for success with `ids`/`rules` and backslash rule paths, plus representative blocked diagnostics (missing/empty usage args, unknown role/stage, unknown ID, missing path, policy, hash mismatch); relative `task`/`policy` resolved against `context.directory`; V2 mock with `ctx.tool.transform` registers tool (await, rejection-safe), mock without it skips; injected import failures (core/SDK) degrade without throw; plugin loaded from an OS temp copy without adapter/core/SDK registers skills/session hooks/config without throwing; existing bootstrap/skill/child-session regression checks. |
| `TEST-042` | `test/role-context-docs.test.js` | REQ-036 | AC-067, AC-068, AC-070 | Bootstrap/entry-skill marked blocks and all required tokens; README `### Role context package` section and its required tokens/portability statement; per-token/per-element negative removal cases assert failure; missing marker/close/heading fails. |
| `TEST-043` | `test/role-context-docs.test.js` | REQ-037, REQ-038 | AC-070, AC-071, AC-072, AC-073 | Registry entries for REQ-033–REQ-038 (`tasks: [TASK-005]`, tests subset TEST-037–043 covering all tests across union, existing evidence paths); CURRENT-STATE `## Role context delivery` section with `role-context.js`, `sdd_role_context`, and non-empty `Follow-ups:`; `03-changelog.md` file table covers every changed file computed from baseline; global history TASK-005 entry has Requirements, Tests, Verification fields; contract AC↔TEST matrix matches spec ACs; QA report `## AC–TEST Matrix` validated when `04-qa-report.md` exists (required at QA stage; absent during implementation is allowed). |

### Per-code diagnostic test matrix (TEST-039)

| Code | Trigger | Status/exit | Expected fields | Contents |
|---|---|---|---|---|
| `invalid_arguments` | Missing `--role`; empty value; duplicate flag; positional arg; duplicate `--ids` | invalid / 2 | `code`, `message` names offending option; no `ids`/`path` unless applicable | none |
| `missing_task_index` | Task dir without `00-task.yaml` | blocked / 1 | `path: "00-task.yaml"`, deterministic message | none |
| `invalid_task_yaml` | Malformed YAML; schema error without path errors | blocked / 1 | `path: "00-task.yaml"`, message deterministic | none |
| `invalid_policy` | Missing/malformed/duplicate-key/schema-invalid policy | blocked / 1 | `path` = raw policy arg; deterministic message | none |
| `unknown_role_stage` | Policy lacks rule for role/stage | blocked / 1 | message contains role/stage | none |
| `unknown_kind` | Index artifact with unknown kind | blocked / 1 | message lists unknown kind | none |
| `invalid_selectors` | `deps.buildContextManifest` throws `ContextResolutionError('invalid_selectors')` | blocked / 1 | `code`, message | none |
| `unknown_id` | `--ids REQ-999` | blocked / 1 | `ids: ["REQ-999"]` | none |
| `missing_artifact_path` | Selected artifact missing; rule file missing | blocked / 1 | normalized task-relative `path` | none |
| `invalid_path` | Rule `C:/x`, `C:\x`, `/abs`, `//unc`; index artifact absolute/backslash path | blocked / 1 | normalized offending `path` | none |
| `path_traversal` | Rule `../x`; index artifact `../x`; symlink escape/non-file artifact | blocked / 1 | normalized offending `path` | none |
| `cyclic_members` | Index artifacts A/B with cyclic `members` | blocked / 1 | `ids` includes offending artifact ID | none |
| `invalid_manifest` | Artifact content changed between manifest hash read and content read (injected reader returns altered bytes); `validateContextManifest` invalid | blocked / 1 | offending normalized `path` where identified | none |
| `io_error` | Injected `readArtifactFile` / index read throws non-ENOENT fs error | blocked / 1 | offending normalized `path` | none |
| `internal_error` | Injected factory throws generic `Error` | blocked / 1 | message string, no stack trace | none |

### Docs/history sync checks (TEST-043)

- Baseline precondition: `framework_baseline` in `00-task.yaml` resolves via `git rev-parse --verify`; changed-file set = union of `git diff --name-only <baseline> HEAD`, `git diff --name-only` (working tree), and `git ls-files --others --exclude-standard`, excluding `.git/`, `node_modules/`, `.opencode/node_modules/`; each path must appear in the `03-changelog.md` file table (self-entry allowed). Test fails with an explicit message when baseline is missing or a changed file is unlisted.
- Registry: REQ-033–REQ-038 entries exist with `tasks` containing `TASK-005`, non-empty `tests` drawn from `TEST-037`–`TEST-043` whose union covers all seven tests, and every `evidence` path exists.
- CURRENT-STATE: heading `## Role context delivery`, tokens `role-context.js` and `sdd_role_context`, and a non-empty `Follow-ups:` list.
- Global history: `TASK-005` entry contains `Requirements:`, `Tests:`, and `Verification:` fields with non-empty values referencing the REQ/TEST IDs and commands.
- Traceability: parse the contract testing table (`Test ID`/`Covering criteria`); assert every AC-061–AC-073 maps to at least one TEST-037–043 and every test maps back to at least one AC; assert registry tests union matches. When `04-qa-report.md` exists, require a `## AC–TEST Matrix` table with header `| Criterion | Tests |` listing every AC-061–AC-073 with at least one TEST-037–043; absence is tolerated only before QA (implementation stage) and must be present/valid in QA.

No-write assertion procedure (TEST-040): snapshot paths, SHA-256 of contents, and mtimes for the temp fixture task directory and the repository working tree (excluding `.git` and `node_modules`) before invoking the command, then after both success and failure invocations; assert identical snapshots. Fixtures are never written inside the repository; any temporary files live under `os.tmpdir()`.

## Requirement Coverage

| Requirement | Contract / Architecture | Plan | Tests |
|---|---|---|---|
| REQ-033 | CONTRACT-005 core command, argument grammar, payload | PLAN-006 | TEST-037, TEST-038, TEST-040 |
| REQ-034 | CONTRACT-005 diagnostics mapping, hash verification, no widening | PLAN-006 | TEST-038, TEST-039, TEST-040 |
| REQ-035 | CONTRACT-006 OpenCode adapter, lazy guarded imports, dependency policy | PLAN-007 | TEST-041 |
| REQ-036 | CONTRACT-007 instruction markers and README section | PLAN-008 | TEST-042 |
| REQ-037 | Testing requirements and TEST matrix | PLAN-006–PLAN-010 | TEST-037–TEST-043 |
| REQ-038 | Documentation sync checks and traceability | PLAN-009, PLAN-010 | TEST-043 |

## Open Questions Resolution

- OQ-001 (output serialization): resolved by CONTRACT-005 — single JSON object on stdout with `status`, `manifest`, `artifacts` on success and `status`, `diagnostics` on failure; exact field names fixed above.
- OQ-002 (V1 schema/argument mapping): resolved by CONTRACT-006 — Zod schema via `@opencode-ai/plugin` `tool.schema`, all fields optional strings; core owns requiredness/semantic validation; same raw-option normalization as CLI.
- OQ-003 (V2 mock interface): resolved by CONTRACT-006 — predicate `typeof ctx?.tool?.transform === 'function'`, awaited callback receives draft with `add(definition)`; definition `{ id, name, description, args, execute }`; mock-only evidence.

## Risks and Decisions

### DEC-005: Platform-neutral core over OpenCode-only adapter

The portable Node command is the single source of delivery behavior; the OpenCode tool adapter wraps the same core. This keeps behavior identical across OpenCode, Codex, Claude Code, and Cursor and avoids duplicating context rules in platform-specific artifacts.

### DEC-006: Explicit inputs with task-contained artifacts/rules and external policy

`--task`, `--role`, `--stage`, `--policy`, `--ids`, and `--rules` are explicit; no discovery or defaults. Policy is an explicit host path that may live outside the task directory; artifacts and rule paths are task-contained and normalized to POSIX with host-independent drive/UNC/absolute rejection. This matches TASK-002 containment and makes behavior deterministic.

### DEC-007: Ephemeral verified payload with closed diagnostics

Delivery returns ephemeral JSON containing the canonical manifest and hash-verified file contents on demand; nothing is persisted and no `stale` live package is produced. Errors use a closed diagnostic table with explicit TASK-002 error mapping, exit codes `0/2/1`, no manifest/artifacts, and no widening.

### DEC-008: Guarded lazy OpenCode adapter with mock-level V2 evidence

Plugin imports of the adapter, core, `yaml`, and `@opencode-ai/plugin` are lazy and guarded so skills/bootstrap never depend on tool availability. V2 tool registration is verified against a documented mock contract only, matching TASK-001 practice; `@opencode-ai/plugin` is declared as a package dependency for the V1 Zod schema.

## Risks

- Adding `@opencode-ai/plugin` as a dependency requires lockfile update and may affect install/offline environments; guarded lazy imports keep the plugin functional if resolution fails.
- `TEST-043` file-list comparison depends on a clean `framework_baseline`; pending uncommitted work from TASK-004/TASK-005 planning must be committed with human approval and the baseline updated before implementation.
- V2 tool API is based on an inferred `ctx.tool.transform` contract; real host compatibility is unverified until a live V2 environment is tested separately.
- The TASK-002 library reads files internally to compute hashes; the core performs a second verified content read and rejects changed content as `invalid_manifest`. A true single-read guarantee would require changing TASK-002, which is out of scope.
- The hash-verification reader duplicates containment logic from `context-manifest.js` because the library helper is private; contract requires equivalent realpath containment and tests for traversal/symlink/non-file cases (`TEST-039`).
- Windows behavior is verified through host-independent path-form tests on any host; actual Windows shell execution remains a manual/QA check.
