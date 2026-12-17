# Structural checks before review

- **Task:** TASK-001
- **Spec version:** 1.1
- **Spec SHA-256:** `fd64e524ae7a9c6854b3735bf6de37732e2d5fbbb75d8fef092264993f4868c8`
- **Check set:** `TASK-001-structural-v1.1`
- **Scope:** `01-spec.md`, `00-task.yaml`, `docs/specification-registry.yaml`
- **Tool versions:** ripgrep 16.0.0; Node.js v24.5.0; Ruby 2.6.10; shasum 6.02
- **Exit code:** `0`

## Exact commands

```sh
rg --version
node --version
rg -o '^### REQ-[0-9]{3}:' docs/tasks/TASK-001-bootstrap-skill-compatibility/01-spec.md | sort -u | wc -l
rg -o '^#### AC-[0-9]{3}:' docs/tasks/TASK-001-bootstrap-skill-compatibility/01-spec.md | sort -u | wc -l
rg -q '^  - id: REQ-016$' docs/specification-registry.yaml
rg -q 'docs/tasks/TASK-001-bootstrap-skill-compatibility/01-spec.md' docs/specification-registry.yaml
ruby -e 'require "yaml"; YAML.load_file("docs/tasks/TASK-001-bootstrap-skill-compatibility/00-task.yaml"); YAML.load_file("docs/specification-registry.yaml"); YAML.load_file("docs/tasks/TASK-001-bootstrap-skill-compatibility/reviews/REVIEW-SCOPE.yaml"); YAML.load_file("docs/tasks/TASK-001-bootstrap-skill-compatibility/reviews/REVIEW-INPUT-MANIFEST.yaml")'
shasum -a 256 docs/tasks/TASK-001-bootstrap-skill-compatibility/01-spec.md
```

## Results

- YAML task metadata is present and contains `framework_baseline`, `specification_version`, `state`, `level` and `autonomy`.
- `01-spec.md` contains 16 unique requirements `REQ-001`–`REQ-016`.
- `01-spec.md` contains 39 unique acceptance criteria `AC-001`–`AC-039`.
- Registry paths and registered requirement IDs exist, including `REQ-016`.
- YAML parsing of task metadata, registry, review scope and input manifest completed successfully with exit code `0`.
- Current specification hash matches the review input manifest.
