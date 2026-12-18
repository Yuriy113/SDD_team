---
name: spec-refinement
description: Process review findings and refine the specification with recorded rationale
---

# Spec Refinement

## Purpose

Resolve review findings and produce a consistent, approved specification.

## Procedure

1. Read all independent review files and collect findings.
2. For each finding record a disposition: accept, reject with rationale, or request more information.
3. Apply accepted changes to `01-spec.md`, updating version and status.
4. Record dispositions in `reviews/RESOLUTION.md` before requesting human approval.
5. If a change is substantial, run a delta-review of only the changed sections and linked `REQ`/`AC`, updating `reviews/REVIEW-INPUT-MANIFEST.yaml` (`delta_sections`, linked IDs, input sha256). Do not launch an automatic repeated full review.
6. Non-substantial edits (typos, formatting, meaning-preserving clarification) are recorded in the resolution without re-review.
7. Record decisions and update traceability. Discuss key decisions in dialogue with the human.

## Output

Updated spec, decision registry and resolution table for every finding.

## Quality Criteria

- No unresolved `BLOCKER` remains and blocking `MAJOR` findings are resolved.
- Every finding has a documented disposition.
- No automatic cyclic full review is triggered; re-check is limited to fixes or changed sections.
- Changes do not conflict with previously approved decisions without a new decision.
