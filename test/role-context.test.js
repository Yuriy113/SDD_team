import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { stringify } from 'yaml';

import {
  parseCliArguments,
  executeRoleContext,
  runRoleContextCli,
  createRoleContextExecutor,
  RoleContextArgumentError,
} from '../src/context/role-context.js';
import { ContextResolutionError } from '../src/context/artifact-resolver.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const scriptPath = path.join(root, 'src/context/role-context.js');

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function defaultIndex() {
  return {
    id: 'TASK-900',
    schema_version: 1,
    title: 'Role Context Test Task',
    level: 'small',
    state: 'IMPLEMENTATION',
    owner: 'test-owner',
    autonomy: 'supervised',
    requirements: ['REQ-901', 'REQ-902'],
    artifacts: [
      {
        id: 'ART-901-SPEC',
        kind: 'requirements',
        artifact_schema_version: 1,
        path_type: 'file',
        path: '01-spec.md',
        status: 'approved',
        version: '1',
        requirements: ['REQ-901'],
      },
      {
        id: 'ART-901-CONTRACT',
        kind: 'architecture',
        artifact_schema_version: 1,
        path_type: 'file',
        path: 'arch/02-contract.md',
        status: 'approved',
        version: '1',
        requirements: ['REQ-902'],
      },
      {
        id: 'ART-901-REVIEW',
        kind: 'review-resolution',
        artifact_schema_version: 1,
        path_type: 'file',
        path: 'reviews/RESOLUTION.md',
        status: 'approved',
        version: '1',
      },
    ],
    traceability: {
      requirements: [
        { id: 'REQ-901', acceptance_criteria: ['AC-901'], artifacts: ['ART-901-SPEC'] },
        { id: 'REQ-902', acceptance_criteria: ['AC-902'], artifacts: ['ART-901-CONTRACT'] },
      ],
      acceptance_criteria: [
        { id: 'AC-901', requirements: ['REQ-901'], artifacts: ['ART-901-SPEC'] },
        { id: 'AC-902', requirements: ['REQ-902'], artifacts: ['ART-901-CONTRACT'] },
      ],
    },
  };
}

function defaultPolicy() {
  return {
    schema_version: 1,
    policy_id: 'role-context-test/v1',
    rules: [
      {
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        allow_kinds: ['requirements', 'architecture'],
        deny_kinds: ['review-resolution'],
      },
      { role: 'architect', stage: 'ARCHITECTURE', allow_kinds: ['requirements'] },
    ],
  };
}

const DEFAULT_FILES = {
  '01-spec.md': '# Spec\nREQ-901\n',
  'arch/02-contract.md': '# Contract\nREQ-902\n',
  'reviews/RESOLUTION.md': '# Resolution\n',
  'rules/role.md': '# Rule\n',
  'rules/other.md': '# Other rule\n',
};

function createFixture({
  index = defaultIndex(),
  policy = defaultPolicy(),
  files = {},
  indexText,
  policyText,
  skipIndex = false,
  skipPolicy = false,
} = {}) {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'role-context-test-'));
  const taskDir = path.join(fixtureRoot, 'task');
  fs.mkdirSync(taskDir, { recursive: true });
  const allFiles = { ...DEFAULT_FILES, ...files };
  for (const [relative, content] of Object.entries(allFiles)) {
    if (content === null) continue;
    const target = path.join(taskDir, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  if (!skipIndex) {
    fs.writeFileSync(path.join(taskDir, '00-task.yaml'), indexText ?? stringify(index));
  }
  if (!skipPolicy) {
    fs.writeFileSync(path.join(fixtureRoot, 'policy.yaml'), policyText ?? stringify(policy));
  }
  return { root: fixtureRoot, taskDir, policyPath: path.join(fixtureRoot, 'policy.yaml') };
}

const baseArgs = (overrides = {}) => {
  const values = {
    '--task': 'task',
    '--role': 'backend-developer',
    '--stage': 'IMPLEMENTATION',
    '--policy': 'policy.yaml',
    ...overrides,
  };
  const args = [];
  for (const [flag, value] of Object.entries(values)) {
    if (value === null || value === undefined) continue;
    args.push(flag, value);
  }
  return args;
};

function spawnCli(args, { cwd = process.cwd(), env = {} } = {}) {
  const result = spawnSync(process.execPath, [scriptPath, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, ...env },
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function parseStdout(stdout) {
  assert.ok(stdout.endsWith('\n'), 'stdout must end with newline');
  assert.equal(stdout.slice(0, -1).includes('\n'), false, 'stdout must contain exactly one JSON line');
  return JSON.parse(stdout);
}

function assertFailure(result, { code, status = 'blocked', exitCode = 1, path: expectedPath, ids: expectedIds } = {}) {
  assert.equal(result.exitCode, exitCode);
  assert.equal(result.payload.status, status);
  assert.equal(result.payload.diagnostics.length, 1);
  const diagnostic = result.payload.diagnostics[0];
  assert.equal(diagnostic.code, code);
  assert.equal(typeof diagnostic.message, 'string');
  assert.ok(diagnostic.message.length > 0);
  assert.equal('manifest' in result.payload, false);
  assert.equal('artifacts' in result.payload, false);
  if (expectedPath !== undefined) assert.equal(diagnostic.path, expectedPath);
  if (expectedIds !== undefined) assert.deepEqual(diagnostic.ids, expectedIds);
  return diagnostic;
}

function assertCliFailure(spawned, options) {
  assert.equal(spawned.stderr, '');
  const payload = parseStdout(spawned.stdout);
  const exitCode = options?.exitCode ?? (options?.status === 'invalid' ? 2 : 1);
  return assertFailure({ exitCode: spawned.status, payload }, { ...options, exitCode });
}

test('TEST-037: successful delivery returns manifest and hash-verified contents', (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  const beforeFiles = fs.readdirSync(fixture.taskDir, { recursive: true }).sort();
  const args = baseArgs({
    '--ids': 'REQ-902,REQ-901',
    '--rules': 'rules/role.md',
  });
  const spawned = spawnCli(args, { cwd: fixture.root });
  assert.equal(spawned.stderr, '');
  assert.equal(spawned.status, 0);
  const payload = parseStdout(spawned.stdout);
  assert.equal(payload.status, 'current');
  assert.equal(payload.manifest.schema_version, 1);
  assert.equal(payload.manifest.task, 'TASK-900');
  assert.deepEqual(payload.manifest.include.artifact_ids, ['ART-901-CONTRACT', 'ART-901-SPEC']);
  assert.deepEqual(payload.manifest.include.paths, ['arch/02-contract.md', '01-spec.md']);
  assert.deepEqual(payload.manifest.excluded_context, ['full_conversation', 'unrelated_artifacts']);
  assert.deepEqual(payload.manifest.excluded_artifact_ids, ['ART-901-REVIEW']);
  assert.deepEqual(payload.manifest.artifact_hashes, [
    { path: 'arch/02-contract.md', sha256: sha256(fs.readFileSync(path.join(fixture.taskDir, 'arch/02-contract.md'))) },
    { path: '01-spec.md', sha256: sha256(fs.readFileSync(path.join(fixture.taskDir, '01-spec.md'))) },
  ]);
  assert.deepEqual(payload.manifest.snapshot.rules, [
    { path: 'rules/role.md', sha256: sha256(fs.readFileSync(path.join(fixture.taskDir, 'rules/role.md'))) },
  ]);
  assert.equal(payload.artifacts.length, 2);
  assert.deepEqual(payload.artifacts[0], {
    path: 'arch/02-contract.md',
    sha256: sha256(fs.readFileSync(path.join(fixture.taskDir, 'arch/02-contract.md'))),
    content: '# Contract\nREQ-902\n',
  });
  assert.deepEqual(payload.artifacts[1], {
    path: '01-spec.md',
    sha256: sha256(fs.readFileSync(path.join(fixture.taskDir, '01-spec.md'))),
    content: '# Spec\nREQ-901\n',
  });
  for (const artifact of payload.artifacts) {
    assert.equal(artifact.path.includes('\\'), false);
  }
  assert.deepEqual(fs.readdirSync(fixture.taskDir, { recursive: true }).sort(), beforeFiles);

  const apiResult = executeRoleContext(
    {
      task: 'task',
      role: 'backend-developer',
      stage: 'IMPLEMENTATION',
      policy: 'policy.yaml',
    },
    { cwd: fixture.root },
  );
  assert.equal(apiResult.exitCode, 0);
  assert.equal(apiResult.payload.status, 'current');
  assert.deepEqual(apiResult.payload.manifest.selectors, {});
  assert.deepEqual(apiResult.payload.manifest.snapshot.rules, []);
  assert.deepEqual(apiResult.payload.manifest.include.artifact_ids, ['ART-901-CONTRACT', 'ART-901-SPEC']);
  assert.deepEqual(apiResult.payload.manifest.excluded_artifact_ids, ['ART-901-REVIEW']);
  assert.equal(apiResult.payload.artifacts.some((artifact) => artifact.path.startsWith('reviews/')), false);

  const executor = createRoleContextExecutor();
  const executorResult = executor(
    {
      task: 'task',
      role: 'backend-developer',
      stage: 'IMPLEMENTATION',
      policy: 'policy.yaml',
    },
    { cwd: fixture.root },
  );
  assert.equal(executorResult.exitCode, 0);
  assert.deepEqual(executorResult.payload, apiResult.payload);
});

test('TEST-038: explicit arguments, usage boundaries, non-inference and rule path normalization', (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  assert.throws(() => parseCliArguments([]), RoleContextArgumentError);
  assert.throws(() => parseCliArguments(['--role', 'x']), RoleContextArgumentError);

  const equalPolicyName = 'policy=alt.yaml';
  fs.copyFileSync(fixture.policyPath, path.join(fixture.root, equalPolicyName));
  const equalSpawned = spawnCli(
    [
      '--task=task',
      '--role=backend-developer',
      '--stage=IMPLEMENTATION',
      `--policy=${equalPolicyName}`,
      '--ids=REQ-901',
    ],
    { cwd: fixture.root },
  );
  assert.equal(equalSpawned.stderr, '');
  assert.equal(equalSpawned.status, 0);

  const usageCases = [
    ['missing required', baseArgs({ '--role': null })],
    ['unknown option', [...baseArgs(), '--unknown', 'value']],
    ['duplicate option', [...baseArgs(), '--role', 'architect']],
    ['empty equals value', ['--task=task', '--role=', '--stage=IMPLEMENTATION', '--policy=policy.yaml']],
    ['empty separated value', ['--task', 'task', '--role', '', '--stage', 'IMPLEMENTATION', '--policy', 'policy.yaml']],
    ['positional argument', [...baseArgs(), 'extra']],
    ['value starting dash', baseArgs({ '--role': '-architect' })],
    ['empty list item', [...baseArgs(), '--ids', 'REQ-901,,REQ-902']],
    ['duplicate selector', [...baseArgs(), '--ids', 'REQ-901,REQ-901']],
  ];
  for (const [label, args] of usageCases) {
    const spawned = spawnCli(args, { cwd: fixture.root });
    assert.equal(spawned.status, 2, `${label}: exit code`);
    assert.equal(spawned.stderr, '', `${label}: stderr`);
    const payload = parseStdout(spawned.stdout);
    assertFailure({ exitCode: spawned.status, payload }, { code: 'invalid_arguments', status: 'invalid', exitCode: 2 });
    if (label === 'positional argument') {
      assert.match(payload.diagnostics[0].message, /extra/, `${label}: message names offending argument`);
    } else {
      assert.match(payload.diagnostics[0].message, /--[a-z]+/, `${label}: message names offending option`);
    }
  }

  const sentinelRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'role-context-sentinel-'));
  t.after(() => fs.rmSync(sentinelRoot, { recursive: true, force: true }));
  fs.cpSync(fixture.taskDir, path.join(sentinelRoot, 'task'), { recursive: true });
  fs.writeFileSync(path.join(sentinelRoot, '00-task.yaml'), fs.readFileSync(path.join(fixture.taskDir, '00-task.yaml')));
  fs.copyFileSync(fixture.policyPath, path.join(sentinelRoot, 'policy.yaml'));
  fs.writeFileSync(path.join(sentinelRoot, '.sdd-config.json'), '{"task":"task","role":"backend-developer"}');
  const sentinel = spawnCli([], {
    cwd: sentinelRoot,
    env: {
      SDD_TASK: 'task',
      SDD_ROLE: 'backend-developer',
      SDD_STAGE: 'IMPLEMENTATION',
      SDD_POLICY: 'policy.yaml',
    },
  });
  assert.equal(sentinel.stderr, '');
  assert.equal(sentinel.status, 2);
  assertFailure(
    { exitCode: sentinel.status, payload: parseStdout(sentinel.stdout) },
    { code: 'invalid_arguments', status: 'invalid', exitCode: 2 },
  );

  const directArgs = ['--task', 'task', '--role', 'backend-developer', '--stage', 'IMPLEMENTATION', '--policy', 'policy.yaml'];
  const forward = spawnCli([...directArgs, '--ids', 'REQ-902,REQ-901', '--rules', 'rules/role.md'], { cwd: fixture.root });
  const backward = spawnCli(
    [...directArgs, '--ids', 'REQ-901,REQ-902', '--rules', 'rules\\role.md,rules/role.md'],
    { cwd: fixture.root },
  );
  assert.equal(forward.status, 0);
  assert.equal(backward.status, 0);
  assert.equal(backward.stderr, '');
  assert.equal(backward.stdout, forward.stdout);
  const normalizedPayload = parseStdout(backward.stdout);
  assert.deepEqual(normalizedPayload.manifest.snapshot.rules.map((entry) => entry.path), ['rules/role.md']);

  for (const [rawRule, expectedPath] of [
    ['C:/x', 'C:/x'],
    ['C:\\x', 'C:/x'],
    ['/abs', '/abs'],
    ['//unc/share', '//unc/share'],
    ['\\\\server\\share\\rule.md', '//server/share/rule.md'],
  ]) {
    const spawned = spawnCli([...directArgs, '--rules', rawRule], { cwd: fixture.root });
    assert.equal(spawned.status, 1, `rule ${rawRule}: exit code`);
    assert.equal(spawned.stderr, '', `rule ${rawRule}: stderr`);
    assertCliFailure(spawned, { code: 'invalid_path', path: expectedPath });
  }
});

test('TEST-039: closed diagnostic table is enforced without manifest or contents', (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  const baseValidArgs = () => baseArgs();

  {
    const emptyTaskRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'role-context-no-index-'));
    t.after(() => fs.rmSync(emptyTaskRoot, { recursive: true, force: true }));
    fs.mkdirSync(path.join(emptyTaskRoot, 'task'));
    fs.copyFileSync(fixture.policyPath, path.join(emptyTaskRoot, 'policy.yaml'));
    const first = spawnCli(baseValidArgs(), { cwd: emptyTaskRoot });
    const second = spawnCli(baseValidArgs(), { cwd: emptyTaskRoot });
    const diagnostic = assertCliFailure(first, { code: 'missing_task_index', path: '00-task.yaml' });
    assert.equal(diagnostic.message, 'Task index does not exist: 00-task.yaml');
    assert.equal(second.stdout, first.stdout);
  }

  {
    const malformedFixture = createFixture({ indexText: 'id: [unterminated\n' });
    t.after(() => fs.rmSync(malformedFixture.root, { recursive: true, force: true }));
    const spawned = spawnCli(baseValidArgs(), { cwd: malformedFixture.root });
    const diagnostic = assertCliFailure(spawned, { code: 'invalid_task_yaml', path: '00-task.yaml' });
    assert.doesNotMatch(diagnostic.message, new RegExp(malformedFixture.root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }

  {
    const schemaInvalidFixture = createFixture({
      index: { ...defaultIndex(), schema_version: 2 },
    });
    t.after(() => fs.rmSync(schemaInvalidFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: schemaInvalidFixture.root }), {
      code: 'invalid_task_yaml',
      path: '00-task.yaml',
    });
  }

  {
    const missingPolicy = spawnCli(
      baseArgs({ '--policy': 'missing-policy.yaml' }),
      { cwd: fixture.root },
    );
    assertCliFailure(missingPolicy, { code: 'invalid_policy', path: 'missing-policy.yaml' });

    const malformedPolicyFixture = createFixture({ policyText: 'schema_version: 1\nschema_version: 1\n' });
    t.after(() => fs.rmSync(malformedPolicyFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: malformedPolicyFixture.root }), {
      code: 'invalid_policy',
      path: 'policy.yaml',
    });

    const schemaPolicyFixture = createFixture({
      policy: { ...defaultPolicy(), schema_version: 9 },
    });
    t.after(() => fs.rmSync(schemaPolicyFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: schemaPolicyFixture.root }), {
      code: 'invalid_policy',
      path: 'policy.yaml',
    });
  }

  {
    const spawned = spawnCli(baseArgs({ '--role': 'backend-developer', '--stage': 'ARCHITECTURE' }), {
      cwd: fixture.root,
    });
    const diagnostic = assertCliFailure(spawned, { code: 'unknown_role_stage' });
    assert.match(diagnostic.message, /backend-developer/);
    assert.match(diagnostic.message, /ARCHITECTURE/);
  }

  {
    const unknownKindIndex = defaultIndex();
    unknownKindIndex.artifacts[0] = { ...unknownKindIndex.artifacts[0], kind: 'mystery' };
    const unknownKindFixture = createFixture({ index: unknownKindIndex });
    t.after(() => fs.rmSync(unknownKindFixture.root, { recursive: true, force: true }));
    const diagnostic = assertCliFailure(spawnCli(baseValidArgs(), { cwd: unknownKindFixture.root }), {
      code: 'unknown_kind',
    });
    assert.match(diagnostic.message, /mystery/);
  }

  {
    const result = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
      },
      {
        cwd: fixture.root,
        deps: {
          buildContextManifest: () => {
            throw new ContextResolutionError('invalid_selectors', 'Only ids selectors are supported');
          },
        },
      },
    );
    assertFailure(result, { code: 'invalid_selectors' });
  }

  {
    const spawned = spawnCli([...baseValidArgs(), '--ids', 'REQ-999'], { cwd: fixture.root });
    assertCliFailure(spawned, { code: 'unknown_id', ids: ['REQ-999'] });
  }

  {
    const missingArtifactIndex = defaultIndex();
    missingArtifactIndex.artifacts[0] = { ...missingArtifactIndex.artifacts[0], path: 'missing.md' };
    const missingArtifactFixture = createFixture({ index: missingArtifactIndex });
    t.after(() => fs.rmSync(missingArtifactFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: missingArtifactFixture.root }), {
      code: 'missing_artifact_path',
      path: 'missing.md',
    });

    const missingRuleFixture = createFixture();
    t.after(() => fs.rmSync(missingRuleFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli([...baseValidArgs(), '--rules', 'rules/nope.md'], { cwd: missingRuleFixture.root }), {
      code: 'missing_artifact_path',
      path: 'rules/nope.md',
    });
  }

  {
    for (const badPath of ['/abs.md', 'C:/abs.md', 'bad\\path.md']) {
      const index = defaultIndex();
      index.artifacts[0] = { ...index.artifacts[0], path: badPath };
      const badFixture = createFixture({ index });
      t.after(() => fs.rmSync(badFixture.root, { recursive: true, force: true }));
      const normalized = badPath.replace(/\\/g, '/');
      assertCliFailure(spawnCli(baseValidArgs(), { cwd: badFixture.root }), {
        code: 'invalid_path',
        path: normalized,
      });
    }
  }

  {
    assertCliFailure(spawnCli([...baseValidArgs(), '--rules', '../x'], { cwd: fixture.root }), {
      code: 'path_traversal',
      path: '../x',
    });

    const traversalIndex = defaultIndex();
    traversalIndex.artifacts[0] = { ...traversalIndex.artifacts[0], path: '../x' };
    const traversalFixture = createFixture({ index: traversalIndex });
    t.after(() => fs.rmSync(traversalFixture.root, { recursive: true, force: true }));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: traversalFixture.root }), {
      code: 'path_traversal',
      path: '../x',
    });

    const outside = path.join(fixture.root, 'outside.md');
    fs.writeFileSync(outside, 'outside');
    const symlinkIndex = defaultIndex();
    symlinkIndex.artifacts[0] = { ...symlinkIndex.artifacts[0], path: 'link.md' };
    const symlinkFixture = createFixture({ index: symlinkIndex });
    t.after(() => fs.rmSync(symlinkFixture.root, { recursive: true, force: true }));
    fs.symlinkSync(outside, path.join(symlinkFixture.taskDir, 'link.md'));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: symlinkFixture.root }), {
      code: 'path_traversal',
      path: 'link.md',
    });

    const nonFileIndex = defaultIndex();
    nonFileIndex.artifacts[0] = { ...nonFileIndex.artifacts[0], path: 'folder' };
    const nonFileFixture = createFixture({ index: nonFileIndex });
    t.after(() => fs.rmSync(nonFileFixture.root, { recursive: true, force: true }));
    fs.mkdirSync(path.join(nonFileFixture.taskDir, 'folder'));
    assertCliFailure(spawnCli(baseValidArgs(), { cwd: nonFileFixture.root }), {
      code: 'path_traversal',
      path: 'folder',
    });
  }

  {
    const cyclicIndex = {
      id: 'TASK-901',
      schema_version: 1,
      title: 'Cyclic Task',
      level: 'small',
      state: 'IMPLEMENTATION',
      owner: 'test-owner',
      autonomy: 'supervised',
      requirements: ['REQ-901'],
      artifacts: [
        {
          id: 'ART-A',
          kind: 'requirements',
          artifact_schema_version: 1,
          path_type: 'index',
          path: '01-spec.md',
          status: 'approved',
          version: '1',
          members: ['ART-B'],
        },
        {
          id: 'ART-B',
          kind: 'requirements',
          artifact_schema_version: 1,
          path_type: 'index',
          path: 'arch/02-contract.md',
          status: 'approved',
          version: '1',
          members: ['ART-A'],
        },
      ],
    };
    const cyclicFixture = createFixture({ index: cyclicIndex });
    t.after(() => fs.rmSync(cyclicFixture.root, { recursive: true, force: true }));
    const spawned = spawnCli([...baseValidArgs(), '--ids', 'ART-A'], { cwd: cyclicFixture.root });
    const diagnostic = assertCliFailure(spawned, { code: 'cyclic_members' });
    assert.ok(diagnostic.ids.includes('ART-A'));
  }

  {
    const hashMismatch = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
        ids: 'REQ-901',
      },
      {
        cwd: fixture.root,
        deps: {
          readArtifactFile: () => Buffer.from('changed content\n', 'utf8'),
        },
      },
    );
    assertFailure(hashMismatch, { code: 'invalid_manifest', path: '01-spec.md' });

    const invalidManifest = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
        ids: 'REQ-901',
      },
      {
        cwd: fixture.root,
        deps: {
          validateContextManifest: () => ({
            valid: false,
            errors: ['artifact_hashes paths must match include.paths: 01-spec.md'],
          }),
        },
      },
    );
    assertFailure(invalidManifest, { code: 'invalid_manifest', path: '01-spec.md' });
  }

  {
    const readIoError = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
        ids: 'REQ-901',
      },
      {
        cwd: fixture.root,
        deps: {
          readArtifactFile: () => {
            const error = new Error('permission denied');
            error.code = 'EACCES';
            throw error;
          },
        },
      },
    );
    assertFailure(readIoError, { code: 'io_error', path: '01-spec.md' });

    const indexIoError = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
      },
      {
        cwd: fixture.root,
        deps: {
          loadTaskIndex: () => {
            const error = new Error('permission denied');
            error.code = 'EACCES';
            throw error;
          },
        },
      },
    );
    assertFailure(indexIoError, { code: 'io_error', path: '00-task.yaml' });
  }

  {
    const internalError = executeRoleContext(
      {
        task: 'task',
        role: 'backend-developer',
        stage: 'IMPLEMENTATION',
        policy: 'policy.yaml',
      },
      {
        cwd: fixture.root,
        deps: {
          buildContextManifest: () => {
            const error = new Error('factory exploded');
            error.stack = 'Error: factory exploded\n    at secret (/tmp/trace.js:1:1)';
            throw error;
          },
        },
      },
    );
    const diagnostic = assertFailure(internalError, { code: 'internal_error' });
    assert.equal(diagnostic.message, 'factory exploded');
    assert.doesNotMatch(diagnostic.message, /at secret/);
  }
});

function snapshotTree(directory) {
  const entries = [];
  const excluded = new Set(['.git', 'node_modules']);
  const walk = (current) => {
    const items = fs.readdirSync(current, { withFileTypes: true })
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of items) {
      if (excluded.has(entry.name)) continue;
      const fullPath = path.join(current, entry.name);
      const relative = path.relative(directory, fullPath).split(path.sep).join('/');
      const stat = fs.lstatSync(fullPath);
      if (entry.isDirectory()) {
        entries.push(`${relative}|dir|${stat.mtimeMs}`);
        walk(fullPath);
      } else if (entry.isFile()) {
        entries.push(`${relative}|file|${sha256(fs.readFileSync(fullPath))}|${stat.mtimeMs}`);
      } else if (entry.isSymbolicLink()) {
        entries.push(`${relative}|link|${fs.readlinkSync(fullPath)}|${stat.mtimeMs}`);
      }
    }
  };
  walk(directory);
  return entries;
}

test('TEST-040: determinism and no-write guarantees across invocations', (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));
  assert.ok(fixture.root.startsWith(os.tmpdir()));

  const args = baseArgs({
    '--ids': 'REQ-902,REQ-901',
    '--rules': 'rules/role.md,rules/other.md',
  });
  const repeated = spawnCli(args, { cwd: fixture.root });
  const repeatedAgain = spawnCli(args, { cwd: fixture.root });
  assert.equal(repeated.status, 0);
  assert.equal(repeatedAgain.stdout, repeated.stdout);
  assert.equal(repeatedAgain.stderr, repeated.stderr);
  assert.equal(repeatedAgain.status, repeated.status);

  const absoluteArgs = [
    '--task', fixture.taskDir,
    '--role', 'backend-developer',
    '--stage', 'IMPLEMENTATION',
    '--policy', fixture.policyPath,
    '--ids', 'REQ-901,REQ-902',
    '--rules', 'rules/other.md,rules/role.md',
  ];
  const otherCwd = fs.mkdtempSync(path.join(os.tmpdir(), 'role-context-cwd-'));
  t.after(() => fs.rmSync(otherCwd, { recursive: true, force: true }));
  const differentEnvironment = spawnCli(absoluteArgs, {
    cwd: otherCwd,
    env: { SDD_TASK: 'ignored', SDD_ROLE: 'ignored', SDD_STAGE: 'ignored', SDD_POLICY: 'ignored' },
  });
  assert.equal(differentEnvironment.status, 0);
  assert.equal(differentEnvironment.stdout, repeated.stdout);
  assert.equal(differentEnvironment.stderr, '');

  const rulesForward = spawnCli(
    baseArgs({ '--ids': 'REQ-901,REQ-902', '--rules': 'rules\\role.md,rules/other.md' }),
    { cwd: fixture.root },
  );
  const rulesBackward = spawnCli(
    baseArgs({ '--ids': 'REQ-902,REQ-901', '--rules': 'rules/other.md,rules/role.md' }),
    { cwd: fixture.root },
  );
  assert.equal(rulesForward.stdout, repeated.stdout);
  assert.equal(rulesBackward.stdout, repeated.stdout);

  const firstRun = executeRoleContext(
    { task: 'task', role: 'backend-developer', stage: 'IMPLEMENTATION', policy: 'policy.yaml', ids: 'REQ-901' },
    { cwd: fixture.root },
  );
  assert.equal(firstRun.exitCode, 0);
  fs.writeFileSync(path.join(fixture.taskDir, '01-spec.md'), '# Spec changed\nREQ-901\n');
  const mutatedRun = executeRoleContext(
    { task: 'task', role: 'backend-developer', stage: 'IMPLEMENTATION', policy: 'policy.yaml', ids: 'REQ-901' },
    { cwd: fixture.root },
  );
  assert.equal(mutatedRun.exitCode, 0);
  assert.equal(mutatedRun.payload.status, 'current');
  assert.equal(mutatedRun.payload.artifacts[0].content, '# Spec changed\nREQ-901\n');
  assert.equal(
    mutatedRun.payload.artifacts[0].sha256,
    sha256(fs.readFileSync(path.join(fixture.taskDir, '01-spec.md'))),
  );
  assert.notEqual(mutatedRun.payload.artifacts[0].sha256, firstRun.payload.artifacts[0].sha256);

  const fixtureBefore = snapshotTree(fixture.root);
  const repositoryBefore = snapshotTree(root);
  const successRun = spawnCli(args, { cwd: fixture.root });
  assert.equal(successRun.status, 0);
  assert.deepEqual(snapshotTree(fixture.root), fixtureBefore);
  assert.deepEqual(snapshotTree(root), repositoryBefore);

  const failureRun = spawnCli([...baseArgs(), '--ids', 'REQ-999'], { cwd: fixture.root });
  assert.equal(failureRun.status, 1);
  assert.deepEqual(snapshotTree(fixture.root), fixtureBefore);
  assert.deepEqual(snapshotTree(root), repositoryBefore);

  let captured = '';
  const cliResult = runRoleContextCli(
    baseArgs({ '--ids': 'REQ-901' }),
    { cwd: fixture.root, stdout: { write: (chunk) => { captured += chunk; } } },
  );
  assert.equal(cliResult.exitCode, 0);
  assert.equal(captured, `${JSON.stringify(cliResult.payload)}\n`);
});
