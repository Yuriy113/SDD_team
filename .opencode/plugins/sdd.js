/**
 * SDD Framework plugin for OpenCode.
 *
 * Dual-compatible with OpenCode V1 and V2:
 * - V1 loads the named export `SddPlugin` (config hook registers skills path,
 *   experimental.chat.messages.transform injects the bootstrap).
 * - V2 loads the default export `{ id, setup }` (ctx.skill.transform registers
 *   skills; ctx.session.hook injects the bootstrap on context/compaction/generate).
 *
 * Static imports use only Node built-ins; the role context adapter and
 * OpenCode plugin SDK are loaded lazily and guarded.
 */

import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const skillsDir = path.resolve(__dirname, '../../.agents/skills');
const agentsFile = path.resolve(__dirname, '../../.agents/AGENTS.md');

const BOOTSTRAP_MARKER = '<EXTREMELY_IMPORTANT>\nYou have Spec-Driven Development skills.';

const extractAndStripFrontmatter = (content) => {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { frontmatter: {}, content };
  const frontmatter = {};
  let lastKey = null;
  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.replace(/\r$/, '');
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && !/^\s/.test(line)) {
      const key = line.slice(0, colonIdx).trim();
      const value = line.slice(colonIdx + 1).trim();
      frontmatter[key] = /^(>[+-]?|\|[+-]?)$/.test(value) ? '' : value;
      lastKey = key;
    } else if (lastKey !== null && line.trim() !== '') {
      frontmatter[lastKey] = `${frontmatter[lastKey]} ${line.trim()}`.trim();
    }
  }
  for (const key of Object.keys(frontmatter)) {
    frontmatter[key] = frontmatter[key].replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  return { frontmatter, content: match[2] };
};

export const V1_MAPPING = `**Tool Mapping for OpenCode (V1):**
- Create/update todos → \`todowrite\`
- Subagent work → \`task\` with \`subagent_type: "general"\` (use fresh contexts for independent reviews)
- Invoke a skill → \`skill\` tool with bare skill id (e.g. \`spec-driven-development\`, \`backend-tdd\`)
- Read files → \`read\`; edit files → \`apply_patch\` when available, otherwise \`write\`/\`edit\`; delete via \`bash\`
- Run shell commands → \`bash\`
- Search → \`grep\`, \`glob\`; fetch URL → \`webfetch\`

Use OpenCode's native \`skill\` tool to list and load skills.`;

export const V2_MAPPING = `**Tool Mapping for OpenCode (V2):**
- Create/update todos → \`todowrite\` when available (\`experimental.todo\`); otherwise track the plan in a markdown file
- Subagent work → \`subagent\` with \`agent: "general"\` (use fresh contexts for independent reviews; pass \`sessionID\` to continue)
- Invoke a skill → \`skill\` tool with bare skill id (e.g. \`spec-driven-development\`, \`backend-tdd\`)
- Read files → \`read\`; edit files → \`patch\` with \`patchText\` when available, otherwise \`write\`/\`edit\`; delete via \`shell\`
- Run shell commands → \`shell\`; search → \`grep\`, \`glob\`; fetch → \`webfetch\`; search web → \`websearch\`

Use OpenCode's native \`skill\` tool to list and load skills.`;

const _bootstrapCache = new Map();

const getBootstrapContent = (mapping) => {
  if (_bootstrapCache.has(mapping)) return _bootstrapCache.get(mapping);
  let instructions = '';
  try {
    if (fs.existsSync(agentsFile)) {
      instructions = fs.readFileSync(agentsFile, 'utf8').trim();
    }
  } catch (error) {
    console.error('[sdd-framework] failed to read AGENTS.md:', error);
  }
  const body = instructions || `For any feature, bugfix, refactor, or behavior change, load the \`spec-driven-development\` skill and follow its workflow. Do not start implementation before required approvals.`;

  const bootstrap = `${BOOTSTRAP_MARKER}

**IMPORTANT: The SDD bootstrap is already loaded below. Do NOT call the skill tool to load "spec-driven-development" before reading this, unless you need its full workflow details — load it as needed to follow the SDD lifecycle.**

${body}

${mapping}
</EXTREMELY_IMPORTANT>`;
  _bootstrapCache.set(mapping, bootstrap);
  return bootstrap;
};

const CHILD_SESSION_CACHE_MAX = 512;
const _childSessionCache = new Map();

const cacheChildSession = (sessionID, isChild) => {
  if (_childSessionCache.size >= CHILD_SESSION_CACHE_MAX) {
    let toDrop = Math.ceil(CHILD_SESSION_CACHE_MAX / 4);
    for (const key of _childSessionCache.keys()) {
      if (toDrop-- <= 0) break;
      _childSessionCache.delete(key);
    }
  }
  _childSessionCache.set(sessionID, isChild);
};

const isChildSession = async (fetchSession, sessionID) => {
  if (!sessionID) return false;
  if (_childSessionCache.has(sessionID)) return _childSessionCache.get(sessionID);
  let isChild = false;
  try {
    const result = await fetchSession(sessionID);
    if (!result || typeof result !== 'object' || Array.isArray(result)) {
      throw new Error('Session lookup returned no usable record');
    }
    if (result.error != null || result.response?.ok === false) {
      throw new Error('Session lookup was unsuccessful');
    }
    const session = 'data' in result ? result.data : result;
    if (!session || typeof session !== 'object' || Array.isArray(session) || session.id !== sessionID) {
      throw new Error('Session lookup returned an invalid session identity');
    }
    isChild = session.parentID !== undefined;
  } catch (error) {
    console.error('[sdd-framework] session lookup failed, treating session as top-level:', error);
    return false;
  }
  cacheChildSession(sessionID, isChild);
  return isChild;
};

export const SddPlugin = async ({ client } = {}) => {
  const hooks = {
    config: async (config) => {
      if (Array.isArray(config.skills)) return;
      config.skills = config.skills || {};
      config.skills.paths = config.skills.paths || [];
      if (!config.skills.paths.includes(skillsDir)) {
        config.skills.paths.push(skillsDir);
      }
    },

    'experimental.chat.messages.transform': async (_input, output) => {
      const bootstrap = getBootstrapContent(V1_MAPPING);
      if (!bootstrap || !output.messages?.length) return;
      const firstUser = output.messages.find((m) => m.info?.role === 'user');
      if (!firstUser || !firstUser.parts?.length) return;
      if (firstUser.parts.some((p) => p.type === 'text' && p.text?.startsWith(BOOTSTRAP_MARKER))) return;

      if (
        client?.session?.get &&
        (await isChildSession((id) => client.session.get({ path: { id } }), firstUser.info.sessionID))
      ) {
        return;
      }

      const ref = firstUser.parts[0];
      firstUser.parts.unshift({ ...ref, type: 'text', text: bootstrap });
    },
  };

  try {
    const { createRoleContextAdapter } = await import('../../src/context/opencode-adapter.js');
    const adapter = createRoleContextAdapter();
    const toolDefinition = await adapter.createV1Tool();
    if (toolDefinition) {
      hooks.tool = { sdd_role_context: toolDefinition };
    }
  } catch (error) {
    console.error('[sdd-framework] failed to register sdd_role_context tool:', error);
  }

  return hooks;
};

async function setup(ctx) {
  if (
    !ctx ||
    !ctx.skill ||
    typeof ctx.skill.transform !== 'function' ||
    !ctx.session ||
    typeof ctx.session.hook !== 'function'
  ) {
    return;
  }

  try {
    const skills = [];
    if (fs.existsSync(skillsDir)) {
      for (const entry of fs.readdirSync(skillsDir, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const skillPath = path.join(skillsDir, entry.name, 'SKILL.md');
        if (!fs.existsSync(skillPath)) continue;
        try {
          const { frontmatter, content } = extractAndStripFrontmatter(fs.readFileSync(skillPath, 'utf8'));
          skills.push({
            id: entry.name,
            name: frontmatter.name || entry.name,
            ...(frontmatter.description ? { description: frontmatter.description } : {}),
            path: skillPath,
            content,
          });
        } catch (error) {
          console.error(`[sdd-framework] failed to read skill "${entry.name}":`, error);
        }
      }
    }
    await ctx.skill.transform((draft) => {
      for (const skill of skills) {
        try {
          draft.add(skill);
        } catch (error) {
          console.error(`[sdd-framework] skill "${skill.id}" rejected by host, skipping:`, error);
        }
      }
    });
  } catch (error) {
    console.error('[sdd-framework] skill registration failed:', error);
  }

  const injectBootstrap = async (event) => {
    try {
      const bootstrap = getBootstrapContent(V2_MAPPING);
      if (!bootstrap || !event.messages?.length) return;
      const firstUser = event.messages.find((m) => m.role === 'user');
      if (firstUser && (!firstUser.content || !firstUser.content.length)) return;
      if (
        firstUser?.content.some((p) => p.type === 'text' && p.text && p.text.startsWith(BOOTSTRAP_MARKER))
      ) {
        return;
      }

      if (
        typeof ctx.session.get === 'function' &&
        (await isChildSession((id) => ctx.session.get({ sessionID: id }), event.sessionID))
      ) {
        return;
      }

      if (firstUser) {
        firstUser.content.unshift({ type: 'text', text: bootstrap });
      } else {
        event.messages.push({ role: 'user', content: [{ type: 'text', text: bootstrap }] });
      }
    } catch (error) {
      console.error('[sdd-framework] session hook failed:', error);
    }
  };

  for (const hookName of ['context', 'compaction', 'generate']) {
    try {
      await ctx.session.hook(hookName, injectBootstrap);
    } catch (error) {
      console.error(`[sdd-framework] session hook registration failed (${hookName}):`, error);
    }
  }

  try {
    const { createRoleContextAdapter } = await import('../../src/context/opencode-adapter.js');
    const adapter = createRoleContextAdapter();
    await adapter.registerV2(ctx);
  } catch (error) {
    console.error('[sdd-framework] failed to register sdd_role_context tool:', error);
  }
}

export default {
  id: 'sdd-framework',
  server: SddPlugin,
  setup,
};
