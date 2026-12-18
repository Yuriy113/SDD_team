---
name: decision-records
description: Capture justified and traceable technical and product decisions for an SDD task
---

# Decision Records

## Purpose

Record why a decision was made, its alternatives and its consequences.

## Procedure

1. Assign a stable `DEC-###` ID.
2. Describe context, problem and constraints.
3. List considered options and why they were accepted or rejected.
4. Record consequences, affected requirements/contracts and status (`proposed`, `accepted`, `rejected`, `superseded`).
5. Reference the decision from spec, contract or changelog.

## Output

A decision record placed under `docs/architecture/decisions/DEC-###.md` (or project decision folder) following this structure:

```markdown
# Decision: <Title>

## Context
## Options
## Decision
## Consequences
## Links
```

## Quality Criteria

- Decision is understandable without reading the whole discussion.
- Alternatives and trade-offs are explicit.
- Affected requirement and contract IDs are linked.
