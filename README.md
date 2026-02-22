# Mycelium — Biodegradable Code Toolkit

Treats dead and aging code like organic matter in a forest. Decomposes it and returns "nutrients" to your team.

## Packages

| Package | Description |
|---------|-------------|
| `@mycelium/core` | Shared AST, git, graph, Physarum engine, and metrics utilities |
| `eslint-plugin-mycelium` | ESLint rules for code expiry (`@expires`, `@ttl`, `@owner`) |
| `@mycelium/cli` | CLI with 4 analysis agents + visualization |

## Installation

```bash
npm install --save-dev eslint-plugin-mycelium @mycelium/cli
```

## CLI Usage

### Scan — Run Analysis Agents

```bash
# Run all 4 agents
npx mycelium scan

# Run a specific agent
npx mycelium scan --agent decomposer
npx mycelium scan --agent symbiont
npx mycelium scan --agent mycorrhiza
npx mycelium scan --agent physarum

# Target a specific directory
npx mycelium scan --root ./src

# JSON output (for CI pipelines)
npx mycelium scan --json

# Filter by minimum confidence
npx mycelium scan --min-confidence 0.7
```

### Visualize — D3.js Dependency Graph

Generates a standalone HTML file with an interactive force-directed graph.

```bash
npx mycelium visualize

# Custom output path
npx mycelium visualize --output report.html

# Target a specific directory
npx mycelium visualize --root ./src
```

Nodes are colored by vitality (green = healthy, red = dying). Edge thickness reflects dependency flow strength.

### Ingest — Metrics Ingestion

Connect real telemetry data (call counts, request volumes) to power the Physarum agent with production data instead of git-churn estimates.

```bash
# Generate a metrics template pre-filled with discovered modules
npx mycelium ingest --template

# Check status of loaded metrics
npx mycelium ingest --status

# Generate an OpenTelemetry export script
npx mycelium ingest --otel

# Generate a Prometheus query script
npx mycelium ingest --prometheus
```

#### Metrics File Format

Place a `mycelium-metrics.json` in your project root (or set `metricsPath` in config):

```json
{
  "period": "30d",
  "collectedAt": "2026-02-27T00:00:00Z",
  "source": "otel",
  "functions": {
    "src/api/users.ts:getUser":    { "calls": 50000, "p99Ms": 45 },
    "src/api/users.ts:deleteUser": { "calls": 12 },
    "src/legacy/old.ts:convert":   { "calls": 0 }
  },
  "modules": {
    "src/api/users.ts":   { "requests": 50000 },
    "src/legacy/old.ts":  { "requests": 0 }
  }
}
```

When this file is present, the Physarum agent uses real call counts to compute vitality. Without it, Physarum falls back to git commit frequency as a proxy.

### Init — Generate Config

```bash
npx mycelium init
```

Creates a `mycelium.config.ts` with default settings.

## Agents

### Decomposer — Dead Code Detection

Finds dead code through 4 analysis passes:

1. **Exported-but-never-imported** — exports with no cross-file consumers (confidence 0.8)
2. **Unused imports** — import bindings never referenced (confidence 0.9)
3. **Expired `@expires` tags** — past-due expiry annotations (confidence 1.0)
4. **Git call frequency** — functions absent from recent git history (+0.3 confidence)

### Symbiont — Duplication Detection

Finds duplicate and near-duplicate code:

1. **Structural hashing** — AST body traversal producing `[SyntaxKind, ChildCount, Depth]` sequences, ignoring identifiers/literals. Exact hash match = clone.
2. **Fuzzy matching** — Levenshtein distance on SyntaxKind sequences. Similarity >= 0.85 = near-duplicate.
3. **Clustering** — Union-Find grouping of similar pairs into duplication clusters.

### Mycorrhiza — Codebase Health

Analyzes structural health of the dependency graph:

- **Dependency graph** — full import resolution via ts-morph
- **Metabolism metrics** — age, churn rate, fan-in, fan-out, coupling score, LOC per module
- **Findings** — high coupling (>0.8), aging modules, circular dependencies (Tarjan's SCC)
- **Graph JSON** — structured output ready for visualization

### Physarum — Vitality Mapping (Slime Mold Algorithm)

Bio-inspired agent modeling code vitality using Physarum Polycephalum dynamics:

1. **Tube simulation** — `dD/dt = |Q| - γD`. Dependency edges grow when used, decay when idle. Edges below threshold die.
2. **Heat diffusion** — activity propagates through the dependency graph. Hot modules warm their neighbors.
3. **Inverse PageRank** — structurally important modules (many dependents) get higher base vitality.

**With telemetry**: uses real call counts from `mycelium-metrics.json` to seed activity.
**Without telemetry**: falls back to git commit frequency as a proxy.

Output includes vitality scores per module and a list of dying nodes/edges.

## ESLint Plugin

### Setup (flat config)

```js
// eslint.config.mjs
import mycelium from 'eslint-plugin-mycelium';
export default [mycelium.configs.recommended];
```

### Rules

#### `mycelium/expires`

Mark code with an expiry date. Build fails after the date passes.

```ts
/** @expires 2025-06-01 */
export function temporaryMigration() { ... }
```

#### `mycelium/ttl`

Annotate expected lifespan in days. Warns during linting as a reminder.

```ts
/** @ttl 90 */
export function experimentalFeature() { ... }
```

#### `mycelium/owner-required`

Requires an `@owner` tag on all exported declarations.

```ts
/** @owner platform-team */
export function criticalService() { ... }
```

## Configuration

Create `mycelium.config.ts` in your project root:

```ts
import type { MyceliumConfig } from '@mycelium/core';

const config: Partial<MyceliumConfig> = {
  rootDir: '.',
  include: ['src/**/*.ts'],
  exclude: ['**/*.test.ts', '**/*.spec.ts', 'node_modules/**'],
  agents: ['decomposer', 'symbiont', 'mycorrhiza', 'physarum'],
  minConfidence: 0.5,
  metricsPath: './mycelium-metrics.json',
  physarum: {
    steps: 50,
    gamma: 0.05,
    diffusionAlpha: 0.3,
    pageRankDamping: 0.85,
    dyingThreshold: 0.1,
  },
};

export default config;
```

## Development

```bash
# Install dependencies
npm install

# Build all packages
npm run build

# Run all tests
npm test
```

## Architecture

```
mycelium/
├── packages/
│   ├── core/           # AST, git, graph, Physarum engine, metrics
│   ├── eslint-plugin/  # 3 ESLint rules (expires, ttl, owner-required)
│   └── cli/            # 4 agents + visualization + metrics ingestion
└── vitest.workspace.ts
```

Built with TypeScript, ts-morph, simple-git, and D3.js. Monorepo managed with npm workspaces.

## License

MIT — see [LICENSE](LICENSE).
