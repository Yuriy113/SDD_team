# Текущее состояние SDD_team

Обновлено: 2026-12-18. Рабочая ветка на момент записи: `main`.

## Активная задача

- `TASK-003` — `Simplified Workflow Skills and Scenario Fixture`, уровень `medium`, состояние `DONE`. Канонический статус — в [`tasks/TASK-003-simplified-workflow-skills/00-task.yaml`](tasks/TASK-003-simplified-workflow-skills/00-task.yaml), спецификация — [`01-spec.md`](tasks/TASK-003-simplified-workflow-skills/01-spec.md) v0.5, контракт — [`02-contract.md`](tasks/TASK-003-simplified-workflow-skills/02-contract.md) v0.5, итоговая приёмка — [`approvals/final-approval.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/final-approval.yaml).
- Согласованные границы: только workflow/скиллы и сквозной fixture с автопроверкой; интеграция библиотеки контекста в рантайм OpenCode вынесена в следующую задачу (предпочтение — совместимость с V1 и V2).
- Human approval получен 2026-12-18 и зафиксирован в [`approvals/architecture-gate.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/architecture-gate.yaml) (spec/contract v0.3) и [`approvals/CR-001-approval.yaml`](tasks/TASK-003-simplified-workflow-skills/approvals/CR-001-approval.yaml) (CR-001, spec/contract v0.5, REQ-029).
- Реализованы PLAN-006–PLAN-011: обновлённые скиллы/шаблоны, fixture `examples/simplified-workflow/`, helper'ы и тесты `TEST-025`–`TEST-035`; CR-001 привёл `name` всех 32 скиллов к id каталога и добавил автоматическую проверку `TEST-035`; `npm test` — 36/36.
- Независимый code review (`reviews/CODE-REVIEW-RECHECK.md`, `approved`) и QA AC-046–AC-055 (`04-qa-report.md`, `passed`, 0 defects) завершены; code review CR-001 (`reviews/CR-001-CODE-REVIEW-RECHECK.md`, `approved`) и QA addendum CR-001 (`passed`, 0 defects, AC-056/AC-057, `TEST-035`) завершены. Human final approval получен 2026-12-18; задача `DONE`.

## Где остановились по предыдущим задачам

- `TASK-002` завершена (`DONE`), итог утверждён человеком. Канонический статус — в [`tasks/TASK-002-context-index/00-task.yaml`](tasks/TASK-002-context-index/00-task.yaml), итоговая приёмка — в [`approvals/final-approval.yaml`](tasks/TASK-002-context-index/approvals/final-approval.yaml).
- Реализована библиотека индекса задачи: валидация `00-task.yaml`, адресный поиск артефактов и связей, выбор по роли и этапу, воспроизводимый manifest с hashes и проверкой свежести.
- Текущий plugin по-прежнему подключает скиллы и bootstrap; библиотеку контекста к запуску агентов пока не подключали.

## Что дальше

Открытых шагов по `TASK-003` нет. Следующая задача — подключение библиотеки контекста к реальной передаче role packages в OpenCode (V1 и V2); границы и ID нужно согласовать перед реализацией.

Для возобновления в новом чате достаточно написать: «Открой `docs/CURRENT-STATE.md` и продолжим планирование следующего шага SDD_team».
