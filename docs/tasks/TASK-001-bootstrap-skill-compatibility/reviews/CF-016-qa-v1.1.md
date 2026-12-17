# Cross-Functional Review — QA Engineer

- **Задача:** TASK-001 Bootstrap & Skill Compatibility
- **Проверяемая версия:** draft v1.1
- **SHA-256 `01-spec.md`:** `fd64e524ae7a9c6854b3735bf6de37732e2d5fbbb75d8fef092264993f4868c8`
- **Область:** AC-039, review-scope, input manifest, structural evidence и negative cases для исключённых направлений
- **Вердикт:** changes-requested

## Findings

### QA-017 — Хэш `REVIEW-SCOPE.yaml` не совпадает с manifest

- **Критичность:** MAJOR
- **Место:** `reviews/REVIEW-INPUT-MANIFEST.yaml`, `reviews/REVIEW-SCOPE.yaml`
- **Проблема:** manifest заявляет SHA-256 `d2df85c663e5a8158c39bf4f8dbc42a33e383b4d8a7525802c05ef3c8c962f2d`, тогда как текущий файл `REVIEW-SCOPE.yaml` имеет SHA-256 `db1d991ff34bba3169844ba5d2cb96f5bf7e3309c0ea9fdc50050f11c3954613`. AC-039 требует совпадения хэшей scope и invalidation при его изменении.
- **Ожидаемый результат:** обновить manifest после фиксации scope и повторить structural check. До этого reuse и requirements gate должны считаться непроверенными.

### QA-018 — Structural evidence не подтверждает заявленную YAML-проверку

- **Критичность:** MINOR
- **Место:** `reviews/STRUCTURAL-CHECK-v1.1.md`
- **Проблема:** спецификация перечисляет валидность YAML в минимальном наборе TASK-001, но список exact commands содержит только `rg`, `node --version` и `shasum`. Команда YAML-проверки и её результат не указаны.
- **Ожидаемый результат:** добавить воспроизводимую YAML-команду или явно ограничить заявленный набор проверок фактически выполняемыми проверками.

## Positive observations

- AC-039 формально связывает review artifacts с requirements gate.
- Manifest содержит hash спецификации и ссылочные правила.
- Scope явно помечает исключённые области и условия повторного открытия.
- Тестируемое количество требований и acceptance criteria подтверждено.

## Gate recommendation

Исправить QA-017 и повторить проверку актуального manifest. После исправления QA-018 можно закрыть как MINOR при наличии точного YAML evidence.
