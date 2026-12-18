import test from 'node:test';
import assert from 'node:assert/strict';
import { selectContextArtifacts, validateContextPolicy } from '../src/context/context-selector.js';

const artifact = (id, kind, requirement) => ({
  id, kind, artifact_schema_version: 1, path_type: 'file',
  path: `${id}.yaml`, status: 'draft', version: 1, requirements: [requirement],
});

const index = {
  id: 'TASK-TEST', schema_version: 1, title: 'Test', level: 'medium',
  state: 'IMPLEMENTATION', owner: 'analyst', autonomy: 'supervised',
  requirements: ['REQ-001', 'REQ-002'],
  artifacts: [
    artifact('ART-REQ-1', 'requirements', 'REQ-001'),
    artifact('ART-IMPL', 'implementation', 'REQ-001'),
    artifact('ART-REQ-2', 'requirements', 'REQ-002'),
  ],
};
const policy = {
  schema_version: 1, policy_id: 'context-selection/v1',
  rules: [{ role: 'architect', stage: 'ARCHITECTURE', allow_kinds: ['requirements', 'implementation'], deny_kinds: ['implementation'] }],
};

test('TEST-019 policy deny wins and selectors only narrow', () => {
  const all = selectContextArtifacts({ index, role: 'architect', stage: 'ARCHITECTURE', policy });
  assert.deepEqual(all.map((item) => item.id), ['ART-REQ-1', 'ART-REQ-2']);
  const narrow = selectContextArtifacts({ index, role: 'architect', stage: 'ARCHITECTURE', policy, selectors: { ids: ['REQ-001'] } });
  assert.deepEqual(narrow.map((item) => item.id), ['ART-REQ-1']);
});

test('TEST-022 missing rule and unknown selector fail', () => {
  assert.throws(() => selectContextArtifacts({ index, role: 'qa', stage: 'QA', policy }), (error) => error.code === 'unknown_role_stage');
  assert.throws(() => selectContextArtifacts({ index, role: 'architect', stage: 'ARCHITECTURE', policy, selectors: { ids: ['REQ-MISSING'] } }), (error) => error.code === 'unknown_id');
});

test('TEST-022 policy rejects unknown kinds and duplicate role/stage', () => {
  const bad = structuredClone(policy);
  bad.rules.push({ ...bad.rules[0], allow_kinds: ['mystery'] });
  assert.equal(validateContextPolicy(bad).valid, false);
});
