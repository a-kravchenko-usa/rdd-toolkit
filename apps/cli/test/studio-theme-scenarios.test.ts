import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { binPath, cleanEnv, exec } from "./process-helpers.js";
import { cleanup, http, initializedProject, launchAddressOf, scratch, startStudio, userSettings } from "./studio-helpers.js";
import { claimWire, launchWire } from "./terminal-wire.js";

// Story v3.1/007, plan T-9 (FR-016, FR-017, FR-022; AC-011, AC-012, AC-016): the real command. A choice made in one project is there in another after a restart, neither project
// changes by it, and a project's own `.rdd/local.json` is ignored and left as it was. No browser, no real agent.

vi.setConfig({ testTimeout: 90_000 });
afterEach(cleanup);

/** Every entry of a project by path, a file with its exact bytes. */
const contents = (root: string): string[] =>
  readdirSync(root, { recursive: true, withFileTypes: true })
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return `${path.relative(root, file)} ${entry.isFile() ? readFileSync(file, "base64") : ""}`;
    })
    .sort();

/** Starts `rdd studio` on `root` with the user's `home`, and returns the word its page carries and a way to choose another. */
async function open(root: string, home: string) {
  const instance = startStudio(root, ["--no-open"], { home });
  const port = await instance.port();
  const launch = await launchWire(await launchAddressOf(instance));
  const { wire } = await claimWire(port, launch);
  const page = await http(port, { target: "/", headers: [`Cookie: ${launch.cookie}`, `Origin: http://127.0.0.1:${String(port)}`] });
  return {
    word: /data-theme-choice="([a-z]+)"/.exec(page.body)?.[1],
    wire,
    async stop(): Promise<void> {
      wire.close();
      instance.child.kill("SIGTERM");
      await instance.done;
    },
  };
}

describe("the theme of the user, through the real command (Story v3.1/007, T-9)", () => {
  it("is chosen in one project and there in the next; both projects stay as they were, and a theme in `.rdd/local.json` has no effect", async () => {
    const home = scratch("rdd-theme-home-");
    const file = userSettings(home);
    const one = await initializedProject();
    const two = await initializedProject();
    const local = '{"studio":{"theme":"dark"},"note":"kept"}';
    writeFileSync(path.join(one, ".rdd", "local.json"), local);
    const before = [contents(one), contents(two)];
    const validate = async (root: string) => (await exec(binPath, ["--cwd", root, "validate"], { env: cleanEnv({ HOME: home }) })).stdout;
    const validated = await validate(one);

    const first = await open(one, home);
    expect(first.word, "the project's own theme has no effect").toBe("auto");
    first.wire.send({ type: "theme-set", id: 1, theme: "light" });
    await vi.waitFor(() => expect(first.wire.texts).toContainEqual({ type: "theme-result", id: 1, remembered: true }), { timeout: 20_000 });
    await first.stop();
    expect(readFileSync(file, "utf8")).toBe('{"theme":"light"}\n');

    const second = await open(two, home);
    expect(second.word).toBe("light");
    await second.stop();

    expect(readFileSync(path.join(one, ".rdd", "local.json"), "utf8")).toBe(local);
    expect([contents(one), contents(two)]).toEqual(before);
    expect(await validate(one)).toBe(validated);
  });
});
