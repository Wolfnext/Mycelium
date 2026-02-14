import type { SourceFile } from 'ts-morph';

/**
 * A directed import graph: node → set of nodes it imports.
 */
export class DependencyGraph {
  private adjacency = new Map<string, Set<string>>();
  private reverseAdj = new Map<string, Set<string>>();

  addNode(id: string): void {
    if (!this.adjacency.has(id)) {
      this.adjacency.set(id, new Set());
    }
    if (!this.reverseAdj.has(id)) {
      this.reverseAdj.set(id, new Set());
    }
  }

  addEdge(from: string, to: string): void {
    this.addNode(from);
    this.addNode(to);
    this.adjacency.get(from)!.add(to);
    this.reverseAdj.get(to)!.add(from);
  }

  getNodes(): string[] {
    return [...this.adjacency.keys()];
  }

  getEdges(): Array<{ source: string; target: string }> {
    const edges: Array<{ source: string; target: string }> = [];
    for (const [source, targets] of this.adjacency) {
      for (const target of targets) {
        edges.push({ source, target });
      }
    }
    return edges;
  }

  getOutgoing(id: string): string[] {
    return [...(this.adjacency.get(id) ?? [])];
  }

  getIncoming(id: string): string[] {
    return [...(this.reverseAdj.get(id) ?? [])];
  }

  fanOut(id: string): number {
    return this.adjacency.get(id)?.size ?? 0;
  }

  fanIn(id: string): number {
    return this.reverseAdj.get(id)?.size ?? 0;
  }

  get size(): number {
    return this.adjacency.size;
  }

  static fromSourceFiles(
    sourceFiles: SourceFile[],
    rootDir: string
  ): DependencyGraph {
    const graph = new DependencyGraph();
    const pathSet = new Set(sourceFiles.map((sf) => sf.getFilePath()));

    for (const sf of sourceFiles) {
      const filePath = sf.getFilePath();
      graph.addNode(filePath);

      for (const imp of sf.getImportDeclarations()) {
        const resolved = imp.getModuleSpecifierSourceFile();
        if (resolved) {
          const resolvedPath = resolved.getFilePath();
          if (pathSet.has(resolvedPath)) {
            graph.addEdge(filePath, resolvedPath);
          }
        }
      }
    }

    return graph;
  }
}
