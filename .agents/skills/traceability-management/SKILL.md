---
name: traceability-management
description: Maintain links between requirements, tasks, contracts, tests and evidence in the SDD specification registry
---

# Traceability Management

## Purpose

Keep the traceability graph complete and current so every requirement can be verified.

## Procedure

1. Read `docs/specification-registry.yaml` and the relevant task artifacts.
2. Link each requirement to specs, tasks, contracts, tests and evidence using stable IDs (`REQ-###`, `TASK-###`, `CONTRACT-###`, `TEST-###`).
3. Check that every registry path points to an existing file and every referenced ID exists in its source document.
4. Identify gaps:
   - approved requirement without task or test;
   - task without requirement or change-request justification;
   - contract ID not present in a linked task contract;
   - test ID not present in QA report/changelog/evidence;
   - completed task with failed QA or open blocking findings.
5. Update the registry during Documentation & History Sync; before acceptance, keep gaps visible as open items.
6. Use `references/artifacts.md` in the `spec-driven-development` skill for the registry format.

## Output

Updated registry entries and a list of remaining traceability gaps.

## Quality Criteria

- All IDs exist in their source documents.
- Registry paths point to existing files.
- No active requirement is left without task and test linkage at acceptance time.
- Completed tasks have passing QA/verification evidence.
