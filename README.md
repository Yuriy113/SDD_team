# SDD Skill Pack

A Spec-Driven Development skill pack with an optional OpenCode plugin and a context index library. No CLI. The context library uses the `yaml` package to read task indexes.

## Install in a project

Repository: `https://github.com/Yuriy113/SDD_team.git`

### Option 1 — Manual install

Download/clone the repository into your project and point OpenCode to the downloaded folder. The folder must contain `package.json` and `index.js`.

```bash
cd <project>
git clone https://github.com/Yuriy113/SDD_team.git sdd-framework
```

Add the framework to the project config:

```jsonc
// <project>/opencode.jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["./sdd-framework"]
}
```

OpenCode V1 uses the `plugin` key instead of `plugins`:

```jsonc
{
  "plugin": ["./sdd-framework"]
}
```

The plugin registers `.agents/skills` and injects `.agents/AGENTS.md` automatically. No copying of skills is needed.

### Option 2 — Install via CLI

Run this in the project root:

```bash
opencode plugin add sdd-framework@git+https://github.com/Yuriy113/SDD_team.git
```

OpenCode V1 uses a different command:

```bash
opencode plugin sdd-framework@git+https://github.com/Yuriy113/SDD_team.git
```

Install location:

- OpenCode V1 (`opencode plugin ...`): without `-g`, the entry is added to the project config in the current project; with `-g`, it goes to the global config. Plugin package files are cached by OpenCode, not copied into the project.
- OpenCode V2 (`opencode plugin add ...`): CLI-managed package plugins are global. For one project only, use Option 1 with the project `opencode.jsonc`.

After changing config, restart OpenCode / run `opencode service restart` for V2. Verify by asking the agent to list skills and checking that `spec-driven-development` appears.

## Customization

Roles and skills are extension points. No plugin code changes are needed: OpenCode discovers every `.agents/skills/<skill-id>/SKILL.md`.

### Add a skill (example: `ui-ux-design`)

1. Create `.agents/skills/<skill-id>/SKILL.md` with `name` and `description` in frontmatter. The frontmatter `name` must match the skill folder id and may contain only lowercase letters, numbers, and hyphens (for example `ui-ux-design`); OpenCode rejects other names or names that do not match the folder name. For example, `.agents/skills/ui-ux-design/SKILL.md`:

```markdown
---
name: ui-ux-design
description: Define user flows, interaction states, layout and visual specifications from approved requirements
---

# UI/UX Design

## Purpose
Turn approved requirements into actionable UX/UI design specifications before implementation.

## Procedure
1. Read the approved requirements and constraints; identify affected scenarios and states.
2. Define user flows, layout and interaction behavior for loading, empty, error, success and edge cases.
3. Specify visual tokens, typography, spacing, components and responsive behavior.
4. Document design decisions, open questions and requirement links.
5. Review the design with affected roles and update it after refinement.

## Output
Design specification or linked design artifacts.

## Quality Criteria
- Flows cover all required scenarios and states.
- Layout and interaction rules are implementable and consistent.
- Accessibility and responsive constraints are addressed.
```

2. Add the skill id to the relevant row in the `Roles and Skills` table in `.agents/skills/spec-driven-development/SKILL.md`.

### Add a role (example: Designer)

Steps to add a new role, using a `Designer` role as an example:

1. Create the role's skill directories:
   - `.agents/skills/ui-ux-design/SKILL.md` — user flows, interaction states and visual specifications (example above).
   - `.agents/skills/design-review/SKILL.md` — independent design review against requirements and design specs, following the same frontmatter and section structure.

2. Add the role to the `Roles and Skills` table in `.agents/skills/spec-driven-development/SKILL.md`:

```markdown
| Designer | UX/UI flows, interaction states, visual specifications and design review | `ui-ux-design`, `design-review`, `ui-accessibility` |
```

3. Update the lifecycle stages where the role participates. For `Designer`:
   - add it to `Cross-Functional Review` when UI/UX is affected;
   - let it contribute a design spec during `Architecture & Technical Contracts`;
   - add an independent design review during `Independent Code Review`;
   - add an independence rule if the role reviews work (the reviewer must not review their own design).

4. Check that the new skills appear in OpenCode's skill list. For OpenCode V2, `opencode service restart` reloads plugins and skills.

For project-local roles or skills without changing the framework, place skills in `<project>/.agents/skills/` and describe the role and activation rules in the project's `AGENTS.md`. The framework's entry skill only knows its built-in role mapping unless project instructions extend it.

## Use

### Build a role context manifest

Run `npm install` in the framework directory before using the context library. It reads `00-task.yaml`, follows declared IDs, and hashes only selected files. For example:

```js
import fs from 'node:fs';
import { parse } from 'yaml';
import { loadTaskIndex, resolveArtifacts } from './src/context/artifact-resolver.js';
import { buildContextManifest, writeContextManifest } from './src/context/context-manifest.js';

const taskDirectory = 'docs/tasks/TASK-002-context-index';
const index = loadTaskIndex(taskDirectory);
const policy = parse(fs.readFileSync('examples/context-policy.yaml', 'utf8'));
const artifacts = resolveArtifacts(index, ['REQ-017']);
const manifest = buildContextManifest({
  index, role: 'architect', stage: 'ARCHITECTURE',
  selectors: { ids: ['REQ-017'] }, policy, taskDirectory,
});
writeContextManifest('context-manifest.json', manifest);
```

`artifacts` contains file references, not file contents. The saved JSON is also valid YAML. A manifest can be checked later with `verifyContextManifest` for `current`, `stale`, or `blocked` status.

Ask OpenCode to use the entry skill, for example:

```text
Use spec-driven-development for: add password reset via email
```

With the plugin installed, the bootstrap instructs the agent to load `spec-driven-development` automatically for feature/bugfix work. The skill classifies the task, runs the required lifecycle (requirements → review → contract → approval → implementation → code review → QA → history sync) and loads the relevant role skills (`requirements-elicitation`, `backend-tdd`, `frontend-code-review`, etc.) as needed.

### Simplified workflow and role context

The entry skill uses a simplified single-pass review cycle: one focused review per review stage, the analyst resolves every finding, then the human approves at the gate; no automatic cyclic full review is launched. The canonical task states and lifecycle are defined in `.agents/skills/spec-driven-development/SKILL.md`.

For role work, an agent reads `00-task.yaml`, builds and verifies a context manifest with the context library, and reads only the selected `include.paths` (not the full conversation or unrelated artifacts). The synthetic example in `examples/simplified-workflow/` demonstrates the workflow, role policy and pinned manifests.

Role packages are delivered in live sessions through the portable `role-context.js` command and the OpenCode `sdd_role_context` runtime adapter (V1 and V2 when supported), described in [Role context package](#role-context-package).

### Role context package

Deliver a verified role/stage package from any shell-capable agent:

```bash
node sdd-framework/src/context/role-context.js \
  --task docs/tasks/TASK-005-portable-role-context-delivery \
  --role backend-developer \
  --stage IMPLEMENTATION \
  --policy examples/context-policy.yaml \
  --ids REQ-033,REQ-037 \
  --rules 01-spec.md
```

The command accepts explicit `--task`, `--role`, `--stage`, `--policy`, and optional `--ids`/`--rules` arguments and prints JSON with `status`, the canonical `manifest`, and hash-verified `artifacts`; read only manifest `include.paths`. It performs no writes. In OpenCode, the same behavior is available through the `sdd_role_context` tool (V1 and V2 when the host supports tool transforms). No platform-specific files or plugins are required for Codex, Claude Code, or Cursor.

### Context efficiency and language policy

Every new session follows the minimal-context protocol injected from `.agents/AGENTS.md`: start from `docs/CURRENT-STATE.md` or the active `00-task.yaml`, read only the files and sections needed for the current stage, use grep/offset/limit for large files, delegate broad exploration to a subagent, avoid loading full historical artifacts, keep web fetches targeted, and do not reload an already loaded skill.

Service artifacts are written in English: skills, bootstrap, code, comments, tests, `README.md`, registry, current state, project history, task metadata, changelogs, and review/QA/approval records. Human-facing artifacts such as `01-spec.md` are written in Russian only on explicit human request.

After changing `.agents/AGENTS.md` or the plugin bootstrap, restart OpenCode (or run `opencode service restart` for V2) so new sessions receive the updated injected instructions.

## Repository layout

- `package.json`, `index.js`, `.opencode/plugins/sdd.js` — OpenCode plugin entrypoint (V1 + V2 compatible), registers skills and injects bootstrap from `.agents/AGENTS.md`.
- `.agents/AGENTS.md` — SDD activation instructions (also used as plugin bootstrap).
- `.agents/skills/spec-driven-development/SKILL.md` — entry workflow, roles, stages, gates, approvals, change requests.
- `.agents/skills/spec-driven-development/references/artifacts.md` — artifact templates and registry/history formats.
- Role skills: analyst, architect, backend, frontend, QA, backend reviewer, frontend reviewer.
- Common skills: `spec-writing`, `traceability-management`, `decision-records`, `quality-gates`, `changelog-maintenance`.
- `examples/simplified-workflow/` — synthetic fixture of the simplified workflow and role context manifests.
- `test/workflow-docs.test.js`, `test/workflow-fixture.test.js`, `test/extensibility.test.js` — workflow documentation, fixture and extensibility checks.
