# Code Review Resolution — TASK-003

- **Проверенный отчёт:** `reviews/CODE-REVIEW.md` (verdict `changes-requested`)
- **Версия артефактов:** spec v0.3 (locked, sha256 `26d2bed0fb8b6cb9e81c4f89455b8fdedfe66fad234be7e8af1beee3a88cc28f`), contract v0.3 (locked, sha256 `bb07b7b0fcc2cc49bc4b40224440d2df50a2164c75e6081f6faa0b4610e8d477`)
- **Статус:** findings исправлены, выполняется повторная проверка исправлений.

| Finding | Severity | Disposition | Исправление |
|---|---|---|---|
| F-01: TEST-033 зависит от untracked review/QA файлов и substring-проверки | MAJOR | accepted | Тест парсит таблицу changelog в множество путей, сравнивает точное множество непроверочных файлов с `git diff` + untracked, исключая verification-phase артефакты; перечисленные verification-файлы проверяются на существование; добавлены проверки отсутствия дублей. |
| F-02: `checkRolePackage` не проверяет hashes/paths против файлов | MAJOR | accepted | Helper проверяет соответствие `include.artifact_ids` ↔ `include.paths` индексу, пересчитывает SHA-256 файлов и вызывает `verifyContextManifest`; mismatch даёт `invalid_manifest`. Добавлены тесты `tamperedHash` и `tamperedPath`. |
| F-03: TEST-030 без негативной проверки путей | MAJOR | accepted | Добавлены проверки на временной копии: отсутствующий путь (`missing_artifact_path`), выход за каталог (`path_traversal`), containment helper отвергает `../outside.md`. |
| F-04: устаревший `CURRENT-STATE`/история и слабая проверка TEST-033 | MAJOR | accepted | `CURRENT-STATE.md` переписан под `CODE_REVIEW` и фактические версии/шаги; глобальная история содержит `npm test` 33/33; TEST-033 проверяет ключевые факты текущего состояния и истории. |
| F-05: негативные мутации не изолированы | MINOR | accepted | `checkRolePackage` возвращает только нарушения высшего приоритета (denied → not-allowed → missing-excluded → invalid); тесты проверяют точное множество кодов, равное ожидаемому. |
| F-06: неполная проверка synthetic approvals и неверный `location` | MINOR | accepted | Проверяются `gate`, `approver: fixture-owner`, схема `locked_artifacts` и SHA-256 файлов; `location` считается относительно `taskDirectory`. |
| F-07: противоречие шага 6 Human Approval в SKILL.md | MINOR | accepted | Шаг 6 переформулирован: requirements gate после resolution для `medium`/`large` при наличии spec, architecture/plan gate при наличии contract/plan, final approval для всех уровней. |
| F-08: статус `draft` в spec/contract v0.3 | MINOR | declined with rationale | `01-spec.md` v0.3 и `02-contract.md` v0.3 — locked approved артефакты, их hashes зафиксированы в `approvals/architecture-gate.yaml`; изменение содержимого инвалидирует human approval. Актуальный статус ведётся в `00-task.yaml`, approval-записи и `CURRENT-STATE.md`; риск для поведения и трассировки отсутствует. |
