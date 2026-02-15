import type { DuplicationCluster, DuplicationMember } from '@mycelium/core';
import type { HashedFunction } from './ast-hash.js';
import type { SimilarityPair } from './similarity.js';

/**
 * Union-Find data structure for clustering.
 */
class UnionFind {
  private parent: Map<string, string> = new Map();
  private rank: Map<string, number> = new Map();

  find(x: string): string {
    if (!this.parent.has(x)) {
      this.parent.set(x, x);
      this.rank.set(x, 0);
    }
    if (this.parent.get(x) !== x) {
      this.parent.set(x, this.find(this.parent.get(x)!));
    }
    return this.parent.get(x)!;
  }

  union(x: string, y: string): void {
    const rx = this.find(x);
    const ry = this.find(y);
    if (rx === ry) return;

    const rankX = this.rank.get(rx) ?? 0;
    const rankY = this.rank.get(ry) ?? 0;

    if (rankX < rankY) {
      this.parent.set(rx, ry);
    } else if (rankX > rankY) {
      this.parent.set(ry, rx);
    } else {
      this.parent.set(ry, rx);
      this.rank.set(rx, rankX + 1);
    }
  }

  getGroups(): Map<string, string[]> {
    const groups = new Map<string, string[]>();
    for (const key of this.parent.keys()) {
      const root = this.find(key);
      const group = groups.get(root) ?? [];
      group.push(key);
      groups.set(root, group);
    }
    return groups;
  }
}

/**
 * Cluster similar function pairs using Union-Find.
 * Returns groups of duplicated functions.
 */
export function clusterDuplicates(
  pairs: SimilarityPair[],
  allFunctions: HashedFunction[]
): DuplicationCluster[] {
  const uf = new UnionFind();
  const fnMap = new Map<string, HashedFunction>();

  for (const fn of allFunctions) {
    const id = `${fn.filePath}:${fn.line}`;
    fnMap.set(id, fn);
  }

  const pairSimilarities = new Map<string, number>();
  for (const pair of pairs) {
    const idA = `${pair.a.filePath}:${pair.a.line}`;
    const idB = `${pair.b.filePath}:${pair.b.line}`;
    uf.union(idA, idB);
    const key = idA < idB ? `${idA}|${idB}` : `${idB}|${idA}`;
    pairSimilarities.set(
      key,
      Math.max(pairSimilarities.get(key) ?? 0, pair.similarity)
    );
  }

  const groups = uf.getGroups();
  const clusters: DuplicationCluster[] = [];
  let clusterId = 0;

  for (const [, memberIds] of groups) {
    if (memberIds.length < 2) continue;

    const members: DuplicationMember[] = memberIds
      .map((id) => {
        const fn = fnMap.get(id);
        if (!fn) return null;
        return {
          filePath: fn.filePath,
          line: fn.line,
          endLine: fn.endLine,
          symbol: fn.name,
          hash: fn.hash,
        };
      })
      .filter((m): m is DuplicationMember => m !== null);

    if (members.length < 2) continue;

    // Average similarity within cluster
    let totalSim = 0;
    let count = 0;
    for (let i = 0; i < memberIds.length; i++) {
      for (let j = i + 1; j < memberIds.length; j++) {
        const key =
          memberIds[i] < memberIds[j]
            ? `${memberIds[i]}|${memberIds[j]}`
            : `${memberIds[j]}|${memberIds[i]}`;
        totalSim += pairSimilarities.get(key) ?? 0;
        count++;
      }
    }

    clusters.push({
      id: clusterId++,
      members,
      similarity: count > 0 ? totalSim / count : 1,
    });
  }

  return clusters;
}
