/**
 * Forge manifest linter.
 *
 * Every hard constraint from the Codegeist brief is encoded here as an executable rule,
 * so "our manifest satisfies the submission rules" is a test result rather than a claim
 * in a README. The lint also enforces the two properties the product depends on:
 *
 *   1. Zero external egress config (`remotes`, `permissions.external.fetch.*`) — that is
 *      the literal definition of "Runs on Atlassian".
 *   2. Every `rovo:mcp` / `rovo:skill` / `rovo:agent` tool resolves to a declared
 *      `action`, whose `function` resolves to a declared function module. A dangling key
 *      would deploy fine and then fail at call time.
 */

import { parseYaml, asMap, asString, asStringArray } from './yaml';
import type { LintFinding, ManifestLintReport } from '../core/types';

export interface ManifestLintInput {
  manifestYaml: string;
  /** Supply handler sources so `function` references and prompt resources can be checked. */
  exists?: (relativePath: string) => boolean;
}

const KNOWN_MODULES = new Set([
  'jira:issuePanel',
  'jira:issueAction',
  'jira:projectPage',
  'confluence:contentBylineItem',
  'confluence:globalSettings',
  'rovo:agent',
  'rovo:skill',
  'rovo:mcp',
  'action',
  'function',
  'webtrigger',
  'trigger',
  'scheduledTrigger',
  'consumer',
  'customField',
  'graph:connector',
]);

const ALLOWED_ACTION_VERBS = new Set(['GET', 'CREATE', 'UPDATE', 'DELETE', 'TRIGGER']);
const ALLOWED_RUNTIMES = new Set(['nodejs20.x', 'nodejs22.x', 'nodejs24.x']);
const TWG_SCOPE = /^read:graph:[a-z-]+:(atlassian|jira|confluence)$/;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Forge resolves `function.handler` **relative to `src/`**, and without an extension:
 * `forge/resolvers.handler` means `src/forge/resolvers.ts`, export `handler`.
 *
 * This is empirically verified against Forge CLI 16.1.0 (a repo-root-relative path such as
 * `src/forge/resolvers.ts` fails `valid-module-required`, and so does any subdirectory form
 * once the `src/` prefix is included). The linter encodes the same rule so the offline gate
 * cannot disagree with the platform.
 */
export function forgeHandlerPath(handler: string): string {
  const [modulePath] = String(handler).split('.');
  return `src/${modulePath}`;
}

function resolveSource(exists: ((p: string) => boolean) | undefined, path: string): boolean {
  if (!exists) return true;
  if (path.endsWith('/') || !/\.(ts|tsx|js|mjs|json|html|svg)$/.test(path)) {
    // Directory resources (`src/ui`, `prompts`) are valid: check the trailing slash form too.
    if (exists(`${path}/`)) return true;
  }
  const candidates = [
    path,
    `${path}.ts`,
    `${path}.tsx`,
    `${path}.js`,
    `${path}.mjs`,
    `${path}/index.ts`,
    `${path}/index.js`,
  ];
  return candidates.some((candidate) => exists(candidate));
}

export function lintManifest(input: ManifestLintInput): ManifestLintReport {
  const findings: LintFinding[] = [];
  const error = (rule: string, message: string, where: string): void => {
    findings.push({ level: 'error', rule, message, where });
  };
  const warn = (rule: string, message: string, where: string): void => {
    findings.push({ level: 'warning', rule, message, where });
  };

  const emptySummary: ManifestLintReport['summary'] = {
    modules: [],
    actions: [],
    mcpTools: [],
    skillTools: [],
    scopes: [],
    runsOnAtlassian: false,
  };

  let root: unknown;
  try {
    root = parseYaml(input.manifestYaml);
  } catch (e) {
    return {
      ok: false,
      findings: [
        {
          level: 'error',
          rule: 'MANIFEST_PARSE',
          message: e instanceof Error ? e.message : String(e),
          where: 'manifest.yml',
        },
      ],
      summary: emptySummary,
    };
  }

  const manifest = asMap(root);
  const app = asMap(manifest.app);
  const modules = asMap(manifest.modules);
  const permissions = asMap(manifest.permissions);

  // Declared resources, needed by agents (prompt resources) and UI modules.
  const resourcePaths = new Map<string, string>();
  for (const [i, raw] of (Array.isArray(manifest.resources) ? manifest.resources : []).entries()) {
    const resource = asMap(raw);
    const key = asString(resource.key);
    const path = asString(resource.path);
    if (!key || !path) {
      error('RESOURCE_INCOMPLETE', 'resources entries need `key` and `path`.', `resources[${i}]`);
      continue;
    }
    resourcePaths.set(key, path);
  }

  /* ------------------------------ app block ------------------------------ */
  const appId = asString(app.id);
  if (!appId) {
    error('APP_ID_MISSING', 'app.id is required (ari:cloud:ecosystem::app/<uuid>).', 'app.id');
  } else if (!/^ari:cloud:ecosystem::app\/[0-9a-fA-F-]{36}$/.test(appId)) {
    error('APP_ID_FORMAT', `app.id must be 'ari:cloud:ecosystem::app/<uuid>'; got '${appId}'.`, 'app.id');
  }

  const runtimeName = asString(asMap(app.runtime).name);
  if (!runtimeName) {
    error('RUNTIME_MISSING', 'app.runtime.name is required.', 'app.runtime.name');
  } else if (!ALLOWED_RUNTIMES.has(runtimeName)) {
    error(
      'RUNTIME_UNSUPPORTED',
      `app.runtime.name '${runtimeName}' is not supported (${[...ALLOWED_RUNTIMES].join(', ')}).`,
      'app.runtime.name',
    );
  }

  if (app.licensing !== undefined) {
    warn(
      'LICENSING_ENABLED',
      'app.licensing disables installation-link sharing in the Developer Console; judges cannot install the app.',
      'app.licensing',
    );
  }

  /* ---------------------------- app.rovo block --------------------------- */
  const rovo = asMap(app.rovo);
  const needsRovoMetadata =
    'rovo:agent' in modules || 'rovo:skill' in modules || 'rovo:mcp' in modules;
  if (needsRovoMetadata && Object.keys(rovo).length === 0) {
    error(
      'ROVO_METADATA_MISSING',
      'app.rovo metadata is mandatory for rovo:agent / rovo:skill / rovo:mcp (enforced from 2027-01-05).',
      'app.rovo',
    );
  } else if (Object.keys(rovo).length > 0) {
    const tag = asString(rovo.tag);
    if (tag === null) error('ROVO_TAG_MISSING', 'app.rovo.tag is required.', 'app.rovo.tag');
    else if (tag.length > 8)
      error('ROVO_TAG_TOO_LONG', `app.rovo.tag is ${tag.length} chars; limit is 8.`, 'app.rovo.tag');
    else if (!/^[a-z0-9]+$/.test(tag))
      warn('ROVO_TAG_CHARSET', 'app.rovo.tag should be lowercase alphanumeric.', 'app.rovo.tag');

    const description = asString(rovo.description);
    if (description === null)
      error('ROVO_DESCRIPTION_MISSING', 'app.rovo.description is required.', 'app.rovo.description');
    else if (description.length > 100)
      error(
        'ROVO_DESCRIPTION_TOO_LONG',
        `app.rovo.description is ${description.length} chars; limit is 100.`,
        'app.rovo.description',
      );

    const keywords = asStringArray(rovo.keywords);
    const keywordChars = keywords.join('').length;
    if (keywords.length === 0)
      error('ROVO_KEYWORDS_MISSING', 'app.rovo.keywords must list at least one keyword.', 'app.rovo.keywords');
    else if (keywordChars > 50)
      error(
        'ROVO_KEYWORDS_TOO_LONG',
        `app.rovo.keywords total ${keywordChars} chars; combined limit is 50.`,
        'app.rovo.keywords',
      );
  }

  /* --------------------------- declared functions ------------------------ */
  const declaredFunctions = new Set<string>();
  for (const [i, raw] of (Array.isArray(modules.function) ? modules.function : []).entries()) {
    const key = asString(asMap(raw).key);
    if (!key) {
      error('FUNCTION_KEY_MISSING', 'modules.function entries need a key.', `modules.function[${i}]`);
      continue;
    }
    declaredFunctions.add(key);
    const handler = asString(asMap(raw).handler);
    if (!handler) {
      error('FUNCTION_HANDLER_MISSING', `function '${key}' has no handler.`, `modules.function[${i}]`);
    } else if (/^https?:\/\//.test(handler)) {
      error(
        'FUNCTION_HANDLER_REMOTE',
        `function '${key}' points at a remote handler; that requires \`remotes\` and breaks Runs on Atlassian.`,
        `modules.function[${i}]`,
      );
    } else {
      const file = forgeHandlerPath(handler);
      if (!resolveSource(input.exists, file)) {
        error(
          'FUNCTION_HANDLER_MISSING_FILE',
          `function '${key}' handler points at '${file}', which could not be resolved on disk.`,
          `modules.function[${i}]`,
        );
      }
    }
  }

  /* ----------------------------- declared actions ----------------------- */
  const declaredActions = new Set<string>();
  const actions = Array.isArray(modules.action) ? modules.action : [];
  for (const [i, raw] of actions.entries()) {
    const action = asMap(raw);
    const where = `modules.action[${i}]`;
    const key = asString(action.key);
    if (!key) {
      error('ACTION_KEY_MISSING', 'modules.action entries need a key.', where);
      continue;
    }
    if (key.length > 64)
      error('ACTION_KEY_TOO_LONG', `action key '${key}' is ${key.length} chars; limit is 64.`, where);
    if (declaredActions.has(key))
      error('ACTION_KEY_DUPLICATE', `action key '${key}' is declared twice.`, where);
    declaredActions.add(key);

    if (!asString(action.name)) error('ACTION_NAME_MISSING', `action '${key}' needs a name.`, where);
    if (!asString(action.description))
      warn('ACTION_DESCRIPTION_MISSING', `action '${key}' has no description; Rovo picks tools by description.`, where);

    const verb = asString(action.actionVerb);
    if (!verb) error('ACTION_VERB_MISSING', `action '${key}' needs an actionVerb.`, where);
    else if (!ALLOWED_ACTION_VERBS.has(verb))
      error(
        'ACTION_VERB_INVALID',
        `action '${key}' actionVerb '${verb}' must be one of ${[...ALLOWED_ACTION_VERBS].join(', ')}.`,
        where,
      );

    const fn = asString(action.function);
    if (!fn && !action.endpoint) {
      error('ACTION_FUNCTION_MISSING', `action '${key}' needs a function or endpoint.`, where);
    }
    if (fn && !declaredFunctions.has(fn)) {
      error(
        'ACTION_FUNCTION_UNKNOWN',
        `action '${key}' references function '${fn}', which is not declared in modules.function.`,
        where,
      );
    }

    const inputs = asMap(action.inputs);
    for (const [inputKey, rawInput] of Object.entries(inputs)) {
      const field = asMap(rawInput);
      if (!asString(field.title))
        warn('ACTION_INPUT_TITLE', `action '${key}' input '${inputKey}' has no title.`, where);
      if (!asString(field.type))
        error('ACTION_INPUT_TYPE', `action '${key}' input '${inputKey}' has no type.`, where);
    }
  }

  /* -------------------------- declared rovo skills ---------------------- */
  const declaredSkills = new Set<string>();
  const skills = Array.isArray(modules['rovo:skill']) ? modules['rovo:skill'] : [];
  for (const [i, raw] of skills.entries()) {
    const skill = asMap(raw);
    const where = `modules.rovo:skill[${i}]`;
    const key = asString(skill.key);
    if (!key) {
      error('SKILL_KEY_MISSING', 'rovo:skill entries need a key.', where);
      continue;
    }
    declaredSkills.add(key);
    const sourceDir = asString(asMap(skill.source).dir);
    if (!sourceDir) {
      error('SKILL_SOURCE_MISSING', `skill '${key}' needs source.dir.`, where);
    } else {
      if (!resolveSource(input.exists, `${sourceDir}/SKILL.md`)) {
        error('SKILL_DOC_MISSING', `skill '${key}' expects ${sourceDir}/SKILL.md.`, where);
      }
      const folder = sourceDir.split('/').filter(Boolean).pop() ?? '';
      if (!SKILL_NAME.test(folder)) {
        error(
          'SKILL_FOLDER_NAME',
          `skill folder '${folder}' must be lowercase alphanumeric with hyphens and match the SKILL.md name.`,
          where,
        );
      }
    }
    for (const tool of asStringArray(asMap(skill.dependencies).tools)) {
      if (!declaredActions.has(tool)) {
        error(
          'SKILL_TOOL_UNKNOWN',
          `skill '${key}' depends on action '${tool}', which is not declared in modules.action.`,
          where,
        );
      }
    }
  }

  /* ----------------------------- rovo:mcp ------------------------------- */
  const mcpModules = Array.isArray(modules['rovo:mcp']) ? modules['rovo:mcp'] : [];
  const mcpTools: string[] = [];
  if (mcpModules.length > 1) {
    error('MCP_TOO_MANY', `rovo:mcp allows at most 1 module per app; found ${mcpModules.length}.`, 'modules.rovo:mcp');
  }
  for (const [i, raw] of mcpModules.entries()) {
    const mcp = asMap(raw);
    const where = `modules.rovo:mcp[${i}]`;
    const name = asString(mcp.name);
    if (!name) error('MCP_NAME_MISSING', 'rovo:mcp.name is required.', where);
    else if (name.length > 30)
      error('MCP_NAME_TOO_LONG', `rovo:mcp.name '${name}' is ${name.length} chars; limit is 30.`, where);
    const tools = asStringArray(mcp.tools);
    if (tools.length === 0) error('MCP_TOOLS_EMPTY', 'rovo:mcp.tools must list at least one action.', where);
    if (tools.length > 50)
      error('MCP_TOOLS_TOO_MANY', `rovo:mcp.tools has ${tools.length} entries; limit is 50.`, where);
    for (const tool of tools) {
      if (!declaredActions.has(tool)) {
        error(
          'MCP_TOOL_UNKNOWN',
          `rovo:mcp exposes '${tool}', which is not declared in modules.action.`,
          where,
        );
      }
      mcpTools.push(tool);
    }
  }

  /* ---------------------------- rovo:agent ------------------------------ */
  const agents = Array.isArray(modules['rovo:agent']) ? modules['rovo:agent'] : [];
  for (const [i, raw] of agents.entries()) {
    const agent = asMap(raw);
    const where = `modules.rovo:agent[${i}]`;
    const name = asString(agent.name);
    if (!name) error('AGENT_NAME_MISSING', 'rovo:agent.name is required.', where);
    else if (name.length > 30)
      error('AGENT_NAME_TOO_LONG', `agent name '${name}' is ${name.length} chars; limit is 30.`, where);
    if (declaredSkills.size > 0 && asStringArray(agent.skills).length === 0) {
      warn('AGENT_UNSKILLED', `agent '${name ?? i}' declares no skills.`, where);
    }
    const prompt = asString(agent.prompt);
    if (!prompt) {
      error('AGENT_PROMPT_MISSING', 'rovo:agent.prompt is required (inline or resource:...).', where);
    } else if (prompt.startsWith('resource:')) {
      // `resource:<key>;<path>` — the key must be declared and the path must exist under it.
      const [, rest = ''] = prompt.split(';');
      const key = prompt.slice('resource:'.length).split(';')[0];
      const base = resourcePaths.get(key);
      if (!base) {
        error(
          'AGENT_PROMPT_RESOURCE_UNDECLARED',
          `prompt resource key '${key}' is not declared in the top-level resources block.`,
          where,
        );
      } else if (!resolveSource(input.exists, `${base}/${rest}`)) {
        error(
          'AGENT_PROMPT_RESOURCE_MISSING',
          `prompt resource '${base}/${rest}' does not exist.`,
          where,
        );
      }
    }
    for (const actionKey of asStringArray(agent.actions)) {
      if (!declaredActions.has(actionKey)) {
        error(
          'AGENT_ACTION_UNKNOWN',
          `rovo:agent references action '${actionKey}' not declared in modules.action.`,
          where,
        );
      }
    }
    for (const skillKey of asStringArray(agent.skills)) {
      if (!declaredSkills.has(skillKey)) {
        error(
          'AGENT_SKILL_UNKNOWN',
          `rovo:agent references skill '${skillKey}' not declared in modules.rovo:skill.`,
          where,
        );
      }
    }
  }

  /* ------------------------------- UI modules --------------------------- */
  const uiModules = ['jira:issuePanel', 'confluence:contentBylineItem', 'jira:projectPage'];
  for (const moduleType of uiModules) {
    for (const [i, raw] of (Array.isArray(modules[moduleType]) ? (modules[moduleType] as unknown[]) : []).entries()) {
      const panel = asMap(raw);
      const where = `modules.${moduleType}[${i}]`;
      const resource = asString(panel.resource);
      const resolver = asString(asMap(panel.resolver).function);
      if (resource) {
        const key = resource.replace(/^resource:/, '');
        const declared = resourcePaths.get(key);
        if (!declared) {
          error(
            'UI_RESOURCE_UNDECLARED',
            `resource '${key}' is not declared in the top-level \`resources\` block.`,
            where,
          );
        } else if (!resolveSource(input.exists, declared)) {
          warn('UI_RESOURCE_UNRESOLVED', `resource '${key}' path '${declared}' was not found on disk.`, where);
        }
      } else if (!resolver) {
        error('UI_TARGET_MISSING', 'UI module needs either `resource` or `resolver.function`.', where);
      }
      if (!asString(panel.title)) warn('UI_TITLE_MISSING', 'UI module should declare a title.', where);
    }
  }

  /* ------------------------------- permissions -------------------------- */
  const scopes = asStringArray(permissions.scopes);
  if (scopes.length === 0) {
    error('SCOPES_EMPTY', 'permissions.scopes must declare at least storage:app.', 'permissions.scopes');
  }
  if (scopes.length > 50) {
    error('SCOPES_TOO_MANY', `${scopes.length} scopes declared; Forge caps apps at 50.`, 'permissions.scopes');
  }
  if (scopes.includes('storage:app') === false) {
    error('STORAGE_SCOPE_MISSING', 'storage:app is required to persist receipts.', 'permissions.scopes');
  }
  if (scopes.some((s) => s.startsWith('write:graph:') || s.startsWith('delete:graph:'))) {
    error(
      'TWG_WRITE_SCOPE',
      'Teamwork Graph is read-only through the API; write/delete graph scopes are not valid here.',
      'permissions.scopes',
    );
  }
  for (const scope of scopes) {
    if (scope.startsWith('read:graph:') && !TWG_SCOPE.test(scope)) {
      error(
        'TWG_SCOPE_FORMAT',
        `'${scope}' must follow read:graph:<object>:<atlassian|jira|confluence>.`,
        'permissions.scopes',
      );
    }
  }
  const graphScopes = scopes.filter((s) => s.startsWith('read:graph:'));
  if (hasModule(modules, 'rovo:agent') || hasModule(modules, 'action')) {
    if (graphScopes.length === 0) {
      warn(
        'TWG_SCOPES_MISSING',
        'No read:graph:* scopes declared; Teamwork Graph reads will silently return no data.',
        'permissions.scopes',
      );
    }
  }
  if (graphScopes.some((s) => s.includes(':goal:'))) {
    const required = ['read:graph:goal:atlassian', 'read:graph:team:atlassian', 'read:graph:user:atlassian'];
    for (const scope of required) {
      if (!scopes.includes(scope)) {
        warn(
          'TWG_SCOPE_INCOMPLETE',
          `Goal queries resolve ownership through '${scope}'; without it team approvals cannot be compiled.`,
          'permissions.scopes',
        );
      }
    }
  }

  /* ---------------------------- egress / RoA ---------------------------- */
  const remotes = Array.isArray(manifest.remotes) ? manifest.remotes : [];
  const externalFetch = asMap(asMap(permissions.external).fetch);
  const backendFetch = asStringArray(externalFetch.backend);
  const clientFetch = asStringArray(externalFetch.client);
  const hasWebtrigger = hasModule(modules, 'webtrigger');

  if (remotes.length > 0) {
    error('ROA_REMOTES', '`remotes` breaks Runs on Atlassian eligibility.', 'remotes');
  }
  if (backendFetch.length > 0) {
    error(
      'ROA_EXTERNAL_FETCH',
      `permissions.external.fetch.backend (${backendFetch.join(', ')}) breaks Runs on Atlassian eligibility.`,
      'permissions.external.fetch.backend',
    );
  }
  if (asMap(manifest.environment).variables !== undefined) {
    const vars = asMap(manifest.environment).variables;
    if (Array.isArray(vars) && vars.length > 0) {
      warn(
        'ENV_VARIABLES',
        'environment.variables suggests an external endpoint; SpecFence should need none.',
        'environment.variables',
      );
    }
  }
  if (clientFetch.length > 0) {
    warn(
      'EXTERNAL_FETCH_CLIENT',
      'permissions.external.fetch.client allows the UI to call outside domains (not a RoA blocker; UI-only).',
      'permissions.external.fetch.client',
    );
  }
  if (hasWebtrigger) {
    warn(
      'WEBTRIGGER_PRESENT',
      'webtrigger exposes a public URL; keep it unauthenticated-free and out of the demo path.',
      'modules.webtrigger',
    );
  }

  const runsOnAtlassian =
    remotes.length === 0 && backendFetch.length === 0 && asMap(app.licensing).enabled !== true;

  /* ------------------------------- summary ------------------------------ */
  const moduleNames = Object.keys(modules).filter((k) => {
    if (!KNOWN_MODULES.has(k)) {
      warn('MODULE_UNKNOWN', `Unrecognised module type '${k}'.`, `modules.${k}`);
      return false;
    }
    return true;
  });

  const skillTools = skills.flatMap((s) => {
    const deps = asMap(asMap(s).dependencies);
    return asStringArray(deps.tools);
  });

  if (!moduleNames.includes('jira:issuePanel') && !moduleNames.includes('confluence:contentBylineItem')) {
    warn(
      'NO_PRODUCT_SURFACE',
      'No Jira or Confluence UI module: judges must have an in-product surface that works without MCP.',
      'modules',
    );
  }

  return {
    ok: findings.every((f) => f.level !== 'error'),
    findings,
    summary: {
      modules: moduleNames,
      actions: [...declaredActions],
      mcpTools: [...new Set(mcpTools)],
      skillTools: [...new Set(skillTools)],
      scopes,
      runsOnAtlassian,
    },
  };
}

function hasModule(modules: Record<string, unknown>, name: string): boolean {
  return Array.isArray(modules[name]) ? (modules[name] as unknown[]).length > 0 : modules[name] !== undefined;
}
