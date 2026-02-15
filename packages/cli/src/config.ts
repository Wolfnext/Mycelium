import path from 'node:path';
import fs from 'node:fs';
import { DEFAULT_CONFIG, type MyceliumConfig } from '@mycelium/core';

const CONFIG_FILENAMES = [
  'mycelium.config.ts',
  'mycelium.config.js',
  'mycelium.config.json',
];

export async function loadConfig(
  rootDir: string
): Promise<MyceliumConfig> {
  for (const filename of CONFIG_FILENAMES) {
    const filePath = path.resolve(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;

    if (filename.endsWith('.json')) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const userConfig = JSON.parse(raw) as Partial<MyceliumConfig>;
      return mergeConfig(userConfig, rootDir);
    }

    try {
      const mod = await import(filePath);
      const userConfig = (mod.default ?? mod) as Partial<MyceliumConfig>;
      return mergeConfig(userConfig, rootDir);
    } catch {
      // If require fails, fall through to default
    }
  }

  return { ...DEFAULT_CONFIG, rootDir: path.resolve(rootDir) };
}

function mergeConfig(
  userConfig: Partial<MyceliumConfig>,
  rootDir: string
): MyceliumConfig {
  return {
    ...DEFAULT_CONFIG,
    ...userConfig,
    rootDir: path.resolve(rootDir, userConfig.rootDir ?? '.'),
    git: { ...DEFAULT_CONFIG.git, ...userConfig.git },
    symbiont: { ...DEFAULT_CONFIG.symbiont, ...userConfig.symbiont },
    mycorrhiza: { ...DEFAULT_CONFIG.mycorrhiza, ...userConfig.mycorrhiza },
    physarum: { ...DEFAULT_CONFIG.physarum, ...userConfig.physarum },
  };
}

export function generateDefaultConfig(): string {
  return `import type { MyceliumConfig } from '@mycelium/core';

const config: Partial<MyceliumConfig> = {
  include: ['src/**/*.ts', 'src/**/*.tsx'],
  exclude: ['node_modules/**', 'dist/**', '**/*.test.ts', '**/*.spec.ts'],
  agents: ['decomposer', 'symbiont', 'mycorrhiza', 'physarum'],
  minConfidence: 0.5,
  output: 'terminal',
  git: {
    enabled: true,
    activityWindow: 90,
  },
  symbiont: {
    similarityThreshold: 0.85,
    minLines: 3,
  },
  mycorrhiza: {
    couplingThreshold: 0.8,
  },
  physarum: {
    decayRate: 0.1,
    deathThreshold: 0.05,
    diffusionRate: 0.3,
    coolingRate: 0.05,
    dampingFactor: 0.85,
    pageRankIterations: 20,
    simulationCycles: 10,
  },
};

export default config;
`;
}
