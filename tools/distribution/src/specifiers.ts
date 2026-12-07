import { builtinModules } from "node:module";
import ts from "typescript";

/** One module specifier found in a module, with the position of its text (inside the quotes). */
export interface SpecifierUse {
  readonly specifier: string;
  readonly kind: "static" | "dynamic";
  /** Offsets of the specifier text, without its quotes. */
  readonly start: number;
  readonly end: number;
}

/** Something in a module that the assembly refuses to handle. */
export interface SpecifierProblem {
  readonly code: "non-literal-import" | "require-call" | "import-equals" | "complex-specifier";
  readonly message: string;
}

export interface SpecifierScan {
  readonly uses: SpecifierUse[];
  readonly problems: SpecifierProblem[];
}

const BUILTINS = new Set(builtinModules.filter((name) => !name.startsWith("_")));

/** True for `node:` followed by a built-in module name. */
export function isNodeBuiltin(specifier: string): boolean {
  return specifier.startsWith("node:") && BUILTINS.has(specifier.slice(5));
}

/**
 * Finds every static `import`/`export … from` specifier and every literal `import()` in a
 * JavaScript module, with exact offsets, by syntax tree. Anything else that loads a module (a
 * non-literal `import()`, `require`, `import x = require()`) is reported as a problem.
 */
export function scanSpecifiers(file: string, text: string): SpecifierScan {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.ESNext, true, ts.ScriptKind.JS);
  const uses: SpecifierUse[] = [];
  const problems: SpecifierProblem[] = [];

  const literal = (node: ts.Expression, kind: SpecifierUse["kind"]): void => {
    if (!ts.isStringLiteral(node)) {
      problems.push({ code: "non-literal-import", message: "a module is loaded through an expression that is not a string literal" });
      return;
    }
    const start = node.getStart(source);
    const raw = text.slice(start, node.end);
    const quote = raw[0];
    if ((quote !== '"' && quote !== "'") || raw !== `${quote}${node.text}${quote}`) {
      problems.push({ code: "complex-specifier", message: `the specifier ${JSON.stringify(node.text)} is written with an escape or an unusual quote` });
      return;
    }
    uses.push({ specifier: node.text, kind, start: start + 1, end: node.end - 1 });
  };

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) literal(node.moduleSpecifier, "static");
    else if (ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined) literal(node.moduleSpecifier, "static");
    else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) {
      problems.push({ code: "import-equals", message: "a module is loaded with `import x = require(...)`" });
    } else if (ts.isCallExpression(node)) {
      if (node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        const first = node.arguments[0];
        if (first === undefined) problems.push({ code: "non-literal-import", message: "import() has no argument" });
        else literal(first, "dynamic");
      } else if (ts.isIdentifier(node.expression) && node.expression.text === "require") {
        problems.push({ code: "require-call", message: "a module is loaded with require()" });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { uses, problems };
}
