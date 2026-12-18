import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { parse } from 'yaml';

import { loadTaskIndex, resolveArtifacts } from '../src/context/artifact-resolver.js';
import { buildContextManifest, canonicalBytes, verifyContextManifest } from '../src/context/context-manifest.js';
import { validateTaskIndex } from '../src/context/task-index.js';
import {
  FIXTURE_DIR,
  DEFAULT_SELECTORS,
  readPolicy,
  rulePathFor,
  buildPinnedManifest,
  checkRolePackage,
  checkFixtureLifecycle,
  fixtureContainsAbsolutePath,
  isContainedFixtureFile,
} from './helpers/workflow-fixture.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const copyFixture = () => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'task003-fixture-'));
  const target = path.join(tempDirectory, 'fixture');
  fs.cpSync(FIXTURE_DIR, target, { recursive: true });
  return { tempDirectory, target };
};

const loadPinned = (rule) => JSON.parse(
  fs.readFileSync(path.join(FIXTURE_DIR, `manifests/${rule.role}-${rule.stage}.json`), 'utf8'),
);

const listFiles = (directory) => {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(entryPath));
    else files.push(entryPath);
  }
  return files.sort();
};

test('TEST-028: library diagnostic codes and statuses for blocked packages', () => {
  const index = loadTaskIndex(FIXTURE_DIR);
  const policy = readPolicy();
  const base = {
    index,
    selectors: DEFAULT_SELECTORS,
    policy,
    taskDirectory: FIXTURE_DIR,
  };

  assert.throws(
    () => buildContextManifest({ ...base, role: 'nobody', stage: 'QA', rulePaths: [] }),
    (error) => error.code === 'unknown_role_stage',
  );
  assert.throws(
    () => buildContextManifest({ ...base, role: 'qa', stage: 'QA', selectors: { ids: 'REQ-FX-001' }, rulePaths: [] }),
    (error) => error.code === 'invalid_selectors',
  );
  assert.throws(
    () => buildContextManifest({ ...base, role: 'qa', stage: 'QA', selectors: { ids: ['UNKNOWN-FX'] }, rulePaths: [] }),
    (error) => error.code === 'unknown_id',
  );

  const architectRule = policy.rules.find((rule) => rule.role === 'architect');
  const pinnedArchitect = loadPinned(architectRule);

  const invalid = verifyContextManifest({ ...pinnedArchitect, schema_version: 99 }, {
    taskDirectory: FIXTURE_DIR,
    policy,
    rulePaths: [rulePathFor('architect')],
  });
  assert.equal(invalid.status, 'invalid');

  const missingCopy = copyFixture();
  try {
    fs.rmSync(path.join(missingCopy.target, 'architecture/DEC-001.md'));
    assert.throws(
      () => buildContextManifest({
        index: loadTaskIndex(missingCopy.target),
        role: 'architect',
        stage: 'ARCHITECTURE',
        selectors: DEFAULT_SELECTORS,
        policy,
        taskDirectory: missingCopy.target,
        rulePaths: [rulePathFor('architect')],
      }),
      (error) => error.code === 'missing_artifact_path',
    );
    const blocked = verifyContextManifest(pinnedArchitect, {
      taskDirectory: missingCopy.target,
      policy,
      rulePaths: [rulePathFor('architect')],
    });
    assert.equal(blocked.status, 'blocked');
    assert.ok(blocked.errors.length > 0);
  } finally {
    fs.rmSync(missingCopy.tempDirectory, { recursive: true, force: true });
  }

  const staleCopy = copyFixture();
  try {
    fs.appendFileSync(path.join(staleCopy.target, 'requirements/constraints.md'), '\nChanged byte.\n');
    const stale = verifyContextManifest(pinnedArchitect, {
      taskDirectory: staleCopy.target,
      policy,
      rulePaths: [rulePathFor('architect')],
    });
    assert.equal(stale.status, 'stale');
  } finally {
    fs.rmSync(staleCopy.tempDirectory, { recursive: true, force: true });
  }
});

test('TEST-030: fixture is structurally valid, deterministic and independent of environment', () => {
  assert.ok(!FIXTURE_DIR.includes(path.join('docs', 'tasks')));
  const registry = fs.readFileSync(path.join(root, 'docs/specification-registry.yaml'), 'utf8');
  assert.ok(!registry.includes('TASK-FX-001'));
  assert.ok(!registry.includes('examples/simplified-workflow'));

  const index = loadTaskIndex(FIXTURE_DIR);
  const validation = validateTaskIndex(index, { baseDirectory: FIXTURE_DIR, checkPaths: true });
  assert.equal(validation.valid, true, JSON.stringify(validation.errors));
  for (const id of ['REQ-FX-001', 'AC-FX-001', 'CONTRACT-FX-001', 'TEST-FX-001']) {
    const resolved = resolveArtifacts(index, { ids: [id] });
    assert.ok(resolved.length > 0, `traceability did not resolve ${id}`);
  }

  const lifecycle = checkFixtureLifecycle();
  assert.equal(lifecycle.ok, true, JSON.stringify(lifecycle.violations));

  const policy = readPolicy();
  for (const rule of policy.rules) {
    const pinned = loadPinned(rule);
    const check = verifyContextManifest(pinned, {
      taskDirectory: FIXTURE_DIR,
      policy,
      rulePaths: [rulePathFor(rule.role)],
    });
    assert.equal(check.status, 'current', `${rule.role}/${rule.stage}: ${check.errors.join('; ')}`);
    const built = buildPinnedManifest({ role: rule.role, stage: rule.stage, policy });
    const rebuilt = buildPinnedManifest({ role: rule.role, stage: rule.stage, policy });
    assert.equal(canonicalBytes(built), canonicalBytes(pinned));
    assert.equal(canonicalBytes(rebuilt), canonicalBytes(built));
  }

  const fixtureFiles = listFiles(FIXTURE_DIR);
  for (const filePath of fixtureFiles) {
    const bytes = fs.readFileSync(filePath);
    const text = bytes.toString('utf8');
    assert.equal(Buffer.from(text, 'utf8').equals(bytes), true, `invalid UTF-8: ${filePath}`);
    assert.ok(!text.includes('\r'), `CRLF line ending in ${filePath}`);
  }

  for (const relativePath of [
    '00-task.yaml',
    'context-policy.yaml',
    'reviews/REVIEW-INPUT-MANIFEST.yaml',
    ...fs.readdirSync(path.join(FIXTURE_DIR, 'approvals')).map((file) => `approvals/${file}`),
    ...fs.readdirSync(path.join(FIXTURE_DIR, 'manifests')).map((file) => `manifests/${file}`),
  ]) {
    assert.equal(fixtureContainsAbsolutePath(path.join(FIXTURE_DIR, relativePath)), false, `absolute path in ${relativePath}`);
  }

  const approvedPaths = fs.readdirSync(path.join(FIXTURE_DIR, 'approvals')).map((file) => {
    const approval = parse(fs.readFileSync(path.join(FIXTURE_DIR, 'approvals', file), 'utf8'));
    assert.equal(approval.approved_at, '2026-01-01T00:00:00Z');
    return approval.locked_artifacts.map((entry) => entry.path);
  });
  for (const lockedPath of approvedPaths.flat()) {
    assert.equal(path.posix.normalize(lockedPath), lockedPath);
    assert.ok(!lockedPath.startsWith('/'));
  }

  const pathCopy = copyFixture();
  try {
    const indexPath = path.join(pathCopy.target, '00-task.yaml');
    const originalIndex = parse(fs.readFileSync(indexPath, 'utf8'));
    const missingIndex = structuredClone(originalIndex);
    missingIndex.artifacts.find((artifact) => artifact.id === 'ART-FX-DEC').path = 'missing/DEC-001.md';
    fs.writeFileSync(indexPath, JSON.stringify(missingIndex));
    const missingValidation = validateTaskIndex(loadTaskIndex(pathCopy.target), {
      baseDirectory: pathCopy.target,
      checkPaths: true,
    });
    assert.equal(missingValidation.valid, false);
    assert.ok(missingValidation.errors.some((error) => error.code === 'missing_artifact_path'));

    const escapingIndex = structuredClone(originalIndex);
    escapingIndex.artifacts.find((artifact) => artifact.id === 'ART-FX-DEC').path = '../outside.md';
    fs.writeFileSync(indexPath, JSON.stringify(escapingIndex));
    assert.throws(
      () => loadTaskIndex(pathCopy.target),
      (error) => Array.isArray(error.errors) && error.errors.some((entry) => entry.code === 'path_traversal'),
    );

    fs.writeFileSync(path.join(pathCopy.tempDirectory, 'outside.md'), 'outside');
    assert.equal(isContainedFixtureFile(pathCopy.target, '../outside.md'), false);
  } finally {
    fs.rmSync(pathCopy.tempDirectory, { recursive: true, force: true });
  }

  const architectRule = policy.rules.find((rule) => rule.role === 'architect');
  const parentCanonical = canonicalBytes(buildPinnedManifest({
    role: architectRule.role,
    stage: architectRule.stage,
    policy,
  }));
  assert.doesNotMatch(parentCanonical, /\d{4}-\d{2}-\d{2}T/);

  const helperUrl = pathToFileURL(path.join(root, 'test/helpers/workflow-fixture.js')).href;
  const manifestUrl = pathToFileURL(path.join(root, 'src/context/context-manifest.js')).href;
  const script = `
    class FixedDate extends Date {
      constructor(...args) { if (args.length === 0) super('1999-12-31T23:59:59Z'); else super(...args); }
      static now() { return 946684799000; }
    }
    globalThis.Date = FixedDate;
    const { buildPinnedManifest, FIXTURE_DIR } = await import(${JSON.stringify(helperUrl)});
    const { canonicalBytes } = await import(${JSON.stringify(manifestUrl)});
    const manifest = buildPinnedManifest({ taskDirectory: FIXTURE_DIR, role: ${JSON.stringify(architectRule.role)}, stage: ${JSON.stringify(architectRule.stage)} });
    process.stdout.write(canonicalBytes(manifest));
  `;
  const childCanonical = execFileSync(process.execPath, ['--input-type=module', '-e', script], {
    cwd: os.tmpdir(),
    env: { ...process.env, TZ: 'Pacific/Kiritimati', LC_ALL: 'C' },
    encoding: 'utf8',
  });
  assert.equal(childCanonical, parentCanonical);
});

test('TEST-031: role package checks catch positive and negative lifecycle mutations', () => {
  const index = loadTaskIndex(FIXTURE_DIR);
  const policy = readPolicy();

  for (const rule of policy.rules) {
    const manifest = loadPinned(rule);
    const result = checkRolePackage({
      manifest,
      index,
      role: rule.role,
      stage: rule.stage,
      policy,
    });
    assert.equal(result.ok, true, `${rule.role}/${rule.stage}: ${JSON.stringify(result.violations)}`);
  }

  const developerRule = policy.rules.find((rule) => rule.role === 'developer');
  const developerManifest = loadPinned(developerRule);

  const notAllowed = structuredClone(developerManifest);
  notAllowed.include.artifact_ids.push('ART-FX-CONSTRAINTS');
  notAllowed.excluded_artifact_ids = notAllowed.excluded_artifact_ids.filter((id) => id !== 'ART-FX-CONSTRAINTS');
  const onlyCode = (result, expectedCode) => {
    assert.equal(result.ok, false);
    assert.ok(result.violations.length > 0);
    assert.deepEqual([...new Set(result.violations.map((violation) => violation.code))], [expectedCode]);
  };

  const notAllowedResult = checkRolePackage({
    manifest: notAllowed,
    index,
    role: developerRule.role,
    stage: developerRule.stage,
    policy,
  });
  onlyCode(notAllowedResult, 'artifact_not_allowed');

  const denied = structuredClone(developerManifest);
  denied.include.artifact_ids.push('ART-FX-QA-REPORT');
  denied.excluded_artifact_ids = denied.excluded_artifact_ids.filter((id) => id !== 'ART-FX-QA-REPORT');
  const deniedResult = checkRolePackage({
    manifest: denied,
    index,
    role: developerRule.role,
    stage: developerRule.stage,
    policy,
  });
  onlyCode(deniedResult, 'denied_artifact_included');

  const architectRule = policy.rules.find((rule) => rule.role === 'architect');
  const architectManifest = loadPinned(architectRule);
  const missingExcluded = structuredClone(architectManifest);
  missingExcluded.excluded_artifact_ids = missingExcluded.excluded_artifact_ids.filter((id) => id !== 'ART-FX-QA-REPORT');
  const missingExcludedResult = checkRolePackage({
    manifest: missingExcluded,
    index,
    role: architectRule.role,
    stage: architectRule.stage,
    policy,
  });
  onlyCode(missingExcludedResult, 'missing_excluded_listing');

  const invalid = structuredClone(architectManifest);
  invalid.schema_version = 99;
  const invalidResult = checkRolePackage({
    manifest: invalid,
    index,
    role: architectRule.role,
    stage: architectRule.stage,
    policy,
  });
  onlyCode(invalidResult, 'invalid_manifest');

  const tamperedHash = structuredClone(architectManifest);
  tamperedHash.artifact_hashes[0].sha256 = '0'.repeat(64);
  const tamperedHashResult = checkRolePackage({
    manifest: tamperedHash,
    index,
    role: architectRule.role,
    stage: architectRule.stage,
    policy,
  });
  onlyCode(tamperedHashResult, 'invalid_manifest');

  const tamperedPath = structuredClone(architectManifest);
  tamperedPath.include.paths[0] = tamperedPath.include.paths[1];
  const tamperedPathResult = checkRolePackage({
    manifest: tamperedPath,
    index,
    role: architectRule.role,
    stage: architectRule.stage,
    policy,
  });
  onlyCode(tamperedPathResult, 'invalid_manifest');

  const missingGateCopy = copyFixture();
  try {
    fs.rmSync(path.join(missingGateCopy.target, 'qa/04-qa-report.md'));
    const missingGate = checkFixtureLifecycle({ taskDirectory: missingGateCopy.target });
    assert.equal(missingGate.ok, false);
    assert.ok(missingGate.violations.some((v) =>
      v.code === 'missing_required_artifact' && v.location === 'qa/04-qa-report.md'));
  } finally {
    fs.rmSync(missingGateCopy.tempDirectory, { recursive: true, force: true });
  }

  const originalAfter = checkFixtureLifecycle();
  assert.equal(originalAfter.ok, true, JSON.stringify(originalAfter.violations));
});
