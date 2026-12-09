import { describe, expect, it } from "vitest";
import { CommandRegistrationError, CommandRegistry, type CommandDefinition } from "../src/index.js";
import { greetCommand, noop, simple } from "./helpers.js";

function rejects(definition: CommandDefinition, pattern: RegExp, registry = new CommandRegistry()): void {
  expect(() => registry.register(definition)).toThrow(CommandRegistrationError);
  expect(() => registry.register(definition)).toThrow(pattern);
}

describe("CommandRegistry: accepted", () => {
  it("registers valid commands and returns them by name", () => {
    const registry = new CommandRegistry();
    const greet = greetCommand();
    registry.register(greet);
    registry.register(simple("sync-all"));
    expect(registry.get("greet")).toBe(greet);
    expect(registry.get("sync-all")?.name).toBe("sync-all");
    expect(registry.get("missing")).toBeUndefined();
  });

  it("lists in code-unit order, independent of registration order", () => {
    const names = ["zulu", "alpha", "mike", "alpha-two", "bravo2"];
    const forward = new CommandRegistry();
    const backward = new CommandRegistry();
    for (const n of names) forward.register(simple(n));
    for (const n of [...names].reverse()) backward.register(simple(n));
    const expected = ["alpha", "alpha-two", "bravo2", "mike", "zulu"];
    expect(forward.list().map((c) => c.name)).toEqual(expected);
    expect(backward.list().map((c) => c.name)).toEqual(expected);
  });
});

describe("CommandRegistry: rejected", () => {
  it.each([
    ["empty", ""],
    ["uppercase", "Greet"],
    ["with a space", "two words"],
    ["leading dash", "-x"],
    ["leading digit", "1abc"],
    ["double dash", "a--b"],
    ["trailing dash", "abc-"],
    ["underscore", "a_b"],
  ])("rejects an invalid name (%s)", (_label, name) => {
    rejects(simple(name), /lowercase kebab-case/);
  });

  it.each(["help", "version"])("rejects the reserved name %s", (name) => {
    rejects(simple(name), /reserved/);
  });

  it("rejects a duplicate and leaves the original unchanged", () => {
    const registry = new CommandRegistry();
    const original = simple("dup", "Original");
    registry.register(original);
    rejects(simple("dup", "Replacement"), /already registered/, registry);
    expect(registry.get("dup")).toBe(original);
    expect(registry.list()).toHaveLength(1);
  });

  it.each([
    ["empty summary", { ...simple("a"), summary: "" }, /single non-empty line/],
    ["whitespace summary", { ...simple("a"), summary: "   " }, /single non-empty line/],
    ["multi-line summary", { ...simple("a"), summary: "one\ntwo" }, /single non-empty line/],
    ["missing handler", { ...simple("a"), handler: undefined as unknown as () => void }, /handler must be a function/],
    ["global option collision", { ...simple("a"), options: [{ name: "cwd", type: "string" as const, description: "x" }] }, /collides with a global option/],
    ["help option collision", { ...simple("a"), options: [{ name: "help", type: "boolean" as const, description: "x" }] }, /collides with a global option/],
    ["duplicate option", { ...simple("a"), options: [{ name: "x", type: "boolean" as const, description: "x" }, { name: "x", type: "string" as const, description: "y" }] }, /declared more than once/],
    ["invalid option name", { ...simple("a"), options: [{ name: "Bad Name", type: "boolean" as const, description: "x" }] }, /lowercase kebab-case/],
    ["required after optional", { ...simple("a"), arguments: [{ name: "x", description: "x", required: false }, { name: "y", description: "y" }] }, /required argument cannot follow an optional one/],
    ["duplicate argument", { ...simple("a"), arguments: [{ name: "x", description: "x" }, { name: "x", description: "y" }] }, /declared more than once/],
  ])("rejects %s and leaves the registry unchanged", (_label, definition, pattern) => {
    const registry = new CommandRegistry();
    registry.register(simple("keep"));
    rejects(definition as CommandDefinition, pattern, registry);
    expect(registry.list().map((c) => c.name)).toEqual(["keep"]);
  });

  it("does not execute handlers during registration", () => {
    let called = false;
    new CommandRegistry().register({ ...simple("a"), handler: () => { called = true; } });
    expect(called).toBe(false);
    expect(noop()).toBeUndefined();
  });
});

describe("CommandRegistry: relaying signals", () => {
  it("accepts a command that relays signals", () => {
    const registry = new CommandRegistry();
    registry.register({ ...simple("relay"), relaysSignals: true });
    expect(registry.get("relay")?.relaysSignals).toBe(true);
  });

  it("rejects a command that both relays signals and handles interruption", () => {
    rejects({ ...simple("both"), relaysSignals: true, handlesInterruption: true }, /cannot both relay signals and handle interruption/);
  });

  it("accepts either flag false next to the other", () => {
    const registry = new CommandRegistry();
    registry.register({ ...simple("a"), relaysSignals: false, handlesInterruption: true });
    registry.register({ ...simple("b"), relaysSignals: true, handlesInterruption: false });
    expect(registry.list().map((c) => c.name)).toEqual(["a", "b"]);
  });
});

describe("CommandRegistry: foreground services (Story v2/002, PD-6)", () => {
  it("accepts foregroundService only together with handlesInterruption", () => {
    const registry = new CommandRegistry();
    registry.register({ ...simple("service"), handlesInterruption: true, foregroundService: true });
    expect(registry.get("service")?.foregroundService).toBe(true);
    rejects({ ...simple("alone"), foregroundService: true }, /a foreground service command must handle interruption/);
    rejects({ ...simple("false-flag"), foregroundService: true, handlesInterruption: false }, /a foreground service command must handle interruption/);
  });

  it("rejects a foreground service that also relays signals, and accepts the flag set to false anywhere", () => {
    rejects({ ...simple("relaying"), foregroundService: true, handlesInterruption: true, relaysSignals: true }, /cannot both relay signals and handle interruption/);
    const registry = new CommandRegistry();
    registry.register({ ...simple("plain"), foregroundService: false });
    registry.register({ ...simple("coop"), handlesInterruption: true, foregroundService: false });
    expect(registry.list().map((c) => c.name)).toEqual(["coop", "plain"]);
  });
});
