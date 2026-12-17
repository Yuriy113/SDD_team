# Cross-Functional Review — Framework Manager

- **Reviewer role:** Framework Manager
- **Author role(s):** System Analyst
- **Reviewed version / SHA-256:** draft v0.2 / `9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`
- **Source workflow:** `.agents/skills/spec-driven-development/SKILL.md` and `references/artifacts.md`
- **Verdict:** `changes-requested`
- **Independence:** separate review context; no other reviewer findings were provided.

## Findings

### FM-001 — Baseline metadata do not identify the applied workflow and configuration

- **Severity:** MAJOR
- **Location:** REQ-001, AC-001, task metadata
- **Rationale:** A framework commit alone may not identify the workflow/skills and autonomy configuration used, while the task template has no agreed source for all baseline data.
- **Expected:** Define canonical fields/source for framework baseline, workflow/skill version, autonomy and stage, consistent with `00-task.yaml`.
- **Status:** open

### FM-002 — SDD activation lacks task-level classification boundaries

- **Severity:** MAJOR
- **Location:** REQ-008, AC-018–AC-019
- **Rationale:** “All work” and “other behavior changes” do not specify task association, existing tasks, small changes or multi-task requests and may trigger inconsistent lifecycle behavior.
- **Expected:** Define minimum request-to-task and task-level lifecycle rules, retaining the informational-request exception.
- **Status:** open

### FM-003 — Child reviewer independence is a principle, not a verifiable boundary

- **Severity:** MAJOR
- **Location:** REQ-009, AC-020–AC-021, review plan
- **Rationale:** No checkable point establishes that a reviewer received only a pinned spec and own assignment or when another report may be shared.
- **Expected:** Require the reviewer to record their own conclusion before receiving peer reports or aggregated findings.
- **Status:** open

### FM-004 — Framework Manager's status in the team roster is ambiguous

- **Severity:** MINOR
- **Location:** Organizational decisions; REQ-010 / AC-022
- **Rationale:** Framework Manager is described as optional for consumers and used in SDD_team but is not distinguished as configured, required or assigned for this task.
- **Expected:** Separate project role availability from roles required/assigned to TASK-001.
- **Status:** open

### FM-005 — Task deliverables and depth of V2 support need clearer decomposition

- **Severity:** MINOR
- **Location:** Scope; REQ-005–REQ-006; NFR-001
- **Rationale:** The task combines workflow, roles, docs, registry and adapter compatibility, while V2 evidence is intentionally mock-only. The completion boundary is not summarized by deliverable.
- **Expected:** Map groups of requirements to task deliverables and explicitly label V2 result as adapter/mock verification, not platform compatibility.
- **Status:** open

### FM-006 — Internal-content isolation could include transitive loads

- **Severity:** SUGGESTION
- **Location:** REQ-002, AC-003–AC-004
- **Rationale:** Direct bootstrap content may be safe while links or platform discovery still load internal documents.
- **Expected:** Define bootstrap/context boundary and consider validating transitive references.
- **Status:** open

### FM-007 — Review artifacts should record the pinned version and precede aggregation

- **Severity:** SUGGESTION
- **Location:** Independent review plan
- **Rationale:** Independent reports must be tied to the same hash and collected before findings are aggregated.
- **Expected:** Require each report to record version/hash and only aggregate after all independent reports are returned.
- **Status:** open
