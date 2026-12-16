---
name: Quality Gates
description: Verify stage gates and record objective evidence before advancing in the SDD workflow
---

# Quality Gates

## Purpose

Apply workflow gate criteria objectively and do not advance while blocking conditions exist.

## Procedure

1. Identify the task level (`small`, `medium`, `large`) and current stage in `docs/tasks/<TASK-ID>/00-task.yaml`.
2. Confirm all required artifacts for the stage exist and are current.
3. Check required independent reviews: verdict is complete/approved and no open findings with blocking severity remain.
4. Check approvals: human approval artifacts exist for required gates (`human-approval`, `final-approval`) with approver, timestamp and locked artifact versions/hashes.
5. Run explicit formal checks where available:
   - required IDs and links (`REQ`, `AC`, `CONTRACT`, `TEST`) are present;
   - registry paths exist and traceability links are complete;
   - changed files are listed in the task changelog and global history;
   - approved artifact versions were not modified after approval.
6. Confirm the stage's expert criteria with the responsible roles.
7. Record gate result and evidence. If any blocking condition exists, return work to the appropriate stage instead of advancing.

## Output

Gate result with artifacts checked, findings, evidence and pass/fail conclusion.

## Quality Criteria

- Every gate condition is explicitly checked.
- Evidence is reproducible.
- Blocking findings are not waived by agents.
- Human approval is required where the workflow specifies it and is never fabricated.
