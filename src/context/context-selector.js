import { resolveArtifacts, ContextResolutionError } from './artifact-resolver.js';

export const KNOWN_KINDS = new Set([
  'requirements', 'scenarios', 'data-model', 'constraints', 'decisions',
  'architecture', 'contracts', 'implementation', 'tests', 'qa-report',
  'changelog', 'review-resolution', 'approval', 'plan-verification',
]);

const validKinds = (value) => Array.isArray(value) && value.every((kind) => typeof kind === 'string' && KNOWN_KINDS.has(kind));

export function validateContextPolicy(policy) {
  const errors = [];
  if (!policy || typeof policy !== 'object' || Array.isArray(policy)) {
    return { valid: false, errors: ['policy must be an object'] };
  }
  if (policy.schema_version !== 1) errors.push('schema_version must equal 1');
  if (typeof policy.policy_id !== 'string' || !policy.policy_id) errors.push('policy_id is required');
  if (!Array.isArray(policy.rules)) errors.push('rules must be an array');
  else {
    const seen = new Set();
    for (const [position, rule] of policy.rules.entries()) {
      const location = `rules[${position}]`;
      if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
        errors.push(`${location} must be an object`);
        continue;
      }
      if (typeof rule.role !== 'string' || !rule.role) errors.push(`${location}.role is required`);
      if (typeof rule.stage !== 'string' || !rule.stage) errors.push(`${location}.stage is required`);
      const key = `${rule.role}\0${rule.stage}`;
      if (seen.has(key)) errors.push(`${location} duplicates role/stage`);
      seen.add(key);
      if (!validKinds(rule.allow_kinds)) errors.push(`${location}.allow_kinds contains an unknown kind`);
      if (rule.deny_kinds !== undefined && !validKinds(rule.deny_kinds)) errors.push(`${location}.deny_kinds contains an unknown kind`);
    }
  }
  return { valid: errors.length === 0, errors };
}

/** Apply role/stage policy, then narrow by explicit linked IDs. */
export function selectContextArtifacts({ index, role, stage, selectors = {}, policy }) {
  const validation = validateContextPolicy(policy);
  if (!validation.valid) {
    throw new ContextResolutionError('invalid_policy', validation.errors.join('; '));
  }
  const rule = policy.rules.find((entry) => entry.role === role && entry.stage === stage);
  if (!rule) {
    throw new ContextResolutionError('unknown_role_stage', `No policy rule for ${role}/${stage}`);
  }
  const unknownKinds = [...new Set(index.artifacts.map((artifact) => artifact.kind).filter((kind) => !KNOWN_KINDS.has(kind)))];
  if (unknownKinds.length) {
    throw new ContextResolutionError('unknown_kind', `Unknown artifact kinds: ${unknownKinds.join(', ')}`);
  }
  if (!selectors || typeof selectors !== 'object' || Array.isArray(selectors)) {
    throw new ContextResolutionError('invalid_selectors', 'selectors must be an object');
  }
  if (Object.keys(selectors).some((key) => key !== 'ids')) {
    throw new ContextResolutionError('invalid_selectors', 'Only ids selectors are supported');
  }
  const allowed = new Set(rule.allow_kinds);
  const denied = new Set(rule.deny_kinds || []);
  let candidates = index.artifacts.filter((artifact) => allowed.has(artifact.kind) && !denied.has(artifact.kind));
  if (selectors.ids !== undefined) {
    const selected = new Set(resolveArtifacts(index, { ids: selectors.ids }).map((artifact) => artifact.id));
    candidates = candidates.filter((artifact) => selected.has(artifact.id));
  }
  return candidates.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
}
