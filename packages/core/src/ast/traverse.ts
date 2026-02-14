import { type SourceFile, type Node, SyntaxKind } from 'ts-morph';

export interface ExportInfo {
  name: string;
  filePath: string;
  line: number;
  kind: string;
  node: Node;
}

export interface ImportInfo {
  name: string;
  moduleSpecifier: string;
  filePath: string;
  line: number;
  node: Node;
}

export function getExports(sourceFile: SourceFile): ExportInfo[] {
  const exports: ExportInfo[] = [];
  const exportedDecls = sourceFile.getExportedDeclarations();

  for (const [name, decls] of exportedDecls) {
    for (const decl of decls) {
      exports.push({
        name,
        filePath: sourceFile.getFilePath(),
        line: decl.getStartLineNumber(),
        kind: SyntaxKind[decl.getKind()],
        node: decl,
      });
    }
  }

  return exports;
}

export function getImports(sourceFile: SourceFile): ImportInfo[] {
  const imports: ImportInfo[] = [];

  for (const imp of sourceFile.getImportDeclarations()) {
    const moduleSpec = imp.getModuleSpecifierValue();

    // Default import
    const defaultImport = imp.getDefaultImport();
    if (defaultImport) {
      imports.push({
        name: defaultImport.getText(),
        moduleSpecifier: moduleSpec,
        filePath: sourceFile.getFilePath(),
        line: imp.getStartLineNumber(),
        node: defaultImport,
      });
    }

    // Named imports
    for (const named of imp.getNamedImports()) {
      imports.push({
        name: named.getName(),
        moduleSpecifier: moduleSpec,
        filePath: sourceFile.getFilePath(),
        line: named.getStartLineNumber(),
        node: named,
      });
    }

    // Namespace import
    const nsImport = imp.getNamespaceImport();
    if (nsImport) {
      imports.push({
        name: nsImport.getText(),
        moduleSpecifier: moduleSpec,
        filePath: sourceFile.getFilePath(),
        line: imp.getStartLineNumber(),
        node: nsImport,
      });
    }
  }

  return imports;
}

export function getDeclarations(sourceFile: SourceFile): Node[] {
  const decls: Node[] = [];
  decls.push(...sourceFile.getFunctions());
  decls.push(...sourceFile.getClasses());
  decls.push(...sourceFile.getVariableStatements());
  decls.push(...sourceFile.getInterfaces());
  decls.push(...sourceFile.getTypeAliases());
  decls.push(...sourceFile.getEnums());
  return decls;
}

export function walkNodes(
  sourceFile: SourceFile,
  visitor: (node: Node, depth: number) => void
): void {
  function walk(node: Node, depth: number): void {
    visitor(node, depth);
    for (const child of node.getChildren()) {
      walk(child, depth + 1);
    }
  }
  walk(sourceFile, 0);
}
