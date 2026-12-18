import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

import { loadTaskIndex, ContextResolutionError } from './artifact-resolver.js';
import { selectContextArtifacts } from './context-selector.js';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function sorted(value) {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sorted(value[key])]));
  }
  return value;
}

export const canonicalBytes = (value) => `${JSON.stringify(sorted(value), null, 2)}\n`;

function readContainedFile(baseDirectory, relativePath) {
  if (typeof relativePath !== 'string' || path.isAbsolute(relativePath) || relativePath.includes('\\')) {
    throw new ContextResolutionError('invalid_path', `Invalid relative path: ${relativePath}`);
  }
  const base = fs.realpathSync(baseDirectory);
  const target = path.resolve(base, relativePath);
  if (target === base || !target.startsWith(`${base}${path.sep}`)) {
    throw new ContextResolutionError('path_traversal', `Path escapes task directory: ${relativePath}`);
  }
  let real;
  try {
    real = fs.realpathSync(target);
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new ContextResolutionError('missing_artifact_path', `Missing file: ${relativePath}`);
    }
    throw error;
  }
  if (!real.startsWith(`${base}${path.sep}`) || !fs.statSync(real).isFile()) {
    throw new ContextResolutionError('path_traversal', `Path escapes task directory or is not a file: ${relativePath}`);
  }
  return fs.readFileSync(real);
}

/** Build a reproducible manifest from one task snapshot and role policy. */
export function buildContextManifest({ index, role, stage, selectors = {}, policy, taskDirectory, rulePaths = [] }) {
  if (!taskDirectory) throw new ContextResolutionError('missing_task_directory', 'taskDirectory is required');
  const onDiskIndex = loadTaskIndex(taskDirectory);
  if (canonicalBytes(index) !== canonicalBytes(onDiskIndex)) {
    throw new ContextResolutionError('stale_task_index', 'The provided task index differs from 00-task.yaml');
  }
  const selected = selectContextArtifacts({ index, role, stage, selectors, policy });
  const rules = [...new Set(rulePaths)].sort().map((rulePath) => ({
    path: path.posix.normalize(rulePath),
    sha256: sha256(readContainedFile(taskDirectory, rulePath)),
  }));
  const artifactHashes = selected.map((artifact) => ({
    path: path.posix.normalize(artifact.path),
    sha256: sha256(readContainedFile(taskDirectory, artifact.path)),
  }));
  const includedIds = new Set(selected.map((artifact) => artifact.id));
  const excludedIds = index.artifacts.filter((artifact) => !includedIds.has(artifact.id)).map((artifact) => artifact.id).sort();
  return {
    schema_version: 1,
    task: index.id,
    stage,
    role,
    policy_id: policy.policy_id,
    selectors,
    snapshot: {
      task_index_sha256: sha256(fs.readFileSync(path.join(taskDirectory, '00-task.yaml'))),
      policy_sha256: sha256(canonicalBytes(policy)),
      rules_sha256: sha256(canonicalBytes(rules)),
      rules,
    },
    include: {
      artifact_ids: selected.map((artifact) => artifact.id),
      paths: selected.map((artifact) => path.posix.normalize(artifact.path)),
    },
    excluded_context: ['full_conversation', 'unrelated_artifacts'],
    excluded_artifact_ids: excludedIds,
    artifact_hashes: artifactHashes,
  };
}

export function validateContextManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return { valid: false, errors: ['manifest must be an object'] };
  if (manifest.schema_version !== 1) errors.push('schema_version must equal 1');
  for (const field of ['task', 'stage', 'role', 'policy_id']) if (typeof manifest[field] !== 'string' || !manifest[field]) errors.push(`${field} is required`);
  if (!manifest.selectors || typeof manifest.selectors !== 'object' || Array.isArray(manifest.selectors)) errors.push('selectors must be an object');
  for (const field of ['task_index_sha256', 'policy_sha256', 'rules_sha256']) {
    if (!/^[a-f0-9]{64}$/.test(manifest.snapshot?.[field] || '')) errors.push(`snapshot.${field} must be a SHA-256 hash`);
  }
  const stringArray = (value) => Array.isArray(value) && value.every((item) => typeof item === 'string' && item.length > 0);
  const validPath = (value) => typeof value === 'string' && value !== '.' &&
    !value.includes('\\') && !path.posix.isAbsolute(value) &&
    !/^[A-Za-z]:[\\/]/.test(value) &&
    path.posix.normalize(value) === value && value !== '..' && !value.startsWith('../');
  if (!stringArray(manifest.include?.artifact_ids) || !stringArray(manifest.include?.paths)) errors.push('include IDs and paths are required');
  else if (!manifest.include.paths.every(validPath)) errors.push('include.paths must be normalized relative POSIX paths');
  if (!stringArray(manifest.excluded_context)) errors.push('excluded_context is required');
  if (!stringArray(manifest.excluded_artifact_ids)) errors.push('excluded_artifact_ids is required');
  if (!Array.isArray(manifest.artifact_hashes) || !manifest.artifact_hashes.every((item) =>
    item && typeof item.path === 'string' && /^[a-f0-9]{64}$/.test(item.sha256))) errors.push('artifact_hashes must contain path and SHA-256');
  else if (!manifest.artifact_hashes.every((item) => validPath(item.path))) errors.push('artifact_hashes paths must be normalized relative POSIX paths');
  if (!Array.isArray(manifest.snapshot?.rules) || !manifest.snapshot.rules.every((item) =>
    item && typeof item.path === 'string' && /^[a-f0-9]{64}$/.test(item.sha256))) errors.push('snapshot.rules must contain path and SHA-256');
  else if (!manifest.snapshot.rules.every((item) => validPath(item.path))) errors.push('snapshot.rules paths must be normalized relative POSIX paths');
  if (stringArray(manifest.include?.paths) && Array.isArray(manifest.artifact_hashes)) {
    const recordedPaths = manifest.artifact_hashes.map((item) => item?.path);
    if (JSON.stringify(recordedPaths) !== JSON.stringify(manifest.include.paths)) errors.push('artifact_hashes paths must match include.paths');
  }
  if (stringArray(manifest.include?.artifact_ids) && stringArray(manifest.excluded_artifact_ids)) {
    const included = new Set(manifest.include.artifact_ids);
    if (manifest.excluded_artifact_ids.some((id) => included.has(id))) errors.push('included and excluded artifact IDs overlap');
  }
  return { valid: errors.length === 0, errors };
}

/** Write canonical JSON bytes (also valid YAML), without a time-dependent field. */
export function writeContextManifest(filePath, manifest) {
  const validation = validateContextManifest(manifest);
  if (!validation.valid) throw new ContextResolutionError('invalid_manifest', validation.errors.join('; '));
  fs.writeFileSync(filePath, canonicalBytes(manifest));
}

/** Compare recorded hashes with the current task files and policy inputs. */
export function verifyContextManifest(manifest, { taskDirectory, policy, rulePaths = [] }) {
  const validation = validateContextManifest(manifest);
  if (!validation.valid) return { status: 'invalid', errors: validation.errors };
  try {
    const index = loadTaskIndex(taskDirectory);
    const current = buildContextManifest({
      index, role: manifest.role, stage: manifest.stage,
      selectors: manifest.selectors || {}, policy, taskDirectory, rulePaths,
    });
    return canonicalBytes(current) === canonicalBytes(manifest)
      ? { status: 'current', errors: [] }
      : { status: 'stale', errors: ['manifest differs from current task inputs'] };
  } catch (error) {
    return { status: 'blocked', errors: [error.message] };
  }
}
