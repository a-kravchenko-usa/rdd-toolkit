import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

// Story v3/010, slice 2: the file-system side of the rename verification support (TEST-ONLY). A project is held as a `Tree`, a map from a relative POSIX path to its text; the oracle
// (`rename-oracle.ts`) works on trees alone and has no file-system access at all. These two functions only read a directory into a tree and write a tree out to an empty directory (for
// the synthetic disposable projects of the fixture); they rename and repair nothing.

export type Tree = ReadonlyMap<string, string>;

/** Reads every regular file under `root` (skipping `node_modules`); symbolic links are not followed. */
export function readTree(root: string): Tree {
  const tree = new Map<string, string>();
  const walk = (directory: string): void => {
    for (const name of readdirSync(directory).sort()) {
      const full = path.join(directory, name);
      const info = statSync(full, { throwIfNoEntry: false });
      if (info === undefined) continue;
      if (info.isDirectory()) {
        if (name !== "node_modules") walk(full);
      } else if (info.isFile()) tree.set(path.relative(root, full).split(path.sep).join("/"), readFileSync(full, "utf8"));
    }
  };
  walk(root);
  return tree;
}

/** Writes a tree into `root` (created if missing). Used only for the synthetic fixture. */
export function writeTree(tree: Tree, root: string): void {
  for (const [relative, text] of tree) {
    const full = path.join(root, ...relative.split("/"));
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, text);
  }
}
