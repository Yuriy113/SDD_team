import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stringify } from 'yaml';

import { loadTaskIndex, resolveArtifacts, resolveTraceability } from '../src/context/artifact-resolver.js';

const fixture = () => ({
  id: 'TASK-TEST', schema_version: 1, title: 'Test', level: 'medium',
  state: 'IMPLEMENTATION', owner: 'analyst', autonomy: 'supervised',
  requirements: ['REQ-001', 'REQ-002'],
  artifacts: [
    { id: 'ART-REQ-1', kind: 'requirements', artifact_schema_version: 1, path_type: 'file', path: 'requirements/one.yaml', status: 'draft', version: 1, requirements: ['REQ-001'] },
    { id: 'ART-REQ-2', kind: 'requirements', artifact_schema_version: 1, path_type: 'file', path: 'requirements/two.yaml', status: 'draft', version: 1, requirements: ['REQ-002'] },
    { id: 'ART-GROUP', kind: 'requirements', artifact_schema_version: 1, path_type: 'index', path: 'requirements/index.yaml', members: ['ART-REQ-1'], status: 'draft', version: 1 },
  ],
  traceability: {
    requirements: [
      { id: 'REQ-001', acceptance_criteria: ['AC-001'], artifacts: ['ART-REQ-1'] },
      { id: 'REQ-002', acceptance_criteria: ['AC-002'], artifacts: ['ART-REQ-2'] },
    ],
  },
});

test('TEST-018 reads YAML index and resolves requirement to one relevant file', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-resolver-'));
  fs.writeFileSync(path.join(directory, '00-task.yaml'), stringify(fixture()));
  const index = loadTaskIndex(directory);
  assert.deepEqual(resolveArtifacts(index, { ids: ['REQ-001'] }).map((item) => item.id), ['ART-REQ-1']);
  assert.deepEqual(resolveTraceability(index, 'AC-001').linkedIds, ['AC-001', 'REQ-001']);
});

test('TEST-018 direct artifact selection expands only declared index members', () => {
  const index = fixture();
  assert.deepEqual(resolveArtifacts(index, ['ART-GROUP']).map((item) => item.id), ['ART-GROUP', 'ART-REQ-1']);
  assert.deepEqual(resolveArtifacts(index, ['ART-REQ-1']).map((item) => item.id), ['ART-REQ-1']);
  assert.deepEqual(resolveTraceability(index, 'ART-REQ-1').linkedIds, ['AC-001', 'REQ-001']);
});

test('TEST-018 shared artifacts do not connect unrelated requirements', () => {
  const index = fixture();
  index.artifacts.push({ id: 'ART-SHARED', kind: 'architecture', artifact_schema_version: 1, path_type: 'file', path: 'shared.yaml', status: 'draft', version: 1, requirements: ['REQ-001', 'REQ-002'] });
  assert.deepEqual(resolveArtifacts(index, ['REQ-001']).map((item) => item.id), ['ART-REQ-1', 'ART-SHARED']);
});

test('TEST-022 unknown IDs fail with diagnostics', () => {
  assert.throws(() => resolveArtifacts(fixture(), ['REQ-MISSING']), (error) =>
    error.code === 'unknown_id' && error.ids[0] === 'REQ-MISSING');
});

test('TEST-021 missing selected paths block only dependent resolution', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-resolver-'));
  const index = fixture();
  fs.mkdirSync(path.join(directory, 'requirements'));
  fs.writeFileSync(path.join(directory, 'requirements/one.yaml'), 'one');
  assert.deepEqual(resolveArtifacts(index, ['REQ-001'], { baseDirectory: directory, checkPaths: true }).map((item) => item.id), ['ART-REQ-1']);
  assert.throws(() => resolveArtifacts(index, ['REQ-002'], { baseDirectory: directory, checkPaths: true }), (error) =>
    error.code === 'missing_artifact_path' && error.ids[0] === 'ART-REQ-2');
});

test('TEST-023 malformed YAML and missing index fail clearly', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-resolver-'));
  assert.throws(() => loadTaskIndex(directory), (error) => error.code === 'missing_task_index');
  fs.writeFileSync(path.join(directory, '00-task.yaml'), 'id: one\nid: two\n');
  assert.throws(() => loadTaskIndex(directory), (error) => error.code === 'invalid_task_yaml');
});

test('TEST-023 dangling traceability IDs are rejected before resolution', () => {
  const index = fixture();
  index.traceability.requirements[0].decisions = ['DEC-MISSING'];
  assert.throws(() => resolveArtifacts(index, ['DEC-MISSING']), (error) =>
    error.name === 'TaskIndexValidationError' && error.errors.some((item) => item.code === 'unknown_traceability_id'));
});

test('TEST-023 external symlink is rejected by path checks', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-resolver-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-outside-'));
  fs.writeFileSync(path.join(outside, 'secret.yaml'), 'secret');
  fs.symlinkSync(path.join(outside, 'secret.yaml'), path.join(directory, 'linked.yaml'));
  const index = fixture();
  index.artifacts[0].path = 'linked.yaml';
  assert.throws(() => resolveArtifacts(index, ['REQ-001'], { baseDirectory: directory, checkPaths: true }), (error) => error.code === 'missing_artifact_path');
});
