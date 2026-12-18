# Specification: Portable Role Context Delivery

**Status:** draft v0.2  
**Task:** TASK-005  
**Level:** large  
**Framework baseline:** `027597b`  
**Autonomy:** Supervised  
**Human approvals:** requirements gate pending

## Goal

Wire the TASK-002 context library into live role-package delivery through a portable Node command that works from any shell-capable agent, and expose the same behavior through a thin OpenCode V1/V2 plugin tool adapter. Agents receive the selected role/stage artifacts with manifest verification instead of reading the whole task directory or the full conversation.

## Context and Scope

The context library (`src/context/*`) can already build, validate, and verify manifests, but it is not used during live sessions. Agents still rely on instructions to read selected artifacts manually. OpenCode plugins cannot serve Codex, Claude Code, Cursor, or other tools because those tools do not load the OpenCode plugin API.

Agreed boundaries (confirmed by the Product Owner during intake):

- Delivery mechanism: a platform-neutral Node script invoked through the shell, plus a thin OpenCode adapter that wraps the same core.
- Core input: explicit CLI arguments; no implicit task/role/stage/policy discovery and no hidden defaults.
- Core output: diagnostic status, manifest, and selected artifact contents on demand per invocation; selected content is not persisted to disk.
- Policy and role rule paths: passed explicitly; no built-in default policy.
- Entry point: a Node script at `src/context/role-context.js`, not a package `bin` alias or standalone CLI product.
- OpenCode adapter: a tool wrapper named `sdd_role_context` with explicit arguments, using the V1 `tool` hook and the V2 tool API when available, degrading safely when the host does not expose that API.
- Other platforms: compatibility is achieved by the portable Node core and instructions in skills/README; no Codex, Claude Code, or Cursor-specific plugins, hooks, or instruction files are created.

### In scope

- Portable role-context command `src/context/role-context.js` over the existing TASK-002 context library.
- Deterministic payload, exit-code mapping, diagnostics, path normalization, and safe failure behavior.
- OpenCode V1/V2 tool adapter in `.opencode/plugins/sdd.js`.
- Agent-facing instructions in exactly `.agents/AGENTS.md`, `.agents/skills/spec-driven-development/SKILL.md`, and root `README.md`.
- Automated tests `TEST-037`–`TEST-043` for the core command, adapter mocks, documentation guard, and docs/history sync.
- Registry, current state, task changelog, and global project history updates.

### Out of scope

- Changing context library behavior, manifest schema, policy schema, or task index schema.
- Session-hook auto-injection of role packages or automatic role/stage detection.
- Global CLI installation or package `bin` entry.
- Platform-specific integrations for Codex, Claude Code, Cursor, or other tools.
- Role-skill-by-role-skill instruction duplication; the entry `SKILL.md` is the single instruction surface for all roles.
- Human-readable specification generation and full context package persistence.

## User Scenarios

1. An agent in OpenCode, Codex, Claude Code, or Cursor starts role work for a task and calls `node src/context/role-context.js` (or the installed framework copy) with explicit `--task`, `--role`, `--stage`, `--policy`, and optional `--ids`/`--rules`. On success it receives the manifest and selected artifact contents.
2. An agent calls the command with a malformed argument list, unknown selector, unknown role/stage, missing artifact or rule file, hash mismatch, or malformed policy. The command exits non-zero with a structured diagnostic, returns no artifact contents, and the agent stops instead of widening the context.
3. An OpenCode V1 session calls the `sdd_role_context` tool. The plugin exposes the same arguments and returns the same semantic payload as the portable core.
4. An OpenCode V2 host exposes `ctx.tool.transform`. The adapter registers the same tool; when the host does not expose it, skills and bootstrap still work and the plugin does not fail.
5. A maintainer runs `npm test` and sees coverage for successful delivery, the closed diagnostic table, determinism, no-write behavior, V1/V2 mock adapter behavior, documentation markers, and docs/history sync.

## Deliverable Contract Summary

The following semantic contract is fixed by this specification; exact field formatting, Zod schema, and V2 mock shape are finalized in `02-contract.md` without changing these semantics.

### Command and arguments

Entry: `src/context/role-context.js`, invoked as `node <framework>/src/context/role-context.js`.

| Argument | Required | Semantics |
|---|---|---|
| `--task <dir>` | yes | Task directory containing `00-task.yaml`; resolved relative to current working directory or absolute; must exist as a directory. |
| `--role <role>` | yes | Non-empty role identifier used for policy lookup and manifest `role`. |
| `--stage <stage>` | yes | Non-empty stage identifier used for policy lookup and manifest `stage`. |
| `--policy <path>` | yes | Path to a YAML policy file; resolved relative to current working directory or absolute; may be outside the task directory; must be readable and valid policy. |
| `--ids <id,...>` | no | Comma-separated non-empty selector IDs; trimmed entries; duplicates rejected; normalized to sorted unique order before manifest construction. |
| `--rules <path,...>` | no | Comma-separated non-empty task-directory-relative rule paths; duplicates deduplicated by the library; backslashes normalized to `/` before containment; absolute paths and `..` escapes rejected. |

Argument grammar: `--name value` and `--name=value` are accepted; each option may appear at most once; unknown options, positional arguments, missing values, empty values, and empty list items are usage errors (`invalid_arguments`). Values beginning with `-` must use `--name=value`.

### Path and containment rules

- `--task` and `--policy` are host paths resolved natively (macOS/Linux/Windows); `--policy` may be outside the task directory because it is an explicit policy input, not a task artifact.
- Artifact paths come from `00-task.yaml`; rule paths come from `--rules`; both must be relative POSIX-contained paths inside the task directory after separator normalization. Manifest paths remain normalized POSIX paths.
- Only the task directory contents (index, selected artifacts, rule files) and the explicitly supplied policy file may be read. No discovery of other directories or config files occurs.

### Output payload

The command writes one JSON object to stdout and nothing else; stderr is empty on handled outcomes. On success, exit code is `0` and the payload is:

```json
{
  "status": "current",
  "manifest": { "schema_version": 1, "task": "TASK-..." },
  "artifacts": [{ "path": "01-spec.md", "sha256": "<hash>", "content": "<file text>" }]
}
```

`status` on success is exactly `"current"`. `manifest` is the canonical manifest produced by the TASK-002 library with its existing fields only. `artifacts` follows `include.paths` order; each `sha256` matches `artifact_hashes` and `content` is the UTF-8 text read from that file. Selected content is read once through the same containment rule and verified against the manifest hash before output.

On failure, `manifest` and `artifacts` are absent, and the payload is:

```json
{
  "status": "blocked",
  "diagnostics": [{ "code": "unknown_id", "message": "...", "ids": ["REQ-999"] }]
}
```

Diagnostics may include `path` and `ids` when the failure identifies them. `status` is `"invalid"` for usage/argument errors and `"blocked"` for all other failures.

### Exit codes

- `0`: success (`status: "current"`).
- `2`: usage/argument error (`status: "invalid"`, code `invalid_arguments`).
- `1`: all other blocking failures (`status: "blocked"`).

### Closed diagnostic table

| Code | Status | Exit | Trigger |
|---|---|---|---|
| `invalid_arguments` | invalid | 2 | Missing/unknown/duplicate/empty option, missing/empty value, positional argument, malformed list, duplicate selector ID |
| `missing_task_index` | blocked | 1 | Task directory has no readable `00-task.yaml` |
| `invalid_task_yaml` | blocked | 1 | Malformed or schema-invalid task index |
| `invalid_policy` | blocked | 1 | Policy path missing/unreadable or policy YAML/schema invalid |
| `unknown_role_stage` | blocked | 1 | No policy rule for role/stage |
| `unknown_kind` | blocked | 1 | Task index contains an unknown artifact kind |
| `invalid_selectors` | blocked | 1 | Selector shape rejected by the library |
| `unknown_id` | blocked | 1 | Selector references an unknown ID |
| `missing_artifact_path` | blocked | 1 | Missing artifact file or rule file |
| `invalid_path` | blocked | 1 | Absolute or otherwise invalid relative artifact/rule path |
| `path_traversal` | blocked | 1 | Artifact/rule path escapes the task directory |
| `cyclic_members` | blocked | 1 | Cyclic index members |
| `invalid_manifest` | blocked | 1 | Manifest validation failed or artifact content hash mismatch |
| `io_error` | blocked | 1 | Unreadable file or other filesystem I/O failure |
| `internal_error` | blocked | 1 | Unexpected failure while loading or executing the core |

Failures use only this table; the implementation must not add silent fallback codes or continue with partial output.

## Requirements

### REQ-033: Portable role-context command

Provide `src/context/role-context.js` that builds and delivers a role context package on demand from a task index using the existing context library, invoked from any shell-capable agent with explicit arguments.

The command accepts only explicit arguments from the contract summary (`--task`, `--role`, `--stage`, `--policy`, optional `--ids`, `--rules`). It must not infer missing inputs from the current directory, environment, bootstrap cache, or configuration files. On success it returns the status payload, canonical manifest, and contents of every included artifact without writing manifest or content files to disk. Optional rule paths apply to `snapshot.rules`/`rules_sha256` exactly as in the TASK-002 library.

#### AC-061: Successful delivery returns manifest and contents

Given a valid task directory, explicit role, stage, and policy path, and optional valid selector IDs and rule paths, when the role-context command runs, then it exits `0`, returns `status: "current"`, the canonical manifest with `include.artifact_ids`, `include.paths`, `excluded_context`, `excluded_artifact_ids`, `artifact_hashes`, and `snapshot` (including `snapshot.rules` when rules are supplied), and returns one artifact entry with matching `path`, `sha256`, and `content` for every `include.paths` entry; no files are created or modified.

#### AC-062: All inputs are explicit and validation is strict

Given the command is invoked with missing, unknown, duplicate, empty, or positional arguments, when it runs, then it exits `2` with `status: "invalid"` and diagnostic `invalid_arguments` and no artifact contents; given a valid task index and sentinel values in environment variables, working directory, bootstrap cache, or config files, when required arguments are omitted, the command still fails with the same `invalid_arguments` diagnostic and does not read or infer those sources.

### REQ-034: Deterministic diagnostics and safe failure behavior

The command maps every failure from the context library, policy loading, path handling, argument parsing, and I/O to the closed diagnostic table, preserving library codes and offending IDs/paths. On any blocking failure the command returns no manifest or artifact contents, does not widen the package to all task artifacts or the full task directory, does not modify the task index or any artifact, and exits non-zero.

#### AC-063: Closed diagnostic table is enforced without contents

Given any trigger from the closed diagnostic table in the contract summary (usage error, missing/malformed task index, missing/malformed policy, unknown role/stage or kind, invalid selectors, unknown ID, missing or invalid artifact/rule path, path traversal, cyclic members, hash mismatch, I/O error), when the command runs, then it exits with the table's exit code, returns the table's `status` and `code` with offending `ids`/`path` where identified, and returns no `manifest` or `artifacts`.

#### AC-064: No silent widening, partial output, or stale package

Given a successful selection, when the payload is produced, then excluded artifact IDs appear only in `excluded_artifact_ids` and never in `include.paths` or `artifacts`; given any failure, when the payload is produced, then no partial manifest or artifact content is emitted and no fallback to the full task directory or all artifacts occurs. Live delivery builds a fresh `current` package per invocation and never emits a cached or `stale` package.

### REQ-035: OpenCode V1/V2 tool adapter

Expose the core delivery behavior in the OpenCode plugin as tool `sdd_role_context` with arguments named `task`, `role`, `stage`, `policy`, and optional `ids`, `rules`, using the same semantics as the CLI. On V1, register the tool through the plugin `tool` hook. On V2, register the same tool only when the host exposes `ctx.tool.transform`; otherwise skip tool registration without error. V2 verification is mock-adapter evidence only, not a claim of verified live V2 host compatibility.

The plugin entry must remain loadable when the context core, `yaml`, or `@opencode-ai/plugin` is unavailable: adapter imports are lazy and guarded, and skill registration and bootstrap injection continue to work. The adapter returns the same semantic payload as the core; blocked diagnostics are returned as structured payload, not uncaught exceptions.

#### AC-065: V1 adapter exposes the tool with core parity

Given a V1-compatible plugin host mock with tool registration and a valid task/policy input, when `SddPlugin` is loaded and the registered `sdd_role_context` tool is invoked, then it returns the same status, manifest, and artifacts payload as the core for success and the same status, diagnostics, and no-contents payload for representative blocked cases covering usage, unknown role/stage, unknown ID, missing path, policy failure, and hash mismatch; adapter arguments map identically to CLI semantics.

#### AC-066: V2 adapter registers when supported and degrades safely

Given a V2-compatible host mock with `ctx.tool.transform`, when `setup` runs, then `sdd_role_context` is added through the tool transform; when the mock lacks `ctx.tool`, then setup resolves without throwing or uncaught rejection, `ctx.skill.transform` and `ctx.session.hook` are still called, and no tool is registered. Given the plugin host mock without `yaml`/core/SDK availability, loading the plugin still registers skills/bootstrap from the host's perspective.

### REQ-036: Agent-facing usage instructions

Update exactly these files: `.agents/AGENTS.md`, `.agents/skills/spec-driven-development/SKILL.md`, and root `README.md`.

Bootstrap and entry skill must contain a marked block `sdd:role-context-delivery` instructing agents to: call `node <framework>/src/context/role-context.js` (or the OpenCode `sdd_role_context` tool) with explicit `--task`, `--role`, `--stage`, `--policy`, and optional `--ids`/`--rules`; read only the manifest `include.paths`; verify included content against `artifact_hashes` when reading files directly; stop and report the diagnostic on blocking errors instead of widening context. Root README must document a concrete command example, the tool, and the portability statement for Codex/Claude Code/Cursor.

#### AC-067: Bootstrap and entry skill instructions are present and machine-checked

Given `.agents/AGENTS.md` and `.agents/skills/spec-driven-development/SKILL.md`, when the automated documentation test runs, then both contain the `sdd:role-context-delivery` marked block with tokens for `role-context.js`, `sdd_role_context`, explicit arguments (`--task`, `--role`, `--stage`, `--policy`), read-only `include.paths`, `artifact_hashes` verification, and stop-on-diagnostics/no-widening; removing a required token causes the test to fail.

#### AC-068: Root README documents portable and OpenCode usage

Given root `README.md`, when the automated documentation test checks its role-context section, then it contains a runnable command example with the contract flags, the OpenCode `sdd_role_context` tool, and the statement that no platform-specific files or plugins are required for Codex, Claude Code, or Cursor; removing one of these elements causes the test to fail.

### REQ-037: Automated verification

Add automated tests `TEST-037`–`TEST-043` integrated into `npm test`, and maintain a traceability plan mapping every acceptance criterion to at least one `TEST-###` in `02-contract.md`, the QA report, and the registry.

Testing plan:

| Test ID | Coverage |
|---|---|
| `TEST-037` | Core success delivery: manifest, artifacts, optional selectors/rules, POSIX manifest paths |
| `TEST-038` | Explicit arguments, usage boundaries, sentinel non-inference, Windows separator normalization |
| `TEST-039` | Closed diagnostic table, no contents, no widening, hash mismatch, I/O and policy/rule path failures |
| `TEST-040` | Determinism across runs/cwd/env/selector permutations and no-write tree snapshot verification |
| `TEST-041` | OpenCode V1/V2 mock adapter parity, graceful degradation, plugin loadability, existing behavior regression |
| `TEST-042` | Documentation marker guard for bootstrap, entry skill, and README (positive and negative) |
| `TEST-043` | Registry, current state, task changelog, and global history synchronization checks |

#### AC-069: Core command tests cover success, diagnostics, determinism, and no writes

Given the test suite, when `npm test` runs, then `TEST-037`–`TEST-040` cover successful manifest/content delivery with selectors and rules, every diagnostic table row, byte-identical output for identical inputs across repeated runs, different working directories/environments, and selector/rule permutations, and identical fixture and repository tree snapshots (paths, content hashes, and mtimes) before and after success and failure runs; test fixtures are not exempt from no-write checks and any allowed temporary write must be under the OS temp directory outside the repository and task fixtures.

#### AC-070: Adapter, documentation, and sync tests pass

Given the test suite, when `npm test` runs, then `TEST-041` verifies V1 and V2 mock adapter registration, payload parity, graceful degradation, plugin loadability without optional dependencies, and existing bootstrap/skill/child-session behavior; `TEST-042` verifies documentation markers and fails when a required token is missing; `TEST-043` verifies registry, current state, and changelog synchronization.

#### AC-071: Every acceptance criterion has test traceability

Given the contract testing plan, QA report, and registry after implementation, when they are inspected by the automated traceability test, then every `AC-061`–`AC-073` maps to at least one `TEST-037`–`TEST-043` and every listed test maps back to at least one acceptance criterion.

### REQ-038: Documentation, traceability, and history sync

Update the specification registry, `docs/CURRENT-STATE.md`, the task changelog, and `docs/project-history/CHANGELOG.md` to reflect the delivered behavior and verification evidence.

#### AC-072: Registry and current state link requirements to evidence

Given `docs/specification-registry.yaml` and `docs/CURRENT-STATE.md` after implementation, when `TEST-043` checks them, then registry entries for REQ-033–REQ-038 exist with `tasks: [TASK-005]`, non-empty `tests` drawn from `TEST-037`–`TEST-043`, and existing `evidence` paths; `docs/CURRENT-STATE.md` contains a defined role-context capability section naming the portable command/tool and an explicit follow-ups list.

#### AC-073: Every changed file is recorded

Given `03-changelog.md` and `docs/project-history/CHANGELOG.md`, when `TEST-043` checks them, then the TASK-005 file-change table lists every file changed in the implementation diff, and the global `TASK-005` entry includes requirements, tests, and verification commands.

## Non-Functional Requirements

- Node ESM compatible with the existing package; reuse the existing `yaml` dependency and context library; add no new required runtime dependency beyond what the OpenCode adapter requires and guards.
- Deterministic output: identical explicit inputs produce byte-identical stdout payloads, diagnostics, and exit codes across repeated runs, working directories, environments, and permutations of optional selectors/rule paths; no time-, random-, or environment-dependent fields.
- Delivery performs no writes to the repository or task directory; only stdout output is produced, and test fixtures are not exempt from the no-write assertion.
- Path containment and path traversal protections of the context library remain enforced; `--task`/`--policy` are explicit host paths, all artifact and rule paths stay task-contained, and manifest paths are normalized POSIX.
- Works on macOS, Linux, and Windows shells through explicit argument passing; backslash separators in task-relative rule arguments are normalized before containment.
- The plugin remains loadable when context tool registration is unavailable or context inputs are invalid.

## Edge Cases

- Unknown or missing role/stage policy rule → `unknown_role_stage` diagnostic, no contents.
- Unknown selector ID, malformed or duplicate selector IDs → `unknown_id` or `invalid_arguments`/`invalid_selectors` per diagnostic table, no contents.
- Missing task index, missing artifact file, or missing rule file → `missing_task_index`/`missing_artifact_path`, no contents; failed delivery does not modify the task index or other artifacts.
- Path traversal, absolute rule path, or a path escaping containment → after normalization of backslash separators for task-relative rule paths, rejected with `path_traversal` or `invalid_path`; benign task-relative backslash-separated rule paths are normalized to POSIX separators and accepted; no files outside the task directory are read; policy file is the only allowed external read.
- Policy path missing, unreadable, or malformed → `invalid_policy`; no default policy is used.
- Corrupt artifact content or read failure after manifest build → `invalid_manifest` or `io_error`, no contents.
- Identical inputs produce byte-identical payloads; selector order and rule path order permutations produce the same canonical output.
- OpenCode host without V2 `ctx.tool.transform` → tool registration skipped, setup resolves normally, skills/bootstrap unaffected.
- Plugin host without `yaml`, context core, or `@opencode-ai/plugin` → plugin loads, skills/bootstrap unaffected, tool unavailable or returns `internal_error`.
- Diagnostics are always the only stdout content on failure; no partial manifest or artifacts are emitted.

## Open Questions

- OQ-001 (owner: architect, target: `02-contract.md`): exact JSON field names/serialization formatting for manifest and artifact entries, keeping the semantic fields in the contract summary.
- OQ-002 (owner: architect, target: `02-contract.md`): exact V1 Zod argument schema and tool argument mapping, preserving CLI argument semantics and parity.
- OQ-003 (owner: architect, target: `02-contract.md`): exact V2 mock adapter interface and `ctx.tool.transform` registration shape, explicitly labeled mock-only evidence.
