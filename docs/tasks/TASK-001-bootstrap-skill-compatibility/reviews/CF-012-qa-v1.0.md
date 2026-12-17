# Cross-Functional Review — QA Engineer

- **Задача:** TASK-001 Bootstrap & Skill Compatibility
- **Проверяемая версия:** draft v1.0
- **SHA-256 `01-spec.md`:** `c0203964ed260f21f15c55142bdb496338f7763381f75f8e0b9022b6cbe09a6a`
- **Область:** измеримость coverage, structural evidence, delta-review и invalidation
- **Вердикт:** changes-requested

## Findings

### QA-015 — Input manifest не фиксирует хэш review scope

- **Критичность:** MAJOR
- **Место:** `reviews/REVIEW-INPUT-MANIFEST.yaml`, правило reuse в `01-spec.md`
- **Проблема:** Переиспользование зависит от неизменного risk profile и scope, но manifest не содержит путь или хэш `REVIEW-SCOPE.yaml`. Изменение выбранных или исключённых ролей может оставить прежний manifest формально действительным.
- **Ожидаемый результат:** Добавить `scope_sha256` или включить `REVIEW-SCOPE.yaml` во входы manifest. Изменение scope должно инвалидировать reuse и требовать нового заключения.

### QA-016 — Structural evidence не содержит воспроизводимой команды

- **Критичность:** MINOR
- **Место:** `reviews/STRUCTURAL-CHECK-v1.0.md`
- **Проблема:** Evidence указывает `rg`-based checks и `shasum`, но не содержит точных команд, версии набора или сохранённого машинного результата. Другой исполнитель не сможет повторить проверку буквально по артефакту.
- **Ожидаемый результат:** Зафиксировать точные команды, идентификатор/версию check set и ссылку на raw output либо добавить машиночитаемый результат с кодом завершения.

## Positive observations

- Scope явно разделяет покрытые и исключённые области и содержит rationale.
- Минимальная матрица задаёт проверяемые триггеры для ролей.
- Структурное evidence фиксирует pinned SHA и ненулевой набор проверяемых результатов.
- В спецификации сохранены блокирующие условия для неполного coverage и отсутствие human approval до реализации.

## Итог

Матрица и артефакты заметно повышают проверяемость risk-based review. До прохождения gate нужно связать input manifest с review scope и сделать evidence структурных проверок воспроизводимым.
