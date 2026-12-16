---
name: Acceptance Criteria
description: Define objective, verifiable acceptance criteria for every requirement
---

# Acceptance Criteria

## Purpose

Make requirements verifiable by QA and reviewers.

## Procedure

1. For each `REQ-###`, write `AC-###` criteria in Given/When/Then or an equally testable form.
2. Cover positive paths, negative paths, boundaries and error behavior.
3. Avoid implementation-specific assertions unless required by constraints.
4. Cross-check criteria against edge cases and non-functional requirements.

## Output

Acceptance criteria sections in `01-spec.md`.

## Quality Criteria

- Each criterion is objectively pass/fail.
- Each requirement has at least one criterion.
- Criteria can be mapped to tests.
