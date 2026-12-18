import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseDocument } from 'yaml';

import {
  ContextResolutionError,
  loadTaskIndex as defaultLoadTaskIndex,
} from './artifact-resolver.js';
import { validateContextPolicy } from './context-selector.js';
import {
  buildContextManifest as defaultBuildContextManifest,
  validateContextManifest as defaultValidateContextManifest,
} from './context-manifest.js';
import { TaskIndexValidationError } from './task-index.js';

const OPTION_FLAGS = new Map([
  ['--task', 'task'],
  ['--role', 'role'],
  ['--stage', 'stage'],
  ['--policy', 'policy'],
  ['--ids', 'ids'],
  ['--rules', 'rules'],
]);

const REQUIRED_OPTIONS = [
  ['--task', 'task'],
  ['--role', 'role'],
  ['--stage', 'stage'],
  ['--policy', 'policy'],
];

export class RoleContextArgumentError extends Error {
  constructor(message) {
    super(message);
    this.name = 'RoleContextArgumentError';
  }
}

class RoleContextPathError extends Error {
  constructor(code, message, pathValue) {
    super(message);
    this.name = 'RoleContextPathError';
    this.code = code;
    this.pathValue = pathValue;
  }
}

const errorMessage = (error) => {
  if (error instanceof Error && typeof error.message === 'string') return error.message;
  return String(error);
};

const sha256Hex = (bytes) => createHash('sha256').update(bytes).digest('hex');

function splitCommaList(flag, rawValue) {
  if (typeof rawValue !== 'string') {
    throw new RoleContextArgumentError(`Invalid value for option: ${flag}`);
  }
  const entries = rawValue.split(',').map((entry) => entry.trim());
  if (entries.some((entry) => entry.length === 0)) {
    throw new RoleContextArgumentError(`Empty list item in option: ${flag}`);
  }
  return entries;
}

function parseIdsOption(rawValue, flag = '--ids') {
  const entries = splitCommaList(flag, rawValue);
  const seen = new Set();
  for (const entry of entries) {
    if (seen.has(entry)) {
      throw new RoleContextArgumentError(`Duplicate selector ID in option: ${flag}: ${entry}`);
    }
    seen.add(entry);
  }
  return [...entries].sort();
}

function normalizeRuleEntry(entry) {
  const slashValue = entry.replace(/\\/g, '/');
  if (
    slashValue.length === 0 ||
    slashValue === '.' ||
    slashValue.startsWith('/') ||
    /^[A-Za-z]:\//.test(slashValue) ||
    slashValue.includes('\\')
  ) {
    throw new RoleContextPathError('invalid_path', `Invalid relative path: ${slashValue}`, slashValue);
  }
  const normalized = path.posix.normalize(slashValue);
  if (normalized === '.') {
    throw new RoleContextPathError('invalid_path', `Invalid relative path: ${slashValue}`, slashValue);
  }
  if (normalized === '..' || normalized.startsWith('../')) {
    throw new RoleContextPathError('path_traversal', `Path escapes task directory: ${slashValue}`, normalized);
  }
  return normalized;
}

export function parseCliArguments(argv) {
  if (!Array.isArray(argv)) {
    throw new RoleContextArgumentError('Arguments must be an array');
  }
  const values = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (typeof token !== 'string' || !token.startsWith('-')) {
      throw new RoleContextArgumentError(`Unexpected positional argument: ${String(token)}`);
    }
    let flag;
    let value;
    const equals = token.indexOf('=');
    if (token.startsWith('--') && equals !== -1) {
      flag = token.slice(0, equals);
      value = token.slice(equals + 1);
      if (!OPTION_FLAGS.has(flag)) {
        throw new RoleContextArgumentError(`Unknown option: ${flag}`);
      }
      if (value.length === 0) {
        throw new RoleContextArgumentError(`Empty value for option: ${flag}`);
      }
    } else {
      flag = token;
      if (!OPTION_FLAGS.has(flag)) {
        throw new RoleContextArgumentError(`Unknown option: ${flag}`);
      }
      if (index + 1 >= argv.length) {
        throw new RoleContextArgumentError(`Missing value for option: ${flag}`);
      }
      const candidate = argv[index + 1];
      if (typeof candidate !== 'string' || candidate.startsWith('-')) {
        throw new RoleContextArgumentError(`Missing value for option: ${flag}`);
      }
      if (candidate.length === 0) {
        throw new RoleContextArgumentError(`Empty value for option: ${flag}`);
      }
      value = candidate;
      index += 1;
    }
    const key = OPTION_FLAGS.get(flag);
    if (Object.hasOwn(values, key)) {
      throw new RoleContextArgumentError(`Duplicate option: ${flag}`);
    }
    values[key] = value;
  }
  for (const [flag, key] of REQUIRED_OPTIONS) {
    if (!Object.hasOwn(values, key)) {
      throw new RoleContextArgumentError(`Missing required option: ${flag}`);
    }
  }
  if (Object.hasOwn(values, 'ids')) {
    parseIdsOption(values.ids);
  }
  if (Object.hasOwn(values, 'rules')) {
    splitCommaList('--rules', values.rules);
  }
  return values;
}

function normalizeRawOptions(rawOptions) {
  if (rawOptions === null || typeof rawOptions !== 'object' || Array.isArray(rawOptions)) {
    throw new RoleContextArgumentError('Options must be an object');
  }
  for (const [flag, key] of REQUIRED_OPTIONS) {
    if (!Object.hasOwn(rawOptions, key) || rawOptions[key] === undefined || rawOptions[key] === null) {
      throw new RoleContextArgumentError(`Missing required option: ${flag}`);
    }
    if (typeof rawOptions[key] !== 'string') {
      throw new RoleContextArgumentError(`Invalid value for option: ${flag}`);
    }
    if (rawOptions[key].length === 0) {
      throw new RoleContextArgumentError(`Empty value for option: ${flag}`);
    }
  }
  const options = {
    task: rawOptions.task,
    role: rawOptions.role,
    stage: rawOptions.stage,
    policy: rawOptions.policy,
  };
  if (rawOptions.ids !== undefined && rawOptions.ids !== null) {
    options.ids = parseIdsOption(rawOptions.ids);
  }
  if (rawOptions.rules !== undefined && rawOptions.rules !== null) {
    const entries = splitCommaList('--rules', rawOptions.rules);
    const normalized = entries.map((entry) => normalizeRuleEntry(entry));
    options.rules = [...new Set(normalized)].sort();
  }
  return options;
}

function createDiagnostic(code, message, { ids, path: diagnosticPath } = {}) {
  const diagnostic = { code, message: typeof message === 'string' ? message : String(message) };
  if (Array.isArray(ids) && ids.length > 0) {
    diagnostic.ids = ids.map((id) => String(id));
  }
  if (typeof diagnosticPath === 'string' && diagnosticPath.length > 0) {
    diagnostic.path = diagnosticPath;
  }
  return diagnostic;
}

function failureFromDiagnostic(diagnostic) {
  const invalid = diagnostic.code === 'invalid_arguments';
  return {
    exitCode: invalid ? 2 : 1,
    payload: { status: invalid ? 'invalid' : 'blocked', diagnostics: [diagnostic] },
  };
}

function failure(code, message, extra = {}) {
  return failureFromDiagnostic(createDiagnostic(code, message, extra));
}

function normalizeReportedPath(value, keepAsIs = false) {
  const slash = String(value).replace(/\\/g, '/');
  if (keepAsIs) return slash;
  const normalized = path.posix.normalize(slash);
  return normalized === '.' ? slash : normalized;
}

function extractPathFromMessage(message) {
  if (typeof message !== 'string') return undefined;
  const patterns = [
    ['Missing file: ', false],
    ['Artifact file is missing: ', false],
    ['Invalid relative path: ', true],
    ['Path escapes task directory or is not a file: ', false],
    ['Path escapes task directory: ', false],
  ];
  for (const [prefix, keepAsIs] of patterns) {
    if (message.startsWith(prefix)) {
      return normalizeReportedPath(message.slice(prefix.length), keepAsIs);
    }
  }
  return undefined;
}

function extractIndexArtifactPath(taskDirectory, location) {
  try {
    const match = /^artifacts\[(\d+)\]\.path$/.exec(location || '');
    if (!match) return undefined;
    const source = fs.readFileSync(path.join(taskDirectory, '00-task.yaml'), 'utf8');
    const document = parseDocument(source, { uniqueKeys: true, strict: true });
    if (document.errors.length > 0) return undefined;
    const index = document.toJS();
    const value = index?.artifacts?.[Number(match[1])]?.path;
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

function mapLibraryError(error, { rawPolicy } = {}) {
  const code = error && typeof error === 'object' ? error.code : undefined;
  const ids = Array.isArray(error?.ids) ? error.ids : undefined;
  const message = errorMessage(error);
  switch (code) {
    case 'missing_task_index':
      return failure('missing_task_index', 'Task index does not exist: 00-task.yaml', { path: '00-task.yaml' });
    case 'invalid_task_yaml':
      return failure('invalid_task_yaml', message || 'Invalid task index: 00-task.yaml', { path: '00-task.yaml' });
    case 'invalid_policy':
      return failure('invalid_policy', message || `Invalid policy: ${rawPolicy}`, { path: rawPolicy });
    case 'unknown_role_stage':
      return failure('unknown_role_stage', message, { ids });
    case 'unknown_kind':
      return failure('unknown_kind', message, { ids });
    case 'invalid_selectors':
      return failure('invalid_selectors', message, { ids });
    case 'unknown_id':
      return failure('unknown_id', message, { ids });
    case 'missing_artifact_path':
      return failure('missing_artifact_path', message, { ids, path: extractPathFromMessage(message) });
    case 'invalid_path':
      return failure('invalid_path', message, { ids, path: extractPathFromMessage(message) });
    case 'path_traversal':
      return failure('path_traversal', message, { ids, path: extractPathFromMessage(message) });
    case 'cyclic_members':
      return failure('cyclic_members', message, { ids });
    case 'invalid_manifest':
      return failure('invalid_manifest', message, { ids, path: extractPathFromMessage(message) });
    case 'stale_task_index':
      return failure('invalid_manifest', 'Task index changed during delivery: 00-task.yaml', { path: '00-task.yaml' });
    case 'unknown_artifact':
      return failure('invalid_task_yaml', message || 'Task index references an unknown artifact', { path: '00-task.yaml' });
    case 'missing_task_directory':
    case 'missing_base_directory':
      return failure('internal_error', message || 'Missing task directory');
    default:
      return failure('internal_error', message || 'Unexpected role context error');
  }
}

function readIndex(taskDirectory, deps) {
  try {
    return { ok: true, index: deps.loadTaskIndex(taskDirectory) };
  } catch (error) {
    if (error instanceof TaskIndexValidationError || error?.name === 'TaskIndexValidationError') {
      const errors = Array.isArray(error.errors) ? error.errors : [];
      const pathError = errors.find(
        (entry) => entry?.code === 'invalid_path' || entry?.code === 'path_traversal',
      );
      if (pathError) {
        const rawValue = extractIndexArtifactPath(taskDirectory, pathError.location);
        if (pathError.code === 'path_traversal') {
          const offendingPath = rawValue === undefined ? '00-task.yaml' : normalizeReportedPath(rawValue);
          return {
            ok: false,
            result: failure('path_traversal', `Path escapes task directory: ${offendingPath}`, { path: offendingPath }),
          };
        }
        const offendingPath = rawValue === undefined ? '00-task.yaml' : normalizeReportedPath(rawValue, true);
        return {
          ok: false,
          result: failure('invalid_path', `Invalid relative path: ${offendingPath}`, { path: offendingPath }),
        };
      }
      const message = error instanceof Error
        ? error.message
        : `Invalid task index: ${errors.map((entry) => `${entry.location} ${entry.message}`).join('; ')}`;
      return { ok: false, result: failure('invalid_task_yaml', message, { path: '00-task.yaml' }) };
    }
    if (error instanceof ContextResolutionError || error?.name === 'ContextResolutionError') {
      if (error.code === 'missing_task_index') {
        return {
          ok: false,
          result: failure('missing_task_index', 'Task index does not exist: 00-task.yaml', { path: '00-task.yaml' }),
        };
      }
      if (error.code === 'invalid_task_yaml') {
        return { ok: false, result: failure('invalid_task_yaml', errorMessage(error), { path: '00-task.yaml' }) };
      }
      return { ok: false, result: mapLibraryError(error) };
    }
    if (error?.code === 'ENOENT' || error?.code === 'ENOTDIR') {
      return {
        ok: false,
        result: failure('missing_task_index', 'Task index does not exist: 00-task.yaml', { path: '00-task.yaml' }),
      };
    }
    if (typeof error?.code === 'string' && /^E[A-Z0-9]+$/.test(error.code)) {
      return {
        ok: false,
        result: failure('io_error', 'Failed to read task index: 00-task.yaml', { path: '00-task.yaml' }),
      };
    }
    if (typeof error?.name === 'string' && /yaml/i.test(error.name)) {
      return { ok: false, result: failure('invalid_task_yaml', errorMessage(error), { path: '00-task.yaml' }) };
    }
    return { ok: false, result: failure('internal_error', errorMessage(error)) };
  }
}

function loadPolicy(policyPath, rawPolicy, deps) {
  let source;
  try {
    source = deps.readPolicyFile(policyPath);
  } catch {
    return { ok: false, result: failure('invalid_policy', `Policy file is not readable: ${rawPolicy}`, { path: rawPolicy }) };
  }
  if (Buffer.isBuffer(source)) source = source.toString('utf8');
  if (typeof source !== 'string') {
    return { ok: false, result: failure('invalid_policy', `Policy file is not readable: ${rawPolicy}`, { path: rawPolicy }) };
  }
  let policy;
  try {
    const document = parseDocument(source, { uniqueKeys: true, strict: true });
    if (document.errors.length > 0) {
      const details = document.errors.map((error) => error.message).join('; ');
      return {
        ok: false,
        result: failure('invalid_policy', `Invalid policy YAML: ${details}`, { path: rawPolicy }),
      };
    }
    policy = document.toJS();
  } catch (error) {
    return {
      ok: false,
      result: failure('invalid_policy', `Invalid policy YAML: ${errorMessage(error)}`, { path: rawPolicy }),
    };
  }
  const validation = validateContextPolicy(policy);
  if (!validation.valid) {
    return {
      ok: false,
      result: failure('invalid_policy', `Invalid policy: ${validation.errors.join('; ')}`, { path: rawPolicy }),
    };
  }
  return { ok: true, policy };
}

function readContainedArtifact(taskDirectory, relativePath) {
  if (
    typeof relativePath !== 'string' ||
    relativePath.length === 0 ||
    path.isAbsolute(relativePath) ||
    relativePath.includes('\\') ||
    /^[A-Za-z]:\//.test(relativePath)
  ) {
    throw new ContextResolutionError('invalid_path', `Invalid relative path: ${relativePath}`);
  }
  const base = fs.realpathSync(taskDirectory);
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

const defaultReadPolicyFile = (policyPath) => fs.readFileSync(policyPath, 'utf8');

function findOffendingManifestPath(manifest, errors) {
  const candidates = [];
  const push = (value) => {
    if (typeof value === 'string' && value.length > 0 && !candidates.includes(value)) candidates.push(value);
  };
  for (const value of manifest?.include?.paths || []) push(value);
  for (const entry of manifest?.artifact_hashes || []) push(entry?.path);
  for (const entry of manifest?.snapshot?.rules || []) push(entry?.path);
  for (const message of errors) {
    if (typeof message !== 'string') continue;
    for (const candidate of candidates) {
      if (message.includes(candidate)) return candidate;
    }
  }
  return undefined;
}

export function executeRoleContext(rawOptions, { cwd = process.cwd(), deps = {} } = {}) {
  try {
    const overrides = deps && typeof deps === 'object' ? deps : {};
    const resolvedDeps = {
      loadTaskIndex: overrides.loadTaskIndex ?? defaultLoadTaskIndex,
      readPolicyFile: overrides.readPolicyFile ?? defaultReadPolicyFile,
      buildContextManifest: overrides.buildContextManifest ?? defaultBuildContextManifest,
      validateContextManifest: overrides.validateContextManifest ?? defaultValidateContextManifest,
      readArtifactFile: overrides.readArtifactFile ?? readContainedArtifact,
    };

    let options;
    try {
      options = normalizeRawOptions(rawOptions);
    } catch (error) {
      if (error instanceof RoleContextArgumentError) {
        return failure('invalid_arguments', error.message);
      }
      if (error instanceof RoleContextPathError) {
        return failure(error.code, error.message, { path: error.pathValue });
      }
      return failure('internal_error', errorMessage(error));
    }

    const taskDirectory = path.resolve(cwd, options.task);
    const policyPath = path.resolve(cwd, options.policy);

    const indexResult = readIndex(taskDirectory, resolvedDeps);
    if (!indexResult.ok) return indexResult.result;

    const policyResult = loadPolicy(policyPath, options.policy, resolvedDeps);
    if (!policyResult.ok) return policyResult.result;

    const selectors = options.ids ? { ids: options.ids } : {};
    const rulePaths = options.rules ?? [];

    let manifest;
    try {
      manifest = resolvedDeps.buildContextManifest({
        index: indexResult.index,
        role: options.role,
        stage: options.stage,
        selectors,
        policy: policyResult.policy,
        taskDirectory,
        rulePaths,
      });
    } catch (error) {
      if (error instanceof TaskIndexValidationError || error?.name === 'TaskIndexValidationError') {
        const mapped = readIndex(taskDirectory, {
          loadTaskIndex: () => { throw error; },
        });
        if (!mapped.ok) return mapped.result;
      }
      return mapLibraryError(error, { rawPolicy: options.policy });
    }

    let manifestValidation;
    try {
      manifestValidation = resolvedDeps.validateContextManifest(manifest);
    } catch (error) {
      return failure('invalid_manifest', errorMessage(error));
    }
    if (!manifestValidation || manifestValidation.valid !== true) {
      const errors = Array.isArray(manifestValidation?.errors) && manifestValidation.errors.length > 0
        ? manifestValidation.errors
        : ['Manifest validation failed'];
      const offendingPath = findOffendingManifestPath(manifest, errors);
      return failure('invalid_manifest', errors.map((entry) => String(entry)).join('; '), { path: offendingPath });
    }

    const includePaths = Array.isArray(manifest?.include?.paths) ? manifest.include.paths : [];
    const hashEntries = Array.isArray(manifest?.artifact_hashes) ? manifest.artifact_hashes : [];
    const expectedHashes = new Map(
      hashEntries
        .filter((entry) => entry && typeof entry.path === 'string')
        .map((entry) => [entry.path, entry.sha256]),
    );
    const artifacts = [];
    for (const artifactPath of includePaths) {
      let bytes;
      try {
        bytes = resolvedDeps.readArtifactFile(taskDirectory, artifactPath);
      } catch (error) {
        if (error instanceof ContextResolutionError || error?.name === 'ContextResolutionError') {
          return mapLibraryError(error, { rawPolicy: options.policy });
        }
        const normalizedPath = normalizeReportedPath(artifactPath);
        if (error?.code === 'ENOENT') {
          return failure('missing_artifact_path', `Missing file: ${normalizedPath}`, { path: normalizedPath });
        }
        return failure('io_error', `Failed to read file: ${normalizedPath}`, { path: normalizedPath });
      }
      let buffer;
      if (Buffer.isBuffer(bytes)) buffer = bytes;
      else if (typeof bytes === 'string') buffer = Buffer.from(bytes, 'utf8');
      else if (bytes === undefined || bytes === null) buffer = Buffer.alloc(0);
      else buffer = Buffer.from(bytes);
      const actualHash = sha256Hex(buffer);
      const expectedHash = expectedHashes.get(artifactPath);
      if (!expectedHash || actualHash !== expectedHash) {
        const normalizedPath = normalizeReportedPath(artifactPath);
        return failure('invalid_manifest', `Artifact content hash mismatch: ${normalizedPath}`, { path: normalizedPath });
      }
      artifacts.push({ path: artifactPath, sha256: actualHash, content: buffer.toString('utf8') });
    }

    return { exitCode: 0, payload: { status: 'current', manifest, artifacts } };
  } catch (error) {
    return failure('internal_error', errorMessage(error));
  }
}

export function createRoleContextExecutor(deps = {}) {
  return (rawOptions, { cwd } = {}) => executeRoleContext(rawOptions, { cwd, deps });
}

export function runRoleContextCli(argv, { cwd = process.cwd(), stdout = process.stdout } = {}) {
  let result;
  try {
    const rawOptions = parseCliArguments(argv);
    result = executeRoleContext(rawOptions, { cwd });
  } catch (error) {
    if (error instanceof RoleContextArgumentError) {
      result = failure('invalid_arguments', error.message);
    } else {
      result = failure('internal_error', errorMessage(error));
    }
  }
  stdout.write(`${JSON.stringify(result.payload)}\n`);
  return result;
}

const isMainModule = () => {
  if (!process.argv[1]) return false;
  try {
    return import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
  } catch {
    return false;
  }
};

if (isMainModule()) {
  try {
    const { exitCode } = runRoleContextCli(process.argv.slice(2));
    process.exitCode = exitCode;
  } catch (error) {
    const payload = {
      status: 'blocked',
      diagnostics: [{ code: 'internal_error', message: errorMessage(error) }],
    };
    process.stdout.write(`${JSON.stringify(payload)}\n`);
    process.exitCode = 1;
  }
}
