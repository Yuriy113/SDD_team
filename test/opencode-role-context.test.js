import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stringify } from 'yaml';

import { createRoleContextAdapter } from '../src/context/opencode-adapter.js';
import { executeRoleContext } from '../src/context/role-context.js';
import { SddPlugin } from '../.opencode/plugins/sdd.js';
import sddPluginDefault from '../.opencode/plugins/sdd.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const silentLogger = { error: () => {} };

function createFixture() {
  const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'opencode-role-context-'));
  const taskDirectory = path.join(fixtureRoot, 'task');
  fs.mkdirSync(path.join(taskDirectory, 'arch'), { recursive: true });
  fs.mkdirSync(path.join(taskDirectory, 'reviews'), { recursive: true });
  fs.mkdirSync(path.join(taskDirectory, 'rules'), { recursive: true });
  fs.writeFileSync(path.join(taskDirectory, '01-spec.md'), '# Spec\nREQ-901\n');
  fs.writeFileSync(path.join(taskDirectory, 'arch/02-contract.md'), '# Contract\nREQ-902\n');
  fs.writeFileSync(path.join(taskDirectory, 'reviews/RESOLUTION.md'), '# Resolution\n');
  fs.writeFileSync(path.join(taskDirectory, 'rules/role.md'), '# Rule\n');
  fs.writeFileSync(path.join(taskDirectory, 'rules/other.md'), '# Other rule\n');
  const index = {
    id: 'TASK-900',
    schema_version: 1,
    title: 'OpenCode Adapter Task',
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
  const policy = {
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
  fs.writeFileSync(path.join(taskDirectory, '00-task.yaml'), stringify(index));
  fs.writeFileSync(path.join(fixtureRoot, 'policy.yaml'), stringify(policy));
  return { root: fixtureRoot, taskDirectory };
}

const rawOptions = {
  task: 'task',
  role: 'backend-developer',
  stage: 'IMPLEMENTATION',
  policy: 'policy.yaml',
};

test('TEST-041: V1 adapter tool exposes core parity for success and blocked diagnostics', async (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  const hooks = await SddPlugin({});
  assert.ok(hooks.tool, 'SddPlugin must expose a tool hook');
  const definition = hooks.tool.sdd_role_context;
  assert.ok(definition, 'sdd_role_context tool must be registered');
  assert.equal(typeof definition.description, 'string');
  assert.equal(typeof definition.execute, 'function');
  assert.deepEqual(Object.keys(definition.args).sort(), ['ids', 'policy', 'role', 'rules', 'stage', 'task']);
  assert.equal(definition.args.task.safeParse(undefined).success, true);
  assert.equal(definition.args.task.safeParse('task').success, true);

  const previousCwd = process.cwd();
  assert.notEqual(previousCwd, fixture.root);

  const successArgs = {
    ...rawOptions,
    ids: 'REQ-901,REQ-902',
    rules: 'rules\\role.md,rules/other.md',
  };
  const toolOutput = await definition.execute(successArgs, { directory: fixture.root });
  assert.equal(typeof toolOutput, 'string');
  const toolPayload = JSON.parse(toolOutput);
  const directPayload = executeRoleContext(successArgs, { cwd: fixture.root }).payload;
  assert.deepEqual(toolPayload, directPayload);
  assert.equal(toolPayload.status, 'current');
  assert.equal(toolPayload.artifacts.length, 2);
  assert.deepEqual(toolPayload.manifest.snapshot.rules.map((entry) => entry.path), ['rules/other.md', 'rules/role.md']);

  const blockedCases = [
    { args: {}, code: 'invalid_arguments' },
    { args: { ...rawOptions, task: '' }, code: 'invalid_arguments' },
    { args: { ...rawOptions, stage: 'ARCHITECTURE' }, code: 'unknown_role_stage' },
    { args: { ...rawOptions, ids: 'REQ-999' }, code: 'unknown_id' },
    { args: { ...rawOptions, rules: 'rules/nope.md' }, code: 'missing_artifact_path' },
    { args: { ...rawOptions, policy: 'missing-policy.yaml' }, code: 'invalid_policy' },
  ];
  for (const blocked of blockedCases) {
    const output = await definition.execute(blocked.args, { directory: fixture.root });
    const payload = JSON.parse(output);
    assert.equal(payload.status, blocked.code === 'invalid_arguments' ? 'invalid' : 'blocked');
    assert.equal(payload.diagnostics[0].code, blocked.code);
    assert.equal('manifest' in payload, false);
    assert.equal('artifacts' in payload, false);
    const expected = executeRoleContext(blocked.args, { cwd: fixture.root }).payload;
    assert.deepEqual(payload, expected);
  }

  const tamperedAdapter = createRoleContextAdapter({
    importCore: async () => ({
      executeRoleContext: (raw, options) =>
        executeRoleContext(raw, {
          ...options,
          deps: { readArtifactFile: () => Buffer.from('tampered content\n', 'utf8') },
        }),
    }),
  });
  const tamperedTool = await tamperedAdapter.createV1Tool();
  assert.ok(tamperedTool);
  const hashArgs = { ...rawOptions, ids: 'REQ-901' };
  const hashOutput = await tamperedTool.execute(hashArgs, { directory: fixture.root });
  const hashPayload = JSON.parse(hashOutput);
  assert.equal(hashPayload.status, 'blocked');
  assert.equal(hashPayload.diagnostics[0].code, 'invalid_manifest');
  assert.equal(hashPayload.diagnostics[0].path, '01-spec.md');
  assert.equal('artifacts' in hashPayload, false);
  const expectedHashPayload = executeRoleContext(hashArgs, {
    cwd: fixture.root,
    deps: { readArtifactFile: () => Buffer.from('tampered content\n', 'utf8') },
  }).payload;
  assert.deepEqual(hashPayload, expectedHashPayload);
});

test('TEST-041: V2 adapter registration, graceful degradation and import failures', async (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  const adapter = createRoleContextAdapter({ logger: silentLogger });
  assert.equal(await adapter.registerV2({}), false);
  assert.equal(await adapter.registerV2({ tool: {} }), false);

  const added = [];
  let transformAwaited = false;
  const ctx = {
    tool: {
      transform: async (callback) => {
        transformAwaited = true;
        callback({ add: (definition) => added.push(definition) });
      },
    },
  };
  assert.equal(await adapter.registerV2(ctx), true);
  assert.equal(transformAwaited, true);
  assert.equal(added.length, 1);
  const definition = added[0];
  assert.equal(definition.id, 'sdd_role_context');
  assert.equal(definition.name, 'sdd_role_context');
  assert.equal(typeof definition.description, 'string');
  assert.deepEqual(Object.keys(definition.args).sort(), ['ids', 'policy', 'role', 'rules', 'stage', 'task']);
  const payload = JSON.parse(
    await definition.execute({ ...rawOptions, ids: 'REQ-901' }, { directory: fixture.root }),
  );
  assert.equal(payload.status, 'current');
  assert.deepEqual(payload, executeRoleContext({ ...rawOptions, ids: 'REQ-901' }, { cwd: fixture.root }).payload);

  const rejectingAdapter = createRoleContextAdapter({ logger: silentLogger });
  const rejected = await rejectingAdapter.registerV2({
    tool: { transform: () => Promise.reject(new Error('transform rejected')) },
  });
  assert.equal(rejected, false);
  const throwing = await rejectingAdapter.registerV2({
    tool: { transform: () => { throw new Error('transform threw'); } },
  });
  assert.equal(throwing, false);

  const sdkMissing = createRoleContextAdapter({
    importPluginSdk: async () => { throw new Error('SDK unavailable'); },
    logger: silentLogger,
  });
  assert.equal(await sdkMissing.createV1Tool(), null);
  assert.equal(await sdkMissing.registerV2(ctx), false);

  const sdkIncomplete = createRoleContextAdapter({
    importPluginSdk: async () => ({ tool: {} }),
    logger: silentLogger,
  });
  assert.equal(await sdkIncomplete.createV1Tool(), null);

  const coreMissing = createRoleContextAdapter({
    importCore: async () => { throw new Error('core unavailable'); },
    logger: silentLogger,
  });
  const missingCorePayload = JSON.parse(await coreMissing.invoke(rawOptions, { cwd: fixture.root }));
  assert.equal(missingCorePayload.status, 'blocked');
  assert.equal(missingCorePayload.diagnostics[0].code, 'internal_error');

  const throwingCore = createRoleContextAdapter({
    importCore: async () => ({
      executeRoleContext: () => { throw new Error('core exploded'); },
    }),
    logger: silentLogger,
  });
  const throwingPayload = JSON.parse(await throwingCore.invoke(rawOptions, { cwd: fixture.root }));
  assert.equal(throwingPayload.diagnostics[0].code, 'internal_error');
  assert.equal(throwingPayload.diagnostics[0].message, 'core exploded');
});

test('TEST-041: plugin V2 setup registers skills, hooks and tool; skips safely without tool API', async (t) => {
  const fixture = createFixture();
  t.after(() => fs.rmSync(fixture.root, { recursive: true, force: true }));

  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });

  const registeredSkills = [];
  const sessionHooks = [];
  const addedTools = [];
  const ctx = {
    skill: {
      transform: async (callback) => {
        callback({ add: (skill) => registeredSkills.push(skill) });
      },
    },
    session: {
      hook: async (name, handler) => {
        sessionHooks.push({ name, handler });
      },
    },
    tool: {
      transform: async (callback) => {
        callback({ add: (definition) => addedTools.push(definition) });
      },
    },
  };
  await sddPluginDefault.setup(ctx);
  assert.ok(registeredSkills.some((skill) => skill.id === 'spec-driven-development'));
  assert.deepEqual(sessionHooks.map((entry) => entry.name), ['context', 'compaction', 'generate']);
  assert.equal(addedTools.length, 1);
  assert.equal(addedTools[0].name, 'sdd_role_context');

  const skillsWithoutTool = [];
  const hooksWithoutTool = [];
  await sddPluginDefault.setup({
    skill: {
      transform: async (callback) => {
        callback({ add: (skill) => skillsWithoutTool.push(skill) });
      },
    },
    session: {
      hook: async (name) => {
        hooksWithoutTool.push(name);
      },
    },
  });
  assert.ok(skillsWithoutTool.some((skill) => skill.id === 'spec-driven-development'));
  assert.deepEqual(hooksWithoutTool, ['context', 'compaction', 'generate']);

  const rejectingToolCtx = {
    skill: { transform: async () => {} },
    session: { hook: async () => {} },
    tool: { transform: async () => { throw new Error('v2 transform rejected'); } },
  };
  await assert.doesNotReject(() => sddPluginDefault.setup(rejectingToolCtx));
});

test('TEST-041: plugin loads without adapter/core/SDK and preserves bootstrap and child-session behavior', async (t) => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sdd-plugin-copy-'));
  t.after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
  const pluginDir = path.join(tempRoot, '.opencode/plugins');
  fs.mkdirSync(pluginDir, { recursive: true });
  fs.copyFileSync(path.join(root, '.opencode/plugins/sdd.js'), path.join(pluginDir, 'sdd.js'));
  fs.mkdirSync(path.join(tempRoot, '.agents'), { recursive: true });
  fs.copyFileSync(path.join(root, '.agents/AGENTS.md'), path.join(tempRoot, '.agents/AGENTS.md'));
  fs.cpSync(path.join(root, '.agents/skills'), path.join(tempRoot, '.agents/skills'), { recursive: true });

  const previousError = console.error;
  console.error = () => {};
  t.after(() => { console.error = previousError; });

  const tempPlugin = await import(pathToFileURL(path.join(pluginDir, 'sdd.js')).href);
  const hooks = await tempPlugin.SddPlugin({});
  assert.equal(hooks.tool, undefined);
  const config = {};
  await hooks.config(config);
  assert.equal(
    config.skills.paths.some((entry) => fs.realpathSync(entry) === fs.realpathSync(path.join(tempRoot, '.agents/skills'))),
    true,
  );

  const messages = [{ info: { role: 'user', sessionID: 'top-level-copy' }, parts: [{ type: 'text', text: 'hello' }] }];
  await hooks['experimental.chat.messages.transform']({}, { messages });
  assert.match(messages[0].parts[0].text, /<EXTREMELY_IMPORTANT>/);

  const registeredSkills = [];
  const sessionHooks = [];
  let toolRegistered = false;
  await tempPlugin.default.setup({
    skill: {
      transform: async (callback) => {
        callback({ add: (skill) => registeredSkills.push(skill) });
      },
    },
    session: {
      hook: async (name) => {
        sessionHooks.push(name);
      },
    },
    tool: {
      transform: async () => {
        toolRegistered = true;
      },
    },
  });
  assert.ok(registeredSkills.some((skill) => skill.id === 'spec-driven-development'));
  assert.deepEqual(sessionHooks, ['context', 'compaction', 'generate']);
  assert.equal(toolRegistered, false);

  const topLevelMessages = [{ info: { role: 'user', sessionID: 'top-level-1' }, parts: [{ type: 'text', text: 'hi' }] }];
  const topLevelHooks = await SddPlugin({});
  await topLevelHooks['experimental.chat.messages.transform']({}, { messages: topLevelMessages });
  assert.match(topLevelMessages[0].parts[0].text, /<EXTREMELY_IMPORTANT>/);

  const childMessages = [{ info: { role: 'user', sessionID: 'child-1' }, parts: [{ type: 'text', text: 'hi' }] }];
  const childHooks = await SddPlugin({
    client: {
      session: {
        get: async ({ path: sessionPath }) => ({ data: { id: sessionPath.id, parentID: 'parent-1' } }),
      },
    },
  });
  await childHooks['experimental.chat.messages.transform']({}, { messages: childMessages });
  assert.equal(childMessages[0].parts.length, 1);
  assert.equal(childMessages[0].parts[0].text, 'hi');
});
