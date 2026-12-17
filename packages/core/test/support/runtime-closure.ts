import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

// The runtime import closure of a TypeScript module (v3/005, Slice 2 guards): each module is transpiled with the repository's own
// module settings (`verbatimModuleSyntax`), so that exactly the imports a build keeps are followed: `import type` is erased,
// while `import { type X }` stays as a module load, as it does in the emitted code. A workspace specifier is followed through the
// caller's resolution table; anything else that is not relative is reported as external.

export interface ClosureImport {
  /** The importing module, absolute. */
  readonly from: string;
  readonly specifier: string;
  /** The names imported or re-exported by name; `*` for a namespace or star form; empty for a bare module load. */
  readonly names: readonly string[];
}

export interface RuntimeClosure {
  /** Every module reached, absolute, sorted. */
  readonly modules: readonly string[];
  /** Every kept import whose specifier is neither relative nor in the resolution table (a `node:` module, a package). */
  readonly external: readonly ClosureImport[];
  /** Every kept import of a workspace specifier in the resolution table. */
  readonly workspace: readonly ClosureImport[];
  /** Every `import()` call, which a guard refuses outright. */
  readonly dynamic: readonly ClosureImport[];
}

const COMPILER_OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2023,
  module: ts.ModuleKind.ESNext,
  verbatimModuleSyntax: true,
};

function keptImports(file: string): { imports: ClosureImport[]; dynamic: ClosureImport[] } {
  const emitted = ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: COMPILER_OPTIONS, fileName: file }).outputText;
  const source = ts.createSourceFile(file, emitted, ts.ScriptTarget.Latest, true);
  const imports: ClosureImport[] = [];
  const dynamic: ClosureImport[] = [];
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.importClause;
      const names: string[] = [];
      if (clause?.name !== undefined) names.push("default");
      const bindings = clause?.namedBindings;
      if (bindings !== undefined) {
        if (ts.isNamespaceImport(bindings)) names.push("*");
        else for (const element of bindings.elements) names.push((element.propertyName ?? element.name).text);
      }
      imports.push({ from: file, specifier: statement.moduleSpecifier.text, names });
    } else if (ts.isExportDeclaration(statement) && statement.moduleSpecifier !== undefined && ts.isStringLiteral(statement.moduleSpecifier)) {
      const clause = statement.exportClause;
      const names = clause === undefined || ts.isNamespaceExport(clause) ? ["*"] : clause.elements.map((element) => (element.propertyName ?? element.name).text);
      imports.push({ from: file, specifier: statement.moduleSpecifier.text, names });
    }
  }
  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const argument = node.arguments[0];
      dynamic.push({ from: file, specifier: argument !== undefined && ts.isStringLiteral(argument) ? argument.text : "(computed)", names: [] });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { imports, dynamic };
}

function resolveRelative(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier);
  for (const candidate of [base.replace(/\.js$/, ".ts"), base.replace(/\.js$/, ".tsx"), base]) if (existsSync(candidate)) return candidate;
  throw new Error(`${from}: ${specifier} does not resolve`);
}

/** The runtime closure of `entry`. `workspaces` maps a bare workspace specifier to the absolute source file it resolves to. */
export function runtimeClosure(entry: string, workspaces: Readonly<Record<string, string>> = {}): RuntimeClosure {
  const seen = new Set<string>();
  const external: ClosureImport[] = [];
  const workspace: ClosureImport[] = [];
  const dynamic: ClosureImport[] = [];
  const queue = [path.resolve(entry)];
  while (queue.length > 0) {
    const file = queue.shift() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    const kept = keptImports(file);
    dynamic.push(...kept.dynamic);
    for (const use of kept.imports) {
      if (use.specifier.startsWith(".")) queue.push(resolveRelative(file, use.specifier));
      else if (workspaces[use.specifier] !== undefined) {
        workspace.push(use);
        queue.push(workspaces[use.specifier] as string);
      } else external.push(use);
    }
  }
  return { modules: [...seen].sort(), external, workspace, dynamic };
}

/** The names a module exports by name (its own declarations and its re-exports), from its source. */
export function exportedNames(file: string): Set<string> {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const names = new Set<string>();
  for (const statement of source.statements) {
    if (ts.isExportDeclaration(statement) && !statement.isTypeOnly && statement.exportClause !== undefined && ts.isNamedExports(statement.exportClause)) {
      for (const element of statement.exportClause.elements) if (!element.isTypeOnly) names.add(element.name.text);
    }
    const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) : undefined;
    if (modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) !== true) continue;
    if (ts.isVariableStatement(statement)) for (const declaration of statement.declarationList.declarations) if (ts.isIdentifier(declaration.name)) names.add(declaration.name.text);
    if ((ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) && statement.name !== undefined) names.add(statement.name.text);
  }
  return names;
}
