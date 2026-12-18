# Profile Review — Architect

- **Задача:** TASK-002 Context Index and Context Manifests
- **Проверяемая версия:** draft v0.1
- **Роль:** Architect
- **Вердикт:** changes-requested

## Findings

### AR-017 — Не определён способ адресации и хэширования директорий

- **Severity:** MAJOR
- **Location:** `02-contract.md`, контракт индекса и `ArtifactResolver`
- **Problem:** Пример индекса допускает `path: requirements/`, а context manifest фиксирует hashes отдельных файлов. Не определено, является ли directory одним артефактом, как вычисляется его hash и какие файлы считаются входом.
- **Recommendation:** Разделить `file` и `directory` или определить каноническое раскрытие directory в отсортированный список файлов с индивидуальными hashes и aggregate hash.

### AR-018 — Selector policy не является контрактом

- **Severity:** MAJOR
- **Location:** `02-contract.md`, `ContextSelector(role, stage, linked IDs)`
- **Problem:** Не определены источники правил роли и стадии, приоритет явного selector над traceability, а также поведение при конфликте include/exclude. Разные реализации могут сформировать разные role packages.
- **Recommendation:** Определить входную схему selector policy, порядок разрешения `explicit → linked IDs → role/stage defaults`, запрет молчаливого расширения и диагностируемые unresolved selectors.

### AR-019 — Детерминизм manifest не закреплён

- **Severity:** MINOR
- **Location:** `REQ-022`, `AC-045`, `ContextManifestWriter`
- **Problem:** Требуется одинаковый набор при одинаковых входах, но не определены сортировка ID/путей, canonical serialization и обработка дубликатов.
- **Recommendation:** Зафиксировать сортировку, уникальность и canonical serialization перед hash и записью manifest.

### AR-020 — Hash правил роли недостаточно описан

- **Severity:** MINOR
- **Location:** context manifest `snapshot.rules_sha256`
- **Problem:** Неясно, какие именно skills и policy files входят в один `rules_sha256`, особенно когда роль использует несколько скиллов.
- **Recommendation:** Использовать список `rules[]` с path, skill ID, version и hash либо явно определить aggregate hash и порядок его построения.

### AR-021 — PLAN-005 размывает границу задачи

- **Severity:** MINOR
- **Location:** `02-contract.md`, implementation plan
- **Problem:** CLI/API entry point может означать runtime-интеграцию, хотя она исключена из scope TASK-002.
- **Recommendation:** Ограничить PLAN-005 библиотечным/локальным интерфейсом для тестов и документацией. Платформенный adapter entry point вынести в отдельную задачу.

## Итог

Архитектурное направление подходит для адресной загрузки и экономии контекста. До перехода к реализации нужно определить семантику directory artifacts, selector policy и детерминированное хэширование.
