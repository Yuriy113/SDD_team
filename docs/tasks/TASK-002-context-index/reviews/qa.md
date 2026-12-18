# Profile Review — QA Engineer

- **Задача:** TASK-002 Context Index and Context Manifests
- **Проверяемая версия:** draft v0.1
- **Область:** acceptance criteria, negative cases, traceability, stale inputs and reproducibility
- **Вердикт:** `changes-requested`

## Findings

### QA-001 — Контракт индекса не покрывает всю заявленную traceability

- **Severity:** MAJOR
- **Location:** `01-spec.md` AC-043, `02-contract.md` «Контракт индекса»
- **Problem:** AC-043 требует разрешать acceptance criteria, scenarios и artifact IDs по REQ, но пример и обязательная схема индекса описывают только `requirements[].artifacts`. Связи с AC, scenarios, decisions и constraints не имеют обязательной формы.
- **Expected:** Определить обязательные traceability-секции или единый формат связей и добавить тесты для каждого типа связи.

### QA-002 — Выбор по роли и стадии не имеет проверяемого selector contract

- **Severity:** MAJOR
- **Location:** AC-041, AC-042, `ContextSelector(role, stage, linked IDs)`
- **Problem:** Не определены допустимые значения role/stage, правила включения артефакта и ожидаемый результат при отсутствии selector rule. Нельзя воспроизводимо проверить, почему конкретный файл попал в manifest.
- **Expected:** Зафиксировать schema selector rules, критерии включения и coverage evidence `artifact → selector rule → role/stage`.

### QA-003 — Детерминированность manifest недостаточно определена

- **Severity:** MINOR
- **Location:** AC-045, `buildContextManifest`
- **Problem:** Сказано, что повторный запуск даёт тот же набор, но не определены сортировка списков, каноникализация путей и формат сериализации перед hash.
- **Expected:** Зафиксировать canonical ordering и нормализацию путей, а также тест сравнения полного manifest или canonical hash.

### QA-004 — Неполный набор негативных тестов

- **Severity:** MINOR
- **Location:** `02-contract.md` «Testing requirements»
- **Problem:** План тестов покрывает missing path и stale hash, но не покрывает неизвестную роль/стадию, неизвестный traceability ID, дублирующийся artifact ID, выход пути за каталог задачи и недействительную структуру manifest.
- **Expected:** Добавить отдельные test cases и диагностируемые результаты для этих ошибок.

### QA-005 — Hash rules не содержит идентифицируемый набор правил

- **Severity:** MINOR
- **Location:** context manifest `snapshot.rules_sha256`, OQ-005
- **Problem:** Один hash правил не показывает, какие файлы или версии role rules были использованы. При изменении состава правил невозможно доказать invalidation.
- **Expected:** Manifest должен содержать список rule paths, versions или hashes, а не только агрегированный hash.

## Gate recommendation

До перехода к implementation требуется уточнить traceability schema и selector contract. После этого достаточно одного targeted QA re-check затронутых разделов.
