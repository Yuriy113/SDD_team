import fs from 'node:fs';
import path from 'node:path';

const TASK_STATES = new Set([
  'INTAKE',
  'REQUIREMENTS_DRAFT',
  'REQUIREMENTS_REVIEW',
  'COMMENT_RESOLUTION',
  'HUMAN_APPROVAL',
  'ARCHITECTURE',
  'PLAN_REVIEW',
  'IMPLEMENTATION',
  'CODE_REVIEW',
  'QA',
  'DOCS_SYNC',
  'FINAL_APPROVAL',
  'DONE',
  'BLOCKED',
  'CHANGE_REQUESTED',
  'CANCELLED',
]);

const TASK_LEVELS = new Set(['small', 'medium', 'large']);
const PATH_TYPES = new Set(['file', 'index']);
const TRACEABILITY_SECTIONS = new Set([
  'requirements',
  'acceptance_criteria',
  'scenarios',
  'decisions',
  'constraints',
  'artifacts',
]);

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;
const isStringArray = (value) => Array.isArray(value) && value.every((item) => isNonEmptyString(item));

const addError = (errors, code, location, message) => {
  errors.push({ code, location, message });
};

const requireString = (value, location, errors) => {
  if (!isNonEmptyString(value)) {
    addError(errors, 'required_string', location, 'must be a non-empty string');
    return false;
  }
  return true;
};

const validateRelativePath = (value, location, errors) => {
  if (!requireString(value, location, errors)) return false;
  if (value.includes('\\') || path.posix.isAbsolute(value) || /^[A-Za-z]:[\\/]/.test(value)) {
    addError(errors, 'invalid_path', location, 'must be a relative POSIX path');
    return false;
  }
  const normalized = path.posix.normalize(value);
  if (normalized === '.' || normalized === '..' || normalized.startsWith('../')) {
    addError(errors, 'path_traversal', location, 'must not escape the task directory');
    return false;
  }
  return true;
};

const validateReferenceArray = (value, location, knownArtifactIds, errors) => {
  if (!isStringArray(value)) {
    addError(errors, 'invalid_references', location, 'must be an array of non-empty IDs');
    return;
  }
  const seen = new Set();
  for (const id of value) {
    if (seen.has(id)) addError(errors, 'duplicate_reference', location, `duplicate reference: ${id}`);
    seen.add(id);
    if (!knownArtifactIds.has(id)) {
      addError(errors, 'unknown_artifact', location, `unknown artifact ID: ${id}`);
    }
  }
};

export function isContainedFile(baseDirectory, relativePath) {
  try {
    const base = fs.realpathSync(baseDirectory);
    const target = fs.realpathSync(path.resolve(base, relativePath));
    return target.startsWith(`${base}${path.sep}`) && fs.statSync(target).isFile();
  } catch {
    return false;
  }
}

/**
 * Validate the parsed contents of a task's 00-task.yaml index.
 *
 * Parsing YAML is intentionally outside this function so the framework keeps
 * the validator dependency-free and callers can choose their YAML parser.
 */
export function validateTaskIndex(index, { baseDirectory, checkPaths = false } = {}) {
  const errors = [];

  if (!isRecord(index)) {
    return { valid: false, errors: [{ code: 'invalid_document', location: '$', message: 'must be an object' }] };
  }

  for (const field of ['id', 'title', 'owner', 'autonomy']) {
    requireString(index[field], field, errors);
  }
  if (index.schema_version !== 1) {
    addError(errors, 'unsupported_schema_version', 'schema_version', 'must equal 1');
  }
  if (!TASK_LEVELS.has(index.level)) {
    addError(errors, 'invalid_level', 'level', `must be one of: ${[...TASK_LEVELS].join(', ')}`);
  }
  if (!TASK_STATES.has(index.state)) {
    addError(errors, 'invalid_state', 'state', `unknown task state: ${String(index.state)}`);
  }
  if (!isStringArray(index.requirements)) {
    addError(errors, 'invalid_requirements', 'requirements', 'must be an array of requirement IDs');
  }

  if (!Array.isArray(index.artifacts)) {
    addError(errors, 'missing_artifacts', 'artifacts', 'must be an array');
    return { valid: false, errors };
  }

  const artifactIds = new Set();
  for (const [indexPosition, artifact] of index.artifacts.entries()) {
    const location = `artifacts[${indexPosition}]`;
    if (!isRecord(artifact)) {
      addError(errors, 'invalid_artifact', location, 'must be an object');
      continue;
    }

    for (const field of ['id', 'kind', 'path_type', 'path', 'status']) {
      requireString(artifact[field], `${location}.${field}`, errors);
    }
    if (artifactIds.has(artifact.id)) {
      addError(errors, 'duplicate_artifact_id', `${location}.id`, `duplicate artifact ID: ${artifact.id}`);
    }
    artifactIds.add(artifact.id);

    if (!PATH_TYPES.has(artifact.path_type)) {
      addError(errors, 'invalid_path_type', `${location}.path_type`, 'must be file or index');
    }
    validateRelativePath(artifact.path, `${location}.path`, errors);
    if (!Number.isInteger(artifact.artifact_schema_version) || artifact.artifact_schema_version < 1) {
      addError(errors, 'invalid_artifact_schema_version', `${location}.artifact_schema_version`, 'must be a positive integer');
    }
    if (!(Number.isInteger(artifact.version) || isNonEmptyString(artifact.version))) {
      addError(errors, 'invalid_artifact_version', `${location}.version`, 'must be a positive integer or non-empty string');
    }
    if (artifact.path_type === 'index' && !isStringArray(artifact.members)) {
      addError(errors, 'missing_index_members', `${location}.members`, 'index artifacts must list members explicitly');
    }
    if (artifact.path_type === 'file' && artifact.members !== undefined) {
      addError(errors, 'unexpected_index_members', `${location}.members`, 'file artifacts must not define members');
    }
    if (artifact.requirements !== undefined && !isStringArray(artifact.requirements)) {
      addError(errors, 'invalid_artifact_requirements', `${location}.requirements`, 'must be an array of requirement IDs');
    }

    if (checkPaths && baseDirectory && isNonEmptyString(artifact.path)) {
      if (!isContainedFile(baseDirectory, artifact.path)) {
        addError(errors, 'missing_artifact_path', `${location}.path`, `file is missing or outside task directory: ${artifact.path}`);
      }
    }
  }

  for (const [indexPosition, artifact] of index.artifacts.entries()) {
    if (!isRecord(artifact) || artifact.path_type !== 'index' || !Array.isArray(artifact.members)) continue;
    validateReferenceArray(artifact.members, `artifacts[${indexPosition}].members`, artifactIds, errors);
  }

  if (index.traceability !== undefined) {
    if (!isRecord(index.traceability)) {
      addError(errors, 'invalid_traceability', 'traceability', 'must be an object');
    } else {
      for (const [section, records] of Object.entries(index.traceability)) {
        if (!TRACEABILITY_SECTIONS.has(section)) {
          addError(errors, 'unknown_traceability_section', `traceability.${section}`, 'unsupported traceability section');
          continue;
        }
        if (!Array.isArray(records)) {
          addError(errors, 'invalid_traceability_section', `traceability.${section}`, 'must be an array');
          continue;
        }
        for (const [recordPosition, record] of records.entries()) {
          const location = `traceability.${section}[${recordPosition}]`;
          if (!isRecord(record)) {
            addError(errors, 'invalid_traceability_record', location, 'must be an object');
            continue;
          }
          requireString(record.id, `${location}.id`, errors);
          if (record.artifacts !== undefined) {
            validateReferenceArray(record.artifacts, `${location}.artifacts`, artifactIds, errors);
          }
        }
      }
      const declared = {
        requirements: new Set(index.requirements || []),
        acceptance_criteria: new Set(Array.isArray(index.traceability.acceptance_criteria) ? index.traceability.acceptance_criteria.map((record) => record?.id) : []),
        scenarios: new Set(Array.isArray(index.traceability.scenarios) ? index.traceability.scenarios.map((record) => record?.id) : []),
        decisions: new Set(Array.isArray(index.traceability.decisions) ? index.traceability.decisions.map((record) => record?.id) : []),
        constraints: new Set(Array.isArray(index.traceability.constraints) ? index.traceability.constraints.map((record) => record?.id) : []),
        artifacts: artifactIds,
      };
      for (const record of Array.isArray(index.traceability.requirements) ? index.traceability.requirements : []) {
        if (isRecord(record) && Array.isArray(record.acceptance_criteria)) {
          for (const id of record.acceptance_criteria) declared.acceptance_criteria.add(id);
        }
      }
      for (const [section, records] of Object.entries(index.traceability)) {
        if (!TRACEABILITY_SECTIONS.has(section) || !Array.isArray(records)) continue;
        for (const [position, record] of records.entries()) {
          if (!isRecord(record)) continue;
          if (!declared[section].has(record.id)) {
            addError(errors, 'undeclared_traceability_id', `traceability.${section}[${position}].id`, `undeclared ID: ${record.id}`);
          }
          for (const field of TRACEABILITY_SECTIONS) {
            const links = record[field];
            if (links === undefined || field === 'artifacts') continue;
            const location = `traceability.${section}[${position}].${field}`;
            if (!isStringArray(links)) {
              addError(errors, 'invalid_traceability_links', location, 'must be an array of non-empty IDs');
              continue;
            }
            for (const id of links) {
              if (!declared[field].has(id)) addError(errors, 'unknown_traceability_id', location, `unknown ${field} ID: ${id}`);
            }
          }
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export class TaskIndexValidationError extends Error {
  constructor(errors) {
    super(`Invalid task index: ${errors.map((error) => `${error.location} ${error.message}`).join('; ')}`);
    this.name = 'TaskIndexValidationError';
    this.errors = errors;
  }
}

export function assertValidTaskIndex(index, options) {
  const result = validateTaskIndex(index, options);
  if (!result.valid) throw new TaskIndexValidationError(result.errors);
  return index;
}

export { TASK_LEVELS, TASK_STATES, PATH_TYPES };
