import fs from 'node:fs';
import path from 'node:path';
import { parseDocument } from 'yaml';

import { assertValidTaskIndex, isContainedFile } from './task-index.js';

const LINK_FIELDS = [
  'requirements', 'acceptance_criteria', 'scenarios', 'decisions',
  'constraints', 'artifacts',
];

export class ContextResolutionError extends Error {
  constructor(code, message, ids = []) {
    super(message);
    this.name = 'ContextResolutionError';
    this.code = code;
    this.ids = ids;
  }
}

/** Read and validate only the task index; artifact contents remain unopened. */
export function loadTaskIndex(taskDirectory) {
  const indexPath = path.join(taskDirectory, '00-task.yaml');
  let source;
  try {
    source = fs.readFileSync(indexPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new ContextResolutionError('missing_task_index', `Task index does not exist: ${indexPath}`);
    }
    throw error;
  }

  const document = parseDocument(source, { uniqueKeys: true, strict: true });
  if (document.errors.length) {
    throw new ContextResolutionError(
      'invalid_task_yaml',
      `Invalid task YAML: ${document.errors.map((error) => error.message).join('; ')}`,
    );
  }
  const index = document.toJS();
  assertValidTaskIndex(index);
  return index;
}

function buildLinks(index) {
  const artifacts = new Map(index.artifacts.map((artifact) => [artifact.id, artifact]));
  const objects = new Set(index.requirements || []);
  const neighbors = new Map();
  const artifactLinks = new Map();
  const artifactBacklinks = new Map();

  const addObject = (id) => {
    objects.add(id);
    if (!neighbors.has(id)) neighbors.set(id, new Set());
    if (!artifactLinks.has(id)) artifactLinks.set(id, new Set());
  };
  const linkObjects = (left, right) => {
    addObject(left);
    addObject(right);
    neighbors.get(left).add(right);
    neighbors.get(right).add(left);
  };
  const linkArtifact = (id, artifactId) => {
    addObject(id);
    artifactLinks.get(id).add(artifactId);
    if (!artifactBacklinks.has(artifactId)) artifactBacklinks.set(artifactId, new Set());
    artifactBacklinks.get(artifactId).add(id);
  };

  for (const artifact of index.artifacts) {
    for (const requirementId of artifact.requirements || []) {
      linkArtifact(requirementId, artifact.id);
    }
  }

  for (const records of Object.values(index.traceability || {})) {
    for (const record of records) {
      if (artifacts.has(record.id)) {
        for (const field of LINK_FIELDS) {
          if (field === 'artifacts') continue;
          for (const linkedId of record[field] || []) linkArtifact(linkedId, record.id);
        }
        continue;
      }
      addObject(record.id);
      for (const field of LINK_FIELDS) {
        for (const linkedId of record[field] || []) {
          if (field === 'artifacts') linkArtifact(record.id, linkedId);
          else linkObjects(record.id, linkedId);
        }
      }
    }
  }

  return { artifacts, objects, neighbors, artifactLinks, artifactBacklinks };
}

function collect(index, selectors, options = {}) {
  assertValidTaskIndex(index);
  const ids = Array.isArray(selectors) ? selectors : selectors?.ids;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string' || !id)) {
    throw new ContextResolutionError('invalid_selectors', 'selectors must contain an array of IDs');
  }

  const { artifacts, objects, neighbors, artifactLinks } = buildLinks(index);
  const unknown = [...new Set(ids.filter((id) => !objects.has(id) && !artifacts.has(id)))].sort();
  if (unknown.length) {
    throw new ContextResolutionError('unknown_id', `Unknown IDs: ${unknown.join(', ')}`, unknown);
  }

  const visited = new Set();
  const selectedArtifacts = new Set(ids.filter((id) => artifacts.has(id)));
  const queue = ids.filter((id) => objects.has(id));
  while (queue.length) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);
    for (const artifactId of artifactLinks.get(id) || []) selectedArtifacts.add(artifactId);
    for (const next of neighbors.get(id) || []) if (!visited.has(next)) queue.push(next);
  }

  const expanded = new Set();
  const visiting = new Set();
  const expand = (id) => {
    if (visiting.has(id)) {
      throw new ContextResolutionError('cyclic_members', `Cyclic index members at ${id}`, [id]);
    }
    if (expanded.has(id)) return;
    visiting.add(id);
    const artifact = artifacts.get(id);
    if (!artifact) throw new ContextResolutionError('unknown_artifact', `Unknown artifact: ${id}`, [id]);
    for (const member of artifact.members || []) expand(member);
    visiting.delete(id);
    expanded.add(id);
  };
  for (const id of selectedArtifacts) expand(id);

  const resolved = [...expanded].map((id) => {
    const artifact = artifacts.get(id);
    const normalizedPath = path.posix.normalize(artifact.path);
    if (options.checkPaths) {
      if (!options.baseDirectory) {
        throw new ContextResolutionError('missing_base_directory', 'baseDirectory is required when checking paths');
      }
      if (!isContainedFile(options.baseDirectory, normalizedPath)) {
        throw new ContextResolutionError('missing_artifact_path', `Artifact file is missing: ${artifact.path}`, [id]);
      }
    }
    return { ...artifact, path: normalizedPath };
  });
  resolved.sort((a, b) => a.id.localeCompare(b.id) || a.path.localeCompare(b.path));
  return { linkedIds: [...visited].sort(), artifacts: resolved };
}

/** Resolve an artifact ID or traceability ID without reading artifact contents. */
export function resolveArtifacts(index, selectors, options) {
  return collect(index, selectors, options).artifacts;
}

export function resolveTraceability(index, id, options) {
  const { artifacts, artifactBacklinks } = buildLinks(assertValidTaskIndex(index));
  if (artifacts.has(id)) {
    const linked = [...(artifactBacklinks.get(id) || [])];
    if (linked.length) return collect(index, { ids: linked }, options);
  }
  return collect(index, { ids: [id] }, options);
}
