import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

const TASK_DIRECTORY = 'docs/tasks/TASK-005-portable-role-context-delivery';
const TEST_IDS = Array.from({ length: 7 }, (_, index) => `TEST-0${37 + index}`);
const CRITERIA_IDS = Array.from({ length: 13 }, (_, index) => `AC-0${61 + index}`);
const AGENT_TOKENS = [
  'role-context.js',
  'sdd_role_context',
  '--task',
  '--role',
  '--stage',
  '--policy',
  '--ids',
  '--rules',
  'include.paths',
  'artifact_hashes',
];
const README_FLAGS = ['--task', '--role', '--stage', '--policy', '--ids', '--rules'];
const PORTABILITY_STATEMENT =
  'No platform-specific files or plugins are required for Codex, Claude Code, or Cursor.';

export function extractMarkedBlock(text, name) {
  const markerName = name.startsWith('sdd:') ? name.slice(4) : name;
  const startMarker = `<!-- sdd:${markerName} -->`;
  const endMarker = `<!-- /sdd:${markerName} -->`;
  const start = text.indexOf(startMarker);
  if (start === -1) return null;
  const contentStart = start + startMarker.length;
  const end = text.indexOf(endMarker, contentStart);
  if (end === -1) return null;
  return text.slice(contentStart, end);
}

export function extractReadmeSection(text) {
  const heading = '### Role context package';
  const start = text.indexOf(heading);
  if (start === -1) return null;
  const contentStart = start + heading.length;
  const rest = text.slice(contentStart);
  const nextHeading = rest.search(/\n#{2,3}\s/);
  return nextHeading === -1 ? text.slice(start) : text.slice(start, contentStart + nextHeading);
}

export function checkAgentDocs({ agentsText, skillText, readmeText }) {
  const errors = [];
  for (const [label, text] of [
    ['AGENTS.md', agentsText],
    ['SKILL.md', skillText],
  ]) {
    const block = extractMarkedBlock(text, 'sdd:role-context-delivery');
    if (block === null) {
      errors.push(`${label}: missing sdd:role-context-delivery block`);
      continue;
    }
    for (const token of AGENT_TOKENS) {
      if (!block.includes(token)) {
        errors.push(`${label}: missing role-context delivery token: ${token}`);
      }
    }
    if (!/\bstop\b/i.test(block)) {
      errors.push(`${label}: missing stop statement in role-context delivery block`);
    }
    if (!/\bwiden\b/i.test(block)) {
      errors.push(`${label}: missing widen statement in role-context delivery block`);
    }
  }

  const section = extractReadmeSection(readmeText);
  if (section === null) {
    errors.push('README.md: missing ### Role context package section');
  } else {
    if (!/node\s+[^\n]*role-context\.js/.test(section)) {
      errors.push('README.md: missing node role-context.js command example');
    }
    for (const flag of README_FLAGS) {
      if (!section.includes(flag)) {
        errors.push(`README.md: missing role-context flag: ${flag}`);
      }
    }
    if (!section.includes('sdd_role_context')) {
      errors.push('README.md: missing sdd_role_context tool');
    }
    if (!section.includes(PORTABILITY_STATEMENT)) {
      errors.push('README.md: missing portability statement');
    }
  }

  return { ok: errors.length === 0, errors };
}

function removeFromMarkedBlock(text, token) {
  const startMarker = '<!-- sdd:role-context-delivery -->';
  const endMarker = '<!-- /sdd:role-context-delivery -->';
  const start = text.indexOf(startMarker);
  if (start === -1) return text;
  const contentStart = start + startMarker.length;
  const end = text.indexOf(endMarker, contentStart);
  if (end === -1) return text;
  const inner = text.slice(contentStart, end).replaceAll(token, '');
  return `${text.slice(0, contentStart)}${inner}${text.slice(end)}`;
}

function removeWordFromMarkedBlock(text, word) {
  const startMarker = '<!-- sdd:role-context-delivery -->';
  const endMarker = '<!-- /sdd:role-context-delivery -->';
  const start = text.indexOf(startMarker);
  if (start === -1) return text;
  const contentStart = start + startMarker.length;
  const end = text.indexOf(endMarker, contentStart);
  if (end === -1) return text;
  const inner = text.slice(contentStart, end).replace(new RegExp(`\\b${word}\\b`, 'gi'), '');
  return `${text.slice(0, contentStart)}${inner}${text.slice(end)}`;
}

function removeFromReadmeSection(text, token) {
  const heading = '### Role context package';
  const start = text.indexOf(heading);
  if (start === -1) return text;
  const contentStart = start + heading.length;
  const rest = text.slice(contentStart);
  const nextHeading = rest.search(/\n#{2,3}\s/);
  const end = nextHeading === -1 ? text.length : contentStart + nextHeading;
  const section = text.slice(start, end).replaceAll(token, '');
  return `${text.slice(0, start)}${section}${text.slice(end)}`;
}

test('TEST-042: documentation markers and README role-context section are machine-checked', () => {
  const agentsText = read('.agents/AGENTS.md');
  const skillText = read('.agents/skills/spec-driven-development/SKILL.md');
  const readmeText = read('README.md');

  const positive = checkAgentDocs({ agentsText, skillText, readmeText });
  assert.equal(positive.ok, true, positive.errors.join('\n'));

  assert.ok(extractMarkedBlock(agentsText, 'sdd:role-context-delivery'));
  assert.ok(extractMarkedBlock(skillText, 'sdd:role-context-delivery'));
  assert.equal(extractMarkedBlock(agentsText, 'missing-block'), null);
  assert.ok(extractReadmeSection(readmeText));
  assert.equal(extractReadmeSection('# Title\n\n## Next'), null);

  for (const token of AGENT_TOKENS) {
    const mutatedAgents = removeFromMarkedBlock(agentsText, token);
    const agentsResult = checkAgentDocs({ agentsText: mutatedAgents, skillText, readmeText });
    assert.equal(agentsResult.ok, false, `removing ${token} from AGENTS.md must fail`);
    assert.ok(
      agentsResult.errors.some((error) => error.includes(token)),
      `AGENTS.md error must name ${token}`,
    );

    const mutatedSkill = removeFromMarkedBlock(skillText, token);
    const skillResult = checkAgentDocs({ agentsText, skillText: mutatedSkill, readmeText });
    assert.equal(skillResult.ok, false, `removing ${token} from SKILL.md must fail`);
    assert.ok(
      skillResult.errors.some((error) => error.includes(token)),
      `SKILL.md error must name ${token}`,
    );
  }

  for (const word of ['stop', 'widen']) {
    const mutatedAgents = removeWordFromMarkedBlock(agentsText, word);
    const agentsResult = checkAgentDocs({ agentsText: mutatedAgents, skillText, readmeText });
    assert.equal(agentsResult.ok, false, `removing ${word} from AGENTS.md must fail`);
    assert.ok(agentsResult.errors.some((error) => error.includes(word)));

    const mutatedSkill = removeWordFromMarkedBlock(skillText, word);
    const skillResult = checkAgentDocs({ agentsText, skillText: mutatedSkill, readmeText });
    assert.equal(skillResult.ok, false, `removing ${word} from SKILL.md must fail`);
    assert.ok(skillResult.errors.some((error) => error.includes(word)));
  }

  const readmeNegatives = [
    ['role-context.js', 'role-context.js'],
    ...README_FLAGS.map((flag) => [flag, flag]),
    ['sdd_role_context', 'sdd_role_context'],
    [PORTABILITY_STATEMENT, 'portability statement'],
  ];
  for (const [token, expectedErrorPart] of readmeNegatives) {
    const mutatedReadme = removeFromReadmeSection(readmeText, token);
    const result = checkAgentDocs({ agentsText, skillText, readmeText: mutatedReadme });
    assert.equal(result.ok, false, `removing ${token} from README.md must fail`);
    assert.ok(
      result.errors.some((error) => error.includes(expectedErrorPart)),
      `README error must name ${expectedErrorPart}`,
    );
  }

  const agentsWithoutClose = agentsText.replace('<!-- /sdd:role-context-delivery -->', '');
  assert.equal(
    checkAgentDocs({ agentsText: agentsWithoutClose, skillText, readmeText }).ok,
    false,
  );
  const skillWithoutOpen = skillText.replace('<!-- sdd:role-context-delivery -->', '');
  assert.equal(
    checkAgentDocs({ agentsText, skillText: skillWithoutOpen, readmeText }).ok,
    false,
  );
  const readmeWithoutHeading = readmeText.replace('### Role context package', '### Other heading');
  assert.equal(
    checkAgentDocs({ agentsText, skillText, readmeText: readmeWithoutHeading }).ok,
    false,
  );
});

function extractLevelTwoSection(text, headingPattern) {
  const match = headingPattern.exec(text);
  if (!match) return null;
  const start = match.index;
  const after = text.slice(start);
  const nextHeading = after.slice(1).search(/^## /m);
  return nextHeading === -1 ? after : after.slice(0, nextHeading + 1);
}

test('TEST-043: registry, current state, changelog, history and traceability are synchronized', () => {
  const workflowIndex = parse(read(`${TASK_DIRECTORY}/00-task.yaml`));
  const baseline = workflowIndex.framework_baseline;
  assert.equal(typeof baseline, 'string');
  assert.ok(baseline.length > 0, 'framework_baseline is required');
  let verifiedBaseline = '';
  try {
    verifiedBaseline = execFileSync('git', ['rev-parse', '--verify', baseline], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  } catch {
    assert.fail(`framework_baseline does not resolve to a git commit: ${baseline}`);
  }
  assert.ok(verifiedBaseline.length > 0);

  const gitLines = (args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' })
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
  const changedPaths = new Set(
    [
      ...gitLines(['diff', '--name-only', baseline, 'HEAD']),
      ...gitLines(['diff', '--name-only']),
      ...gitLines(['ls-files', '--others', '--exclude-standard']),
    ].filter((file) => !file.startsWith('.git/') && !file.split('/').includes('node_modules')),
  );
  const taskChangelog = read(`${TASK_DIRECTORY}/03-changelog.md`);
  const listedFiles = new Set(
    [...taskChangelog.matchAll(/^\|\s*`([^`]+)`\s*\|/gm)].map((match) => match[1]),
  );
  const missingChanged = [...changedPaths].filter((file) => !listedFiles.has(file)).sort();
  assert.deepEqual(
    missingChanged,
    [],
    `03-changelog.md is missing changed files: ${missingChanged.join(', ')}`,
  );
  for (const file of listedFiles) {
    assert.ok(fs.existsSync(path.join(root, file)), `03-changelog.md lists missing file: ${file}`);
  }

  const registry = parse(read('docs/specification-registry.yaml'));
  const registryTests = new Set();
  for (let number = 33; number <= 38; number += 1) {
    const id = `REQ-0${number}`;
    const entry = registry.requirements.find((requirement) => requirement.id === id);
    assert.ok(entry, `missing registry requirement: ${id}`);
    assert.ok(Array.isArray(entry.tasks) && entry.tasks.includes('TASK-005'), `${id} must include TASK-005`);
    assert.ok(Array.isArray(entry.tests) && entry.tests.length > 0, `${id} has no tests`);
    for (const testId of entry.tests) {
      assert.ok(TEST_IDS.includes(testId), `${id} references non-TASK-005 test: ${testId}`);
      registryTests.add(testId);
    }
    assert.ok(Array.isArray(entry.evidence) && entry.evidence.length > 0, `${id} has no evidence`);
    for (const evidencePath of entry.evidence) {
      assert.ok(
        fs.existsSync(path.join(root, evidencePath)),
        `${id} evidence path does not exist: ${evidencePath}`,
      );
    }
  }
  assert.deepEqual([...registryTests].sort(), [...TEST_IDS].sort());

  const currentState = read('docs/CURRENT-STATE.md');
  const roleContextSection = extractLevelTwoSection(currentState, /^## Role context delivery\s*$/m);
  assert.ok(roleContextSection, 'CURRENT-STATE.md missing ## Role context delivery section');
  assert.ok(roleContextSection.includes('role-context.js'));
  assert.ok(roleContextSection.includes('sdd_role_context'));
  const followUpsIndex = roleContextSection.indexOf('Follow-ups:');
  assert.notEqual(followUpsIndex, -1, 'CURRENT-STATE.md missing Follow-ups:');
  const followUpsLines = roleContextSection
    .slice(followUpsIndex + 'Follow-ups:'.length)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  assert.ok(
    followUpsLines.some((line) => /^[-*]\s+\S/.test(line) || /^\d+\.\s+\S/.test(line)),
    'CURRENT-STATE.md Follow-ups: must contain at least one item',
  );

  const history = read('docs/project-history/CHANGELOG.md');
  const historyEntry = extractLevelTwoSection(history, /^## TASK-005\b/m);
  assert.ok(historyEntry, 'docs/project-history/CHANGELOG.md missing TASK-005 entry');
  const historyField = (name) => {
    const match = historyEntry.match(new RegExp(`(?:\\*\\*)?${name}:(?:\\*\\*)?\\s*(.+)`));
    return match ? match[1].trim() : '';
  };
  const historyRequirements = historyField('Requirements');
  const historyTests = historyField('Tests');
  const historyVerification = historyField('Verification');
  assert.ok(historyRequirements.includes('REQ-033') && historyRequirements.includes('REQ-038'));
  assert.ok(historyTests.includes('TEST-037') && historyTests.includes('TEST-043'));
  assert.ok(historyVerification.includes('npm test'));

  const contract = read(`${TASK_DIRECTORY}/02-contract.md`);
  const contractTests = new Map();
  for (const line of contract.split('\n')) {
    const match = line.match(/^\|\s*`(TEST-0\d\d)`\s*\|/);
    if (!match || !TEST_IDS.includes(match[1])) continue;
    const criteria = [...line.matchAll(/`?(AC-0\d\d)`?/g)].map((entry) => entry[1]);
    if (criteria.length === 0) continue;
    const existing = contractTests.get(match[1]) || new Set();
    for (const criterion of criteria) existing.add(criterion);
    contractTests.set(match[1], existing);
  }
  for (const testId of TEST_IDS) {
    assert.ok(contractTests.has(testId), `contract testing table missing ${testId}`);
    assert.ok(contractTests.get(testId).size > 0, `${testId} maps to no acceptance criterion`);
  }
  const coveredCriteria = new Set([...contractTests.values()].flatMap((set) => [...set]));
  for (const criterion of CRITERIA_IDS) {
    assert.ok(coveredCriteria.has(criterion), `acceptance criterion not mapped to a TEST: ${criterion}`);
  }
  assert.deepEqual(
    [...registryTests].sort(),
    [...contractTests.keys()].sort(),
    'registry tests union must match contract test matrix',
  );

  const qaReportPath = path.join(root, TASK_DIRECTORY, '04-qa-report.md');
  if (fs.existsSync(qaReportPath)) {
    const qaReport = fs.readFileSync(qaReportPath, 'utf8');
    const matrixIndex = qaReport.search(/^## AC–TEST Matrix\s*$/m);
    assert.notEqual(matrixIndex, -1, 'QA report missing ## AC–TEST Matrix');
    const matrixSlice = qaReport.slice(matrixIndex);
    const nextHeading = matrixSlice.slice(1).search(/^## /m);
    const matrixSection = nextHeading === -1 ? matrixSlice : matrixSlice.slice(0, nextHeading + 1);
    assert.match(matrixSection, /\|\s*Criterion\s*\|\s*Tests\s*\|/);
    const qaCriteria = new Set();
    for (const line of matrixSection.split('\n')) {
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1, -1).map((cell) => cell.trim().replace(/^`|`$/g, ''));
      if (cells.length < 2) continue;
      if (!CRITERIA_IDS.includes(cells[0])) continue;
      const testMatches = [...cells[1].matchAll(/TEST-0\d\d/g)].map((match) => match[0]);
      assert.ok(
        testMatches.some((testId) => TEST_IDS.includes(testId)),
        `${cells[0]} must map to a TASK-005 test`,
      );
      qaCriteria.add(cells[0]);
    }
    for (const criterion of CRITERIA_IDS) {
      assert.ok(qaCriteria.has(criterion), `QA AC–TEST Matrix missing ${criterion}`);
    }
  }
});
