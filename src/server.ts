/**
 * The Sekura Design System MCP server.
 *
 * Every tool returns text a coding agent can act on directly: paste-ready code,
 * resolved token values, or a concrete accessibility verdict. Nothing returns a
 * pointer to documentation the agent then has to go and read.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

import { proseCss, resetCss, themeScript, themeToggleHtml, utilitiesCss } from './data/base-css.js';
import {
  categoryDescriptions,
  componentCategories,
  components,
  getComponent,
} from './data/components/index.js';
import { foundations, getFoundation } from './data/foundations.js';
import { getLayout, layouts } from './data/layouts.js';
import { getPattern, patterns } from './data/patterns.js';
import { rampDescriptions } from './data/primitives.js';
import {
  auditThemes,
  breakpoints,
  densities,
  elevation,
  getToken,
  ramps,
  resolvePrimitive,
  scales,
  semanticTokens,
  THEMES,
  themeInfo,
  tokenGroups,
  typeScale,
  type ThemeName,
} from './data/tokens.js';
import { evaluateContrast } from './lib/color.js';
import { FRAMEWORKS, frameworkDescriptions, generateCode, type Framework } from './lib/codegen.js';
import { EXPORT_FORMATS, exportTokens, formatDescriptions, type ExportFormat } from './lib/exporters.js';
import { search, type ResultKind } from './lib/search.js';
import { suggestTokens } from './lib/suggest.js';
import { emptyResult, invalidArgument, unknownValue } from './lib/errors.js';
import type { PublishedUrls } from './lib/urls.js';
import { MARKUP_CHECK_SCOPE, MARKUP_LIMITS, summariseFindings, validateMarkup } from './lib/validate.js';
import { densityEntries, scaleEntries } from './lib/token-registry.js';

import { behaviorReference, behaviorSchema, migrationReference, migrationSchema, mcpReference } from './lib/mcp-reference.js';
import { MIGRATION_SOURCES, PATCH_SOURCE } from './data/migration.js';
import { VERSION } from './lib/version.js';
import { componentRecipe, recipeSchema, integrationInput, integrationResultSchema, validateIntegration } from './lib/integration.js';

export const SERVER_NAME = 'sekura-design';
export const SERVER_VERSION = VERSION;

const themeEnum = z.enum(THEMES as unknown as [ThemeName, ...ThemeName[]]);

function migrationSource(version: string) {
  const source = MIGRATION_SOURCES.find(candidate => String(candidate) === version);
  if (!source) throw new Error(`Migration source is not registered: ${version}`);
  return source;
}

function text(body: string) {
  return { content: [{ type: 'text' as const, text: body }] };
}

function bullets(items: string[]): string {
  return items.map((i) => `- ${i}`).join('\n');
}

/* ------------------------------------------------------------------ *
 * Formatters
 * ------------------------------------------------------------------ */

function formatComponent(id: string): string | null {
  const c = getComponent(id);
  // Null rather than a friendly string: the caller has to be able to mark the
  // response as a failure, and a string cannot carry that.
  if (!c) return null;

  const anatomy = c.anatomy
    .map((a) => `| ${a.part} | ${a.required ? 'Required' : 'Optional'} | ${a.description} |`)
    .join('\n');
  const variants = c.variants
    .map((v) => `| ${v.name} | \`${v.className || '(base)'}\` | ${v.use} |`)
    .join('\n');
  const sizes = c.sizes
    .map((s) => `| ${s.name} | \`${s.className || '(default)'}\` | ${s.height} | ${s.description} |`)
    .join('\n');
  const states = c.states.map((s) => `| ${s.name} | \`${s.trigger}\` | ${s.description} |`).join('\n');
  const props = c.props
    .map((p) => `| \`${p.name}\` | \`${p.type}\` | ${p.default ?? (p.required ? '**required**' : '—')} | ${p.description} |`)
    .join('\n');
  const keys = c.accessibility.keyboard.map((k) => `| \`${k.keys}\` | ${k.action} |`).join('\n');

  return `# ${c.name}  \`${c.id}\`

**Category:** ${c.category} · **Status:** ${c.status}

${c.summary}

## Implementation contract

\`\`\`json
${JSON.stringify(c.implementation, null, 2)}
\`\`\`

Framework outputs are reference recipes, not a universal props API. Load sekura.css for all dependencies; wire application data and outcomes explicitly.

## When to use
${bullets(c.whenToUse)}

## When not to use
${bullets(c.whenNotToUse)}

## Anatomy
| Part | | Description |
|---|---|---|
${anatomy}

## Variants
| Variant | Class | Use when |
|---|---|---|
${variants}

## Sizes
| Size | Class | Height | Notes |
|---|---|---|---|
${sizes}

## States
| State | Trigger | Behaviour |
|---|---|---|
${states}

## Props
| Prop | Type | Default | Description |
|---|---|---|---|
${props}

## Dark mode
${c.darkMode}

## Accessibility

**Role:** ${c.accessibility.role}

**Keyboard**
| Keys | Action |
|---|---|
${keys}

**ARIA obligations**
${bullets(c.accessibility.aria)}

**WCAG criteria this component is accountable for**
${bullets(c.accessibility.wcag)}

**Screen reader:** ${c.accessibility.screenReader}

**Target size:** ${c.accessibility.targetSize}

## Content
${bullets(c.content)}

## Do
${bullets(c.dos)}

## Don't
${bullets(c.donts)}

## Tokens used
${c.tokensUsed.map((t) => `\`--sk-${t}\``).join(', ')}

## Related
${c.related.map((r) => `\`${r}\``).join(', ')}

---
Get code with \`get_component_code({ id: "${c.id}", framework: "react" })\`.`;
}

function formatFoundation(id: string): string | null {
  const f = getFoundation(id);
  if (!f) return null;
  return `# ${f.title}

${f.summary}

## Rules
${bullets(f.rules)}

${f.body}

## Related foundations
${f.related.map((r) => `\`${r}\``).join(', ')}`;
}

function formatPattern(id: string): string | null {
  const p = getPattern(id);
  if (!p) return null;
  return `# ${p.name}  \`${p.id}\`

${p.summary}

## The problem
${p.problem}

## The solution
${p.solution}

## Rules
${bullets(p.rules)}

## Accessibility
${bullets(p.accessibility)}

## Anti-patterns
${bullets(p.antiPatterns)}

## Components involved
${p.components.map((c) => `\`${c}\``).join(', ')}
${p.reading ? `\nFurther reading · [${p.reading.title}](${p.reading.url})\n` : ''}
${p.html ? `\n## Example\n\n\`\`\`html\n${p.html}\n\`\`\`` : ''}`;
}

function formatLayout(id: string): string | null {
  const l = getLayout(id);
  if (!l) return null;
  const regions = l.regions
    .map((r) => `| ${r.name} | ${r.description} | ${r.responsive} |`)
    .join('\n');
  return `# ${l.name}  \`${l.id}\`

${l.summary}

## When to use
${bullets(l.whenToUse)}

## Regions
| Region | Contains | Responsive behaviour |
|---|---|---|
${regions}

## Responsive strategy
${l.responsive}

## Accessibility
${bullets(l.accessibility)}

## Dark mode
${l.darkMode}

## Components used
${l.components.map((c) => `\`${c}\``).join(', ')}

## Markup

\`\`\`html
${l.html}
\`\`\`

## Layout CSS

\`\`\`css
${l.css}
\`\`\``;
}

/* ------------------------------------------------------------------ *
 * Server
 * ------------------------------------------------------------------ */

export interface ServerOptions {
  /**
   * Absolute, externally-reachable URLs for the artefacts this server publishes.
   *
   * Supplied by the HTTP transport, which is the only place that can know them:
   * the prefix depends on where the container was mounted and what the proxy in
   * front of it rewrites. Absent over stdio, where there is no origin at all, so
   * every use of this must degrade to describing the artefact rather than
   * linking to it.
   */
  urls?: PublishedUrls;
}

export function createServer(options: ServerOptions = {}): McpServer {
  const urls = options.urls;

  /** A "fetch it from here" line, or nothing when running over stdio. */
  const fetchHint = (url: string | undefined, what: string): string =>
    url ? `\n\nAlready built and served at \`${url}\` — fetch ${what} rather than pasting it into a file.` : '';

  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    {
      instructions: `The Sekura Design System: a complete, dark-mode-first design and UX specification exposed as tools.

Start with \`get_overview\` for the map. Then:
- \`get_foundation\` — the reasoning (colour, dark mode, responsive layout, accessibility, …)
- \`get_component\` / \`get_component_code\` — ${components.length} components with reference recipes in ${FRAMEWORKS.length} formats
- \`get_behavior\` — complete runtime signatures, supporting types, events and lifecycle ownership
- \`get_migration_guide\` — v2 through v${PATCH_SOURCE} upgrade paths, behavior changes and compatibility baselines
- \`get_layout\` — full page blueprints
- \`get_pattern\` — recurring UX problems and their answers
- \`export_tokens\` — CSS, Tailwind, W3C DTCG, Swift, Android
- \`check_contrast\` / \`audit_theme\` / \`validate_markup\` — verify, do not guess
- \`validate_integration\` — check assembled markup, dependencies, initialization and declared action handlers

Two rules that govern everything else: product code references semantic tokens only (never a hex value, never a primitive), and dark mode is a peer of light mode rather than an inversion of it. Layouts are flex-first and respond to their container, so most need no media query.`,
    }
  );

  /* ---------------- Discovery ---------------- */

  server.registerTool(
    'get_overview',
    {
      title: 'Overview of the design system',
      description:
        'Start here. Returns the map of everything available: foundations, component catalogue, layout recipes, UX patterns, token groups and export formats, with the tool call needed to retrieve each.',
      inputSchema: {},
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      const componentList = componentCategories
        .map((cat) => {
          const inCat = components.filter((c) => c.category === cat);
          return `### ${cat} (${inCat.length})\n${categoryDescriptions[cat]}\n\n${inCat.map((c) => `- \`${c.id}\` — ${c.name}: ${c.summary.split('.')[0]}.`).join('\n')}`;
        })
        .join('\n\n');

      return text(`# Sekura Design System

A design and UX specification for building accessible, dark-mode-first product
interfaces. Everything here is machine-readable and verified: the ${semanticTokens.length}
semantic tokens are audited for WCAG contrast across all four themes on every build.

## The two rules everything follows from

1. **Semantic before literal.** Product code references \`--sk-color-text-primary\`,
   never a hex value and never a primitive. This is what makes four themes cost the
   same as one.
2. **Dark mode is a peer, not a filter.** Floating surfaces get *lighter* as they
   rise, saturated fills step *up* the ramp (so their labels flip to dark), and
   borders carry the separation that shadows carry in light mode.

Layouts are flex-first: horizontal groups wrap rather than overflow, and widths are
expressed as \`flex-basis\` rather than \`width\`, so most layouts respond to their
**container** and need no media query at all.

## Foundations — the reasoning
${foundations.map((f) => `- \`${f.id}\` — **${f.title}**: ${f.summary}`).join('\n')}

Retrieve with \`get_foundation({ id })\`.

## Components — ${components.length} total
${componentList}

Retrieve with \`get_component({ id })\`, code with \`get_component_code({ id, framework })\`.

## Layout recipes — ${layouts.length} page blueprints
${layouts.map((l) => `- \`${l.id}\` — **${l.name}**: ${l.summary}`).join('\n')}

Retrieve with \`get_layout({ id })\`.

## UX patterns — ${patterns.length}
${patterns.map((p) => `- \`${p.id}\` — **${p.name}**: ${p.summary}`).join('\n')}

Retrieve with \`get_pattern({ id })\`.

For searchable choices use \`get_pattern({ id: "form-choices" })\`. For live results use \`get_pattern({ id: "search-and-filter" })\`. For UX copywriting and ownership use \`get_foundation({ id: "content-and-voice" })\`.

## Themes
${THEMES.map((t) => `- \`${t}\` — **${themeInfo[t].label}**: ${themeInfo[t].description}`).join('\n')}

## Densities
${Object.entries(densities).map(([k, d]) => `- \`${k}\` — ${d.description}`).join('\n')}

## Token groups
${tokenGroups().map((g) => `- \`${g}\` (${semanticTokens.filter((t) => t.group === g).length} tokens)`).join('\n')}

Plus dimensional scales: ${Object.keys(scales).join(', ')}.

## Export formats
${EXPORT_FORMATS.map((f) => `- \`${f}\` — ${formatDescriptions[f]}`).join('\n')}

## Verification tools
- \`check_contrast\` — WCAG verdict for any colour pair
- \`audit_theme\` — every declared pairing across every theme; this is a build gate
- \`validate_markup\` — lints HTML/CSS against the spec
- \`suggest_token\` — describe an intent, get the right token

## Getting started
Call \`get_behavior({ id })\` for runtime signatures, events and cleanup. For upgrades call \`get_migration_guide({ componentId })\` for the full plan and behavioral changes.
Read each component’s implementation contract before promising behavior. Verify generated code and action outcomes, not only markup.

Call \`get_setup\` for the HTML scaffold, the pre-paint theme script and the
stylesheet bundle. Call \`get_foundation({ id: "dark-mode" })\` before implementing
dark mode — it lists the nine things that break silently.`);
    }
  );

  server.registerTool(
    'search',
    {
      title: 'Search the design system',
      description:
        'Full-text search across components, foundations, patterns, layouts, tokens, runtime APIs and migration changes. Use when you know what you need but not where it lives.',
      inputSchema: {
        query: z.string().min(2).describe('What you are looking for, e.g. "focus ring", "dark mode borders", "bulk selection".'),
        kinds: z
          .array(z.enum(['component', 'foundation', 'pattern', 'layout', 'token', 'behavior', 'migration']))
          .optional()
          .describe('Restrict to certain kinds of result.'),
        limit: z.number().int().min(1).max(40).optional().describe('Maximum results (default 12).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ query, kinds, limit }) => {
      const results = search(query, { kinds: kinds as ResultKind[] | undefined, limit });
      if (results.length === 0) {
        return text(
          emptyResult(
            'results',
            `The index was searched successfully and contains nothing matching "${query}".`,
            ['Broaden the query, or drop a filter.', 'Call `get_overview` for the full catalogue.']
          )
        );
      }
      const body = results
        .map(
          (r) =>
            `### ${r.title}  \`${r.id}\`\n**${r.kind}** · score ${r.score}\n\n${r.summary}\n${r.excerpt ? `\n> ${r.excerpt}\n` : ''}\nRetrieve: \`${r.retrieveWith}\``
        )
        .join('\n\n');
      return text(`# ${results.length} result(s) for "${query}"\n\n${body}`);
    }
  );

  server.registerTool('get_behavior', {
    title: 'Get runtime behavior and lifecycle contracts',
    description: 'Complete public behavior API, including exact TypeScript declarations and supporting types. Filter by component id or exported API name; omit id for the full catalogue. Includes automatic selectors, manual initialization, cleanup, events and application responsibilities.',
    inputSchema: { id: z.string().min(1).optional() }, outputSchema: behaviorSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ id }) => {
    const result = behaviorReference(id);
    return result ? { ...text(JSON.stringify(result, null, 2)), structuredContent: result }
      : { ...unknownValue('behavior', id!, [...components.map(c => c.id), ...mcpReference().api.filter(a => a.exported).map(a => a.name)], 'get_behavior') };
  });
  server.registerTool('get_migration_guide', {
    title: 'Get migration plan and behavior changes',
    description: `Upgrade to the current release from v2 through v${PATCH_SOURCE} with the full canonical plan, source-specific steps, rollout/rollback guidance, behavior changes, compatibility baseline and optional legacy geometry CSS. componentId filters behavior changes. fromVersion selects the upgrade source while preserving the complete guide.`,
    inputSchema: { componentId: z.string().min(1).optional(), fromVersion: z.enum(MIGRATION_SOURCES).optional() }, outputSchema: migrationSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async ({ componentId, fromVersion }) => {
    const result = migrationReference(componentId, fromVersion);
    return result ? { ...text(JSON.stringify(result, null, 2)), structuredContent: result }
      : { ...unknownValue('component', componentId!, components.map(c => c.id), 'list_components') };
  });

  /* ---------------- Foundations ---------------- */

  server.registerTool(
    'get_foundation',
    {
      title: 'Get a foundation document',
      description:
        'The reasoning behind the system: principles, colour, dark mode, responsive layout, typography, spacing, elevation, motion, accessibility, content and voice, iconography, density, internationalisation, data visualisation, theming. Read the relevant foundation before implementing in that area.',
      inputSchema: {
        id: z
          .enum(foundations.map((f) => f.id) as [string, ...string[]])
          .describe('Foundation id.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const body = formatFoundation(id);
      return body === null
        ? unknownValue('foundation', id, foundations.map((x) => x.id), 'get_overview')
        : text(body);
    }
  );

  /* ---------------- Components ---------------- */

  server.registerTool(
    'list_components',
    {
      title: 'List components',
      description: 'The component catalogue, optionally filtered by category or status.',
      inputSchema: {
        category: z
          .enum(componentCategories as unknown as [string, ...string[]])
          .optional()
          .describe('Filter by category.'),
        status: z.enum(['stable', 'beta', 'deprecated']).optional().describe('Filter by maturity.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ category, status }) => {
      let list = components;
      if (category) list = list.filter((c) => c.category === category);
      if (status) list = list.filter((c) => c.status === status);
      if (list.length === 0) return text('No components match that filter.');

      const rows = list
        .map((c) => `| \`${c.id}\` | ${c.name} | ${c.category} | ${c.status} | ${c.summary.split('. ')[0]}. |`)
        .join('\n');
      return text(`# Components (${list.length})

| id | Name | Category | Status | Summary |
|---|---|---|---|---|
${rows}

Full spec: \`get_component({ id })\`. Code: \`get_component_code({ id, framework })\`.`);
    }
  );

  server.registerTool(
    'get_component',
    {
      title: 'Get a component specification',
      description:
        'The complete spec for one component: anatomy, variants, sizes, states, props, tokens consumed, dark-mode behaviour, full accessibility contract (role, keyboard model, ARIA obligations, WCAG criteria, target size), content rules, and do/don\'t guidance.',
      inputSchema: {
        id: z.string().describe('Component id, e.g. "button", "table", "combobox".'),
      },
      outputSchema: z.object({ schemaVersion: z.literal(1), version: z.string(), component: z.looseObject({ id: z.string(), status: z.string() }) }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const body = formatComponent(id);
      return body === null
        ? { ...unknownValue('component', id, components.map((x) => x.id), 'list_components') }
        : { ...text(body), structuredContent: { schemaVersion: 1, version: VERSION, component: getComponent(id)! } };
    }
  );

  server.registerTool(
    'get_component_code',
    {
      title: 'Get paste-ready component code',
      description:
        'Production code for a component in the requested framework. HTML returns reference markup with the required ARIA wiring; CSS returns the production stylesheet written against semantic tokens; framework options return editable reference recipes with native markup and lifecycle wiring. Inspect implementation metadata for dependencies and application responsibilities.',
      inputSchema: {
        id: z.string().describe('Component id.'),
        framework: z
          .enum(FRAMEWORKS as unknown as [Framework, ...Framework[]])
          .describe(
            Object.entries(frameworkDescriptions)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' | ')
          ),
      },
      outputSchema: recipeSchema,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id, framework }) => {
      const spec = getComponent(id);
      if (!spec) {
        return { ...unknownValue('component', id, components.map((c) => c.id), 'list_components') };
      }
      const lang =
        framework === 'html' ? 'html'
        : framework === 'css' ? 'css'
        : framework === 'react' ? 'tsx'
        : framework === 'vue' ? 'vue'
        : framework === 'svelte' ? 'svelte'
        : framework === 'blazor' ? 'razor'
        : 'ts';

      const response = text(`# ${spec.name} — ${framework}

${frameworkDescriptions[framework]}

\`\`\`${lang}
${generateCode(spec, framework)}
\`\`\`

**Dark mode note:** ${spec.darkMode}

**Do not forget:**
${bullets(spec.accessibility.aria.slice(0, 4))}

${framework !== 'css' ? `\nThe CSS for this component is a separate call: \`get_component_code({ id: "${spec.id}", framework: "css" })\`. Token definitions come from \`export_tokens({ format: "css" })\`.` : ''}`);
      return { ...response, structuredContent: componentRecipe(spec, framework) };
    }
  );

  server.registerTool('validate_integration', {
    title: 'Validate component integration',
    description: 'Check component markup, stylesheet dependencies, SVG symbols, ID references, initialization and declared application events. Returns structured findings and fixes; does not execute callbacks.',
    inputSchema: integrationInput,
    outputSchema: integrationResultSchema,
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, async (input) => {
    const result = validateIntegration(input);
    return { ...text(JSON.stringify(result, null, 2)), structuredContent: result };
  });

  /* ---------------- Layouts and patterns ---------------- */

  server.registerTool(
    'get_layout',
    {
      title: 'Get a page layout recipe',
      description:
        'A complete page blueprint: regions, responsive strategy, accessibility obligations, dark-mode notes, and paste-ready markup plus CSS. All recipes are flex-first and most contain no media query.',
      inputSchema: {
        id: z
          .enum(layouts.map((l) => l.id) as [string, ...string[]])
          .describe('Layout id.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const body = formatLayout(id);
      return body === null
        ? unknownValue('layout', id, layouts.map((x) => x.id), 'get_overview')
        : text(body);
    }
  );

  server.registerTool(
    'get_pattern',
    {
      title: 'Get a UX pattern',
      description:
        'A recurring UX problem and the Sekura answer: the problem, the solution, the rules, the accessibility obligations, and the anti-patterns to avoid.',
      inputSchema: {
        id: z
          .enum(patterns.map((p) => p.id) as [string, ...string[]])
          .describe('Pattern id.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ id }) => {
      const body = formatPattern(id);
      return body === null
        ? unknownValue('pattern', id, patterns.map((x) => x.id), 'get_overview')
        : text(body);
    }
  );

  /* ---------------- Tokens ---------------- */

  server.registerTool(
    'get_tokens',
    {
      title: 'Get token values',
      description:
        'Resolved token values. Filter by group, by name fragment, or return everything. Shows the value in every theme so dark-mode differences are visible side by side.',
      inputSchema: {
        group: z.string().optional().describe(`Token group: ${tokenGroups().join(', ')}.`),
        filter: z.string().optional().describe('Substring match on token name, e.g. "border", "action-primary".'),
        theme: themeEnum.optional().describe('Show only this theme. Omit to show all four.'),
        includeScales: z.boolean().optional().describe('Include non-colour scales (spacing, radius, motion, z-index, typography).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ group, filter, theme, includeScales }) => {
      let list = semanticTokens;
      if (group) list = list.filter((t) => t.group === group);
      if (filter) {
        const f = filter.toLowerCase().replace(/^--sk-/, '');
        list = list.filter((t) => t.name.includes(f) || t.description.toLowerCase().includes(f));
      }

      const sections: string[] = [];

      if (list.length > 0) {
        const themesToShow = theme ? [theme] : THEMES;
        const header = `| Token | ${themesToShow.join(' | ')} | Description |`;
        const sep = `|---|${themesToShow.map(() => '---|').join('')}---|`;
        const rows = list
          .map((t) => {
            const vals = themesToShow.map((th) => `\`${resolvePrimitive(t.values[th])}\``).join(' | ');
            const exempt = t.contrastExempt ? ' *(contrast-exempt)*' : '';
            return `| \`--sk-${t.name}\` | ${vals} | ${t.description}${exempt} |`;
          })
          .join('\n');
        sections.push(`## Colour tokens (${list.length})\n\n${header}\n${sep}\n${rows}`);
      } else {
        sections.push('No colour tokens matched.');
      }

      if (includeScales) {
        const scaleRows = scaleEntries().filter(([name]) => !filter || name.toLowerCase().includes(filter.toLowerCase().replace(/^--sk-/, '')))
          .map(([name, value]) => `| \`--sk-${name}\` | \`${value}\` |`).join('\n');
        sections.push(`### Dimensional scales\n\n| Token | Value |\n|---|---|\n${scaleRows || '| (no matching scales) | |'}`);
        const densityRows = densityEntries(densities.comfortable!).filter(([name]) => !filter || name.includes(filter.toLowerCase().replace(/^--sk-/, '')))
          .map(([name]) => `| \`--sk-${name}\` | ${Object.values(densities).map(density => `\`${densityEntries(density).find(([key]) => key === name)![1]}\``).join(' | ')} |`).join('\n');
        sections.push(`### Density tokens\n\n| Token | ${Object.keys(densities).join(' | ')} |\n|---|${Object.keys(densities).map(() => '---|').join('')}\n${densityRows}`);
        const typeRows = Object.entries(typeScale)
          .map(([k, v]) => `| \`${k}\` | \`${v.fontSize}\` | \`${v.lineHeight}\` | \`${v.fontWeight}\` | \`${v.letterSpacing}\` | ${v.description} |`)
          .join('\n');
        sections.push(`### Type scale\n\n| Style | Size | Line height | Weight | Tracking | Use |\n|---|---|---|---|---|---|\n${typeRows}`);

        const elevRows = Object.entries(elevation)
          .map(([k, v]) => `| \`--sk-elevation-${k}\` | \`${v.surface}\` | ${v.usage} |`)
          .join('\n');
        sections.push(`### Elevation\n\n| Token | Paired surface | Use |\n|---|---|---|\n${elevRows}\n\nElevation is two tokens, not one: in dark mode the shadow contributes almost nothing and surface lightness does the work.`);

        const bpRows = Object.entries(breakpoints)
          .map(([k, v]) => `| \`${k}\` | ${v.min} / ${v.px}px | ${v.columns} | ${v.description} |`)
          .join('\n');
        sections.push(`### Breakpoints\n\n| Name | Min | Columns | Purpose |\n|---|---|---|---|\n${bpRows}\n\nIn practice \`lg\` is the only breakpoint most features need — flex-first layouts respond to their container instead.`);
      }

      return text(
        `# Sekura tokens\n\n${sections.join('\n\n')}\n\n---\nExport machine-readable formats with \`export_tokens\`. Primitive ramps: ${Object.keys(ramps).join(', ')}.`
      );
    }
  );

  server.registerTool(
    'export_tokens',
    {
      title: 'Export tokens in a build format',
      description:
        'Emit tokens in a consumable format. Each format documents its supported scopes, projections and consumer verification obligations; CSS is the complete runtime token artifact.',
      inputSchema: {
        format: z
          .enum(EXPORT_FORMATS as unknown as [ExportFormat, ...ExportFormat[]])
          .describe(
            Object.entries(formatDescriptions)
              .map(([k, v]) => `${k}: ${v}`)
              .join(' | ')
          ),
        theme: themeEnum.optional().describe('Only for the "json" format, which is single-theme.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ format, theme }) => {
      const out = exportTokens(format, theme);
      const lang =
        format === 'css' ? 'css'
        : format === 'scss' ? 'scss'
        : format === 'tailwind-v4' ? 'css'
        : format === 'swift' ? 'swift'
        : format === 'android' ? 'xml'
        : format === 'ts' || format === 'js' || format === 'tailwind-v3' ? 'ts'
        : 'json';
      return text(`# Tokens — ${format}\n\n${formatDescriptions[format]}\n\n\`\`\`${lang}\n${out}\n\`\`\``);
    }
  );

  server.registerTool(
    'get_primitives',
    {
      title: 'Get primitive colour ramps',
      description:
        'The raw colour ramps behind the semantic layer. Use these to build new semantic tokens or to re-brand. Never reference a primitive from product code — it does not change between themes, so it will not adapt to dark mode.',
      inputSchema: {
        ramp: z.string().optional().describe(`Ramp name: ${Object.keys(ramps).join(', ')}.`),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ ramp }) => {
      const entries = ramp ? { [ramp]: ramps[ramp] } : ramps;
      if (ramp && !Object.hasOwn(ramps, ramp)) {
        return unknownValue('colour ramp', ramp, Object.keys(ramps));
      }
      const sections = Object.entries(entries)
        .map(([name, values]) => {
          const rows = Object.entries(values!)
            .map(([step, hex]) => `| \`${name}-${step}\` | \`${hex}\` |`)
            .join('\n');
          return `## ${name}\n\n${rampDescriptions[name] ?? ''}\n\n| Step | Value |\n|---|---|\n${rows}`;
        })
        .join('\n\n');
      return text(`# Primitive ramps

Primitives carry no meaning on their own. Product code consumes the semantic layer;
primitives exist so the semantic layer has evenly-stepped values to point at.

Two neutral steps are pinned by contrast rather than by eye: \`neutral-400\` is the
lightest grey clearing 3:1 on white (so borders stay locatable), and \`neutral-500\`
is the lightest clearing 4.5:1 on the subtle surface (so tertiary text stays
readable). Moving either lighter breaks a promise the audit will catch.

${sections}`);
    }
  );

  server.registerTool(
    'suggest_token',
    {
      title: 'Find the right token for an intent',
      description:
        'Describe what you are styling in plain words and get the semantic tokens that apply, with resolved values per theme and a note on why that token rather than a neighbour. Use this instead of guessing a token name or reaching for a hex value.',
      inputSchema: {
        intent: z
          .string()
          .min(3)
          .describe('e.g. "subtle border on a card", "text for a timestamp", "background for a dropdown menu".'),
        limit: z.number().int().min(1).max(20).optional(),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ intent, limit }) => {
      const found = suggestTokens(intent, limit ?? 6);
      if (found.length === 0) {
        return text(
          emptyResult(
            'tokens',
            `Every token was considered; none maps to the intent "${intent}".`,
            [
              'Call `get_tokens({ includeScales: true })` to browse them all.',
              `Call \`search({ query: "${intent}" })\` to look across the whole system.`,
            ]
          )
        );
      }
      const body = found
        .map(
          (s) =>
            `### \`${s.cssVar}\`\n${s.description}\n\n| Theme | Value |\n|---|---|\n${THEMES.map((t) => `| ${t} | \`${s.values[t]}\` |`).join('\n')}\n\n**Why:** ${s.why}`
        )
        .join('\n\n');
      return text(`# Tokens for "${intent}"\n\n${body}`);
    }
  );

  /* ---------------- Verification ---------------- */

  server.registerTool(
    'check_contrast',
    {
      title: 'Check a colour pair against WCAG',
      description:
        'WCAG 2.2 contrast for the rendered foreground/background pair. Supports hex, transparent, modern rgb() and token names. Composites background over an explicit opaque backdrop, or the disclosed theme base when omitted, then foreground over that background.',
      inputSchema: {
        foreground: z.string().describe('Hex value, or a token name like "color-text-primary".'),
        background: z.string().describe('Hex/CSS colour, or a token name.'),
        backdrop: z.string().optional().describe('Opaque hex/CSS colour or token beneath the background. Defaults to the selected theme base, disclosed in the result.'),
        use: z
          .enum(['body-text', 'large-text', 'ui-component', 'decorative'])
          .optional()
          .describe('What the pair is for. Drives the threshold: 4.5:1 body, 3:1 large text and UI components.'),
        theme: themeEnum.optional().describe('Theme to resolve token names in (default light).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ foreground, background, backdrop, use, theme }) => {
      const th = (theme ?? 'light') as ThemeName;

      const resolve = (input: string): { value: string; note: string } => {
        const cleaned = input.replace(/^--sk-/, '');
        const token = getToken(cleaned);
        return token ? { value: resolvePrimitive(token.values[th]), note: `token \`--sk-${cleaned}\` in ${th}` } : { value: input, note: 'literal' };
      };
      const fg = resolve(foreground);
      const bg = resolve(background);
      const base = resolve(backdrop ?? 'color-surface-base');
      let verdict;
      try {
        verdict = evaluateContrast(fg.value, bg.value, use ?? 'body-text', base.value);
      } catch (err) {
        return invalidArgument('foreground, background or backdrop', (err as Error).message, {
          next: ['Pass a supported colour or a semantic token name.', 'Use an opaque backdrop matching the actual surface beneath the background.', 'Call `get_tokens` to list semantic token names.'],
        });
      }

      return text(`# Contrast: ${verdict.display}

**Foreground** \`${fg.value}\` (${fg.note})
**Background** \`${bg.value}\` (${bg.note})
**Backdrop** \`${base.value}\` (${base.note}; ${backdrop === undefined ? 'assumed theme base because backdrop was omitted' : 'explicitly supplied'})
**Rendered pair** \`${verdict.renderedForeground}\` on \`${verdict.renderedBackground}\` (hex display rounded; ratio uses full precision)
**Use** ${verdict.use}

## Verdict: ${verdict.grade === 'fail' ? '❌ FAIL' : verdict.grade === 'AAA' ? '✅ AAA' : '✅ AA'}

${verdict.advice}

| Requirement | Threshold | Result |
|---|---|---|
| AA body text | 4.5:1 | ${verdict.passes.aaBodyText ? '✅ pass' : '❌ fail'} |
| AA large text (24px, or 18.66px bold) | 3:1 | ${verdict.passes.aaLargeText ? '✅ pass' : '❌ fail'} |
| AAA body text | 7:1 | ${verdict.passes.aaaBodyText ? '✅ pass' : '❌ fail'} |
| AAA large text | 4.5:1 | ${verdict.passes.aaaLargeText ? '✅ pass' : '❌ fail'} |
| Non-text (1.4.11) | 3:1 | ${verdict.passes.aaNonText ? '✅ pass' : '❌ fail'} |

${verdict.grade === 'fail' ? `\n## What to use instead\n\n${(() => {
        const safe = semanticTokens.filter(token => token.name.includes('text') && !token.contrastExempt).flatMap(token => {
          const value = resolvePrimitive(token.values[th]);
          const result = evaluateContrast(value, bg.value, use ?? 'body-text', base.value);
          return result.grade === 'fail' ? [] : [{ token: token.name, value, ratio: result.display, raw: result.ratio }];
        }).sort((a, b) => b.raw - a.raw);
        return safe.length
          ? safe.slice(0, 5).map((s) => `- \`--sk-${s.token}\` (\`${s.value}\`) — ${s.ratio}`).join('\n')
          : 'Move the foreground two steps further from the background on its ramp, then re-check.';
      })()}` : ''}`);
    }
  );

  server.registerTool(
    'audit_theme',
    {
      title: 'Audit every declared contrast pairing',
      description:
        'Runs every contrast promise the design system makes against one theme or all four. This is the build gate — run it after any palette change. A pairing that is not declared here is not promised and must not be used to carry meaning.',
      inputSchema: {
        theme: themeEnum.optional().describe('One theme, or omit for all four.'),
        failuresOnly: z.boolean().optional().describe('Show only failures (default true when everything passes).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ theme, failuresOnly }) => {
      const themesToCheck = theme ? [theme as ThemeName] : THEMES;
      const rows = auditThemes(themesToCheck);
      const failures = rows.filter((r) => !r.pass);

      const perTheme = themesToCheck
        .map((t) => {
          const inTheme = rows.filter((r) => r.theme === t);
          const failed = inTheme.filter((r) => !r.pass).length;
          return `| ${t} | ${inTheme.length - failed}/${inTheme.length} | ${failed === 0 ? '✅ pass' : `❌ ${failed} failing`} |`;
        })
        .join('\n');

      let detail = '';
      if (failures.length > 0) {
        detail = `\n## Failures\n\n${failures
          .map(
            (f) =>
              `### [${f.theme}] \`${f.foreground}\` on \`${f.background}\`\n${f.foregroundValue} on ${f.backgroundValue} → **${f.display}** (needs ${f.use === 'body-text' ? '4.5:1' : '3:1'})\n\n${f.note}`
          )
          .join('\n\n')}`;
      } else if (failuresOnly === false) {
        detail = `\n## All pairings\n\n| Theme | Foreground | Background | Ratio | Use |\n|---|---|---|---|---|\n${rows
          .map((r) => `| ${r.theme} | \`${r.foreground}\` | \`${r.background}\` | ${r.display} | ${r.use} |`)
          .join('\n')}`;
      }

      const tightest = [...rows]
        .filter((r) => r.use === 'body-text')
        .sort((a, b) => a.ratio - b.ratio)
        .slice(0, 5);

      return text(`# Contrast audit

${rows.length} checks across ${themesToCheck.length} theme(s).

| Theme | Satisfied | Result |
|---|---|---|
${perTheme}

**${failures.length === 0 ? '✅ All declared pairings satisfied.' : `❌ ${failures.length} pairing(s) failing.`}**
${detail}

## Tightest text pairings (least headroom)
${tightest.map((r) => `- **${r.display}** [${r.theme}] \`${r.foreground}\` on \`${r.background}\``).join('\n')}

These are where a future palette edit will break first. Watch them.

---
Wire this into CI: \`npm run audit:contrast\` exits non-zero on any failure.`);
    }
  );

  server.registerTool(
    'validate_markup',
    {
      title: 'Lint markup against the specification',
      description:
        'Checks HTML or CSS for the accessibility and design-system failures that actually ship: missing accessible names, unlabelled inputs, hard-coded colours that break in dark mode, flex containers that will overflow, positive tabindex, removed focus outlines, and misused live regions. Advisory — a clean result is not a certificate of accessibility.',
      inputSchema: {
        markup: z.string().min(1).describe(`HTML and/or CSS to check; maximum ${MARKUP_LIMITS.codeUnits} UTF-16 code units. Parsed structure and accessible-name work are also bounded.`),
        componentId: z.string().optional().describe('Check against a specific component spec as well.'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ markup, componentId }) => {
      const findings = validateMarkup(markup, componentId);
      const limited = findings.find(finding => finding.rule === 'validation-limit');
      if (limited) {
        process.stderr.write(`${JSON.stringify({ event: 'markup_validation_rejected', reason: 'limit', codeUnits: markup.length })}\n`);
        return { ...invalidArgument('markup', limited.message, { code: 'VALIDATION_LIMIT', next: [limited.fix] }) };
      }
      const scope = `## Check scope\n\nChecked: ${MARKUP_CHECK_SCOPE.checked.join('; ')}.\n\nNot checked: ${MARKUP_CHECK_SCOPE.skipped.join('; ')}.`;
      if (findings.length === 0) {
        return { ...text(`# No issues found in checked patterns\n\n${summariseFindings(findings)}\n\n${scope}`), structuredContent: { status: 'completed', findings, scope: MARKUP_CHECK_SCOPE } };
      }
      const icon = { error: '❌', warning: '⚠️', info: 'ℹ️' } as const;
      const body = findings
        .map(
          (f) =>
            `### ${icon[f.severity]} ${f.rule}\n${f.message}\n${f.snippet ? `\n\`\`\`\n${f.snippet}\n\`\`\`\n` : ''}\n**Fix:** ${f.fix}${f.wcag ? `\n\n**WCAG:** ${f.wcag}` : ''}`
        )
        .join('\n\n');
      return { ...text(`# Validation: ${summariseFindings(findings)}\n\n${body}\n\n${scope}`), structuredContent: { status: 'completed', findings, scope: MARKUP_CHECK_SCOPE } };
    }
  );

  /* ---------------- Setup ---------------- */

  server.registerTool(
    'get_setup',
    {
      title: 'Get the project setup',
      description:
        'Everything needed to start: the HTML scaffold, the pre-paint theme script (which must be inline and synchronous, or you get a flash of the wrong theme), the reset, the utility layer, the prose styles, and the theme control markup.',
      inputSchema: {
        part: z
          .enum(['all', 'scaffold', 'theme-script', 'reset', 'utilities', 'prose', 'theme-control'])
          .optional()
          .describe('Which part to return (default all).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ part }) => {
      const p = part ?? 'all';
      const parts: string[] = [];
      const attribute = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      const stylesheet = urls ? `${urls.css}sekura.css` : '/assets/sekura.css';
      const behaviours = urls ? `${urls.js}sekura.iife.min.js` : '/assets/sekura.iife.min.js';

      if (p === 'all' || p === 'scaffold') {
        parts.push(`## HTML scaffold

\`\`\`html
<!doctype html>
<html lang="en" data-sk-density="comfortable">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <!-- Never set user-scalable=no or maximum-scale — it fails WCAG 1.4.4 outright. -->
  <title>Projects</title>

  <!-- 1. Theme script FIRST, inline and synchronous, before any stylesheet. -->
  ${themeScript.split('\n').slice(2).join('\n  ')}

  <!-- 2. Combined stylesheet includes tokens, reset, utilities and components. -->
  <link rel="stylesheet" href="${attribute(stylesheet)}" />
  <script src="${attribute(behaviours)}" defer></script>
</head>
<body class="sk-app-shell">
  <a class="sk-skip-link" href="#main">Skip to main content</a>

  <header class="sk-top-bar sk-top-bar--sticky"> ... </header>

  <div class="sk-app-shell__body">
    <nav class="sk-side-nav" aria-label="Primary"> ... </nav>
    <main class="sk-app-shell__main" id="main" tabindex="-1">
      <div class="sk-app-shell__content"> ... </div>
    </main>
  </div>

  <!-- Must exist at load, empty. Creating the region and its content together
       announces nothing. -->
  <div class="sk-toast-region" role="status" aria-live="polite" aria-label="Notifications"></div>
</body>
</html>
\`\`\``);
      }

      if (p === 'theme-script') parts.push(`## Theme script\n\n\`\`\`html\n${themeScript}\n\`\`\``);
      if (p === 'all' && parts.length === 1) parts.push(`## Theme script\n\n\`\`\`html\n${themeScript}\n\`\`\``);
      if (p === 'all' || p === 'reset') parts.push(`## Reset\n\n\`\`\`css\n${resetCss}\n\`\`\``);
      if (p === 'all' || p === 'utilities') parts.push(`## Utilities\n\n\`\`\`css\n${utilitiesCss}\n\`\`\``);
      if (p === 'all' || p === 'prose') parts.push(`## Prose\n\n\`\`\`css\n${proseCss}\n\`\`\``);
      if (p === 'all' || p === 'theme-control') parts.push(`## Theme control\n\n\`\`\`html\n${themeToggleHtml}\n\`\`\``);

      return text(`# Sekura setup

Order matters. The theme script must run **before first paint** — inline in
\`<head>\`, synchronous, before any stylesheet. Anything asynchronous is too late
and produces a flash of the wrong theme on every page load.

${parts.join('\n\n')}

---
${urls ? `The scaffold uses this instance's published paths, including its prefix. Check availability with \`get_endpoints\` or the manifest at \`${urls.manifest}\`.` : 'Stdio serves no HTTP assets. Save the CSS returned by `get_stylesheet` as `/assets/sekura.css` in your application public directory, and copy `dist-js/sekura.iife.min.js` from the installed/built Sekura package to `/assets/sekura.iife.min.js`. These are application-local paths, not URLs on the MCP process.'}

Use \`export_tokens({ format: "css" })\` and per-component CSS only when assembling a custom bundle.`);
    }
  );

  server.registerTool(
    'get_stylesheet',
    {
      title: 'Get the complete stylesheet',
      description:
        'The entire Sekura stylesheet as one file: tokens for all four themes and three densities, reset, prose, utilities, and every component. This is the single artefact needed to render any Sekura interface.',
      inputSchema: {
        include: z
          .array(z.enum(['tokens', 'reset', 'prose', 'utilities', 'components']))
          .optional()
          .describe('Layers to include (default all).'),
      },
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ include }) => {
      const want = new Set(include ?? ['tokens', 'reset', 'prose', 'utilities', 'components']);
      const chunks: string[] = [];

      if (want.has('tokens')) chunks.push(exportTokens('css'));
      if (want.has('reset')) chunks.push(resetCss);
      if (want.has('prose')) chunks.push(proseCss);
      if (want.has('utilities')) chunks.push(utilitiesCss);
      if (want.has('components')) {
        chunks.push('@layer sk-components {');
        for (const c of components) {
          chunks.push(`\n/* ===== ${c.name} (${c.id}) ===== */\n${c.css}`);
        }
        chunks.push('}');
      }

      const css = chunks.join('\n\n');
      const kb = (css.length / 1024).toFixed(1);

      return text(`# Sekura stylesheet

${want.size} layer(s), ${components.length} components, ~${kb} KB uncompressed.${fetchHint(
        urls ? `${urls.css}sekura.css` : undefined,
        'it'
      )}

Cascade layers are declared in order \`sk-reset, sk-base, sk-components, sk-utilities\`,
so application styles outside those layers always win without needing \`!important\`.

\`\`\`css
${css}
\`\`\``);
    }
  );

  /* ---------------- Deployment ---------------- */

  server.registerTool(
    'get_endpoints',
    {
      title: 'Where the published artefacts live',
      description:
        'Absolute URLs for the stylesheet, token files, behaviours bundle and documentation site served by this instance. Use this instead of assuming paths: the server may be mounted under a path prefix, and only it knows what that prefix is.',
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async () => {
      if (!urls) {
        return text(`# No published URLs

This server is running over **stdio**, so there is no origin to build URLs from
and nothing is being served over HTTP.

Run the container to publish the artefacts:

\`\`\`bash
docker run -d -p 8080:8080 ghcr.io/mictsi/sekuradesignmcp:${VERSION}
\`\`\`

To publish it under a path on an existing web server, set both of:

| Variable | Meaning |
|---|---|
| \`SEKURA_BASE_PATH\` | the path this process listens under, e.g. \`/design-system\` |
| \`SEKURA_EXTERNAL_URL\` | the public base URL links are generated against |

They are the same when the proxy passes the prefix through, and different when
it strips it. In the meantime, \`get_stylesheet\` and \`export_tokens\` return the
same content inline.`);
      }

      return text(`# Published endpoints

Base: \`${urls.base}\`

| Object | URL |
|---|---|
| MCP endpoint (POST) | \`${urls.mcp}\` |
| Health | \`${urls.health}\` |
| Manifest (JSON) | \`${urls.manifest}\` |
| Complete stylesheet | \`${urls.css}sekura.css\` |
| Tokens, CSS custom properties | \`${urls.tokensCss}\` |
| Tokens, W3C DTCG JSON | \`${urls.tokensJson}\` |
| Behaviours, drop-in script | \`${urls.js}sekura.iife.min.js\` |
| Behaviours, ES module | \`${urls.js}sekura.esm.min.js\` |
| Documentation site | \`${urls.docs}\` |

Link the stylesheet and the behaviours directly:

\`\`\`html
<link rel="stylesheet" href="${urls.css}sekura.css" />
<script src="${urls.js}sekura.iife.min.js" defer></script>
\`\`\`

These URLs already account for any path prefix and reverse proxy in front of
this server. Fetch \`${urls.manifest}\` for the same information as JSON, including
which artefacts are actually present in this deployment.`);
    }
  );

  /* ---------------- Resources ---------------- */
  for (const [name, uri, description, read] of [
    ['behaviors', 'sekura://behaviors', 'All public runtime APIs, supporting types and lifecycle contracts.', () => JSON.stringify(behaviorReference(), null, 2)],
    ['migration', 'sekura://migration/v2-to-v3', 'Full migration plan, behavior changes, compatibility baseline and bridge CSS.', () => JSON.stringify(migrationReference(), null, 2)],
    ['migration-3.1-alias', 'sekura://migration/v3.1', 'Compatibility alias for the current migration guide.', () => JSON.stringify(migrationReference(), null, 2)],
    ['migration-current', 'sekura://migration/v3.3', 'Current upgrade paths, behavior changes and compatibility guidance.', () => JSON.stringify(migrationReference(), null, 2)],
    ['migration-v3.3-patch', `sekura://migration/from/v${PATCH_SOURCE}`, `Upgrade from v${PATCH_SOURCE} to the current release.`, () => JSON.stringify(migrationReference(undefined, PATCH_SOURCE), null, 2)],
    ['migration-v3.2-current', 'sekura://migration/v3.2-to-v3.3', 'Upgrade from v3.2 to the current release.', () => JSON.stringify(migrationReference(undefined, '3.2.x'), null, 2)],
    ['migration-3.2-alias', 'sekura://migration/v3.2', 'Current migration guide with v2, v3.0 and v3.1 upgrade paths.', () => JSON.stringify(migrationReference(), null, 2)],
    ['migration-v3.0-current', 'sekura://migration/v3.0-to-v3.2', 'Upgrade to the current version from v3.0.', () => JSON.stringify(migrationReference(undefined, migrationSource('3.0.0')), null, 2)], // version-check-ignore: historical migration source, not the current product version.
    ['migration-v3.1-current', 'sekura://migration/v3.1-to-v3.2', 'Upgrade to the current version from v3.1.', () => JSON.stringify(migrationReference(undefined, migrationSource('3.1.0')), null, 2)], // version-check-ignore: historical migration source, not the current product version.
    ['migration-v3', 'sekura://migration/v3.0-to-v3.1', 'Upgrade path and compatibility baseline for v3.0 consumers.', () => JSON.stringify(migrationReference(undefined, MIGRATION_SOURCES[1]), null, 2)],
    ['components', 'sekura://components', 'Complete component specifications and implementation contracts.', () => JSON.stringify({ schemaVersion: 1, version: VERSION, components }, null, 2)],
  ] as const) server.registerResource(name, uri, { description, mimeType: 'application/json' }, async url => ({ contents: [{ uri: url.href, mimeType: 'application/json', text: read() }] }));


  server.registerResource(
    'tokens-css',
    'sekura://tokens/css',
    {
      title: 'Sekura tokens (CSS)',
      description: 'CSS custom properties for all four themes and three densities.',
      mimeType: 'text/css',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'text/css', text: exportTokens('css') }],
    })
  );

  server.registerResource(
    'tokens-dtcg',
    'sekura://tokens/dtcg',
    {
      title: 'Sekura tokens (W3C DTCG)',
      description: 'W3C Design Tokens Community Group JSON.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: 'application/json', text: exportTokens('dtcg') }],
    })
  );

  server.registerResource(
    'principles',
    'sekura://foundations/principles',
    {
      title: 'Sekura design principles',
      description: 'The seven decisions everything else follows from.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        { uri: uri.href, mimeType: 'text/markdown', text: formatFoundation('principles') ?? '' },
      ],
    })
  );

  server.registerResource(
    'dark-mode',
    'sekura://foundations/dark-mode',
    {
      title: 'Sekura dark mode guide',
      description: 'How dark mode differs from light, and the nine things that break silently.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        { uri: uri.href, mimeType: 'text/markdown', text: formatFoundation('dark-mode') ?? '' },
      ],
    })
  );

  /* ---------------- Prompts ---------------- */

  server.registerPrompt(
    'build-page',
    {
      title: 'Build a page with Sekura',
      description: 'Scaffold a page using the correct layout recipe, components and tokens.',
      argsSchema: {
        description: z.string().describe('What the page does, e.g. "a list of API keys with search and bulk revoke".'),
        layout: z.string().optional().describe(`Layout recipe id, if known: ${layouts.map((l) => l.id).join(', ')}.`),
      },
    },
    ({ description, layout }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Build this page with the Sekura Design System: ${description}

Work in this order:
1. \`get_overview\` if you have not already, to see what exists.
2. ${layout ? `\`get_layout({ id: "${layout}" })\`` : 'Pick a layout recipe with `get_layout` — list them via `get_overview`.'}
3. \`get_component\` for each component you will use, then \`get_component_code\` for the markup and CSS.
4. \`get_foundation({ id: "responsive-layout" })\` before writing any layout CSS.
5. \`get_foundation({ id: "workspace-design" })\` for the v3 visual direction and migration boundaries. Preserve existing integration names. Call \`get_migration_guide\` when upgrading, and \`get_behavior({ id })\` for each interactive component before wiring actions.
6. \`validate_integration\` with the selected components, markup, stylesheets, initialization and handled events; then compile, mount and exercise application outcomes.

Hard requirements:
- Use the fixed system layout width for navigation. Do not render navigation width inputs, resize handles or remembered width preferences. Keep mobile drawer and open/close navigation controls.
- Do not render Workspace, Your workspace or Sekura Workspace as default UI text. Do not add a generic workspace menu group, header, breadcrumb or switcher. Use the application’s actual domain names only where useful, and omit redundant identity captions. Internal component IDs, example URLs and data keys containing workspace are compatibility identifiers, not text to display. Validate labels after navigation and other runtime updates as well as on initial render.
- Semantic tokens only. No hex values, no primitive tokens, no arbitrary spacing.
- Follow \`get_pattern({ id: "form-choices" })\`. Prefer Combobox for one searchable value and Multi-select for many. Only a chosen ID counts. Keep previous chips when typing a new query.
- Follow \`get_pattern({ id: "search-and-filter" })\`. Keep filters mounted and editable. Update results independently, ignore stale responses and retain focus and scroll.
- Follow \`get_foundation({ id: "content-and-voice" })\`. Prefer plain labels. Use “My” for a personal collection and “your” when addressing the reader. Name shared, assigned or suggested work accurately.
- Flex-first: horizontal groups wrap, text-bearing flex children get \`min-inline-size: 0\`, widths are \`flex-basis\` not \`width\`.
- Align peer control borders with matching size/density. For labeled rows use sk-field-row: label, sk-field__hint, sk-field__control, sk-field__support. Put explanatory hints below labels and ABOVE controls; put errors/counters below controls and action-only cells in sk-field-row__actions inside that same row, with multiple actions in one sk-field-row__action-group. Keep chips and view controls separate. Top-align header title/description columns with action groups; header forms use sk-page-header__controls sk-field-row. Centre only unlabeled peers. Keep dropdown indicators visible at rest. No positional alignment patches.
- Verify aligned top edges and heights within 1 CSS pixel, including long labels, errors, every density, mobile, RTL and enlarged text.
- Must work in light and dark. Check the dark-mode note on every component you use.
- Every interactive element keyboard operable with a visible focus indicator.
- Loading, empty, error and no-access states all designed, not just the happy path.`,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    'review-ui',
    {
      title: 'Review UI against Sekura',
      description: 'Audit existing markup for design-system and accessibility compliance.',
      argsSchema: {
        markup: z.string().describe('The HTML/CSS to review.'),
      },
    },
    ({ markup }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Review this against the Sekura Design System.

Run \`validate_markup\` on it first, then check by hand for the things a linter cannot see:

- **Dark mode.** Would every colour still work at \`data-sk-theme="dark"\`? Look specifically for shadow-only elevation with no border, borders that would be too bright, and any baked-in SVG fill.
- **Colour alone.** Is any status, selection or direction conveyed by colour with no icon, shape or text?
- **Keyboard.** Is every interactive element reachable, in a sensible order, with a visible focus ring?
- **Flex overflow.** Do horizontal groups wrap? Do text-bearing flex children have \`min-inline-size: 0\`?
- **States.** Are loading, empty and error states present, or only the happy path?
- **Form choices.** Check form-choices. Does typing narrow the list without committing? Are the submitted IDs correct for one Combobox choice or many Multi-select choices?
- **Filtering.** Check search-and-filter. Are filters editable with stable focus and scroll while new results load? Can a stale request overwrite a newer query?
- **Copy.** Check content-and-voice. Do errors explain recovery and buttons name their action? Does each use of “My” or “your” reflect the speaker and actual ownership?

Markup:

\`\`\`html
${markup}
\`\`\``,
          },
        },
      ],
    })
  );

  server.registerPrompt(
    'implement-dark-mode',
    {
      title: 'Add dark mode to existing UI',
      description: 'Convert an interface to support the Sekura dark theme correctly.',
      argsSchema: {
        target: z.string().describe('What to convert, e.g. "our settings page" or a path.'),
      },
    },
    ({ target }) => ({
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `Add proper dark mode support to: ${target}

Read \`get_foundation({ id: "dark-mode" })\` first — it lists the nine failures that pass a design review and break in production.

Then work through:
1. Replace every hard-coded colour with a semantic token. Use \`suggest_token\` when unsure which.
2. Set \`color-scheme\` on the root, or scrollbars and native controls stay light.
3. Add the pre-paint theme script from \`get_setup({ part: "theme-script" })\`. It must be inline and synchronous.
4. Check elevation: raised surfaces go *lighter* on dark, recessed go *darker*, and every elevated element keeps its border.
5. Check borders: they go *darker* on dark, not lighter.
6. Check every SVG data URI, autofill style, and illustration asset.
7. Run \`audit_theme\` and fix anything failing.
8. Offer three theme choices — System, Light, Dark — with System as the default.`,
          },
        },
      ],
    })
  );

  return server;
}
