---
name: Frontend Performance Review
description: Review frontend changes for rendering, bundle and runtime performance risks
---

# Frontend Performance Review

## Purpose

Catch avoidable frontend performance regressions.

## Procedure

1. Review unnecessary re-renders and unstable props/state.
2. Check bundle impact of new dependencies and imports.
3. Review data fetching, caching and loading behavior.
4. Verify performance requirements from the spec are addressed.
5. Record findings with severity and expected improvement.

## Output

Performance findings in the frontend code review report.

## Quality Criteria

- Findings reference concrete components or patterns.
- Recommendations are measurable or testable.
- Risks are linked to requirements when applicable.
