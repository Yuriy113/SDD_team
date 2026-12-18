import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';

import { loadTaskIndex } from '../src/context/artifact-resolver.js';
import { validateContextPolicy, selectContextArtifacts } from '../src/context/context-selector.js';
import {
  buildContextManifest,
  writeContextManifest,
  verifyContextManifest,
} from '../src/context/context-manifest.js';
import {
  FIXTURE_DIR,
  DEFAULT_SELECTORS,
  readPolicy,
  buildPinnedManifest,
  checkRolePackage,
  checkFixtureLifecycle,
  extractMarkedBlock,
} from './helpers/workflow-fixture.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

test('TEST-032: new skill and role/stage are accepted from data without code changes', () => {
  const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'task003-ext-'));
  try {
    const skillDirectory = path.join(tempDirectory, '.agents/skills/custom-skill');
    fs.mkdirSync(skillDirectory, { recursive: true });
    const skillFile = path.join(skillDirectory, 'SKILL.md');
    fs.writeFileSync(skillFile, [
      '---',
      'name: Custom Skill',
      'description: Project-local skill for verification',
      '---',
      '',
      '# Custom Skill',
      '',
      'Verification body.',
      '',
    ].join('\n'));
    const frontmatter = parse(fs.readFileSync(skillFile, 'utf8').match(/^---\n([\s\S]*?)\n---/)[1]);
    assert.equal(frontmatter.name, 'Custom Skill');
    assert.ok(frontmatter.description);

    const fixtureCopy = path.join(tempDirectory, 'fixture');
    fs.cpSync(FIXTURE_DIR, fixtureCopy, { recursive: true });
    const policy = readPolicy(fixtureCopy);
    policy.rules.push({
      role: 'custom-role',
      stage: 'CUSTOM_STAGE',
      allow_kinds: ['requirements'],
      deny_kinds: ['approval'],
    });
    assert.equal(validateContextPolicy(policy).valid, true);
    fs.writeFileSync(path.join(fixtureCopy, 'context-policy.yaml'), stringify(policy));
    fs.writeFileSync(path.join(fixtureCopy, 'rules/custom-role.md'), '# Role rule: custom-role\n\nCustom role.\n');

    const index = loadTaskIndex(fixtureCopy);
    const selected = selectContextArtifacts({
      index,
      role: 'custom-role',
      stage: 'CUSTOM_STAGE',
      selectors: DEFAULT_SELECTORS,
      policy,
    });
    assert.deepEqual(selected.map((artifact) => artifact.id), ['ART-FX-SPEC']);

    const manifest = buildContextManifest({
      index,
      role: 'custom-role',
      stage: 'CUSTOM_STAGE',
      selectors: DEFAULT_SELECTORS,
      policy,
      taskDirectory: fixtureCopy,
      rulePaths: ['rules/custom-role.md'],
    });
    const check = verifyContextManifest(manifest, {
      taskDirectory: fixtureCopy,
      policy,
      rulePaths: ['rules/custom-role.md'],
    });
    assert.equal(check.status, 'current');
    const packageCheck = checkRolePackage({
      manifest,
      index,
      role: 'custom-role',
      stage: 'CUSTOM_STAGE',
      selectors: DEFAULT_SELECTORS,
      policy,
      taskDirectory: fixtureCopy,
      rulePaths: ['rules/custom-role.md'],
    });
    assert.equal(packageCheck.ok, true, JSON.stringify(packageCheck.violations));

    for (const rule of policy.rules) {
      const rebuilt = buildContextManifest({
        index,
        role: rule.role,
        stage: rule.stage,
        selectors: DEFAULT_SELECTORS,
        policy,
        taskDirectory: fixtureCopy,
        rulePaths: [`rules/${rule.role}.md`],
      });
      writeContextManifest(
        path.join(fixtureCopy, `manifests/${rule.role}-${rule.stage}.json`),
        rebuilt,
      );
    }
    writeContextManifest(
      path.join(fixtureCopy, 'manifests/custom-role-CUSTOM_STAGE.json'),
      manifest,
    );
    const lifecycle = checkFixtureLifecycle({ taskDirectory: fixtureCopy });
    assert.equal(lifecycle.ok, true, JSON.stringify(lifecycle.violations));

    const helperSource = read('test/helpers/workflow-fixture.js');
    for (const roleName of ['system-analyst', 'architect', 'developer', 'qa']) {
      assert.ok(!helperSource.includes(`'${roleName}'`), `helper hardcodes role ${roleName}`);
      assert.ok(!helperSource.includes(`"${roleName}"`), `helper hardcodes role ${roleName}`);
    }

    const skillText = read('.agents/skills/spec-driven-development/SKILL.md');
    const block = extractMarkedBlock(skillText, 'extensibility');
    assert.ok(block, 'missing sdd:extensibility block');
    for (const token of ['filesystem-skills', 'data-driven-role-stage-policy', 'no-closed-role-allowlist']) {
      assert.ok(block.content.includes(token), `missing extensibility token: ${token}`);
    }

    const readme = read('README.md');
    assert.match(readme, /Add a skill/);
    assert.match(readme, /Add a role/);
    assert.match(readme, /runtime adapter/i);

    const pinned = buildPinnedManifest({
      taskDirectory: fixtureCopy,
      role: 'custom-role',
      stage: 'CUSTOM_STAGE',
      policy,
    });
    assert.equal(pinned.policy_id, 'simplified-workflow-fixture/v1');
  } finally {
    fs.rmSync(tempDirectory, { recursive: true, force: true });
  }
});
