# CR-001 Resolution — TASK-003

- **Проверенные отчёты:** `reviews/CR-001-SYSTEM-ANALYST.md`, `reviews/CR-001-ARCHITECT.md`, `reviews/CR-001-QA.md`
- **Актуальные версии:** `01-spec.md` draft v0.5 (sha256 `2bcabda2c5c7c68d39617f09ac0ab90b7fb6480d8b8843b28480ffa94171e548`), `02-contract.md` draft v0.5 (sha256 `f72db87b66e21f446cb83cb83b047c35259e0764a664d6b0c5144eaddccaf855`)
- **Статус:** findings delta-review разрешены; требуется human approval CR-001 перед реализацией PLAN-011.

| Finding | Severity | Disposition | Исправление |
|---|---|---|---|
| Analyst: AC-054/AC-055 ranges exclude REQ-029/AC-056/AC-057/TEST-035 | High | accepted | AC-054 расширен до `REQ-023`–`REQ-029`; AC-055 — матрица до `AC-046`–`AC-057`, `TEST-025`–`TEST-035`, трассировка `REQ-023`–`REQ-029` и `AC-046`–`AC-057`. |
| Analyst/QA: README naming rule/example not covered by tests | High | accepted | `TEST-035`/CONTRACT-006 проверяют README «Add a skill»: правило lowercase-hyphen совпадения с id и пример `name: ui-ux-design`, отсутствие `name: UI/UX Design`. |
| Analyst/QA/Architect: PLAN-011 incomplete | Medium | accepted | PLAN-011 перечисляет skill names, README, helper/test `TEST-035`, расширение `TEST-033`/`TEST-034`, обновление registry, `00-task.yaml`, task changelog, global history и CURRENT-STATE. |
| Analyst/QA/Architect: negative cases underspecified and ambiguous | Medium | accepted | CONTRACT-006 задаёт `checkSkillFrontmatter` API `{ ok, violations: [{ code, location, field, value, message }] }`, детерминированный обход, коды нарушений и изолированные негативные кейсы на временных каталогах (frontmatter, пустые поля, mismatch при валидном regex, недопустимые символы/дефисы, Title Case). |
| Analyst: REQ-029 prose vs regex/description | Low | accepted | REQ-029 явно задаёт regex `^[a-z0-9]+(?:-[a-z0-9]+)*$`, запрет ведущего/завершающего/двойного дефиса и непустой `description`. |
| QA: uniqueness tautology | Medium | accepted | В REQ-029/AC-056 зафиксировано: уникальность следует из уникальности каталогов и `name === <skill-id>`; отдельный негативный кейс не требуется. |
| QA: delta scope omits AC-055/TEST-034 and reuses QA report inconsistently | Medium | accepted | `REVIEW-SCOPE-CR-001.yaml` включает область `matrix-traceability` и delta-секции AC-054/AC-055/TEST-034; убрано некорректное переиспользование `qa-v0.1.md`. |
| QA/Architect: hardcoded 32 count / vacuous discovery | Low/MEDIUM | accepted | CONTRACT-006 требует непустой discovery (`no_skills_found`) без хардкода количества скиллов; тест обходит каталоги детерминированно. |
| Architect: negative cases isolate mismatch/regex | MINOR | accepted | Негативные кейсы разделены: `name !== <skill-id>` при валидном regex, недопустимые символы/дефисы, Title Case; каждый кейс проверяет код/путь/поле/значение. |
