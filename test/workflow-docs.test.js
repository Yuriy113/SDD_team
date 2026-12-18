import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';

import { TASK_STATES, validateTaskIndex } from '../src/context/task-index.js';
import {
  checkTaskStates,
  parseLifecycleBlock,
  extractMarkedBlock,
} from './helpers/workflow-fixture.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const taskDirectory = path.join(root, 'docs/tasks/TASK-003-simplified-workflow-skills');
const skillPath = path.join(root, '.agents/skills/spec-driven-development/SKILL.md');
const templatePath = path.join(root, '.agents/skills/spec-driven-development/references/artifacts.md');
const contractPath = path.join(taskDirectory, '02-contract.md');

test('TEST-025: review cycle block defines one focused review and analyst resolution', () => {
  const text = read('.agents/skills/spec-driven-development/SKILL.md');
  const block = extractMarkedBlock(text, 'review-cycle');
  assert.ok(block, 'missing sdd:review-cycle block');
  for (const row of [
    '| small | none | final-only | none | human-final-approval |',
    '| medium | one-profile-review | requirements-and-architecture | one-pass-with-fix-recheck | scoped-qa-then-human-final-approval |',
    '| large | one-cross-functional-review | requirements-and-architecture | one-pass-with-fix-recheck | qa-then-human-final-approval |',
  ]) {
    assert.ok(block.content.includes(row), `missing level row: ${row}`);
  }
  for (const rule of [
    'one-focused-review',
    'analyst-resolution-before-human-approval',
    'no-auto-full-rereview',
    'fix-recheck-only',
    'delta-review-substantial-change',
  ]) {
    assert.ok(block.content.includes(rule), `missing rule token: ${rule}`);
  }
  assert.match(read('.agents/skills/spec-refinement/SKILL.md'), /Do not launch an automatic repeated full review/);
  assert.match(read('.agents/skills/quality-gates/SKILL.md'), /No automatic cyclic full review is required/);
});

test('TEST-026: substantial change threshold and delta-review are documented and exemplified', () => {
  const skill = read('.agents/skills/spec-driven-development/SKILL.md');
  assert.match(skill, /substantial when it changes/i);
  assert.match(skill, /delta-review of only the changed sections/i);
  assert.match(skill, /REVIEW-INPUT-MANIFEST\.yaml/);
  assert.match(skill, /delta_sections/);
  const manifest = parse(read('examples/simplified-workflow/reviews/REVIEW-INPUT-MANIFEST.yaml'));
  assert.ok(Array.isArray(manifest.delta_sections) && manifest.delta_sections.length > 0);
  assert.deepEqual(manifest.delta_sections[0].requirements, ['REQ-FX-001']);
  assert.deepEqual(manifest.delta_sections[0].criteria, ['AC-FX-001']);
  assert.match(manifest.delta_sections[0].sha256, /^[a-f0-9]{64}$/);
});

test('TEST-027: role package procedure uses existing manifest fields and current status', () => {
  const skill = read('.agents/skills/spec-driven-development/SKILL.md');
  for (const field of [
    'include.artifact_ids',
    'include.paths',
    'excluded_context',
    'excluded_artifact_ids',
    'artifact_hashes',
    'snapshot',
    'current',
    'full_conversation',
    'unrelated_artifacts',
  ]) {
    assert.ok(skill.includes(field), `missing manifest field reference: ${field}`);
  }
  assert.match(skill, /loadTaskIndex/);
  assert.match(skill, /buildContextManifest/);
  assert.match(skill, /verifyContextManifest/);
});

test('TEST-028: workflow documents diagnostic codes and statuses for blocked packages', () => {
  const skill = read('.agents/skills/spec-driven-development/SKILL.md');
  for (const token of [
    'unknown_role_stage',
    'invalid_selectors',
    'unknown_id',
    'missing_artifact_path',
    'stale',
    'invalid',
    'blocked',
  ]) {
    assert.ok(skill.includes(token), `missing diagnostic reference: ${token}`);
  }
});

test('TEST-029: canonical state blocks match TASK_STATES and lifecycle covers all states', () => {
  const result = checkTaskStates({ skillPath, templatePath });
  assert.equal(result.ok, true, JSON.stringify(result.violations));

  const lifecycle = parseLifecycleBlock(read('.agents/skills/spec-driven-development/SKILL.md'));
  assert.ok(lifecycle, 'missing sdd:lifecycle block');
  const seen = new Set();
  for (const level of ['small', 'medium', 'large', 'exceptions']) {
    assert.ok(Array.isArray(lifecycle[level]) && lifecycle[level].length > 0, `missing lifecycle level: ${level}`);
    for (const state of lifecycle[level]) {
      assert.ok(TASK_STATES.has(state), `non-canonical lifecycle state: ${state}`);
      seen.add(state);
    }
  }
  assert.deepEqual([...seen].sort(), [...TASK_STATES].sort());

  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'task003-states-'));
  try {
    const skillText = read('.agents/skills/spec-driven-development/SKILL.md')
      .replace('CODE_REVIEW, QA, DOCS_SYNC', 'CODE_REVIEW, CROSS_FUNCTIONAL_REVIEW, DOCS_SYNC');
    const templateText = read('.agents/skills/spec-driven-development/references/artifacts.md');
    const tempSkill = path.join(tempDirectory, 'SKILL.md');
    const tempTemplate = path.join(tempDirectory, 'artifacts.md');
    fs.writeFileSync(tempSkill, skillText);
    fs.writeFileSync(tempTemplate, templateText);
    const negativeSkill = checkTaskStates({ skillPath: tempSkill, templatePath: tempTemplate });
    assert.equal(negativeSkill.ok, false);
    const skillViolation = negativeSkill.violations.find((v) => v.code === 'invalid_task_state');
    assert.ok(skillViolation);
    assert.ok(skillViolation.location.startsWith(`${tempSkill}:`));
    assert.match(skillViolation.location, /:\d+:\d+$/);

    const templateLegacy = read('.agents/skills/spec-driven-development/references/artifacts.md')
      .replace('`CODE_REVIEW`, `QA`', '`CODE_REVIEW`, `CROSS_FUNCTIONAL_REVIEW`');
    const tempTemplateLegacy = path.join(tempDirectory, 'artifacts-legacy.md');
    fs.writeFileSync(tempTemplateLegacy, templateLegacy);
    const negativeTemplate = checkTaskStates({ skillPath, templatePath: tempTemplateLegacy });
    assert.equal(negativeTemplate.ok, false);
    assert.ok(negativeTemplate.violations.some((v) =>
      v.code === 'invalid_task_state' && v.location.startsWith(`${tempTemplateLegacy}:`)));
  } finally {
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
});

test('TEST-033: documentation, history and changed files are synchronized', () => {
  const readme = read('README.md');
  assert.match(readme, /Simplified workflow/i);
  assert.match(readme, /manifest/i);
  assert.match(readme, /Add a skill/);
  assert.match(readme, /Add a role/);
  assert.match(readme, /runtime adapter/i);

  const registry = parse(read('docs/specification-registry.yaml'));
  for (const id of ['REQ-023', 'REQ-024', 'REQ-025', 'REQ-026', 'REQ-027', 'REQ-028', 'REQ-029']) {
    const requirement = registry.requirements.find((entry) => entry.id === id);
    assert.ok(requirement, `missing registry requirement: ${id}`);
    assert.deepEqual(requirement.tasks, ['TASK-003']);
    assert.ok(requirement.contracts.length > 0, `${id} has no contract link`);
    assert.ok(requirement.tests.length > 0, `${id} has no test link`);
    assert.ok(requirement.evidence.length > 0, `${id} has no evidence link`);
  }

  const history = read('docs/project-history/CHANGELOG.md');
  assert.match(history, /## TASK-003 —/);
  assert.match(history, /36\/36/);
  assert.match(history, /CR-001/);
  assert.doesNotMatch(history, /npm test — ожидается/);
  const currentState = read('docs/CURRENT-STATE.md');
  assert.match(currentState, /TASK-003/);
  assert.match(currentState, /architecture-gate\.yaml/);
  assert.match(currentState, /CR-001-approval\.yaml/);
  assert.match(currentState, /v0\.5/);
  assert.match(currentState, /36\/36/);
  assert.match(currentState, /CR-001/);
  assert.match(currentState, /REQ-029/);
  assert.doesNotMatch(currentState, /REQUIREMENTS_DRAFT/);
  assert.doesNotMatch(currentState, /Human approval ещё не запрашивался/);
  const taskChangelog = read('docs/tasks/TASK-003-simplified-workflow-skills/03-changelog.md');
  for (const token of ['REQ-029', 'AC-056', 'TEST-035', 'DEC-009']) {
    assert.ok(taskChangelog.includes(token), `task changelog missing ${token}`);
  }

  const affectedFiles = [
    '.agents/skills/spec-driven-development/SKILL.md',
    '.agents/skills/spec-driven-development/references/artifacts.md',
    '.agents/skills/spec-refinement/SKILL.md',
    '.agents/skills/quality-gates/SKILL.md',
    '.agents/AGENTS.md',
  ];
  const deprecatedPattern = /\b(CROSS_FUNCTIONAL_REVIEW|PROFILE_REVIEW|REQUIREMENTS_REFINEMENT|PLAN_VERIFICATION|QA_VERIFICATION|RETURNED_FOR_FIX)\b/;
  for (const file of affectedFiles) {
    assert.doesNotMatch(read(file), deprecatedPattern, `deprecated state name in ${file}`);
  }

  const changedTracked = execFileSync('git', ['diff', '--name-only', 'c767cfb'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const untracked = execFileSync('git', ['ls-files', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const changelogRelative = 'docs/tasks/TASK-003-simplified-workflow-skills/03-changelog.md';
  const changelog = read(changelogRelative);
  const changelogFiles = [...changelog.matchAll(/^\| `([^`]+)` \|/gm)].map((match) => match[1]);
  assert.equal(new Set(changelogFiles).size, changelogFiles.length, 'task changelog lists duplicate files');
  const verificationPhase = (file) =>
    file.startsWith('docs/tasks/TASK-003-simplified-workflow-skills/reviews/') ||
    file.startsWith('docs/tasks/TASK-003-simplified-workflow-skills/approvals/') ||
    file === 'docs/tasks/TASK-003-simplified-workflow-skills/04-qa-report.md';
  const expectedBase = [...new Set([...changedTracked, ...untracked])]
    .filter((file) => !verificationPhase(file))
    .sort();
  const listedBase = changelogFiles
    .filter((file) => !verificationPhase(file))
    .sort();
  assert.deepEqual(listedBase, expectedBase, 'task changelog file list must exactly match changed implementation files');
  for (const file of changelogFiles.filter(verificationPhase)) {
    assert.ok(fs.existsSync(path.join(root, file)), `verification-phase file listed in changelog does not exist: ${file}`);
  }
  for (const file of changelogFiles) {
    assert.ok(fs.existsSync(path.join(root, file)), `changelog lists missing file: ${file}`);
  }
});

test('TEST-034: TEST-ID matrix covers all acceptance criteria and task traceability matches schema', () => {
  const contract = fs.readFileSync(contractPath, 'utf8');
  const rows = contract
    .split('\n')
    .filter((line) => /\|\s*`TEST-0\d\d`\s*\|/.test(line));
  const tests = new Map();
  for (const row of rows) {
    const testId = row.match(/`(TEST-0\d\d)`/)?.[1];
    if (!testId) continue;
    const criteria = [...row.matchAll(/`(AC-0\d\d)`/g)].map((match) => match[1]);
    tests.set(testId, new Set([...(tests.get(testId) || []), ...criteria]));
  }
  for (let number = 25; number <= 35; number += 1) {
    const id = `TEST-0${number}`;
    assert.ok(tests.has(id), `missing TEST row: ${id}`);
    assert.ok(tests.get(id).size > 0, `${id} maps to no AC`);
  }
  const coveredCriteria = new Set([...tests.values()].flatMap((set) => [...set]));
  for (let number = 46; number <= 57; number += 1) {
    const id = `AC-0${number}`;
    assert.ok(coveredCriteria.has(id), `acceptance criterion not mapped to a TEST: ${id}`);
  }

  const index = parse(read('docs/tasks/TASK-003-simplified-workflow-skills/00-task.yaml'));
  const validation = validateTaskIndex(index, { baseDirectory: taskDirectory, checkPaths: true });
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  assert.deepEqual(index.requirements, [
    'REQ-023', 'REQ-024', 'REQ-025', 'REQ-026', 'REQ-027', 'REQ-028', 'REQ-029',
  ]);
  assert.equal('tests' in (index.traceability || {}), false);
  const constraints = (index.traceability?.constraints || []).map((record) => record.id);
  for (const constraint of ['NFR-009', 'NFR-010', 'NFR-011']) {
    assert.ok(constraints.includes(constraint), `missing constraint traceability: ${constraint}`);
  }
  const req029 = (index.traceability?.requirements || []).find((record) => record.id === 'REQ-029');
  assert.ok(req029, 'missing traceability for REQ-029');
  assert.deepEqual(req029.acceptance_criteria, ['AC-056', 'AC-057']);

  const registry = parse(read('docs/specification-registry.yaml'));
  const registryReq029 = registry.requirements.find((entry) => entry.id === 'REQ-029');
  assert.ok(registryReq029, 'missing registry entry for REQ-029');
  assert.ok(registryReq029.contracts.length > 0);
  assert.ok(registryReq029.tests.includes('TEST-035'));
  assert.ok(registryReq029.evidence.length > 0);
});
