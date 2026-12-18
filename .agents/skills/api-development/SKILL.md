---
name: api-development
description: Implement API endpoints matching the approved contract
---

# API Development

## Purpose

Implement endpoints with exact contract fidelity.

## Procedure

1. Cross-check every endpoint, DTO, status code and error shape against `02-contract.md`.
2. Validate inputs and map errors to the contract.
3. Implement authentication/authorization requirements.
4. Add contract-level tests.
5. Document deviations as change requests, never silent changes.

## Output

API implementation and contract tests.

## Quality Criteria

- Wire format matches the contract.
- Error responses match the contract.
- Authorization rules are enforced.
