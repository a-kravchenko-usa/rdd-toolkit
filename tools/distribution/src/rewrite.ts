import path from "node:path";
import { isNodeBuiltin, scanSpecifiers } from "./specifiers.js";

/** A module cannot be staged: it loads something the distribution does not allow. */
export class RewriteRefusal extends Error {
  constructor(
    readonly code: string,
    readonly module: string,
    reason: string,
  ) {
    super(`${module}: ${reason}`);
    this.name = "RewriteRefusal";
  }
}

export interface RewriteInput {
  /** The package-relative path the module will have (for example `lib/core/dist/engine.js`). */
  readonly file: string;
  readonly text: string;
  /** Component name to the package-relative path of its public entry module (for example `core` to `lib/core/dist/index.js`). */
  readonly entries: Readonly<Record<string, string>>;
  /** The scope of the internal packages, for example `@rdd-toolkit/`. */
  readonly scope: string;
  /** Vendored third-party code: bare specifier to the package-relative path of the module it is rewritten to (the descriptor's `vendored`). */
  readonly vendored?: Readonly<Record<string, string>>;
}

function relativeSpecifier(from: string, target: string): string {
  const relative = path.posix.relative(path.posix.dirname(from), target);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/**
 * Rewrites only the `@rdd-toolkit/<component>` specifiers and the declared vendored specifiers of static `import`/`export … from`
 * declarations and literal `import()` calls to relative paths inside the package (plan §4.3
 * step 2). Every other byte is preserved. Refused: any other bare specifier, a `node:` specifier
 * that is not a built-in, a non-literal `import()`, `require`, and a relative specifier that
 * leaves the package.
 */
export function rewriteSpecifiers(input: RewriteInput): string {
  const { file, text } = input;
  const scan = scanSpecifiers(file, text);
  const problem = scan.problems[0];
  if (problem !== undefined) throw new RewriteRefusal(problem.code, file, problem.message);

  const edits: { start: number; end: number; value: string }[] = [];
  for (const use of scan.uses) {
    const { specifier } = use;
    if (specifier.startsWith("node:")) {
      if (!isNodeBuiltin(specifier)) throw new RewriteRefusal("not-a-builtin", file, `${JSON.stringify(specifier)} is not a Node built-in module`);
      continue;
    }
    if (specifier.startsWith(".")) {
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      if (resolved.startsWith("../") || resolved === "..") throw new RewriteRefusal("leaves-package", file, `${JSON.stringify(specifier)} leaves the package`);
      continue;
    }
    if (specifier.startsWith(input.scope)) {
      const target = input.entries[specifier.slice(input.scope.length)];
      if (target !== undefined) {
        edits.push({ start: use.start, end: use.end, value: relativeSpecifier(file, target) });
        continue;
      }
    }
    const vendored = input.vendored?.[specifier];
    if (vendored !== undefined) {
      edits.push({ start: use.start, end: use.end, value: relativeSpecifier(file, vendored) });
      continue;
    }
    throw new RewriteRefusal("bare-specifier", file, `${JSON.stringify(specifier)} is a bare specifier the distribution cannot resolve (no runtime dependency is allowed)`);
  }
  let result = text;
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) result = result.slice(0, edit.start) + edit.value + result.slice(edit.end);
  return result;
}
