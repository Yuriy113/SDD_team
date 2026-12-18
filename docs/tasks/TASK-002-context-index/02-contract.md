# Архитектурный контракт: Task Index and Context Manifests

**Статус:** architecture draft v0.3  
**Задача:** TASK-002  
**Спецификация:** `01-spec.md` draft v0.2  
**Requirements gate:** approved 2026-12-18  
**Architecture approval:** approved 2026-12-18  
**Implementation authorization:** approved for PLAN-001–PLAN-005

## Архитектура

Слой состоит из четырёх компонентов.

| Компонент | Ответственность |
|---|---|
| `TaskIndexReader` | читает и валидирует `00-task.yaml` |
| `ArtifactResolver` | разрешает artifact IDs, пути и traceability-связи |
| `ContextSelector` | выбирает артефакты по роли, стадии и связанным ID |
| `ContextManifestWriter` | сохраняет manifest выбора, hashes и exclusions |

Каноническими остаются сами артефакты. Индекс и manifest содержат ссылки и метаданные, но не копируют их содержимое.

## Контракт индекса

```yaml
id: TASK-002
schema_version: 1
state: ARCHITECTURE
artifacts:
  - id: ART-001
    kind: requirements
    artifact_schema_version: 1
    path_type: index
    path: requirements/index.yaml
    members: [ART-010, ART-011]
    status: draft
    version: 1
    requirements: [REQ-017]
traceability:
  requirements:
    - id: REQ-017
      acceptance_criteria: [AC-040]
      artifacts: [ART-001]
```

Обязательные поля индекса:

- `id`, `title`, `level`, `state`, `owner`, `autonomy`;
- `schema_version` — версия схемы task index;
- `artifacts[].id`, `kind`, `path_type`, `path`, `status`, `version`;
- `artifacts[].artifact_schema_version` — версия схемы конкретного типа артефакта;
- `path_type` принимает `file` или `index`. Для `file` hash считается по байтам одного файла. Для `index` hash считается по самому index-файлу, а его `members` перечисляют дочерние file-артефакты явно;
- traceability-связи для требований и связанных объектов;
- `schema_version` обязателен и равен `1` для текущего контракта.

## Policy выбора

Policy выбора версионируется и передаётся в selector как отдельный вход.

```yaml
schema_version: 1
policy_id: context-selection/v1
rules:
  - role: system-analyst
    stage: REQUIREMENTS_REVIEW
    allow_kinds: [requirements, scenarios, constraints, decisions]
    deny_kinds: [implementation, qa-report]
```

Правила выбора применяются в таком порядке:

1. неизвестные role, stage, kind или artifact ID дают ошибку;
2. policy определяет базовый allow-set;
3. task selectors могут только сузить allow-set;
4. explicit deny имеет приоритет над allow;
5. результат сортируется по `artifact_id`, затем по нормализованному POSIX path.

`rules_sha256` содержит hash каждой подключённой role-skill rule и агрегированный hash canonical списка `path` + `sha256`.

## Контракт context manifest

```yaml
schema_version: 1
task: TASK-002
stage: REQUIREMENTS_REVIEW
role: system-analyst
policy_id: context-selection/v1
snapshot:
  task_index_sha256: <hash>
  policy_sha256: <hash>
  rules_sha256: <hash>
include:
  artifact_ids: [ART-001, ART-002]
  paths:
    - requirements/REQ-017.yaml
excluded_context:
  - full_conversation
  - unrelated_artifacts
artifact_hashes:
  - path: requirements/REQ-017.yaml
    sha256: <hash>
```

Manifest обязан хранить роль, стадию, hashes индекса, policy и правил, включённые artifact IDs, разрешённые normalized POSIX paths, hashes файлов, canonical ordering и `excluded_context`. Полный сгенерированный пакет хранится только по явному запросу, для approval, failed review или аудита.

## Поток данных

```text
00-task.yaml
    ↓
TaskIndexReader
    ↓
ArtifactResolver
    ↓
ContextSelector(role, stage, linked IDs, policy)
    ↓
ContextManifestWriter
    ↓
role context package
```

## Покрытие требований

| Требование | Архитектурная ответственность | План | Проверки |
|---|---|---|---|
| REQ-017 | `TaskIndexReader`, schema validator | PLAN-001 | TEST-017 |
| REQ-018 | `ContextSelector`, versioned policy | PLAN-003 | TEST-019, TEST-022 |
| REQ-019 | `ArtifactResolver`, адресные paths/index members | PLAN-002 | TEST-018, TEST-023 |
| REQ-020 | traceability resolver | PLAN-002 | TEST-018 |
| REQ-021 | selector exclusions и manifest diagnostics | PLAN-003, PLAN-004 | TEST-019, TEST-021 |
| REQ-022 | canonical serializer и snapshot hashes | PLAN-004 | TEST-020, TEST-024 |

## Интерфейсы

```js
loadTaskIndex(taskDirectory) -> TaskIndex
resolveArtifacts(index, selectors) -> ResolvedArtifact[]
buildContextManifest({ index, role, stage, selectors, rules }) -> ContextManifest
writeContextManifest(path, manifest) -> void
```

Runtime-адаптеры не должны самостоятельно сканировать весь репозиторий. Они используют resolver и передают role context по manifest.

## Failure modes

- отсутствует `00-task.yaml` — задача не может перейти к context selection;
- отсутствует путь артефакта — зависимый package получает `blocked`, независимые packages продолжают работу;
- неизвестен artifact ID — manifest не создаётся и возвращается список неразрешённых ID;
- hash не совпадает — package помечается `stale` и требует нового manifest;
- отсутствует правило роли — package не создаётся молча с пустым контекстом.

## План реализации

| ID | Работа | Зависимости | Проверка |
|---|---|---|---|
| PLAN-001 | Схема и validator `00-task.yaml` | — | invalid metadata and missing paths |
| PLAN-002 | `TaskIndexReader` и `ArtifactResolver` | PLAN-001 | artifact and traceability resolution |
| PLAN-003 | Versioned context policy and `ContextSelector` | PLAN-002 | role/stage allow, deny and narrowing cases |
| PLAN-004 | `ContextManifestWriter` и hashes | PLAN-002, PLAN-003 | reproducible manifest |
| PLAN-005 | Contract validators, diagnostics and examples | PLAN-004 | malformed inputs and consumer examples |

## Testing requirements

- `TEST-017` validates required index fields and artifact paths.
- `TEST-018` resolves a requirement to linked artifacts.
- `TEST-019` verifies role-specific include/exclude selection.
- `TEST-020` verifies deterministic output for identical hashes.
- `TEST-021` verifies stale and blocked behavior for missing or changed inputs.
- `TEST-022` rejects unknown role, stage, kind and artifact IDs.
- `TEST-023` rejects duplicate IDs, path traversal and malformed manifests.
- `TEST-024` verifies canonical path normalization, ordering and serialization.

## Decisions

### DEC-002: Manifest over full package persistence

Persisting the manifest and hashes is the default. Full rendered context is generated on demand or retained only as approval, failure or audit evidence.

### DEC-003: One cross-layer implementation plan

Backend and frontend tasks remain in one dependency graph so that role-specific packages can be filtered without hiding cross-layer dependencies.

### DEC-004: Explicit schema version fields

`00-task.yaml` получает обязательное `schema_version: 1`. Каждый индексируемый артефакт получает `artifact_schema_version: 1`; его `version` остаётся версией содержимого. Policy и context manifest используют собственные `schema_version` и стабильный `policy_id`. Это разрешает OQ-004 без изменения семантики утверждённых требований и позволяет валидатору отличать несовместимую схему от новой версии содержимого.

## Risks

- слишком свободная схема `kind` может привести к неразрешимым selectors;
- ручное изменение `00-task.yaml` может нарушить traceability;
- разные версии role rules могут сделать manifest невоспроизводимым;
- conflicting allow/deny rules can accidentally widen a role package;
- сборка человекочитаемой СЭ остаётся отдельной задачей и не должна попасть в этот runtime scope.
