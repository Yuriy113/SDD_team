# Task Changelog

## Summary

- Создан черновик требований TASK-003 (упрощённый workflow/скиллы и fixture сквозного сценария).
- Проведён один сфокусированный profile review (system-analyst, architect, qa); findings разрешены в спецификации v0.2.
- Подготовлен архитектурный контракт и implementation plan; проведены lightweight plan verification и target re-check; human approval получен 2026-12-18.
- Реализованы PLAN-006–PLAN-009: обновлённые скиллы/шаблоны, fixture `examples/simplified-workflow/`, helper'ы и автотесты `TEST-025`–`TEST-034`.
- Независимый code review завершён исправлением findings и re-check (`approved`); независимая QA-проверка AC-046–AC-055 пройдена (`passed`).
- CR-001 (human request на final approval): все 32 скилла приведены к `name: <skill-id>`, добавлен `TEST-035` (helper + негативные кейсы + README-правило/пример), обновлены трассировка/реестр/документация; `npm test` — 36/36.

## Requirement Links

- REQ-023, REQ-024, REQ-025, REQ-026, REQ-027, REQ-028, REQ-029 (spec v0.5)
- AC-046–AC-057 (включая AC-056, AC-057)
- NFR-009, NFR-010, NFR-011
- TEST-025–TEST-035
- Decisions: DEC-005, DEC-006, DEC-007, DEC-008, DEC-009

## File Changes

| File | Change |
|---|---|
| `.agents/AGENTS.md` | Добавлены правила одного focused review, разбора findings до human approval и чтения role package по manifest |
| `.agents/skills/spec-driven-development/SKILL.md` | Добавлены блоки `sdd:review-cycle`, `sdd:task-states`, `sdd:lifecycle`, `sdd:extensibility`, процедура ролевого пакета и обновлённые gates |
| `.agents/skills/spec-driven-development/references/artifacts.md` | Канонические состояния (`sdd:task-states-template`), delta-манифест, пометка синтетических approvals |
| `.agents/skills/spec-refinement/SKILL.md` | Правило одного review, разбор findings, delta-review существенных изменений |
| `.agents/skills/quality-gates/SKILL.md` | Канонические состояния, один focused review, проверка role package manifest |
| `README.md` | Раздел об упрощённом workflow, ролевом контексте, fixture и будущем runtime adapter; обновлён layout |
| `docs/CURRENT-STATE.md` | Отражены TASK-003, review/approval/plan verification и план реализации |
| `docs/project-history/CHANGELOG.md` | Записи о draft, refinement, contract, plan verification и реализации TASK-003 |
| `docs/specification-registry.yaml` | REQ-023–REQ-029 со ссылками на spec/contract/tests/evidence |
| `docs/tasks/TASK-003-simplified-workflow-skills/00-task.yaml` | Индекс задачи TASK-003, артефакты, traceability, architecture gate |
| `docs/tasks/TASK-003-simplified-workflow-skills/01-spec.md` | Спецификация TASK-003 v0.1 → v0.2 → v0.3 → v0.5 (CR-001) |
| `docs/tasks/TASK-003-simplified-workflow-skills/02-contract.md` | Контракт и план TASK-003 v0.1 → v0.2 → v0.3 → v0.5 (CR-001) |
| `docs/tasks/TASK-003-simplified-workflow-skills/03-changelog.md` | Changelog задачи TASK-003 |
| `docs/tasks/TASK-003-simplified-workflow-skills/approvals/architecture-gate.yaml` | Human approval требований, архитектуры и плана с locked hashes |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/REVIEW-SCOPE.yaml` | Области и роли первого profile review |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/REVIEW-INPUT-MANIFEST.yaml` | Входы и hashes review v0.1 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/system-analyst-v0.1.md` | Независимый review требований |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/architect-v0.1.md` | Независимый review требований |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/qa-v0.1.md` | Независимый review требований |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/RESOLUTION.md` | Dispositions findings и изменения v0.2 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/PLAN-VERIFICATION.md` | Lightweight plan verification v0.1 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/PLAN-VERIFICATION-RESOLUTION.md` | Разбор findings plan verification |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/PLAN-VERIFICATION-RECHECK.md` | Target re-check plan verification |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CODE-REVIEW.md` | Независимый code review (changes-requested) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CODE-REVIEW-RESOLUTION.md` | Dispositions findings code review и исправления |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CODE-REVIEW-RECHECK.md` | Re-check code review (approved) |
| `docs/tasks/TASK-003-simplified-workflow-skills/04-qa-report.md` | Независимый QA-отчёт AC-046–AC-055 (passed, 0 defects); дополняется addendum по CR-001 |
| `examples/simplified-workflow/README.md` | Описание синтетического fixture |
| `examples/simplified-workflow/00-task.yaml` | Индекс fixture с traceability и артефактами |
| `examples/simplified-workflow/context-policy.yaml` | Policy ролей/стадий fixture |
| `examples/simplified-workflow/rules/system-analyst.md` | Правило роли для fixture |
| `examples/simplified-workflow/rules/architect.md` | Правило роли для fixture |
| `examples/simplified-workflow/rules/developer.md` | Правило роли для fixture |
| `examples/simplified-workflow/rules/qa.md` | Правило роли для fixture |
| `examples/simplified-workflow/requirements/01-spec.md` | Требования fixture REQ-FX-001 / AC-FX-001 |
| `examples/simplified-workflow/requirements/constraints.md` | Ограничение fixture NFR-FX-001 |
| `examples/simplified-workflow/architecture/02-contract.md` | Контракт fixture CONTRACT-FX-001 |
| `examples/simplified-workflow/architecture/DEC-001.md` | Решение fixture DEC-FX-001 |
| `examples/simplified-workflow/reviews/REVIEW-SCOPE.yaml` | Review scope fixture |
| `examples/simplified-workflow/reviews/REVIEW-INPUT-MANIFEST.yaml` | Delta-review manifest fixture |
| `examples/simplified-workflow/reviews/review-system-analyst.md` | Review-отчёт fixture |
| `examples/simplified-workflow/reviews/RESOLUTION.md` | Resolution fixture |
| `examples/simplified-workflow/reviews/PLAN-VERIFICATION.md` | Plan verification fixture |
| `examples/simplified-workflow/tests/TEST-FX-001.md` | Тестовое требование fixture |
| `examples/simplified-workflow/implementation/03-changelog.md` | Changelog реализации fixture |
| `examples/simplified-workflow/qa/04-qa-report.md` | QA-отчёт fixture |
| `examples/simplified-workflow/approvals/SAMPLE-REQUIREMENTS-APPROVAL.yaml` | Синтетический sample approval |
| `examples/simplified-workflow/approvals/SAMPLE-ARCHITECTURE-APPROVAL.yaml` | Синтетический sample approval |
| `examples/simplified-workflow/approvals/SAMPLE-FINAL-APPROVAL.yaml` | Синтетический sample approval |
| `examples/simplified-workflow/manifests/system-analyst-REQUIREMENTS_REVIEW.json` | Pinned role manifest fixture |
| `examples/simplified-workflow/manifests/architect-ARCHITECTURE.json` | Pinned role manifest fixture |
| `examples/simplified-workflow/manifests/developer-IMPLEMENTATION.json` | Pinned role manifest fixture |
| `examples/simplified-workflow/manifests/qa-QA.json` | Pinned role manifest fixture |
| `test/helpers/workflow-fixture.js` | Helper'ы проверки fixture, role package, состояний и lifecycle |
| `test/workflow-docs.test.js` | Тесты `TEST-025`–`TEST-029`, `TEST-033`, `TEST-034` |
| `test/workflow-fixture.test.js` | Тесты `TEST-028`, `TEST-030`, `TEST-031` |
| `test/extensibility.test.js` | Тест `TEST-032` |
| `.agents/skills/acceptance-criteria/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/acceptance-testing/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/accessibility-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/api-contract/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/api-development/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/architecture-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/backend-code-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/backend-implementation/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/backend-tdd/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/changelog-maintenance/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/database-design/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/database-migrations/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/decision-records/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/exploratory-testing/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/frontend-code-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/frontend-implementation/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/frontend-performance-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/frontend-testing/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/performance-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/react-patterns/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/requirements-elicitation/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/security-review/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/spec-writing/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/system-design/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/test-case-design/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/test-strategy/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/traceability-management/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/ui-accessibility/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `.agents/skills/user-story-writing/SKILL.md` | CR-001: frontmatter `name` приведён к id каталога |
| `docs/tasks/TASK-003-simplified-workflow-skills/change-requests/CR-001.md` | Change request: исправить имена скиллов и добавить автопроверку |
| `docs/tasks/TASK-003-simplified-workflow-skills/approvals/CR-001-approval.yaml` | Human approval CR-001 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/REVIEW-SCOPE-CR-001.yaml` | Delta review scope CR-001 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/REVIEW-INPUT-MANIFEST-CR-001.yaml` | Delta review input manifest CR-001 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-SYSTEM-ANALYST.md` | Delta review CR-001 (system-analyst) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-ARCHITECT.md` | Delta review CR-001 (architect) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-QA.md` | Delta review CR-001 (qa) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-RESOLUTION.md` | Dispositions findings delta review CR-001 |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-SYSTEM-ANALYST-RECHECK.md` | Re-check CR-001 (system-analyst, approved) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-ARCHITECT-RECHECK.md` | Re-check CR-001 (architect, approved) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-QA-RECHECK.md` | Re-check CR-001 (qa, approved) |
| `test/helpers/skill-frontmatter.js` | Helper `checkSkillFrontmatter` для проверки имён скиллов |
| `test/skill-frontmatter.test.js` | Тест `TEST-035` для скиллов и README-правила |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-CODE-REVIEW.md` | Code review CR-001 (changes-requested) |
| `docs/tasks/TASK-003-simplified-workflow-skills/reviews/CR-001-CODE-REVIEW-RECHECK.md` | Re-check code review CR-001 (approved) |
| `docs/tasks/TASK-003-simplified-workflow-skills/approvals/final-approval.yaml` | Human final approval; задача переведена в `DONE` |

## Decisions

- DEC-005: декларативный role package вместо runtime-доставки.
- DEC-006: машиночитаемые маркеры нормативных блоков в документации.
- DEC-007: синтетические approvals в fixture.
- DEC-008: самодостаточная policy внутри fixture.
- DEC-009: имя скилла равно id каталога; проверка автоматизирована `TEST-035`.

## Verification

- `npm test` — 36/36 тестов проходят (21 существующих `TASK-002` + 12 проверок workflow/fixture/extensibility + 3 проверки `TEST-035`).
- Независимый code review: `reviews/CODE-REVIEW.md` → `reviews/CODE-REVIEW-RESOLUTION.md` → `reviews/CODE-REVIEW-RECHECK.md` (`approved`).
- Независимая QA-проверка: `04-qa-report.md` (`passed`, 0 defects, AC-046–AC-055 подтверждены); CR-001 QA addendum подтверждает AC-056/AC-057 и `TEST-035` (`passed`, 0 defects).
- CR-001 code review: `reviews/CR-001-CODE-REVIEW.md` → `reviews/CR-001-CODE-REVIEW-RECHECK.md` (`approved`).
- Human final approval получен 2026-12-18 и зафиксирован в `approvals/final-approval.yaml`; `TASK-003` в состоянии `DONE`.

## Git References

- Ожидается после завершения задачи.
