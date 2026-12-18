import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { stringify } from 'yaml';
import { buildContextManifest, canonicalBytes, verifyContextManifest, writeContextManifest } from '../src/context/context-manifest.js';

const policy = {
  schema_version: 1, policy_id: 'context-selection/v1',
  rules: [{ role: 'architect', stage: 'ARCHITECTURE', allow_kinds: ['requirements'], deny_kinds: [] }],
};

function setup() {
  const taskDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-manifest-'));
  const index = {
    id: 'TASK-TEST', schema_version: 1, title: 'Test', level: 'medium',
    state: 'ARCHITECTURE', owner: 'analyst', autonomy: 'supervised', requirements: ['REQ-001'],
    artifacts: [
      { id: 'ART-001', kind: 'requirements', artifact_schema_version: 1, path_type: 'file', path: 'spec.yaml', status: 'draft', version: 1, requirements: ['REQ-001'] },
      { id: 'ART-002', kind: 'implementation', artifact_schema_version: 1, path_type: 'file', path: 'code.yaml', status: 'draft', version: 1 },
    ],
  };
  fs.writeFileSync(path.join(taskDirectory, '00-task.yaml'), stringify(index));
  fs.writeFileSync(path.join(taskDirectory, 'spec.yaml'), 'requirement: one\n');
  fs.writeFileSync(path.join(taskDirectory, 'code.yaml'), 'private: code\n');
  return { index, taskDirectory };
}

test('TEST-020 and TEST-024 manifest bytes are reproducible and exclude unrelated paths', () => {
  const { index, taskDirectory } = setup();
  const input = { index, role: 'architect', stage: 'ARCHITECTURE', selectors: { ids: ['REQ-001'] }, policy, taskDirectory };
  const first = buildContextManifest(input);
  const second = buildContextManifest(input);
  assert.equal(canonicalBytes(first), canonicalBytes(second));
  assert.deepEqual(first.include.paths, ['spec.yaml']);
  assert.deepEqual(first.excluded_artifact_ids, ['ART-002']);
  assert.equal(canonicalBytes(first).includes('code.yaml'), false);
  const output = path.join(taskDirectory, 'context.json');
  writeContextManifest(output, first);
  assert.equal(fs.readFileSync(output, 'utf8'), canonicalBytes(first));
  assert.deepEqual(verifyContextManifest(first, { taskDirectory, policy }), { status: 'current', errors: [] });
});

test('TEST-021 changed input marks context stale', () => {
  const { index, taskDirectory } = setup();
  const manifest = buildContextManifest({ index, role: 'architect', stage: 'ARCHITECTURE', policy, taskDirectory });
  fs.writeFileSync(path.join(taskDirectory, 'spec.yaml'), 'requirement: changed\n');
  assert.equal(verifyContextManifest(manifest, { taskDirectory, policy }).status, 'stale');
});

test('TEST-021 missing selected file blocks context package', () => {
  const { index, taskDirectory } = setup();
  fs.unlinkSync(path.join(taskDirectory, 'spec.yaml'));
  assert.throws(() => buildContextManifest({ index, role: 'architect', stage: 'ARCHITECTURE', policy, taskDirectory }), (error) => error.code === 'missing_artifact_path');
});

test('TEST-023 malformed manifest is not written', () => {
  const { taskDirectory } = setup();
  assert.throws(() => writeContextManifest(path.join(taskDirectory, 'invalid.json'), {}), (error) => error.code === 'invalid_manifest');
});

test('TEST-023 manifest with path traversal is not written', () => {
  const { index, taskDirectory } = setup();
  const manifest = buildContextManifest({ index, role: 'architect', stage: 'ARCHITECTURE', policy, taskDirectory });
  manifest.include.paths[0] = '../private.txt';
  manifest.artifact_hashes[0].path = '../private.txt';
  assert.throws(() => writeContextManifest(path.join(taskDirectory, 'invalid.json'), manifest), (error) => error.code === 'invalid_manifest');
});
