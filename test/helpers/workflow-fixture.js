import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

import { TASK_STATES, validateTaskIndex, isContainedFile } from '../../src/context/task-index.js';
import { loadTaskIndex, resolveArtifacts, ContextResolutionError } from '../../src/context/artifact-resolver.js';
import { selectContextArtifacts } from '../../src/context/context-selector.js';
import {
  buildContextManifest,
  validateContextManifest,
  verifyContextManifest,
} from '../../src/context/context-manifest.js';

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURE_DIR = path.resolve(moduleDirectory, '../../examples/simplified-workflow');
export const DEFAULT_SELECTORS = { ids: ['REQ-FX-001'] };

const readText = (filePath) => fs.readFileSync(filePath, 'utf8');

export function readPolicy(taskDirectory = FIXTURE_DIR) {
  return parse(readText(path.join(taskDirectory, 'context-policy.yaml')));
}

export function rulePathFor(role) {
  return `rules/${role}.md`;
}

export function buildPinnedManifest({
  taskDirectory = FIXTURE_DIR,
  index,
  policy,
  role,
  stage,
  selectors = DEFAULT_SELECTORS,
}) {
  const loadedIndex = index ?? loadTaskIndex(taskDirectory);
  const loadedPolicy = policy ?? readPolicy(taskDirectory);
  return buildContextManifest({
    index: loadedIndex,
    role,
    stage,
    selectors,
    policy: loadedPolicy,
    taskDirectory,
    rulePaths: [rulePathFor(role)],
  });
}

export function extractMarkedBlock(text, name) {
  const startMarker = `<!-- sdd:${name} -->`;
  const endMarker = `<!-- /sdd:${name} -->`;
  const start = text.indexOf(startMarker);
  if (start === -1) return null;
  const contentStart = start + startMarker.length;
  const end = text.indexOf(endMarker, contentStart);
  if (end === -1) return null;
  return { content: text.slice(contentStart, end), contentStart, text };
}

const locationAt = (text, absoluteIndex) => {
  const prefix = text.slice(0, absoluteIndex);
  const line = prefix.split('\n').length;
  const lastNewline = text.lastIndexOf('\n', absoluteIndex);
  return `${line}:${absoluteIndex - lastNewline}`;
};

export function checkTaskStates({ skillPath, templatePath }) {
  const violations = [];
  const checks = [
    { filePath: skillPath, blockName: 'task-states', pattern: /[A-Z][A-Z0-9_]*/g, location: 'plain' },
    { filePath: templatePath, blockName: 'task-states-template', pattern: /`([A-Z][A-Z0-9_]*)`/g, location: 'backtick' },
  ];

  for (const check of checks) {
    const text = readText(check.filePath);
    const block = extractMarkedBlock(text, check.blockName);
    if (!block) {
      violations.push({
        code: 'missing_state_block',
        location: `${check.filePath}:1:1`,
        message: `Missing marked block sdd:${check.blockName}`,
      });
      continue;
    }
    const states = [];
    for (const match of block.content.matchAll(check.pattern)) {
      const token = check.location === 'backtick' ? match[1] : match[0];
      const offset = check.location === 'backtick' ? match.index + 1 : match.index;
      const position = locationAt(text, block.contentStart + offset);
      states.push(token);
      if (!TASK_STATES.has(token)) {
        violations.push({
          code: 'invalid_task_state',
          location: `${check.filePath}:${position}`,
          message: `Unknown task state: ${token}`,
        });
      }
    }
    const expected = [...TASK_STATES].sort();
    const actual = [...new Set(states)].sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      violations.push({
        code: 'invalid_task_state',
        location: `${check.filePath}:${locationAt(text, block.contentStart)}`,
        message: `State set differs from TASK_STATES: expected ${expected.join(', ')}; got ${actual.join(', ')}`,
      });
    }
  }
  return { ok: violations.length === 0, violations };
}

export function parseLifecycleBlock(text) {
  const block = extractMarkedBlock(text, 'lifecycle');
  if (!block) return null;
  const lifecycle = {};
  for (const rawLine of block.content.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const separator = line.indexOf(':');
    if (separator === -1) continue;
    const key = line.slice(0, separator).trim();
    lifecycle[key] = line
      .slice(separator + 1)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return lifecycle;
}

export function checkRolePackage({
  manifest,
  index,
  role,
  stage,
  selectors = DEFAULT_SELECTORS,
  policy,
  taskDirectory = FIXTURE_DIR,
  rulePaths,
}) {
  const rule = policy.rules.find((entry) => entry.role === role && entry.stage === stage);
  if (!rule) {
    throw new ContextResolutionError('unknown_role_stage', `No policy rule for ${role}/${stage}`);
  }
  const selected = selectContextArtifacts({ index, role, stage, selectors, policy });
  const selectedIds = new Set(selected.map((artifact) => artifact.id));
  const artifactsById = new Map(index.artifacts.map((artifact) => [artifact.id, artifact]));
  const denyKinds = new Set(rule.deny_kinds || []);
  const includeIds = Array.isArray(manifest?.include?.artifact_ids) ? manifest.include.artifact_ids : [];

  const deniedIds = new Set();
  const deniedViolations = [];
  for (const id of includeIds) {
    const artifact = artifactsById.get(id);
    if (artifact && denyKinds.has(artifact.kind)) {
      deniedIds.add(id);
      deniedViolations.push({
        code: 'denied_artifact_included',
        location: `manifest.include.artifact_ids:${id}`,
        message: `Artifact ${id} of kind ${artifact.kind} is denied for ${role}/${stage}`,
      });
    }
  }
  if (deniedViolations.length) return { ok: false, violations: deniedViolations };

  const notAllowedViolations = [];
  for (const id of includeIds) {
    if (selectedIds.has(id)) continue;
    const kind = artifactsById.get(id)?.kind ?? 'unknown';
    notAllowedViolations.push({
      code: 'artifact_not_allowed',
      location: `manifest.include.artifact_ids:${id}`,
      message: `Artifact ${id} (${kind}) is not selected for ${role}/${stage}`,
    });
  }
  if (notAllowedViolations.length) return { ok: false, violations: notAllowedViolations };

  const recordedExcluded = new Set(Array.isArray(manifest?.excluded_artifact_ids) ? manifest.excluded_artifact_ids : []);
  const missingExcludedViolations = [];
  for (const artifact of index.artifacts) {
    if (selectedIds.has(artifact.id) || recordedExcluded.has(artifact.id)) continue;
    missingExcludedViolations.push({
      code: 'missing_excluded_listing',
      location: `manifest.excluded_artifact_ids:${artifact.id}`,
      message: `Non-selected artifact ${artifact.id} is missing from excluded_artifact_ids`,
    });
  }
  if (missingExcludedViolations.length) return { ok: false, violations: missingExcludedViolations };

  const invalidMessages = [];
  const validation = validateContextManifest(manifest);
  invalidMessages.push(...validation.errors);

  const includePaths = Array.isArray(manifest?.include?.paths) ? manifest.include.paths : [];
  if (includePaths.length !== includeIds.length) {
    invalidMessages.push('include.paths length must match include.artifact_ids length');
  }
  const expectedPaths = [];
  for (const id of includeIds) {
    const artifact = artifactsById.get(id);
    if (!artifact) {
      invalidMessages.push(`include artifact ID is unknown: ${id}`);
      continue;
    }
    expectedPaths.push(path.posix.normalize(artifact.path));
  }
  const sortedActualPaths = [...includePaths].sort();
  const sortedExpectedPaths = [...expectedPaths].sort();
  if (JSON.stringify(sortedActualPaths) !== JSON.stringify(sortedExpectedPaths)) {
    invalidMessages.push('include.paths do not match include.artifact_ids in the task index');
  }
  const hashEntries = Array.isArray(manifest?.artifact_hashes) ? manifest.artifact_hashes : [];
  for (const entry of hashEntries) {
    const relativePath = entry?.path;
    if (typeof relativePath !== 'string' || !isContainedFile(taskDirectory, relativePath)) {
      invalidMessages.push(`artifact hash path is missing or outside task directory: ${relativePath}`);
      continue;
    }
    const actual = createHash('sha256').update(fs.readFileSync(path.resolve(taskDirectory, relativePath))).digest('hex');
    if (actual !== entry.sha256) {
      invalidMessages.push(`artifact hash mismatch for ${relativePath}`);
    }
  }
  const verify = verifyContextManifest(manifest, {
    taskDirectory,
    policy,
    rulePaths: rulePaths ?? [rulePathFor(role)],
  });
  if (verify.status !== 'current') {
    invalidMessages.push(
      `manifest is not current (${verify.status})${verify.errors.length ? `: ${verify.errors.join('; ')}` : ''}`,
    );
  }

  const invalidViolations = [...new Set(invalidMessages)].map((message) => ({
    code: 'invalid_manifest',
    location: 'manifest',
    message,
  }));
  return { ok: invalidViolations.length === 0, violations: invalidViolations };
}

const REQUIRED_FIXTURE_FILES = [
  'README.md',
  '00-task.yaml',
  'context-policy.yaml',
  'requirements/01-spec.md',
  'requirements/constraints.md',
  'architecture/02-contract.md',
  'architecture/DEC-001.md',
  'reviews/REVIEW-SCOPE.yaml',
  'reviews/REVIEW-INPUT-MANIFEST.yaml',
  'reviews/review-system-analyst.md',
  'reviews/RESOLUTION.md',
  'reviews/PLAN-VERIFICATION.md',
  'tests/TEST-FX-001.md',
  'implementation/03-changelog.md',
  'qa/04-qa-report.md',
  'approvals/SAMPLE-REQUIREMENTS-APPROVAL.yaml',
  'approvals/SAMPLE-ARCHITECTURE-APPROVAL.yaml',
  'approvals/SAMPLE-FINAL-APPROVAL.yaml',
];

const FIXED_SAMPLE_DATE = '2026-01-01T00:00:00Z';

function checkSyntheticApproval(taskDirectory, filePath, violations) {
  const relative = path.relative(taskDirectory, filePath).split(path.sep).join('/');
  let approval;
  try {
    approval = parse(readText(filePath));
  } catch (error) {
    violations.push({ code: 'invalid_fixture_artifact', location: relative, message: error.message });
    return;
  }
  const invalid = (message) =>
    violations.push({ code: 'invalid_fixture_artifact', location: relative, message });
  if (approval?.sample !== true || approval?.synthetic !== true) invalid('Approval must be marked sample: true and synthetic: true');
  if (approval?.authoritative !== false) invalid('Approval must be marked authoritative: false');
  if (typeof approval?.gate !== 'string' || !approval.gate) invalid('Approval gate is required');
  if (approval?.approver !== 'fixture-owner') invalid('Approval approver must be fixture-owner');
  if (approval?.approved_at !== FIXED_SAMPLE_DATE) invalid(`Approval date must be fixed at ${FIXED_SAMPLE_DATE}`);
  if (!Array.isArray(approval?.locked_artifacts) || approval.locked_artifacts.length === 0) {
    invalid('Approval locked_artifacts must be a non-empty array');
    return;
  }
  for (const [position, entry] of approval.locked_artifacts.entries()) {
    const location = `locked_artifacts[${position}]`;
    if (typeof entry?.path !== 'string' || !entry.path || path.posix.normalize(entry.path) !== entry.path ||
      entry.path.startsWith('/') || entry.path.includes('\\')) {
      invalid(`${location}.path must be a normalized relative POSIX path`);
      continue;
    }
    if (entry.version === undefined || entry.version === null || entry.version === '') {
      invalid(`${location}.version is required`);
    }
    if (!/^[a-f0-9]{64}$/.test(entry.sha256 || '')) {
      invalid(`${location}.sha256 must be a SHA-256 hash`);
      continue;
    }
    if (!isContainedFile(taskDirectory, entry.path)) {
      invalid(`${location}.path is missing or outside task directory`);
      continue;
    }
    const actual = createHash('sha256').update(fs.readFileSync(path.resolve(taskDirectory, entry.path))).digest('hex');
    if (actual !== entry.sha256) invalid(`${location}.sha256 does not match ${entry.path}`);
  }
}

export function checkFixtureLifecycle({ taskDirectory = FIXTURE_DIR } = {}) {
  const violations = [];
  const relative = (filePath) => path.relative(taskDirectory, filePath).split(path.sep).join('/');
  const missing = (file) =>
    violations.push({ code: 'missing_required_artifact', location: file, message: `Required fixture file is missing: ${file}` });
  const invalid = (location, message) =>
    violations.push({ code: 'invalid_fixture_artifact', location, message });

  for (const file of REQUIRED_FIXTURE_FILES) {
    if (!fs.existsSync(path.join(taskDirectory, file))) missing(file);
  }

  let policy = null;
  try {
    policy = readPolicy(taskDirectory);
  } catch (error) {
    invalid('context-policy.yaml', `Cannot read policy: ${error.message}`);
  }

  if (policy) {
    for (const rule of policy.rules || []) {
      const ruleFile = `rules/${rule.role}.md`;
      if (!fs.existsSync(path.join(taskDirectory, ruleFile))) missing(ruleFile);
      const manifestFile = `manifests/${rule.role}-${rule.stage}.json`;
      if (!fs.existsSync(path.join(taskDirectory, manifestFile))) {
        missing(manifestFile);
        continue;
      }
      try {
        const manifest = JSON.parse(readText(path.join(taskDirectory, manifestFile)));
        const check = verifyContextManifest(manifest, {
          taskDirectory,
          policy,
          rulePaths: [ruleFile],
        });
        if (check.status !== 'current') {
          invalid(manifestFile, `Pinned manifest status is ${check.status}: ${check.errors.join('; ')}`);
        }
      } catch (error) {
        invalid(manifestFile, `Cannot verify pinned manifest: ${error.message}`);
      }
    }
  }

  try {
    const indexPath = path.join(taskDirectory, '00-task.yaml');
    const indexText = readText(indexPath);
    const index = loadTaskIndex(taskDirectory);
    const validation = validateTaskIndex(index, { baseDirectory: taskDirectory, checkPaths: true });
    if (!validation.valid) invalid('00-task.yaml', JSON.stringify(validation.errors));
    for (const id of ['REQ-FX-001', 'AC-FX-001', 'CONTRACT-FX-001', 'TEST-FX-001']) {
      const resolved = resolveArtifacts(index, { ids: [id] });
      if (!Array.isArray(resolved) || resolved.length === 0) {
        invalid('00-task.yaml', `Traceability does not resolve ${id}`);
      }
    }
    if (!indexText.includes('REQ-FX-001')) invalid('00-task.yaml', 'Fixture index must reference REQ-FX-001');
  } catch (error) {
    invalid('00-task.yaml', `Invalid fixture index: ${error.message}`);
  }

  const approvalsDirectory = path.join(taskDirectory, 'approvals');
  if (fs.existsSync(approvalsDirectory)) {
    for (const entry of fs.readdirSync(approvalsDirectory).sort()) {
      if (entry.endsWith('.yaml')) checkSyntheticApproval(taskDirectory, path.join(approvalsDirectory, entry), violations);
    }
  }

  const inputManifestPath = path.join(taskDirectory, 'reviews/REVIEW-INPUT-MANIFEST.yaml');
  if (fs.existsSync(inputManifestPath)) {
    try {
      const inputManifest = parse(readText(inputManifestPath));
      const delta = inputManifest?.delta_sections;
      if (!Array.isArray(delta) || delta.length === 0) {
        invalid('reviews/REVIEW-INPUT-MANIFEST.yaml', 'delta_sections must be a non-empty array');
      } else {
        for (const [position, entry] of delta.entries()) {
          if (!entry?.section || !Array.isArray(entry.requirements) || !Array.isArray(entry.criteria) ||
            !/^[a-f0-9]{64}$/.test(entry.sha256 || '')) {
            invalid('reviews/REVIEW-INPUT-MANIFEST.yaml', `delta_sections[${position}] is incomplete`);
          }
        }
      }
      if (!Array.isArray(inputManifest?.inputs) || inputManifest.inputs.length === 0) {
        invalid('reviews/REVIEW-INPUT-MANIFEST.yaml', 'inputs must be a non-empty array');
      }
    } catch (error) {
      invalid('reviews/REVIEW-INPUT-MANIFEST.yaml', `Cannot parse manifest: ${error.message}`);
    }
  }

  return { ok: violations.length === 0, violations };
}

export function fixtureContainsAbsolutePath(filePath) {
  const text = readText(filePath);
  return /(^|[\s"':])\/(Users|home|tmp|var)\//.test(text) || /file:\/\//.test(text);
}

export function isContainedFixtureFile(taskDirectory, relativePath) {
  return isContainedFile(taskDirectory, relativePath);
}
