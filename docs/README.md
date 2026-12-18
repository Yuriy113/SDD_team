# SDD_team Internal Documentation

Documents in `docs/` describe the development and history of SDD_team itself. They are not part of the universal bootstrap and must not be passed automatically to consumer projects.

## Main documents

- [Current state and next step](CURRENT-STATE.md) — entry point for resuming work after a break.
- [Specification and requirement registry](specification-registry.yaml) — navigation links between specifications, requirements, and tasks.
- [Product vision](specifications/product-vision.md) — draft description of the SDD Framework purpose, principles, and direction.
- [Development tasks](tasks/) — requirements, checks, decisions, and history of individual SDD_team tasks.
- [Project history](project-history/CHANGELOG.md) — concise history of SDD_team changes.

## Usage

To start a task, open its metadata and current artifacts under `docs/tasks/`. Read current requirements and decisions from the linked sources named in the task and registry. For day-to-day work, follow the minimal-context protocol in `docs/CURRENT-STATE.md` and `.agents/AGENTS.md`: read only what the current stage needs. This documentation does not replace universal instructions from `.agents/AGENTS.md` and the bundled skills.
