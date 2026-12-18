# Profile Review — System Analyst

- **Задача:** TASK-002 Task Index and Context Manifests
- **Проверяемая версия:** draft v0.1
- **Роль:** System Analyst
- **Вердикт:** changes-requested

## Findings

### SA-017 — Не определён источник правил выбора по роли и стадии

- **Severity:** MAJOR
- **Location:** REQ-018/AC-041, `ContextSelector`, `buildContextManifest`
- **Problem:** Требование говорит, что выбор зависит от роли, стадии и связанных ID, но не определяет таблицу или файл, где хранится mapping `role + stage → selectors`. Интерфейс принимает `selectors` извне, поэтому разные вызывающие стороны могут собрать разные context packages.
- **Recommendation:** Добавить версионируемый role/stage selection policy с обязательными include/exclude selectors и связать его hash с manifest.

### SA-018 — Семантика `artifacts[].path` неоднозначна для каталогов

- **Severity:** MAJOR
- **Location:** контракт индекса и `ArtifactResolver`
- **Problem:** Пример использует `path: requirements/`, а context manifest и hashes работают с отдельными файлами. Не определено, является ли путь файлом, каталогом, glob или логическим ресурсом и как строится hash каталога.
- **Recommendation:** Разрешить только файл или явно определить `path_type` и воспроизводимый directory manifest. Для первого релиза лучше требовать файл либо список файлов.

### SA-019 — Traceability-схема не покрывает заявленные типы связей

- **Severity:** MINOR
- **Location:** REQ-020/AC-043 и пример `traceability`
- **Problem:** Acceptance criterion требует разрешать requirements, acceptance criteria и scenarios, но пример показывает только `traceability.requirements`. Не задана схема для `acceptance_criteria`, `scenarios`, `decisions` и `constraints`.
- **Recommendation:** Добавить явные секции traceability для каждого поддерживаемого типа или ограничить AC-043 первой версией поддерживаемых связей.

### SA-020 — Открытый вопрос про hash role rules блокирует воспроизводимость

- **Severity:** MINOR
- **Location:** OQ-005, REQ-022/AC-045
- **Problem:** AC-045 требует hash правил роли, но OQ-005 оставляет состав этих правил неопределённым. До реализации нельзя однозначно проверить совпадение входов.
- **Recommendation:** Зафиксировать минимальный набор `role rules` для TASK-002 в contract, а расширение оставить для следующей задачи.

## Итог

Архитектурное направление соответствует цели экономии контекста, но до requirements gate нужно определить policy выбора, семантику путей и минимальный состав role rules.
