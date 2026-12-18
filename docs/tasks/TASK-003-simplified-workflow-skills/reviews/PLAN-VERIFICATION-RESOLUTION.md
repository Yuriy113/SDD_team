# Plan Verification Resolution — TASK-003

- **Исходная проверка:** `reviews/PLAN-VERIFICATION.md` (verdict `CHANGES_REQUIRED`)
- **Обновлённые версии:** `01-spec.md` draft v0.3 (sha256 `26d2bed0fb8b6cb9e81c4f89455b8fdedfe66fad234be7e8af1beee3a88cc28f`), `02-contract.md` architecture draft v0.3 (sha256 `bb07b7b0fcc2cc49bc4b40224440d2df50a2164c75e6081f6faa0b4610e8d477`), `00-task.yaml` (spec version 0.3, contract version 0.3)
- **Статус:** все findings, включая residual gaps из re-check, разрешены в контракте v0.3; выполняется финальный target re-check изменённых частей.

| Finding | Severity | Disposition | Изменение |
|---|---|---|---|
| F-01 (AC-055, `00-task.yaml` tests) | MAJOR | accepted | AC-055 в v0.3 уточняет: `00-task.yaml` трассирует REQ/AC/constraints/artifacts в рамках существующей схемы `validateTaskIndex` (без секции `tests`), а tests/evidence связываются в `02-contract.md` и реестре. PLAN-010 обновляет `00-task.yaml` и реестр; TEST-034 проверяет валидность и полноту. |
| F-02 (fixture CONTRACT/TEST traceability) | MAJOR | accepted | В CONTRACT-004 artifact ID контракта и тестов — `CONTRACT-FX-001` (`kind: contracts`) и `TEST-FX-001` (`kind: tests`, `tests/TEST-FX-001.md`); traceability `REQ-FX-001` ссылается на них; TEST-030 проверяет `resolveArtifacts` для `REQ-FX-001`, `AC-FX-001`, `CONTRACT-FX-001`, `TEST-FX-001`. |
| F-03 (AC-053 verification) | MAJOR | accepted | TEST-032 расширен на отсутствие закрытого allowlist ролей в helper'ах; README-разделы расширения и упоминание будущего адаптера покрыты TEST-032/TEST-033; строка покрытия REQ-027 обновлена (CONTRACT-003–005, PLAN-006/009/010, TEST-032/033). |
| F-04 (`baseDirectory` для `checkPaths`) | MINOR | accepted | CONTRACT-005 требует `validateTaskIndex(index, { baseDirectory: taskDirectory, checkPaths: true })` и проверку отсутствующего/выходящего пути в TEST-030. |
| F-05 (LF/UTF-8/пути/время/locale) | MINOR | accepted | TEST-030 явно проверяет UTF-8/LF без CR, отсутствие абсолютных путей, фиксированные даты, нормализованные POSIX-пути и запуск из другой рабочей директории. |
| F-06 (stale-rule check AC-054) | MINOR | accepted | TEST-033 явно проверяет отсутствие устаревших имён состояний и противоречащих правил review в затронутых скиллах и шаблонах. |
| F-07 (precedence кодов helper) | MINOR | accepted | Задан порядок приоритета: `denied_artifact_included` → `artifact_not_allowed` → `missing_excluded_listing` → `invalid_manifest`; для каждого негативного теста вход изолирует код. |
| F-08 (markers lifecycle) | MINOR | accepted | В CONTRACT-002 зафиксирован блок `<!-- sdd:lifecycle -->` с форматом `small/medium/large/exceptions` и требованием `invalid_task_state` с файлом и позицией. |
| F-09 (manifest selectors, plan verification columns) | MINOR | accepted | Для всех четырёх manifests зафиксирован селектор `{ ids: ['REQ-FX-001'] }` и `rulePaths: ['rules/<role>.md']`; в плане уточнено, что проверки с артефактами PLAN-008/009 выполняются после PLAN-009. |
| Re-check: F-03 residual (workflow/fixture allowlist) | MAJOR | accepted | В CONTRACT-003 добавлен блок `sdd:extensibility` с токенами `filesystem-skills`, `data-driven-role-stage-policy`, `no-closed-role-allowlist`; TEST-032 проверяет блок, отсутствие запрета новых ролей/скиллов в workflow-скиллах и приём новой роли/стадии helper'ами из данных policy. |
| Re-check: F-05 residual (time/locale independence) | MINOR | accepted | В TEST-030 добавлена повторная сборка/проверка с подменёнными `Date`/`TZ`/`LC_ALL` и другой датой; проверяется совпадение canonical bytes/hashes и отсутствие полей текущего времени/даты в manifest и pinned-файлах. |
