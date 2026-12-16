---
name: API Contract
description: Define APIs, DTOs, errors and integration contracts precisely
---

# API Contract

## Purpose

Specify interfaces sufficiently for parallel backend/frontend implementation.

## Procedure

1. Define endpoints or operations, request/response DTOs and validation rules.
2. Specify status codes, error shapes and failure behavior.
3. Document authentication, authorization and idempotency where relevant.
4. Assign `CONTRACT-###` identifiers and link requirements.
5. Check consistency with existing contracts.

## Output

Contract sections in `02-contract.md` with `CONTRACT-###` IDs and DTO schemas.

## Quality Criteria

- Request/response schemas are unambiguous.
- Error cases and boundaries are defined.
- Backend and frontend can implement independently from the contract.
