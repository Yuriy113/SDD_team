# SDD Project Instructions

For any feature, bugfix, refactor, or behavior change in this project, use Spec-Driven Development.

1. Load the `spec-driven-development` skill before planning or editing code.
2. Follow its task classification (`small` / `medium` / `large`), canonical task states and lifecycle stages.
3. Do not start implementation until the required requirements/plan approvals exist. Never fabricate human approvals.
4. Load only the role skills relevant to the current stage; reviewers and QA must be independent from implementation authors.
5. Run one focused review per review stage; the analyst resolves findings before human approval; no automatic cyclic full review is launched.
6. For role work, read only the task index `00-task.yaml`, the role/stage manifest with status `current`, and its selected artifact paths; do not pass the full conversation or unrelated artifacts.
7. Record every codebase change in the task changelog and in `docs/project-history/CHANGELOG.md`.
8. Keep docs under `docs/tasks/TASK-###-slug/` using the templates in the `spec-driven-development` skill (`references/artifacts.md`).

If `.agents/skills/` is referenced externally instead of copied, the `spec-driven-development` skill is the entry point for the full workflow.
