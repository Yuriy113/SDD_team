---
name: Backend Code Review
description: Review backend implementation against contracts, architecture and quality standards
---

# Backend Code Review

## Purpose

Independently assess engineering quality and contract compliance of backend code.

## Procedure

1. Pin the reviewed versions (spec, contract, changelog, diff, test results).
2. Verify contract and architecture compliance, business logic and error handling.
3. Review tests for meaningful coverage.
4. Record findings with severity, location, description, rationale and expected result.
5. Re-check developer fixes and update finding statuses; do not edit code.

## Output

`reviews/backend-code-review.md` report with verdict and findings.

## Quality Criteria

- Findings are actionable and evidence-based.
- No blocking finding is left without status.
- Review scope and versions are recorded.
