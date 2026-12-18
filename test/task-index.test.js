import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { assertValidTaskIndex, validateTaskIndex } from '../src/context/task-index.js';

const validIndex = () => ({
  id: 'TASK-002',
  schema_version: 1,
  title: 'Task Index and Context Manifests',
  level: 'medium',
  state: 'IMPLEMENTATION',
  owner: 'product-owner',
  autonomy: 'supervised',
  requirements: ['REQ-017'],
  artifacts: [
    {
      id: 'ART-001',
      kind: 'requirements',
      artifact_schema_version: 1,
      path_type: 'file',
      path: '01-spec.md',
      status: 'approved',
      version: 1,
      requirements: ['REQ-017'],
    },
    {
      id: 'ART-INDEX',
      kind: 'requirements',
      artifact_schema_version: 1,
      path_type: 'index',
      path: 'requirements/index.yaml',
      members: ['ART-001'],
      status: 'draft',
      version: 1,
    },
  ],
  traceability: {
    requirements: [{ id: 'REQ-017', artifacts: ['ART-001'] }],
  },
});

test('TEST-017 accepts a valid task index', () => {
  assert.deepEqual(validateTaskIndex(validIndex()), { valid: true, errors: [] });
});

test('TEST-017 rejects missing required metadata and unsupported schema', () => {
  const index = validIndex();
  delete index.owner;
  index.schema_version = 2;

  const result = validateTaskIndex(index);
  assert.equal(result.valid, false);
  assert.deepEqual(
    result.errors.map((error) => error.code),
    ['required_string', 'unsupported_schema_version'],
  );
});

test('TEST-023 rejects duplicate IDs, unknown members and path traversal', () => {
  const index = validIndex();
  index.artifacts[1].id = 'ART-001';
  index.artifacts[1].members = ['ART-MISSING'];
  index.artifacts[0].path = '../outside.yaml';

  const result = validateTaskIndex(index);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.code === 'duplicate_artifact_id'));
  assert.ok(result.errors.some((error) => error.code === 'path_traversal'));
  assert.ok(result.errors.some((error) => error.code === 'unknown_artifact'));
});

test('TEST-017 checks artifact paths only when requested', () => {
  const index = validIndex();
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-task-index-'));
  fs.writeFileSync(path.join(directory, '01-spec.md'), 'spec');

  const result = validateTaskIndex(index, { baseDirectory: directory, checkPaths: true });
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((error) => error.code === 'missing_artifact_path'));
});

test('TEST-017 exposes structured validation errors', () => {
  assert.throws(
    () => assertValidTaskIndex({}),
    (error) => error.name === 'TaskIndexValidationError' && error.errors.length > 0,
  );
});
