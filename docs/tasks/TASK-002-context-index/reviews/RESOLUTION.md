# Resolution — TASK-002

- **Проверенная версия:** draft v0.1
- **Актуальная версия:** draft v0.2
- **Статус:** findings первого focused review разрешены; requirements gate approved 2026-12-18; повторный полный review не требуется.

| Finding | Severity | Disposition | Изменение в v0.2 |
|---|---|---|---|
| SA-017 / AR-018 / QA-002 | MAJOR | accepted | Добавлена versioned context policy с role/stage selectors, allow/deny precedence и narrowing rules. |
| SA-018 / AR-017 | MAJOR | accepted | Добавлен `path_type`; directory-like groups используют index с явными `members`, hash считается по файлам. |
| SA-019 / QA-001 | MINOR/MAJOR | accepted | Traceability расширена для requirements, AC, scenarios, decisions, constraints и artifacts. |
| SA-020 / AR-020 / QA-005 | MINOR | accepted | `policy_sha256`, hashes конкретных rule inputs и агрегированный canonical hash включены в manifest. |
| AR-019 / QA-003 | MINOR | accepted | Зафиксированы POSIX normalization, canonical ordering и canonical bytes. |
| QA-004 | MINOR | accepted | Добавлены negative tests для unknown IDs, duplicate IDs, path traversal и malformed manifests. |
| AR-021 | MINOR | accepted | PLAN-005 ограничен validators, diagnostics и examples, runtime CLI/API исключены. |

Повторный полный review не запускается автоматически. Requirements gate и архитектурный контракт v0.3 утверждены человеком после отдельной lightweight plan verification. Задача перешла к реализации в пределах PLAN-001–PLAN-005.
