# История изменений SDD_team

## TASK-003 — Final approval

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** человек утвердил итог TASK-003 (включая CR-001: исправление имён всех скиллов и автотест `TEST-035`); задача переведена в `DONE`, approval с locked hashes записан в `approvals/final-approval.yaml`.
- **Требования:** REQ-023–REQ-029, AC-046–AC-057 (accepted).
- **Проверка:** `npm test` — 36/36; QA `passed` (0 defects); code review re-check (CR-001) `approved`.

## TASK-003 — CR-001 code review approved, QA addendum passed, docs sync

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** code review CR-001 завершён исправлением findings и re-check (`approved`); QA addendum в `04-qa-report.md` подтвердил AC-056/AC-057 и `TEST-035` (`passed`, 0 defects, `npm test` 36/36); `CURRENT-STATE.md`, changelog и трассировка синхронизированы. Задача в состоянии `FINAL_APPROVAL`, ожидается human final approval.
- **Требования:** REQ-029, AC-056, AC-057.
- **Проверка:** `npm test` — 36/36; `reviews/CR-001-CODE-REVIEW-RECHECK.md`; `04-qa-report.md` (CR-001 QA Addendum).

## TASK-003 — CR-001 skill naming and automated validation

- **Дата:** 2026-12-18
- **Тип:** `BUGFIX`
- **Краткое описание:** по CR-001 (запрос человека на final approval) frontmatter `name` всех 32 скиллов приведён к id каталога (lowercase-hyphen), обновлены правило и пример в README, добавлены `test/helpers/skill-frontmatter.js` и `test/skill-frontmatter.test.js` (`TEST-035` с негативными кейсами), `TEST-033`/`TEST-034` расширены до REQ-029/AC-056/AC-057, обновлены реестр и трассировка.
- **Требования:** REQ-029, AC-056, AC-057, NFR-011.
- **Решения:** DEC-009.
- **Проверка:** `npm test` — 36/36; delta-review CR-001 approved; ожидаются code review re-check и QA addendum.

## TASK-003 — Independent QA passed and docs sync

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** независимый code review re-check подтвердил исправления (`approved`); независимая QA-проверка подтвердила AC-046–AC-055 (`passed`, 0 defects, `npm test` 33/33); документация, реестр, история и changelog синхронизированы. Задача в состоянии `FINAL_APPROVAL`, ожидается human final approval.
- **Требования:** REQ-023–REQ-028, NFR-009–NFR-011.
- **Проверка:** `04-qa-report.md`; `reviews/CODE-REVIEW-RECHECK.md`; `npm test` — 33/33.

## TASK-003 — Code review fixes

- **Дата:** 2026-12-18
- **Тип:** `REFACTOR`
- **Краткое описание:** по findings независимого code review усилены проверки: `checkRolePackage` проверяет mapping ID/path, SHA-256 файлов и статус `current`; добавлены негативные проверки путей и tampered manifests; TEST-033 сравнивает точное множество файлов changelog без зависимости от verification-артефактов; обновлены synthetic approvals-валидация, SKILL.md и `CURRENT-STATE.md`. Finding F-08 (статус draft в locked spec/contract) отклонён с обоснованием сохранения approval hashes.
- **Требования:** REQ-023–REQ-028, NFR-010.
- **Проверка:** `npm test` — 33/33; ожидается re-check code review.

## TASK-003 — Implementation PLAN-006–PLAN-009

- **Дата:** 2026-12-18
- **Тип:** `FEATURE`
- **Краткое описание:** обновлены скиллы workflow (`sdd:review-cycle`, `sdd:task-states`, `sdd:lifecycle`, `sdd:extensibility`, процедура ролевого пакета), шаблоны артефактов и связанные скиллы; создан синтетический fixture `examples/simplified-workflow/` с policy, правилами, sample approvals и pinned manifests; добавлены helper'ы и тесты `TEST-025`–`TEST-034`.
- **Требования:** REQ-023–REQ-028, NFR-009–NFR-011.
- **Решения:** DEC-005–DEC-008.
- **Проверка:** `npm test` — 33/33 (21 существующий тест `TASK-002` + 12 новых проверок workflow/fixture/extensibility); независимый code review выявил findings, исправления внесены и проверены.

## TASK-003 — Plan verification and contract v0.3

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** проведена lightweight plan verification (CHANGES_REQUIRED), findings F-01–F-09 и residual gaps разрешены в `02-contract.md` v0.3 и `01-spec.md` v0.3 (совместимость AC-055 с `validateTaskIndex`, fixture artifact IDs `CONTRACT-FX-001`/`TEST-FX-001`, TEST-032 расширяемость, `baseDirectory`, детерминизм времени/локали, приоритет кодов helper'а, lifecycle markers, селекторы). Target re-check: `READY_FOR_HUMAN_APPROVAL`.
- **Требования:** REQ-023–REQ-028 (draft v0.3), NFR-009–NFR-011.
- **Проверка:** human approval ещё не получен; реализация не начата.

## TASK-003 — Architecture contract and implementation plan

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** создан `02-contract.md` v0.1: контракты нормативных блоков review/state, процедура ролевого пакета на существующих API, структура fixture `examples/simplified-workflow/`, helper-контракты, матрица `TEST-025`–`TEST-034`, план PLAN-006–PLAN-010 и решения DEC-005–DEC-008.
- **Требования:** REQ-023–REQ-028 (draft v0.2), NFR-009–NFR-011.
- **Проверка:** запланирована lightweight plan verification; human approval отсутствует.

## TASK-003 — Review resolution and requirements v0.2

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** проведён один сфокусированный profile review (system-analyst, architect, qa); findings разрешены в `reviews/RESOLUTION.md`, спецификация обновлена до v0.2: матрица уровней и правило одного review, порог существенности и delta-review, role package через существующие API/статусы `TASK-002`, канонические состояния, структура fixture и негативные проверки, расширяемость, трассировка TEST-ID.
- **Требования:** REQ-023–REQ-028 (draft v0.2).
- **Проверка:** повторный полный review не запускался; требуется lightweight plan verification и human approval.

## TASK-003 — Draft simplified workflow requirements

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** созданы draft-требования TASK-003: упрощённый цикл review и утверждения, контекстно-минимальная передача артефактов в workflow, единые имена состояний, сквозной fixture и автопроверка, расширяемость ролей и скиллов, синхронизация документации.
- **Требования:** REQ-023–REQ-028 (draft v0.1).
- **Проверка:** задача создана в состоянии `REQUIREMENTS_DRAFT`; human approval отсутствует.

## TASK-002 — Handoff после завершения

- **Дата:** 2026-12-18
- **Тип:** `DOCS`
- **Краткое описание:** добавлена точка входа `docs/CURRENT-STATE.md` со статусом TASK-002 и предложением следующего шага для возобновления работы без истории чата.
- **Проверка:** следующий шаг явно отмечен как предложение, а не утверждённая задача.

## TASK-002 — Final approval

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** человек утвердил результат TASK-002; задача переведена в `DONE`.
- **Требования:** REQ-017–REQ-022 (accepted).
- **Проверка:** итоговый approval и hashes записаны в `approvals/final-approval.yaml`; QA по AC-040–AC-045 пройден, `npm test` — 21/21.

## TASK-002 — Draft task index and context manifests

- **Дата:** 2026-12-17
- **Тип:** `FEATURE`
- **Краткое описание:** создан draft требований и технического контракта для машинного индекса задачи, traceability и role-specific context manifests.
- **Требования:** REQ-017–REQ-022 (draft v0.1).
- **Проверка:** контракт содержит компоненты, интерфейсы, failure modes, план реализации и тестовые требования; human approval отсутствует.

## TASK-002 — Refinement of context selection contract

- **Дата:** 2026-12-17
- **Тип:** `CHORE`
- **Краткое описание:** findings focused review разрешены в draft v0.2 через versioned role/stage policy, явную семантику file/index artifacts, расширенную traceability и deterministic manifests.
- **Требования:** REQ-017–REQ-022 (draft v0.2).
- **Проверка:** System Analyst, Architect и QA завершили один focused review; все findings получили disposition в `reviews/RESOLUTION.md`; human approval отсутствует.

## TASK-002 — Requirements gate approval

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** requirements gate для TASK-002 утверждён человеком; задача переведена из `REQUIREMENTS` в `ARCHITECTURE`.
- **Требования:** REQ-017–REQ-022 (draft v0.2).
- **Проверка:** зафиксирован approval в `approvals/requirements-gate.yaml`; реализация не авторизована до завершения архитектуры, plan verification и следующего human approval.

## TASK-002 — Lightweight architecture plan verification

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** выполнена одна упрощённая техническая проверка архитектурного контракта и implementation plan без повторного requirements review.
- **Требования:** REQ-017–REQ-022 (draft v0.2).
- **Проверка:** все REQ/AC сопоставлены с компонентами, планом и тестами; YAML, ID и registry paths валидны; blocking findings не обнаружены. Требуется human approval архитектуры перед реализацией.

## TASK-002 — Architecture gate approval

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** архитектура и implementation plan TASK-002 утверждены человеком; задача переведена в `IMPLEMENTATION`.
- **Требования:** REQ-017–REQ-022 (draft v0.2).
- **Проверка:** approval зафиксирован в `approvals/architecture-gate.yaml`; реализация ограничена PLAN-001–PLAN-005.

## TASK-002 — PLAN-001 task index validator

- **Дата:** 2026-12-18
- **Тип:** `FEATURE`
- **Краткое описание:** реализован dependency-free validator для канонического `00-task.yaml` и базовые негативные проверки.
- **Требования:** REQ-017.
- **Проверка:** `npm test` — 5 тестов прошли; проверены обязательные поля, schema version, duplicate IDs, path traversal, missing paths и traceability references.

## TASK-002 — PLAN-002 artifact resolver

- **Дата:** 2026-12-18
- **Тип:** `FEATURE`
- **Краткое описание:** реализованы чтение YAML task index и адресный поиск артефактов по ID и traceability; скорректированы пути в индексе TASK-002.
- **Требования:** REQ-017, REQ-019, REQ-020.
- **Проверка:** `npm test` — 11 тестов прошли; реальный индекс TASK-002 загружается и разрешает REQ-017.

## TASK-002 — Context selection and manifests

- **Дата:** 2026-12-18
- **Тип:** `FEATURE`
- **Краткое описание:** реализованы PLAN-003–PLAN-005: role/stage policy, выбор артефактов и воспроизводимый context manifest с проверкой свежести.
- **Требования:** REQ-018, REQ-021, REQ-022.
- **Проверка:** `npm test` — 21 тест прошёл; реальный TASK-002 manifest для архитектора по REQ-017 содержит только `01-spec.md` и имеет статус `current`; hashes approval gates сверены с файлами. Три замечания одного независимого CODE-QA исправлены и покрыты регрессионными тестами.

## TASK-002 — QA and docs sync

- **Дата:** 2026-12-18
- **Тип:** `CHORE`
- **Краткое описание:** targeted CODE-QA recheck и QA по AC-040–AC-045 завершены, index и registry синхронизированы; задача передана на final human approval.
- **Требования:** REQ-017–REQ-022.
- **Проверка:** `npm test` — 21/21; `04-qa-report.md` — pass в утверждённом scope библиотеки; OpenCode adapter и CLI не входят в TASK-002.

## TASK-001 — Уточнение глубины ревью

- **Дата:** 2026-12-17
- **Тип:** `CHORE`
- **Краткое описание:** lifecycle и TASK-001 переведены с фиксированных пяти ревьюеров на риск-ориентированное покрытие областей с delta-review для локальных изменений и предварительными автоматическими проверками.
- **Требования:** REQ-001–REQ-015 (draft v0.9).
- **Проверка:** проверка согласованности документов и уникальности идентификаторов выполняется перед следующим Cross-Functional Review.

## TASK-001 — Формализация risk-based review

- **Дата:** 2026-12-17
- **Тип:** `CHORE`
- **Краткое описание:** findings независимого review draft v0.9 разрешены в draft v1.0 через обязательные scope и input manifest, матрицу риск-областей и evidence автоматических проверок.
- **Требования:** REQ-001–REQ-015 (draft v1.0).
- **Проверка:** четыре независимых отчёта проверили draft v0.9 на SHA-256 `cb58cca7c2db07720669761517a2f86c157887a298193800138edce1708413c3`; все запросили уточнения; после refinement требуется новый review draft v1.0.

## TASK-001 — Привязка review policy к gate

- **Дата:** 2026-12-17
- **Тип:** `CHORE`
- **Краткое описание:** review findings draft v1.0 разрешены в draft v1.1 через REQ-016/AC-039, хэш review-scope и воспроизводимое evidence команд и версий инструментов.
- **Требования:** REQ-001–REQ-016 (draft v1.1).
- **Проверка:** три независимых отчёта и Framework Manager review проверили draft v1.0; два MAJOR и несколько MINOR закрыты в refinement; требуется новый review draft v1.1.

## TASK-001 — Requirements Gate v1.1

- **Дата:** 2026-12-17
- **Тип:** `CHORE`
- **Краткое описание:** финальный risk-based review подтвердил воспроизводимость review policy; требования TASK-001 приняты для перехода к архитектурному проектированию.
- **Требования:** REQ-001–REQ-016 (draft v1.1).
- **Проверка:** System Analyst, Framework Manager, Framework Reviewer и QA завершили review; targeted QA подтвердил совпадение hash scope, YAML parsing и AC-039; Requirements Gate `PASS`.

## TASK-001 — Bootstrap & Skill Compatibility

- **Дата:** 2026-12-17
- **Тип:** `FEATURE`
- **Краткое описание:** начата формализация требований к собственной разработке SDD_team по SDD и совместимости встроенных скиллов; подготовлен черновик спецификации.
- **Требования:** REQ-001–REQ-015 (draft v0.8; AC-001–AC-038).
- **Изменения:** созданы артефакты TASK-001, `docs/README.md`, `docs/specifications/product-vision.md`, `docs/specification-registry.yaml`, пять независимых отчётов и таблица разрешения findings `reviews/RESOLUTION.md` в `docs/tasks/TASK-001-bootstrap-skill-compatibility/reviews/`.
- **Решения:** scope, организационные решения, временный состав ролей SDD_team и независимые роли Cross-Functional Review фиксируются в черновике TASK-001; `sdd-framework-overview.md` используется как исходная концепция, исходный файл остаётся неизменённым; согласовано применять SDD ко всей работе в активированном проекте, не создавая задачу для простого информационного запроса, и передавать дочерним агентам минимальный ролевой контекст без результатов независимых ревью; при конфликте инструкций обязательные гарантии SDD имеют приоритет, а неразрешимый конфликт передаётся Product Owner; проверка V1 привязана к OpenCode `1.19.6`; реальная проверка других платформ выполняется только по отдельной issue; согласованы интерактивные вопросы с текстовым fallback, блокировка только зависимой работы при конфликте skill ID и отсутствие legacy-псевдонимов; human approval перед реализацией не предоставлено.
- **Git:** базовая версия `827a02c`; коммитов по задаче нет.
- **Проверка:** пять независимых reviewers проверили один и тот же draft v0.2 (`9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`); все запросили изменения (1 BLOCKER, 22 MAJOR, 11 MINOR, 4 SUGGESTION). Задача возвращена к уточнению требований; в draft v0.8 все findings разрешены (BLOCKER AR-002 закрыт разделением AC-011/AC-012), требуется повторный независимый review на draft v0.8 (`f1ced07b41fbd5dd309cbd95c741a733f8391f01a2dcaf3670496e9a4f926edd`).
- **Документы задачи:** `docs/tasks/TASK-001-bootstrap-skill-compatibility/`.
