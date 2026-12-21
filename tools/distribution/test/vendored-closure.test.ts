import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkVendoredClosure } from "../src/closure.js";
import type { Inventory } from "../src/contract.js";
import { checkoutDir } from "./support/checkout.js";
import { contract } from "./support/fixture.js";

// Story v2/004, slice 1 (plan §4.3): the closure check of a vendored file subset. node-pty is vendored as the files reached on
// macOS only; the literal relative requires from its entry must all be in the subset, the one dynamic native load must be declared,
// and the Windows modules that a platform guard reaches are declared absent.

const read = (packed: string): string | undefined => {
  try {
    return readFileSync(path.join(checkoutDir, "node_modules", "node-pty", packed.slice("lib/node-pty/".length)), "utf8");
  } catch {
    return undefined;
  }
};
const withoutEntry = (inventory: Inventory, packed: string): Inventory => ({ ...inventory, components: inventory.components.map((component) => ({ ...component, entries: component.entries.filter((entry) => entry.path !== packed) })) });

describe("the closure of the vendored node-pty subset", () => {
  it("is complete for the contract as authored: every reached file is declared, every declared file is reached, one dynamic native load", () => {
    expect(checkVendoredClosure(contract.descriptor, contract.inventory, read)).toEqual([]);
  });

  it("fails when a file the entry reaches is not in the subset", () => {
    const findings = checkVendoredClosure(contract.descriptor, withoutEntry(contract.inventory, "lib/node-pty/lib/terminal.js"), read);
    expect(findings.map((finding) => finding.code)).toContain("vendored-require-outside-subset");
  });

  it("fails when a declared JavaScript file is reached from no entry", () => {
    const findings = checkVendoredClosure(contract.descriptor, contract.inventory, (packed) => (packed === "lib/node-pty/lib/index.js" ? (read(packed) ?? "").replace("require('./unixTerminal')", "undefined") : read(packed)));
    expect(findings.map((finding) => finding.code)).toContain("vendored-unreached-file");
  });

  it("fails on a non-literal require outside the declared native load, and on an undeclared second one", () => {
    const hostile = (packed: string): string | undefined => (packed === "lib/node-pty/lib/terminal.js" ? `${read(packed) ?? ""}\nrequire(process.argv[2]);\n` : read(packed));
    expect(checkVendoredClosure(contract.descriptor, contract.inventory, hostile).map((finding) => finding.code)).toContain("vendored-dynamic-require");
    const second = (packed: string): string | undefined => (packed === "lib/node-pty/lib/utils.js" ? `${read(packed) ?? ""}\nrequire(process.argv[2]);\n` : read(packed));
    expect(checkVendoredClosure(contract.descriptor, contract.inventory, second).map((finding) => finding.code)).toContain("vendored-native-load-count");
  });

  it("fails when the subset holds no native module although it declares a native load, and when a platform-guarded module is shipped", () => {
    const nativeFiles = ["darwin-arm64", "linux-arm64", "linux-x64"].map((platform) => `lib/node-pty/prebuilds/${platform}/pty.node`);
    // One native module left is enough; none left is refused (Story v2.2/004: the Linux modules count as the subset's native modules too).
    expect(checkVendoredClosure(contract.descriptor, withoutEntry(contract.inventory, nativeFiles[0] as string), read).map((finding) => finding.code)).not.toContain("vendored-native-missing");
    expect(checkVendoredClosure(contract.descriptor, nativeFiles.reduce((inventory, file) => withoutEntry(inventory, file), contract.inventory), read).map((finding) => finding.code)).toContain("vendored-native-missing");
    const shipped: Inventory = { ...contract.inventory, components: contract.inventory.components.map((component) => (component.name === "node-pty" ? { ...component, entries: [...component.entries, { path: "lib/node-pty/lib/windowsTerminal.js", type: "file" as const, executable: false }] } : component)) };
    expect(checkVendoredClosure(contract.descriptor, shipped, read).map((finding) => finding.code)).toContain("vendored-guarded-file-shipped");
  });
});
