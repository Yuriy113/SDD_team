---
name: changelog-maintenance
description: Record task and project history for every codebase change in an SDD task
---

# Changelog Maintenance

## Purpose

Maintain accurate two-level history: task changelog and global project change history.

## Procedure

1. Update `docs/tasks/<TASK-ID>/03-changelog.md`: summary, linked requirements, changed files, decisions, verification results and Git references.
2. Keep the changed-files list complete for every codebase file touched (code, tests, config, migrations, infrastructure).
3. Append a `TASK-###` entry to `docs/project-history/CHANGELOG.md` using the template in the `spec-driven-development` skill (`references/artifacts.md`) with date, type, summary, requirements, changes, decisions, Git references, verification and task docs.
4. Compare the actual Git diff with the changelog file list before completing the task; document any out-of-workflow changes.
5. For completed tasks replace placeholder (`pending`) Git references with actual commit/MR/PR references.

## Output

Complete task changelog and global project history entry.

## Quality Criteria

- Every changed codebase file is documented.
- History explains why the change exists and how it was verified.
- No completed task has pending Git references.
- Global history contains an entry for every task that changed the codebase.
