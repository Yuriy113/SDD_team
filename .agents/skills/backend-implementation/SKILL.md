---
name: backend-implementation
description: Implement approved backend behavior and contracts cleanly
---

# Backend Implementation

## Purpose

Implement only approved backend behavior and contracts.

## Procedure

1. Read the approved spec and contract; verify the current version is approved.
2. Implement contract endpoints, business logic and error handling.
3. Link changes to requirement/task IDs and update `03-changelog.md`.
4. Run local checks and tests.
5. If the contract must change, pause and raise a change request instead of changing silently.

## Output

Backend code, tests and updated task changelog.

## Quality Criteria

- Behavior matches acceptance criteria and contracts.
- Errors are handled consistently with the contract.
- No out-of-scope or unapproved behavior changes.
