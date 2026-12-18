const TOOL_NAME = 'sdd_role_context';
const TOOL_DESCRIPTION =
  'Deliver a verified role/stage context package with the canonical manifest and selected artifact contents.';

const errorMessage = (error) => (error instanceof Error ? error.message : String(error));

const internalErrorPayload = (error) => JSON.stringify({
  status: 'blocked',
  diagnostics: [{ code: 'internal_error', message: errorMessage(error) }],
});

export function createRoleContextAdapter({
  importCore = () => import('./role-context.js'),
  importPluginSdk = () => import('@opencode-ai/plugin'),
  logger = console,
} = {}) {
  const logError = (message, error) => {
    try {
      if (typeof logger?.error === 'function') logger.error(message, error);
    } catch {
      // Logging must never break tool registration or execution.
    }
  };

  const invoke = async (rawOptions, { cwd } = {}) => {
    try {
      const core = await importCore();
      const executeRoleContext = core?.executeRoleContext;
      if (typeof executeRoleContext !== 'function') {
        throw new Error('Role context core is unavailable');
      }
      const result = executeRoleContext(rawOptions, { cwd });
      if (!result || typeof result !== 'object' || !result.payload) {
        throw new Error('Role context core returned no payload');
      }
      return JSON.stringify(result.payload);
    } catch (error) {
      return internalErrorPayload(error);
    }
  };

  const executeTool = async (args, context) => {
    try {
      return await invoke(args || {}, { cwd: context?.directory || process.cwd() });
    } catch (error) {
      return internalErrorPayload(error);
    }
  };

  const loadDefinition = async () => {
    const sdk = await importPluginSdk();
    const tool = sdk?.tool;
    if (typeof tool !== 'function' || !tool.schema || typeof tool.schema.string !== 'function') {
      throw new Error('OpenCode plugin tool helper is unavailable');
    }
    const schema = tool.schema;
    const args = {
      task: schema.string().optional(),
      role: schema.string().optional(),
      stage: schema.string().optional(),
      policy: schema.string().optional(),
      ids: schema.string().optional(),
      rules: schema.string().optional(),
    };
    const definition = {
      description: TOOL_DESCRIPTION,
      args,
      execute: executeTool,
    };
    return { tool, definition };
  };

  const createV1Tool = async () => {
    try {
      const { tool, definition } = await loadDefinition();
      return tool(definition);
    } catch (error) {
      logError('[sdd-framework] failed to create sdd_role_context tool:', error);
      return null;
    }
  };

  const registerV2 = async (ctx) => {
    if (typeof ctx?.tool?.transform !== 'function') return false;
    try {
      const { definition } = await loadDefinition();
      await ctx.tool.transform((draft) => {
        draft.add({
          id: TOOL_NAME,
          name: TOOL_NAME,
          description: definition.description,
          args: definition.args,
          execute: definition.execute,
        });
      });
      return true;
    } catch (error) {
      logError('[sdd-framework] failed to register sdd_role_context tool:', error);
      return false;
    }
  };

  return { createV1Tool, registerV2, invoke };
}
