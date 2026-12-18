# Resolution — TASK-003

- **Проверенная версия:** draft v0.1 (sha256 `36a84a001eb40ed0714520d2131cbfb1dc709e608cdf0da6ac52ced9a41a059a`)
- **Актуальная версия:** draft v0.2
- **Статус:** findings первого сфокусированного profile review разрешены; повторный полный review не требуется. Требуется lightweight plan verification и human approval перед реализацией.

## Dispositions

| Finding(s) | Severity | Disposition | Изменение в v0.2 |
|---|---|---|---|
| SA F-01 / ARC-01 / QA-001 / QA-009 (NFR-009) | MAJOR | accepted | Добавлена матрица применимости по уровням `small`/`medium`/`large`; закреплён один сфокусированный review на этап проверки, разбор аналитиком до human approval, запрет автоматического полного review; NFR-009 сделан проверяемым через матрицу и QA-чеклист. |
| SA F-01 / ARC-01 / QA-001 (AC-047) | MAJOR | accepted | Определён объективный порог существенного изменения (REQ/AC IDs/смысл, scope, ограничения, CONTRACT/интерфейсы/модель данных, locked gate artifacts); delta-review только изменённых секций и связанных REQ/AC с обновлением `REVIEW-INPUT-MANIFEST.yaml`; несущественные изменения фиксируются в resolution; fixture содержит пример delta-review. |
| SA F-02 / ARC-08 / QA-004 (approvals) | MAJOR | accepted | Fixture approvals объявлены синтетическими: `synthetic: true`, `authoritative: false`, фиксированные даты; fixture вне `docs/tasks` и вне реестра, не является реальным approval. |
| SA F-03 / ARC-04 / ARC-05 / QA-002 / QA-005 | MAJOR | accepted | Role package определён как декларативный manifest + include paths/hashes, проверяемый существующими API `TASK-002`; перечислены коды `ContextResolutionError` и статусы `verifyContextManifest`; запрещено менять библиотеку и вводить новые поля manifest. |
| SA F-04 / ARC-02 / QA-003 | MAJOR | accepted | `TASK_STATES` объявлен источником истины; введены машиночитаемые блоки состояний в `SKILL.md` и `references/artifacts.md`, матрица жизненного цикла, негативный тест на устаревшее имя состояния. |
| SA F-05 / ARC-10 / QA-008 (extensibility) | MAJOR/MINOR | accepted | Перечислены точки расширения (файловая регистрация скиллов и data-driven policy role/stage); добавлен проверяемый тест с временным пользовательским скиллом и новой ролью/стадией без изменения кода. |
| SA F-06 / ARC-05 | MINOR | accepted | Зафиксированы существующие поля manifest (`include.*`, `excluded_context`, `excluded_artifact_ids`, `artifact_hashes`, `snapshot`), правило status `current` и исключение отчётов других ролей. |
| SA F-07 / QA-008 (docs) | MINOR | accepted | Перечислены затрагиваемые скиллы/шаблоны/документы и проверяемые артефакты синхронизации; AC-054 задаёт конкретные условия и сверку списка изменённых файлов с `git diff --name-only`. |
| SA F-08 / ARC-06 / ARC-07 / QA-006 | MINOR | accepted | OQ-005 решён (`examples/simplified-workflow/`), OQ-006 решён (собственная `context-policy.yaml` в каталоге fixture); NFR-010 уточняет LF/UTF-8, фиксированные даты, относительные POSIX-пути, независимость от времени/локали/абсолютных путей и идентичные canonical bytes. |
| SA F-09 / QA-005 | MINOR | accepted | Негативные случаи разделены и привязаны к AC: `artifact_not_allowed`, `denied_artifact_included`, `missing_excluded_listing`, `missing_required_artifact`, `stale`, `blocked`/`missing_artifact_path`; позитивный контроль и неизменность оригинала. |
| ARC-03 / QA-004 (fixture contents) | MAJOR | accepted | Перечислены обязательные артефакты fixture, API проверки (`validateTaskIndex` с `checkPaths`, `loadTaskIndex`, `buildContextManifest`, `verifyContextManifest`), pinned manifests и критерии детерминизма. |
| ARC-09 / QA-004 (package matrix) | MINOR | accepted | Требуется матрица закреплённых role/stage manifests в fixture (закреплённые пакеты, проверяемые как `current`), точный перечень — в `02-contract.md`. |
| QA-007 | MAJOR | accepted | Требование AC-055: матрица `TEST-###` → `AC-046`–`AC-055` в `02-contract.md`, трассировка ограничений и тестов в `00-task.yaml` и реестре. |
| QA-008 (AC-053/054) | MINOR | accepted | AC-053 и AC-054 переписаны в проверяемые условия с конкретными файлами и тестами. |
| QA-009 / NFR-009 | MINOR | accepted | NFR-009 переформулирован в измеримый QA-чеклист и матрицу уровней. |

## Примечания

- Повторный полный requirements review не запускается: v0.2 уточняет и конкретизирует v0.1 в рамках найденных замечаний без расширения согласованного scope.
- Следующие шаги: `02-contract.md` (архитектура, fixture tree, helper/check API, матрица TEST-ID), lightweight plan verification, human approval.
