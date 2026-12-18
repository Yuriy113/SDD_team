# Архитектура, контракты и план: Simplified Workflow Skills and Scenario Fixture

**Статус:** architecture draft v0.5  
**Задача:** TASK-003  
**Спецификация:** `01-spec.md` draft v0.5  
**Базовая версия:** `c767cfb`  
**Реализация:** не авторизована до human approval

## Обзор архитектуры

Задача состоит из двух независимых потоков без изменения runtime-кода фреймворка:

| Поток | Ответственность | Артефакты |
|---|---|---|
| Workflow documentation | Нормативные правила упрощённого review, канонические состояния и процедура ролевого пакета | `.agents/skills/**`, `.agents/AGENTS.md`, `README.md` |
| Verification fixture | Воспроизводимый сквозной пример задачи и автотесты на существующих API `TASK-002` | `examples/simplified-workflow/`, `test/helpers/`, `test/*.test.js` |

`src/context/*` и `.opencode/plugins/sdd.js` не изменяются. Fixture проверяет декларативные role packages (manifest + include paths/hashes), а не доставку контекста в рантайме агента.

## Контракты

### CONTRACT-001: Нормативный блок review cycle

В `.agents/skills/spec-driven-development/SKILL.md` добавляется размеченный блок:

```markdown
<!-- sdd:review-cycle -->
| level | requirements_review | human_approval | code_review | final |
|---|---|---|---|---|
| small | none | final-only | none | human-final-approval |
| medium | one-profile-review | requirements-and-architecture | one-pass-with-fix-recheck | scoped-qa-then-human-final-approval |
| large | one-cross-functional-review | requirements-and-architecture | one-pass-with-fix-recheck | qa-then-human-final-approval |
- one-focused-review
- analyst-resolution-before-human-approval
- no-auto-full-rereview
- fix-recheck-only
- delta-review-substantial-change
<!-- /sdd:review-cycle -->
```

Правила:

- Каждый этап проверки (`REQUIREMENTS_REVIEW`, `PLAN_REVIEW`, `CODE_REVIEW`) выполняется одним проходом; повторный полный review автоматически не запускается.
- После review аналитик/автор разбирает все findings (`reviews/RESOLUTION.md`) до human approval.
- Plan verification — один проход; human approval gates сохраняются: requirements gate после разбора для `medium`/`large`, architecture/plan gate при наличии contract/plan, final approval для всех уровней.
- В обычном тексте блока и вне него фиксируется определение существенного изменения и правило delta-review: изменяются только секции, связанные `REQ`/`AC`, и обновляется `REVIEW-INPUT-MANIFEST.yaml` (`delta_sections`, связанные `ID`, `sha256` входов).

Связанные скиллы (`spec-refinement`, `quality-gates`) и `AGENTS.md` обновляются согласованно, без противоречащих формулировок.

### CONTRACT-002: Канонические состояния задачи

В `SKILL.md` размещается блок `<!-- sdd:task-states -->` … `<!-- /sdd:task-states -->` со списком состояний, совпадающим с `TASK_STATES`:

```text
INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION,
HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW,
QA, DOCS_SYNC, FINAL_APPROVAL, DONE, BLOCKED, CHANGE_REQUESTED, CANCELLED
```

В `references/artifacts.md` строка состояний шаблона выделяется блоком `<!-- sdd:task-states-template -->` … `<!-- /sdd:task-states-template -->` с тем же множеством.

Жизненный цикл по уровням (только состояния из `TASK_STATES`):

```text
small:  INTAKE → REQUIREMENTS_DRAFT → IMPLEMENTATION → QA → DOCS_SYNC → FINAL_APPROVAL → DONE
medium: INTAKE → REQUIREMENTS_DRAFT → REQUIREMENTS_REVIEW → COMMENT_RESOLUTION → HUMAN_APPROVAL
        → ARCHITECTURE → PLAN_REVIEW → IMPLEMENTATION → CODE_REVIEW → QA → DOCS_SYNC
        → FINAL_APPROVAL → DONE
large:  тот же набор состояний, что и medium, с cross-functional review на REQUIREMENTS_REVIEW
        и выбранными областями на CODE_REVIEW
исключения: BLOCKED, CHANGE_REQUESTED, CANCELLED
```

Последовательности задаются в `SKILL.md` одним размеченным блоком:

```text
<!-- sdd:lifecycle -->
small: INTAKE, REQUIREMENTS_DRAFT, IMPLEMENTATION, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
medium: INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION, HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
large: INTAKE, REQUIREMENTS_DRAFT, REQUIREMENTS_REVIEW, COMMENT_RESOLUTION, HUMAN_APPROVAL, ARCHITECTURE, PLAN_REVIEW, IMPLEMENTATION, CODE_REVIEW, QA, DOCS_SYNC, FINAL_APPROVAL, DONE
exceptions: BLOCKED, CHANGE_REQUESTED, CANCELLED
<!-- /sdd:lifecycle -->
```

Тест извлекает строки `small`/`medium`/`large`/`exceptions`, проверяет, что каждое значение входит в `TASK_STATES`, а объединение последовательностей и исключений равно `TASK_STATES`. Негативный тест заменяет значение на устаревшее имя и ожидает нарушение `invalid_task_state` с `location`, содержащим путь файла и позицию токена.

### CONTRACT-003: Процедура ролевого пакета в workflow

В `SKILL.md` описывается процедура роли/стадии с использованием существующих API `TASK-002`:

1. Прочитать и провалидировать `00-task.yaml` (`loadTaskIndex`, `validateTaskIndex`).
2. Разрешить связи и построить manifest (`resolveArtifacts`, `buildContextManifest`) с `policy` проекта и путями правил ролей.
3. Проверить manifest (`validateContextManifest`, `verifyContextManifest`); передавать пакет можно только при статусе `current`.
4. Прочитать только файлы из `include.paths` и сверить `artifact_hashes`.
5. При ошибках сопоставить коды `ContextResolutionError` (`unknown_role_stage`, `invalid_selectors`, `unknown_id`, `missing_artifact_path`, `invalid_manifest`) и статусы `verifyContextManifest` (`stale`, `invalid`, `blocked`); заблокировать пакет до исправления.

Manifest использует только существующие поля: `include.artifact_ids`, `include.paths`, `excluded_context` (минимум `full_conversation`, `unrelated_artifacts`), `excluded_artifact_ids`, `artifact_hashes`, `snapshot`. Отчёты других ролей исключаются policy deny-правилами и/или отсутствуют в `include`, попадая в `excluded_artifact_ids`.

Расширяемость фиксируется в `SKILL.md` блоком `<!-- sdd:extensibility -->` … `<!-- /sdd:extensibility -->` с обязательными токенами `filesystem-skills`, `data-driven-role-stage-policy`, `no-closed-role-allowlist`: скиллы обнаруживаются из каталога `.agents/skills/<skill-id>/SKILL.md`, а роли/стадии задаются данными context policy; workflow-скиллы и fixture-проверки не отклоняют новую роль/скилл собственным закрытым списком.

### CONTRACT-004: Fixture `examples/simplified-workflow/`

Fixture — самодостаточный синтетический пример вне `docs/tasks/` и вне реестра. Структура:

```text
examples/simplified-workflow/
├── README.md
├── 00-task.yaml
├── context-policy.yaml
├── rules/
│   ├── system-analyst.md
│   ├── architect.md
│   ├── developer.md
│   └── qa.md
├── requirements/
│   └── 01-spec.md
├── architecture/
│   ├── 02-contract.md
│   └── DEC-001.md
├── reviews/
│   ├── REVIEW-SCOPE.yaml
│   ├── REVIEW-INPUT-MANIFEST.yaml
│   ├── review-system-analyst.md
│   ├── RESOLUTION.md
│   └── PLAN-VERIFICATION.md
├── tests/
│   └── TEST-FX-001.md
├── implementation/
│   └── 03-changelog.md
├── qa/
│   └── 04-qa-report.md
├── approvals/
│   ├── SAMPLE-REQUIREMENTS-APPROVAL.yaml
│   ├── SAMPLE-ARCHITECTURE-APPROVAL.yaml
│   └── SAMPLE-FINAL-APPROVAL.yaml
└── manifests/
    ├── system-analyst-REQUIREMENTS_REVIEW.json
    ├── architect-ARCHITECTURE.json
    ├── developer-IMPLEMENTATION.json
    └── qa-QA.json
```

Индекс fixture (`00-task.yaml`, `schema_version: 1`, `state: DONE`) содержит артефакты как минимум видов и путей:

| Artifact ID | kind | path |
|---|---|---|
| `ART-FX-SPEC` | `requirements` | `requirements/01-spec.md` |
| `ART-FX-DEC` | `decisions` | `architecture/DEC-001.md` |
| `ART-FX-RESOLUTION` | `review-resolution` | `reviews/RESOLUTION.md` |
| `CONTRACT-FX-001` | `contracts` | `architecture/02-contract.md` |
| `ART-FX-PLAN-VERIFICATION` | `plan-verification` | `reviews/PLAN-VERIFICATION.md` |
| `TEST-FX-001` | `tests` | `tests/TEST-FX-001.md` |
| `ART-FX-IMPLEMENTATION` | `implementation` | `implementation/03-changelog.md` |
| `ART-FX-QA-REPORT` | `qa-report` | `qa/04-qa-report.md` |
| `ART-FX-APPROVAL-REQ` | `approval` | `approvals/SAMPLE-REQUIREMENTS-APPROVAL.yaml` |
| `ART-FX-APPROVAL-ARCH` | `approval` | `approvals/SAMPLE-ARCHITECTURE-APPROVAL.yaml` |
| `ART-FX-APPROVAL-FINAL` | `approval` | `approvals/SAMPLE-FINAL-APPROVAL.yaml` |

Требования fixture: `REQ-FX-001`, `AC-FX-001`; контракт `CONTRACT-FX-001`; тесты `TEST-FX-001`. В `00-task.yaml` они моделируются средствами существующей схемы: `requirements: [REQ-FX-001]`, traceability-запись `REQ-FX-001` с `acceptance_criteria: [AC-FX-001]` и `artifacts: [ART-FX-SPEC, CONTRACT-FX-001, TEST-FX-001, ART-FX-QA-REPORT]`. Artifact ID контракта и тестов совпадают с их ID (`CONTRACT-FX-001` с `kind: contracts`, `TEST-FX-001` с `kind: tests`); в `architecture/02-contract.md` и `tests/TEST-FX-001.md` указаны связи `CONTRACT-FX-001` → `REQ-FX-001` / `AC-FX-001` и `TEST-FX-001` → `AC-FX-001`. `resolveArtifacts(index, { ids: [...] })` должен разрешать каждый из `REQ-FX-001`, `AC-FX-001`, `CONTRACT-FX-001`, `TEST-FX-001` в непустой набор путей. `REVIEW-INPUT-MANIFEST.yaml` содержит `delta_sections`, связанные `requirements`/`criteria` и `sha256` входов, демонстрируя delta-review.

Синтетические approvals (три файла) обязаны содержать: `sample: true`, `synthetic: true`, `authoritative: false`, `approver: fixture-owner`, фиксированный `approved_at` (например `2026-01-01T00:00:00Z`), `gate`, `locked_artifacts` с `path`, `version`, `sha256`. Это образцы, не реальный human approval.

`context-policy.yaml` (`schema_version: 1`, `policy_id: simplified-workflow-fixture/v1`) содержит правила минимум для пар:

| role | stage | allow_kinds | deny_kinds |
|---|---|---|---|
| `system-analyst` | `REQUIREMENTS_REVIEW` | `requirements`, `decisions`, `constraints` | `review-resolution`, `approval`, `implementation`, `qa-report` |
| `architect` | `ARCHITECTURE` | `requirements`, `review-resolution`, `decisions`, `constraints` | `implementation`, `tests`, `qa-report`, `approval` |
| `developer` | `IMPLEMENTATION` | `requirements`, `contracts`, `decisions` | `review-resolution`, `approval`, `qa-report` |
| `qa` | `QA` | `requirements`, `contracts`, `implementation`, `plan-verification` | `approval`, `review-resolution` |

Закреплённые manifests для всех четырёх пар (роль/стадия) строятся с селектором `{ ids: ['REQ-FX-001'] }` и `rulePaths: ['rules/<role>.md']`; их canonical bytes равны результату `buildContextManifest` на тех же входах, а `verifyContextManifest` возвращает `current`.

### CONTRACT-005: Проверяющие helper'ы и тесты

Тестовые helper'ы размещаются в `test/helpers/workflow-fixture.js` и используют только публичные API `src/context/*`. Общий формат отказа:

```js
{ ok: false, violations: [{ code, location, message }] }
```

`checkRolePackage({ manifest, index, role, stage, selectors, policy })` возвращает:

| code | Условие |
|---|---|
| `artifact_not_allowed` | `include.artifact_ids` содержит артефакт вне allow-set/селектора |
| `denied_artifact_included` | `include.artifact_ids` содержит артефакт, запрещённый `deny_kinds` |
| `missing_excluded_listing` | невыбранный артефакт индекса отсутствует в `excluded_artifact_ids` |
| `invalid_manifest` | структурная ошибка `validateContextManifest` или несовпадение hashes/paths |

`checkFixtureLifecycle({ taskDirectory })` проверяет наличие обязательных файлов/записей (включая синтетические поля approvals, delta-поля manifest, gate-артефакты) и возвращает `missing_required_artifact` либо `invalid_fixture_artifact` с `location`.

`checkTaskStates({ skillPath, templatePath })` извлекает размеченные блоки и возвращает `missing_state_block` или `invalid_task_state` с файлом и позицией для состояния вне `TASK_STATES`.

Валидация fixture должна вызывать `validateTaskIndex(index, { baseDirectory: taskDirectory, checkPaths: true })`; отсутствие или выход пути за пределы `taskDirectory` обязан находить тест `TEST-030`.

`TEST-030` дополнительно проверяет: файлы fixture в UTF-8/LF без CR (`\r`), отсутствие абсолютных путей в 00-task.yaml/manifests/approvals, фиксированные даты синтетических approvals, нормализованные относительные POSIX-пути и одинаковый результат проверки при запуске из другой рабочей директории (helper разрешает корень fixture относительно тестового модуля, а не `process.cwd()`). Независимость от времени и локали проверяется повторной сборкой/проверкой в дочернем процессе или с подменёнными `Date`/`TZ`/`LC_ALL` (например, `TZ=Pacific/Kiritimati`, `LC_ALL=C` и другая дата): canonical bytes, hashes и результат совпадают, а в manifest и pinned-файлах отсутствуют поля текущего времени/даты.

Тесты (`npm test`, `node --test`):

| TEST ID | Файл | Покрытие | AC |
|---|---|---|---|
| `TEST-025` | `test/workflow-docs.test.js` | Маркеры и правила `sdd:review-cycle`, матрица уровней; QA-чеклист связанных скиллов | `AC-046` |
| `TEST-026` | `test/workflow-docs.test.js` | Правила существенности/delta-review в `SKILL.md` и заполненный delta manifest fixture | `AC-047` |
| `TEST-027` | `test/workflow-docs.test.js` | Процедура ролевого пакета описана и использует существующие поля/статусы; pinned manifests `current` | `AC-048` |
| `TEST-028` | `test/workflow-docs.test.js`, `test/workflow-fixture.test.js` | Коды ошибок и статусы: `unknown_role_stage`, `invalid_selectors`, `unknown_id`, `missing_artifact_path`, `stale`, `invalid`, `blocked` | `AC-049` |
| `TEST-029` | `test/workflow-docs.test.js` | Канонические блоки состояний равны `TASK_STATES`; последовательности валидны; негатив с устаревшим состоянием | `AC-050` |
| `TEST-030` | `test/workflow-fixture.test.js` | Валидация fixture, traceability, обязательные артефакты/gates, синтетические approvals, детерминизм двух сборок | `AC-051` |
| `TEST-031` | `test/workflow-fixture.test.js` | Позитивный контроль и негативные мутации на временной копии для всех кодов helper'а и stale/blocked | `AC-052` |
| `TEST-032` | `test/extensibility.test.js` | Временный пользовательский скилл и роль/стадия в policy без изменения кода; блок `sdd:extensibility` и отсутствие закрытого allowlist в workflow-скиллах; helper'ы `checkRolePackage`/`checkFixtureLifecycle` принимают новую роль/стадию из данных policy | `AC-053` |
| `TEST-033` | `test/workflow-docs.test.js` | README/реестр/история/CURRENT-STATE/список изменённых файлов согласованы; реестр содержит `REQ-023`–`REQ-029` с непустыми contracts/tests/evidence; в README есть разделы расширения ролей/скиллов и упоминание будущего OpenCode runtime adapter; в затронутых скиллах и шаблонах нет устаревших имён состояний и противоречащих правил review | `AC-053`, `AC-054` |
| `TEST-034` | `test/workflow-docs.test.js` | Матрица `TEST-025`–`TEST-035` → `AC-046`–`AC-057` полна; `00-task.yaml` валиден по существующей схеме (без секции `tests`) и трассирует `REQ-023`–`REQ-029`, `AC-046`–`AC-057`, constraints `NFR-009`–`NFR-011` и artifacts; реестр связывает `REQ-029` с `CONTRACT-006`-файлом контракта, `TEST-035` и evidence | `AC-055` |
| `TEST-035` | `test/skill-frontmatter.test.js` | `checkSkillFrontmatter` проверяет все `.agents/skills/<skill-id>/SKILL.md` (name === id, regex, непустой description, непустой discovery), негативные кейсы на временных копиях с кодами/путём/полем/значением; README «Add a skill» содержит правило и пример `name: ui-ux-design` | `AC-056`, `AC-057` |

Дополнительно `TEST-032` покрывает все три пункта `AC-053`: временный пользовательский скилл и роль/стадия в policy без изменения кода; отсутствие закрытого allowlist ролей/скиллов в workflow-скиллах (проверяется наличие блока `sdd:extensibility` с обязательными токенами и отсутствие в `SKILL.md`/связанных скиллах утверждений, запрещающих новые роли/скиллы) и в `test/helpers/workflow-fixture.js` (helper принимает роль/стадию параметрами, не содержит собственного списка ролей и успешно проверяет пакет для новой роли/стадии из policy); наличие разделов расширения и упоминания будущего адаптера в `README.md` (совместно с `TEST-033`).

`checkRolePackage` применяет проверки в детерминированном порядке приоритета: сначала `denied_artifact_included` (kind входит в `deny_kinds` — код единственный для этого артефакта), затем `artifact_not_allowed` (kind вне allow-set/селектора), затем `missing_excluded_listing`, затем `invalid_manifest`. Для каждого негативного теста `AC-052` подбирается вход, изолирующий ожидаемый код (например, denied-артефакт не дублирует `artifact_not_allowed`).

### CONTRACT-006: Валидация идентификаторов скиллов

Источник скиллов: каждый каталог `.agents/skills/<skill-id>/SKILL.md`. Helper в `test/helpers/skill-frontmatter.js` (вызывается из `test/skill-frontmatter.test.js`, `TEST-035`):

```js
checkSkillFrontmatter({ skillsDir }) -> {
  ok: boolean,
  violations: [{ code, location, field, value, message }]
}
```

- Обход каталогов детерминированный (отсортированный по `<skill-id>`); если найден 0 `SKILL.md`, возвращается нарушение `no_skills_found` (тест не проходит вхолостую и не хардкодит количество 32).
- Коды нарушений: `missing_frontmatter`, `invalid_frontmatter`, `empty_name`, `empty_description`, `invalid_skill_id`, `invalid_skill_name`, `name_folder_mismatch`.
- Проверки: frontmatter между `---` парсится YAML-парсером; `name` и `description` — непустые строки; `<skill-id>` и `name` соответствуют `^[a-z0-9]+(?:-[a-z0-9]+)*$`; `name === <skill-id>`.
- `location` — относительный/абсолютный путь к `SKILL.md`, `field` — `name`/`description`/`frontmatter`, `value` — фактическое значение.
- Негативные кейсы выполняются на временных каталогах с изолированными нарушениями: отсутствующий или невалидный frontmatter; пустые `name`/`description`; валидный regex, но `name !== <skill-id>`; недопустимые символы/дефисы в id (`Bad_Skill`, `bad--skill`, `-bad`, `bad-`); Title Case `name` (`Quality Gates`). Для каждого кейса тест проверяет ожидаемый код, путь и фактическое значение.

Все встроенные `.agents/skills/*/SKILL.md` приводятся к `name: <skill-id>`. `README.md` в разделе «Add a skill» фиксирует правило: `name` равен id каталога и содержит только строчные буквы, цифры и дефисы; пример использует `name: ui-ux-design`. `TEST-035` проверяет наличие этого правила и примера в README и отсутствие `name: UI/UX Design`.

## Покрытие требований

| Требование | AC | Ответственность | План | Проверки |
|---|---|---|---|---|
| REQ-023 | AC-046, AC-047 | `CONTRACT-001` | PLAN-006, PLAN-007 | TEST-025, TEST-026 |
| REQ-024 | AC-048, AC-049 | `CONTRACT-003` | PLAN-006, PLAN-009 | TEST-027, TEST-028 |
| REQ-025 | AC-050 | `CONTRACT-002` | PLAN-006, PLAN-007, PLAN-009 | TEST-029 |
| REQ-026 | AC-051, AC-052 | `CONTRACT-004`, `CONTRACT-005` | PLAN-008, PLAN-009 | TEST-030, TEST-031 |
| REQ-027 | AC-053 | `CONTRACT-003`, `CONTRACT-004`, `CONTRACT-005` | PLAN-006, PLAN-009, PLAN-010 | TEST-032, TEST-033 |
| REQ-028 | AC-054, AC-055 | `CONTRACT-001`–`CONTRACT-006` | PLAN-010, PLAN-011 | TEST-033, TEST-034, TEST-035 |
| REQ-029 | AC-056, AC-057 | `CONTRACT-006` | PLAN-011 | TEST-035 |
| NFR-009 | AC-046 | `CONTRACT-001` | PLAN-006, PLAN-007 | TEST-025 + QA checklist |
| NFR-010 | AC-051 | `CONTRACT-004` | PLAN-008, PLAN-009 | TEST-030 |
| NFR-011 | AC-049, AC-052, AC-053, AC-056, AC-057 | ограничения | PLAN-009, PLAN-010, PLAN-011 | TEST-028, TEST-031, TEST-032, TEST-035; `npm test` |

## Зависимости и план реализации

| ID | Работа | Зависимости | Проверка |
|---|---|---|---|
| PLAN-006 | Обновить `SKILL.md`: review-cycle block, матрица уровней, delta-review, `task-states`/`lifecycle` blocks, процедура ролевого пакета | — | QA-обзор; структурные проверки `TEST-025`–`TEST-029` реализуются в PLAN-009 |
| PLAN-007 | Обновить `references/artifacts.md` (task-states-template, delta manifest, пометка синтетических approvals), `spec-refinement`, `quality-gates`, `AGENTS.md` | PLAN-006 | QA-обзор; проверки `TEST-025`, `TEST-033` выполняются после PLAN-009 |
| PLAN-008 | Создать fixture `examples/simplified-workflow/` с policy, правилами, артефактами, синтетическими approvals и pinned manifests | PLAN-006, PLAN-007 | Проверки `TEST-030` выполняются в PLAN-009 |
| PLAN-009 | Реализовать helper'ы `test/helpers/workflow-fixture.js` и тесты `workflow-docs`, `workflow-fixture`, `extensibility` | PLAN-007, PLAN-008 | `TEST-025`–`TEST-032` |
| PLAN-010 | Обновить `README.md`, `docs/specification-registry.yaml`, `docs/project-history/CHANGELOG.md`, `docs/CURRENT-STATE.md`, `00-task.yaml` (версии/статусы/трассировка в существующей схеме), changelog; прогнать `npm test`; QA-проверка | PLAN-009 | `TEST-032`–`TEST-034`, `npm test` |
| PLAN-011 | Привести `name` всех `.agents/skills/*/SKILL.md` к id каталога; обновить README-пример/правило именования; добавить `test/helpers/skill-frontmatter.js` и `test/skill-frontmatter.test.js` (`TEST-035`); расширить `TEST-033`/`TEST-034` до `REQ-023`–`REQ-029`, `AC-046`–`AC-057`, `TEST-025`–`TEST-035`; обновить `docs/specification-registry.yaml`, `00-task.yaml`, `03-changelog.md`, `docs/project-history/CHANGELOG.md`, `docs/CURRENT-STATE.md`; перезапустить `npm test` | PLAN-010 | `TEST-033`, `TEST-034`, `TEST-035`, `npm test` |

Порядок ацикличен: PLAN-006 → PLAN-007 → PLAN-008 → PLAN-009 → PLAN-010 → PLAN-011. Проверки, требующие созданных в PLAN-008/PLAN-009 артефактов, формально считаются завершёнными только после PLAN-009.

## Решения

### DEC-005: Декларативный role package вместо runtime-доставки

В TASK-003 role package — это manifest + include paths/hashes, проверяемые существующими API `TASK-002`. Доставка в сессии и субагентов OpenCode остаётся будущей задачей; это исключает скрытое расширение scope и изменение плагина.

### DEC-006: Машиночитаемые маркеры в документации

Нормативные блоки `sdd:review-cycle`, `sdd:task-states`, `sdd:task-states-template` выделяются HTML-комментариями, чтобы структурные тесты проверяли их детерминированно, не разбирая произвольную прозу.

### DEC-007: Синтетические approvals в fixture

Fixture-approvals явно помечаются `synthetic: true`, `authoritative: false` и фиксированными датами; они не создают реальный human approval и не нарушают запрет на его фабрикацию.

### DEC-008: Самодостаточная policy внутри fixture

Fixture содержит собственную `context-policy.yaml` и правила ролей в `rules/`, что делает пример воспроизводимым и не связывает его с `examples/context-policy.yaml`.

### DEC-009: Имя скилла равно id каталога

Frontmatter `name` каждого скилла равен `<skill-id>` и соответствует `^[a-z0-9]+(?:-[a-z0-9]+)*$`; это требование OpenCode и переносимый идентификатор между платформами. Проверка автоматизирована тестом `TEST-035`, а не ручным осмотром.

## Риски

- Структурные проверки маркеров могут стать хрупкими при переформулировке скиллов — маркеры и требуемые токены фиксируются контрактом.
- Raw-byte hashes чувствительны к переводам строк — fixture фиксирует LF/UTF-8 и проверяет детерминизм на одних и тех же байтах.
- Pinned manifests нужно обновлять при изменении fixture — тест сообщает `stale`/`invalid_manifest` с путём.
- Связанные скиллы могут разойтись с `SKILL.md` — QA-чеклист проверяет отсутствие противоречий.
- Fixture может быть ошибочно принят за реальную задачу или approval — он вне `docs/tasks` и реестра, approvals помечены синтетическими.
