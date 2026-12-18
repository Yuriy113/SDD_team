# История задачи

## Краткое описание

Создан draft-пакет TASK-002 для task index, traceability и role-specific context manifests.

## Связанные требования

REQ-017–REQ-022 (draft v0.2; AC-040–AC-045).

## Refinement v0.2

- Формализованы versioned policy выбора по role и stage, precedence allow/deny и narrowing selectors.
- Уточнена семантика `path_type` для file и index-артефактов без неявного hash каталогов.
- Расширена traceability-схема для AC, scenarios, decisions и constraints.
- Добавлены canonical ordering, нормализация POSIX paths и негативные тесты.
- Убрана CLI/API реализация из scope TASK-002.

## Architecture draft v0.3

- Уточнены обязательные `schema_version` для task index, policy и context manifest и `artifact_schema_version` для индексируемых артефактов.
- Зафиксировано решение DEC-004 по OQ-004 без изменения утверждённой семантики требований.
- Добавлена таблица покрытия REQ → компонент → план → тест.

## Изменённые файлы

| Файл | Изменение |
|---|---|
| `00-task.yaml` | Метаданные TASK-002, approvals и состояние `DONE`. |
| `01-spec.md` | Draft требований для индекса и context manifests. |
| `02-contract.md` | Architecture draft v0.3: компоненты, интерфейсы, failure modes, покрытие требований и implementation plan. |
| `03-changelog.md` | История создания задачи. |
| `reviews/RESOLUTION.md` | Resolution первого focused review и статус requirements gate. |
| `reviews/PLAN-VERIFICATION.md` | Lightweight проверка архитектурного плана. |
| `approvals/requirements-gate.yaml` | Human approval перехода к архитектуре. |
| `approvals/architecture-gate.yaml` | Human approval архитектуры и implementation plan. |
| `src/context/task-index.js` | Реализация PLAN-001: dependency-free validator task index. |
| `test/task-index.test.js` | Тесты обязательных полей, ссылок, путей и ошибок validator. |
| `package.json` | Добавлен стандартный `npm test` через Node test runner. |
| `package-lock.json` | Зафиксирована зависимость `yaml` для чтения индекса. |
| `.gitignore` | Исключён установленный `node_modules/`. |
| `src/context/artifact-resolver.js` | Реализация PLAN-002: чтение YAML и разрешение ID, связей и members. |
| `test/artifact-resolver.test.js` | Проверки адресного поиска, ошибок YAML/ID и отсутствующих файлов. |
| `README.md` | Уточнена информация о зависимости context library. |
| `src/context/context-selector.js` | Реализация PLAN-003: versioned role/stage policy и сужающие selectors. |
| `src/context/context-manifest.js` | Реализация PLAN-004/005: hashes, canonical bytes, запись и проверка manifest. |
| `test/context-selector.test.js`, `test/context-manifest.test.js` | Проверки выбора, воспроизводимости, stale/blocked и malformed inputs. |
| `examples/context-policy.yaml` | Минимальная versioned policy для примера использования. |
| `reviews/CODE-QA.md`, `reviews/CODE-QA-RECHECK.md` | Один независимый review и адресная перепроверка замечаний. |
| `04-qa-report.md` | Независимая проверка AC-040–AC-045 и итоговый QA verdict. |
| `approvals/final-approval.yaml` | Human final approval с hashes проверенных артефактов и реализации. |
| `docs/CURRENT-STATE.md`, `docs/README.md` | Точка восстановления контекста после завершения TASK-002 и ссылка на неё. |

## Решения

- Каноническими остаются артефакты, индекс и manifests содержат ссылки и hashes.
- Полный context package не сохраняется по умолчанию.
- Генерируется один cross-layer implementation plan, а role packages строятся фильтрацией.
- Human approval requirements gate и architecture gate получены; реализация разрешена только в рамках утверждённого плана.

## Проверки

- Первый focused review выявил 5 направлений уточнения; они разрешены в draft v0.2.
- Human approval requirements gate получен; задача переведена в `ARCHITECTURE`. Реализация пока не авторизована.
- Architecture draft v0.3 зафиксировал DEC-004; требуется plan verification.
- Lightweight plan verification завершена без blocking findings; ожидается human approval архитектуры.
- Human approval архитектуры и implementation plan получен; задача переведена в `IMPLEMENTATION`.

## PLAN-001 implementation

- Добавлен `validateTaskIndex` и `assertValidTaskIndex` без runtime-зависимостей.
- Проверяются schema/version, task metadata, artifact IDs, `path_type`, POSIX paths, index members, traceability references и optional filesystem paths.
- `npm test`: 5 тестов прошли.

## PLAN-002 implementation

- Добавлены `loadTaskIndex`, `resolveArtifacts` и `resolveTraceability` с адресным поиском без чтения содержимого артефактов.
- Из `00-task.yaml` убраны некорректные task-relative пути к файлам кода; версии артефактов записаны строками для валидации.
- Для чтения YAML добавлена зависимость `yaml`; `npm test`: 11 тестов прошли.

## PLAN-003–PLAN-005 implementation

- Добавлены versioned policy по role/stage, allow/deny precedence и narrowing selectors.
- Context manifest фиксирует hashes индекса, policy, правил и выбранных файлов; canonical JSON bytes воспроизводимы.
- Добавлены проверка `current`/`stale`/`blocked`, диагностика malformed manifest и пример policy/использования.
- Runtime adapters и CLI остаются вне scope TASK-002.
- Проверка реализации: `npm test` — 21 тест прошёл; реальный TASK-002 manifest для архитектора по REQ-017 содержит только `01-spec.md` и имеет статус `current`.
- Исправлена опечатка в SHA-256 `01-spec.md` в requirements approval metadata; hashes обоих approval gates теперь совпадают с файлами.
- По CODE-QA исправлены проверка dangling traceability IDs, containment symlink и валидация путей готового manifest; добавлены адресные регрессионные тесты.
- Targeted recheck и QA пройдены; docs/registry синхронизированы, задача передана на final human approval.
- Human final approval получен в чате; TASK-002 завершена в пределах утверждённого scope библиотеки.
- Добавлен краткий handoff после TASK-002: завершённое состояние и предлагаемый, ещё не утверждённый следующий шаг.
