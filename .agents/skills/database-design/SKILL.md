---
name: Database Design
description: Design data models, constraints and migrations with integrity and rollback considerations
---

# Database Design

## Purpose

Define data structures and migration strategy safely.

## Procedure

1. Define entities, fields, types, constraints and indexes.
2. Specify relationships, invariants and data lifecycle.
3. Plan forward and rollback migrations, including existing data impact.
4. Consider query patterns, performance and concurrency.
5. Link data model changes to requirements and contracts.

## Output

Data model and migration sections in `02-contract.md`.

## Quality Criteria

- Constraints enforce required invariants.
- Migration impact on existing data is addressed.
- Rollback or recovery approach is documented.
