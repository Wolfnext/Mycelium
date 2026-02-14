import { describe, it, expect } from 'vitest';
import {
  createNetwork,
  physarumStep,
  runPhysarumSimulation,
  findDyingEdges,
  computeNodeVitality,
} from '../src/physarum/simulation.js';
import { heatDiffusionStep, runHeatDiffusion } from '../src/physarum/heat-diffusion.js';
import { computePageRank } from '../src/physarum/pagerank.js';
import { runPhysarumEngine } from '../src/physarum/engine.js';
import { DEFAULT_PHYSARUM_CONFIG } from '../src/physarum/types.js';

describe('Physarum simulation', () => {
  it('tubes grow when flow exceeds decay', () => {
    const network = createNetwork(
      ['a', 'b'],
      [{ source: 'a', target: 'b' }],
      new Map([['a->b', 5.0]]),   // high flow
      new Map([['a', 5], ['b', 3]])
    );

    const initialThickness = network.edges[0].thickness;
    physarumStep(network, DEFAULT_PHYSARUM_CONFIG);

    expect(network.edges[0].thickness).toBeGreaterThan(initialThickness);
  });

  it('tubes shrink when flow is zero', () => {
    const network = createNetwork(
      ['a', 'b'],
      [{ source: 'a', target: 'b' }],
      new Map(), // no flow
      new Map()
    );

    const initialThickness = network.edges[0].thickness;
    physarumStep(network, DEFAULT_PHYSARUM_CONFIG);

    expect(network.edges[0].thickness).toBeLessThan(initialThickness);
  });

  it('tubes die after enough cycles without flow', () => {
    const network = createNetwork(
      ['a', 'b'],
      [{ source: 'a', target: 'b' }],
      new Map(), // zero flow
      new Map()
    );

    runPhysarumSimulation(network, {
      ...DEFAULT_PHYSARUM_CONFIG,
      simulationCycles: 100,
    });

    const dying = findDyingEdges(network, DEFAULT_PHYSARUM_CONFIG.deathThreshold);
    expect(dying.length).toBe(1);
    expect(dying[0].thickness).toBeLessThan(DEFAULT_PHYSARUM_CONFIG.deathThreshold);
  });
});

describe('Heat diffusion', () => {
  it('heat spreads from active to inactive nodes', () => {
    const network = createNetwork(
      ['hot', 'warm', 'cold'],
      [
        { source: 'hot', target: 'warm' },
        { source: 'warm', target: 'cold' },
      ],
      new Map(),
      new Map([['hot', 10]]) // only 'hot' has activity
    );
    network.nodes.get('hot')!.heat = 10;

    runHeatDiffusion(network, DEFAULT_PHYSARUM_CONFIG, 5);

    const hotHeat = network.nodes.get('hot')!.heat;
    const warmHeat = network.nodes.get('warm')!.heat;
    const coldHeat = network.nodes.get('cold')!.heat;

    expect(warmHeat).toBeGreaterThan(coldHeat);
    expect(hotHeat).toBeGreaterThan(warmHeat);
  });

  it('isolated nodes stay cold', () => {
    const network = createNetwork(
      ['hot', 'isolated'],
      [{ source: 'hot', target: 'hot' }], // self-loop, no connection to isolated
      new Map(),
      new Map([['hot', 10]])
    );
    network.nodes.get('hot')!.heat = 10;

    runHeatDiffusion(network, DEFAULT_PHYSARUM_CONFIG, 10);

    expect(network.nodes.get('isolated')!.heat).toBe(0);
  });
});

describe('PageRank', () => {
  it('nodes pointed to by many nodes get higher importance', () => {
    const network = createNetwork(
      ['hub', 'a', 'b', 'c'],
      [
        { source: 'a', target: 'hub' },
        { source: 'b', target: 'hub' },
        { source: 'c', target: 'hub' },
      ],
      new Map(),
      new Map()
    );

    computePageRank(network, DEFAULT_PHYSARUM_CONFIG);

    const hubRank = network.nodes.get('hub')!.importance;
    const aRank = network.nodes.get('a')!.importance;

    expect(hubRank).toBeGreaterThan(aRank);
  });
});

describe('Full Physarum engine', () => {
  it('identifies dying and thriving nodes', () => {
    const nodes = ['active1', 'active2', 'dead1', 'dead2'];
    const edges = [
      { source: 'active1', target: 'active2' },
      { source: 'dead1', target: 'dead2' },
    ];
    const flowData = new Map([
      ['active1->active2', 5.0],
      // dead edges have no flow
    ]);
    const activityData = new Map([
      ['active1', 10],
      ['active2', 8],
      // dead nodes have no activity
    ]);

    const result = runPhysarumEngine(nodes, edges, flowData, activityData);

    // Dead nodes should have lower vitality than active ones
    const activeVitality = result.network.nodes.get('active1')!.vitality;
    const deadVitality = result.network.nodes.get('dead1')!.vitality;

    expect(activeVitality).toBeGreaterThan(deadVitality);
  });

  it('detects dying edges with no flow', () => {
    const result = runPhysarumEngine(
      ['a', 'b'],
      [{ source: 'a', target: 'b' }],
      new Map(), // no flow
      new Map(), // no activity
      { ...DEFAULT_PHYSARUM_CONFIG, simulationCycles: 50 }
    );

    expect(result.dyingEdges.length).toBe(1);
  });
});
