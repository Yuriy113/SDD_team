import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
const CYRILLIC = /[\u0400-\u04FF]/;

function extractBlock(text, name) {
  const startMarker = `<!-- sdd:${name} -->`;
  const endMarker = `<!-- /sdd:${name} -->`;
  const start = text.indexOf(startMarker);
  const end = text.indexOf(endMarker, start + startMarker.length);
  if (start === -1 || end === -1) return null;
  return text.slice(start + startMarker.length, end);
}

function collectServiceFiles(directory, files) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collectServiceFiles(fullPath, files);
    else if (entry.isFile()) files.push(fullPath);
  }
}

test('TEST-036: context-efficiency protocol, language policy and English living service artifacts', () => {
  const agents = read('.agents/AGENTS.md');
  const efficiencyBlock = extractBlock(agents, 'context-efficiency');
  assert.ok(efficiencyBlock, 'missing sdd:context-efficiency block');
  for (const token of [
    'start-from-current-state',
    'read-targeted',
    'explore-subagent',
    'no-full-history',
    'targeted-webfetch',
    'no-skill-reload',
    'role-package-only',
  ]) {
    assert.ok(efficiencyBlock.includes(token), `missing context-efficiency token: ${token}`);
  }

  const languageBlock = extractBlock(agents, 'language-policy');
  assert.ok(languageBlock, 'missing sdd:language-policy block');
  for (const token of [
    'service-artifacts-english',
    'human-artifacts-russian-on-request',
    'translate-living-service-docs',
  ]) {
    assert.ok(languageBlock.includes(token), `missing language-policy token: ${token}`);
  }

  const currentState = read('docs/CURRENT-STATE.md');
  assert.match(currentState, /Context-efficiency protocol for new sessions/i);
  assert.match(currentState, /restart OpenCode/i);
  assert.match(currentState, /Service and agent-facing artifacts are written in English/i);

  const skill = read('.agents/skills/spec-driven-development/SKILL.md');
  assert.match(skill, /Keep the working context minimal even before manifest usage/i);
  assert.match(skill, /Write service artifacts in English/i);

  const readme = read('README.md');
  assert.match(readme, /Context efficiency and language policy/i);
  assert.match(readme, /Service artifacts are written in English/i);

  const registry = parse(read('docs/specification-registry.yaml'));
  for (const id of ['REQ-030', 'REQ-031', 'REQ-032']) {
    const requirement = registry.requirements.find((entry) => entry.id === id);
    assert.ok(requirement, `missing registry requirement: ${id}`);
    assert.deepEqual(requirement.tasks, ['TASK-004']);
    assert.ok(requirement.tests.length > 0, `${id} has no test link`);
    assert.ok(requirement.evidence.length > 0, `${id} has no evidence link`);
  }

  const workflowTest = read('test/workflow-docs.test.js');
  assert.ok(workflowTest.includes("['diff', '--name-only', 'c767cfb', 'e374cc7']"));
  assert.ok(!workflowTest.includes('--others'));

  const serviceRoots = [
    '.agents',
    '.opencode',
    'src',
    'test',
    'examples',
    'docs/tasks/TASK-004-context-efficiency-language-policy',
  ];
  const files = [
    path.join(root, 'README.md'),
    path.join(root, 'package.json'),
    path.join(root, 'index.js'),
    path.join(root, 'docs/CURRENT-STATE.md'),
    path.join(root, 'docs/README.md'),
    path.join(root, 'docs/specification-registry.yaml'),
    path.join(root, 'docs/project-history/CHANGELOG.md'),
  ];
  for (const relative of serviceRoots) collectServiceFiles(path.join(root, relative), files);
  const violations = [];
  for (const file of [...new Set(files)].sort()) {
    const text = fs.readFileSync(file, 'utf8');
    if (CYRILLIC.test(text)) {
      violations.push(path.relative(root, file));
    }
  }
  assert.deepEqual(violations, [], `Cyrillic characters found in service files: ${violations.join(', ')}`);
});
