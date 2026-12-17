# Таблица разрешения findings (Spec Refinement)

- **Задача:** TASK-001
- **Проверенная версия отчётов:** draft v0.2 / `9f5f2cde6f0ad7c653d1bb45b9b5dd05c3568de6a170dedbeb78f9a75fb9d1ea`
- **Предыдущая версия спецификации:** draft v0.8 / `f1ced07b41fbd5dd309cbd95c741a733f8391f01a2dcaf3670496e9a4f926edd`
- **Промежуточная версия спецификации:** draft v0.9; risk-based review выявил необходимость формализации scope и input manifest.
- **Промежуточная версия спецификации:** draft v1.0; повторный review выявил необходимость добавить acceptance criterion и хэш scope.
- **Актуальная версия спецификации:** draft v1.1; requirements gate пройден, задача переведена на `ARCHITECTURE`.
- **Примечание о нумерации:** AC перенумерованы по порядку следования в документе (`AC-001`–`AC-038`). Ссылки ниже относятся к результатам review draft v0.2, разрешённым в draft v0.8.

## Dispositions

Все findings приняты (`accepted`) и закрыты правками v0.8, если не указано иное.

### Product Analyst (CF-001)

| Finding | Severity | Disposition | Изменение в v0.8 |
|---|---|---|---|
| PA-001 | MAJOR | accepted | Добавлен раздел «Результаты задачи (deliverables)» D1–D5, связывающий REQ-001–REQ-015 с результатами TASK-001. |
| PA-002 | MAJOR | accepted | Добавлен раздел «Классификация решений и обязательств»: продуктовые инварианты, направления дорожной карты, требования TASK-001. |
| PA-003 | MINOR | accepted | AC-019 требует, чтобы потребитель мог подтвердить установку документированной командой и понять сообщения валидатора. |
| PA-004 | MINOR | accepted | REQ-005, AC-016, AC-034 ограничивают заявления V1 и mock-проверкой V2; остальные платформы — только по отдельной issue. |
| PA-005 | SUGGESTION | accepted | Раздел «Открытые вопросы» переписан: продуктовые вопросы закрыты, операционные OQ-002/OQ-003 помечены как не блокирующие gate. |

### System Analyst (CF-002)

| Finding | Severity | Disposition | Изменение в v0.8 |
|---|---|---|---|
| SA-001 | MAJOR | accepted | REQ-008: признаки активации и классификация запросов; AC-024, AC-025, AC-026. |
| SA-002 | MAJOR | accepted | REQ-002 и AC-004: приоритет гарантий SDD, разрешённые проектные параметры, передача конфликта Product Owner. |
| SA-003 | MAJOR | accepted | REQ-009, AC-027, AC-028, AC-029: назначающая сторона, собственное заключение в артефакте, сокрытие peer-отчётов до его записи. |
| SA-004 | MAJOR | accepted | REQ-005, AC-015, AC-016: недоступность/несовпадение версии/неполная регистрация не дают PASS. |
| SA-005 | MAJOR | accepted | REQ-003, AC-006, AC-007: область сканирования и обязательные ссылки. |
| SA-006 | MAJOR | accepted | AC-022: база совместимости — имена каталогов; человекочитаемые `name` не вход; переименование каталога — несовместимое изменение. |
| SA-007 | MINOR | accepted | REQ-003/REQ-004 и AC-006/AC-008 фиксируют проверяемый набор `.agents/skills/*/SKILL.md`. |
| SA-008 | MINOR | accepted | AC-020, AC-023, AC-031, AC-032: минимальная схема реестра, полнота истории, идентификаторы доказательств. |
| SA-009 | MINOR | accepted | Раздел «Открытые вопросы» переписан. |
| SA-010 | SUGGESTION | accepted | AC-005: изоляция учитывает прямые и транзитивные ссылки. |

### Architect (CF-003)

| Finding | Severity | Disposition | Изменение в v0.8 |
|---|---|---|---|
| AR-001 | MAJOR | accepted | REQ-005, AC-016, AC-034: ограничение заявлений о переносимости. |
| AR-002 | BLOCKER | accepted | AC-010 разделён на AC-011 (V1, наблюдение до/после) и AC-012 (V2 mock, наблюдаемое состояние). |
| AR-003 | MAJOR | accepted | AC-013: bootstrap-маркер ровно один раз; матрица hook/сообщение/дочерняя сессия. |
| AR-004 | MAJOR | accepted | REQ-005 и AC-010: воспроизводимый источник и подтверждение версии `1.19.6`; AC-016: недоступность не даёт PASS. |
| AR-005 | MINOR | accepted | AC-023: версия платформы/адаптера, идентификатор набора тестов, тип mock-доказательства. |
| AR-006 | SUGGESTION | accepted (deferred) | NFR-001 сохраняет разделение core/adapter; уточнение контрактов отнесено к стадии Architecture & Technical Contracts. |

### Framework Manager (CF-004)

| Finding | Severity | Disposition | Изменение в v0.8 |
|---|---|---|---|
| FM-001 | MAJOR | accepted | AC-001: канонические поля `00-task.yaml` (`framework_baseline`, `specification_version`, `state`, `level`, `autonomy`). |
| FM-002 | MAJOR | accepted | REQ-008: классификация запросов и действия при отсутствии задачи; AC-024–AC-026. |
| FM-003 | MAJOR | accepted | REQ-009, AC-028, AC-029: фиксация собственного заключения до раскрытия peer-отчётов. |
| FM-004 | MINOR | accepted | REQ-010: Framework Manager опционален для потребителей и назначается в SDD_team для задач изменения фреймворка. |
| FM-005 | MINOR | accepted | Раздел «Результаты задачи (deliverables)» D1–D5; AC-014 явно маркирует V2 как mock-проверку. |
| FM-006 | SUGGESTION | accepted | AC-005: транзитивные ссылки. |
| FM-007 | SUGGESTION | accepted | План независимой проверки требует фиксацию версии/hash в каждом отчёте и агрегирование только после получения всех отчётов. |

### QA Engineer (CF-005)

| Finding | Severity | Disposition | Изменение в v0.8 |
|---|---|---|---|
| QA-001 | MAJOR | accepted | REQ-005, AC-010: подтверждение версии, команда/API, ожидаемый набор ID, успешная загрузка ≥1 скилла; V1/V2 разделены. |
| QA-002 | MAJOR | accepted | AC-013: матрица событий/сессий и измеримое число вхождений bootstrap. |
| QA-003 | MAJOR | accepted | AC-027, AC-028, AC-029: наблюдаемые поля handoff и момент раскрытия peer-результатов. |
| QA-004 | MAJOR | accepted | REQ-008: классификация по изменению артефактов/поведения, смешанные запросы, отсутствие задачи. |
| QA-005 | MAJOR | accepted | AC-006, AC-007, AC-008, AC-009, AC-017: область сканирования, классы дефектов, путь/поле, ненулевой код. |
| QA-006 | MAJOR | accepted | AC-012, AC-014: контракт mock V2 (регистрация, сохранение путей, повторная регистрация, ошибки) и классификация доказательств. |
| QA-007 | MAJOR | accepted | AC-003, AC-005: граница bootstrap-контекста и запрет внутренних ролей/путей, включая транзитивные ссылки. |
| QA-008 | MAJOR | accepted | AC-020, AC-023, AC-031, AC-032: схема реестра, дубликаты, незарегистрированные требования, формат evidence. |
| QA-009 | MINOR | accepted | REQ-005, AC-016: недоступная/несовпадающая V1 не даёт PASS; платформенно-независимые проверки обязательны. |
| QA-010 | MINOR | accepted | AC-001: канонический артефакт и поля метаданных. |
| QA-011 | MINOR | accepted | AC-021: проверка хэша исходного файла и явный маркер черновика; AC-033: перечислены обязательные ссылки `docs/README.md`. |

## Итог

- Неразрешённых `BLOCKER` не осталось: AR-002 закрыт разделением AC-011/AC-012.
- Все findings имеют disposition.
- Изменения v0.8 затрагивали существенную часть требований и критериев. После добавления риск-ориентированной политики в v0.9 перед переходом к следующему gate требуется новый независимый Cross-Functional Review на зафиксированной версии draft v0.9.

## Risk-based review v0.9

| Finding | Severity | Disposition | Изменение в v1.0 |
|---|---|---|---|
| SA-012 / AR-007 / QA-012 / FM-008 | MAJOR | accepted | Добавлены минимальная матрица областей риска, обязательный `REVIEW-SCOPE.yaml`, владелец решения и блокировка gate при неполном покрытии. |
| SA-013 / AR-008 / QA-013 / FM-009 | MAJOR/MINOR | accepted | Добавлен `REVIEW-INPUT-MANIFEST.yaml`, карта входов и правило invalidation для связанных REQ/AC, ограничений, риск-профиля и ссылочных правил. |
| SA-014 / QA-014 / FM-010 | MINOR | accepted | Определены минимальный набор предварительных проверок и обязательные поля evidence. |
| AR-009 | MINOR | accepted | Уточнено, что минимальный контекст — процедурная подготовка review-пакета, а автоматический Context Management остаётся вне TASK-001. |

## Risk-based review v1.0

| Finding | Severity | Disposition | Изменение в v1.1 |
|---|---|---|---|
| SA-015 | MAJOR | accepted | Добавлены REQ-016 и AC-039, связывающие scope, manifest и structural evidence с requirements gate. |
| SA-016 | MINOR | accepted | В AC-039 и review artifacts различены scope требований и review-scope. |
| QA-015 | MAJOR | accepted | В `REVIEW-INPUT-MANIFEST.yaml` добавлены путь и SHA-256 `REVIEW-SCOPE.yaml`; его изменение инвалидирует reuse. |
| QA-016 / Framework Reviewer | MINOR | accepted | Structural evidence дополнен точными командами и версиями ripgrep, Node.js и shasum. |

## Risk-based review v1.1

| Finding | Severity | Disposition | Result |
|---|---|---|---|
| FR-001 | MINOR | accepted | Исправлены ссылки на версию в `REVIEW-SCOPE.yaml`; manifest обновлён. |
| QA-017 / QA-018 | MAJOR/MINOR | accepted | Исправлен hash scope, добавлена точная Ruby YAML-команда и evidence успешного разбора. |

Final v1.1 review reports are complete. Requirements Gate passed in `reviews/GATE-REQUIREMENTS-v1.1.md`.
