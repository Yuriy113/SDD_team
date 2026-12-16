---
name: Performance Review
description: Review backend changes for performance and scalability risks
---

# Performance Review

## Purpose

Catch avoidable performance and scalability problems before acceptance.

## Procedure

1. Review query patterns, indexing and N+1 risks.
2. Check unbounded loops, memory growth and expensive serialization.
3. Review caching, concurrency and resource cleanup.
4. Verify performance requirements from the spec are addressed.
5. Record findings with expected improvement.

## Output

Performance findings in the backend code review report.

## Quality Criteria

- Findings reference concrete code locations.
- Identified risks are linked to requirements or realistic load.
- Recommendations are practical.
