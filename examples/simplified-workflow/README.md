# Simplified Workflow Fixture

Synthetic example task used by automated tests. It is **not** a real task, not an active registry entry and contains **no real human approvals**: files under `approvals/` are illustrative samples marked `synthetic: true` and `authoritative: false`.

The example demonstrates the simplified lifecycle:

requirements -> one focused review -> analyst resolution -> sample human approval -> architecture -> implementation -> verification.

`context-policy.yaml`, `rules/` and `manifests/` demonstrate role context packages built from `00-task.yaml` with the `TASK-002` context library.
