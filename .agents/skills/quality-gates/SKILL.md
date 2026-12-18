---
name: quality-gates
description: Verify stage gates and record objective evidence before advancing in the SDD workflow
---

# Quality Gates

## Purpose

Apply workflow gate criteria objectively and do not advance while blocking conditions exist.

## Procedure

1. Identify the task level (`small`, `medium`, `large`) and current state in `docs/tasks/<TASK-ID>/00-task.yaml`; use canonical `TASK_STATES` from `src/context/task-index.js`.
2. Confirm all required artifacts for the stage exist and are current.
3. Check required independent reviews: one focused review per review stage, verdict is complete/approved, every finding has a disposition, and no open findings with blocking severity remain. Do not require an automatic repeated full review.
4. Check approvals: human approval artifacts exist for required gates (`human-approval`, `final-approval`) with approver, timestamp and locked artifact versions/hashes. After a focused review, analyst resolution precedes human approval.
5. Run explicit formal checks where available:
   - required IDs and links (`REQ`, `AC`, `CONTRACT`, `TEST`) are present;
   - registry paths exist and traceability links are complete;
   - changed files are listed in the task changelog and global history;
   - approved artifact versions were not modified after approval;
   - role context packages use `00-task.yaml`, a manifest with status `current`, and only selected artifact paths; exclusions are recorded explicitly.
6. Confirm the stage's expert criteria with the responsible roles.
7. Record gate result and evidence. If any blocking condition exists, return work to the appropriate stage instead of advancing.

## Output

Gate result with artifacts checked, findings, evidence and pass/fail conclusion.

## Quality Criteria

- Every gate condition is explicitly checked.
- Evidence is reproducible.
- Blocking findings are not waived by agents.
- Human approval is required where the workflow specifies it and is never fabricated.
- No automatic cyclic full review is required; delta-review covers only substantial changes.
