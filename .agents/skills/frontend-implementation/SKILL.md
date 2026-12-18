---
name: frontend-implementation
description: Implement approved frontend behavior, states and user scenarios
---

# Frontend Implementation

## Purpose

Implement user-facing behavior according to the approved spec and contract.

## Procedure

1. Read the approved spec and contract; verify versions.
2. Implement UI states: loading, empty, error, success and edge cases.
3. Integrate strictly via approved API contracts.
4. Update `03-changelog.md` with changed files and requirements.
5. Pause and raise a change request if the contract must change.

## Output

Frontend code, tests and updated task changelog.

## Quality Criteria

- All specified UI states are implemented.
- API usage matches the contract.
- No unapproved behavior changes.
