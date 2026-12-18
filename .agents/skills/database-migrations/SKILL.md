---
name: database-migrations
description: Implement safe, reversible database migrations per approved data design
---

# Database Migrations

## Purpose

Apply approved schema changes without data loss or downtime surprises.

## Procedure

1. Verify the migration is specified in the approved contract.
2. Implement forward migration and rollback/recovery strategy.
3. Consider existing data backfill, constraints and locks.
4. Test migration on representative data.
5. Record migration and verification in the task changelog.

## Output

Migration files and verification notes.

## Quality Criteria

- Migration matches the approved data model.
- Rollback or recovery is defined.
- Existing data impact is tested and documented.
