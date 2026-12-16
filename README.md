# SDD Skill Pack

A skill-only Spec-Driven Development framework with an optional OpenCode plugin. No CLI, no runtime dependencies.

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

## Use

Ask OpenCode to use the entry skill, for example:

```text
Use spec-driven-development for: add password reset via email
```

With the plugin installed, the bootstrap instructs the agent to load `spec-driven-development` automatically for feature/bugfix work. The skill classifies the task, runs the required lifecycle (requirements → review → contract → approval → implementation → code review → QA → history sync) and loads the relevant role skills (`requirements-elicitation`, `backend-tdd`, `frontend-code-review`, etc.) as needed.

## Repository layout

- `package.json`, `index.js`, `.opencode/plugins/sdd.js` — OpenCode plugin entrypoint (V1 + V2 compatible), registers skills and injects bootstrap from `.agents/AGENTS.md`.
- `.agents/AGENTS.md` — SDD activation instructions (also used as plugin bootstrap).
- `.agents/skills/spec-driven-development/SKILL.md` — entry workflow, roles, stages, gates, approvals, change requests.
- `.agents/skills/spec-driven-development/references/artifacts.md` — artifact templates and registry/history formats.
- Role skills: analyst, architect, backend, frontend, QA, backend reviewer, frontend reviewer.
- Common skills: `spec-writing`, `traceability-management`, `decision-records`, `quality-gates`, `changelog-maintenance`.
