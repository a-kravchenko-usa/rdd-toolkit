import { describe, expect, it } from "vitest";
import { CommandRegistry, run } from "../src/index.js";
import { renderCommandHelp, renderGlobalHelp } from "../src/help.js";
import { capture, greetCommand, simple } from "./helpers.js";

const GLOBAL_HELP_NO_COMMANDS = `Usage: rdd [options] <command> [command options]

Reconciliation-Driven Development toolkit.

Options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Commands:
  No commands are available.

Run "rdd <command> --help" for help with a command.

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`;

const GLOBAL_HELP_WITH_COMMANDS = GLOBAL_HELP_NO_COMMANDS.replace(
  "  No commands are available.\n",
  "  alpha-test  The alpha-test command\n  greet       Greet someone\n  zulu        The zulu command\n",
);

const GREET_HELP = `Usage: rdd greet [options] <name> [<title>]

Prints a greeting for <name>.

Arguments:
  name   Who to greet
  title  Optional title

Options:
  --shout          Use capitals
  --times <count>  Repeat count

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`;

function registryOf(...names: string[]): CommandRegistry {
  const registry = new CommandRegistry();
  for (const name of names) registry.register(name === "greet" ? greetCommand() : simple(name));
  return registry;
}

async function runHelp(argv: string[], commands = [greetCommand(), simple("zulu"), simple("alpha-test")]) {
  const io = capture();
  const code = await run(argv, { commands, ...io, getVersion: () => "0.0.0" });
  return { code, stdout: io.stdout.text, stderr: io.stderr.text };
}

describe("global help", () => {
  it("matches the golden text when no commands are registered", () => {
    expect(renderGlobalHelp(new CommandRegistry())).toBe(GLOBAL_HELP_NO_COMMANDS);
  });

  it("lists registered commands sorted and aligned", () => {
    expect(renderGlobalHelp(registryOf("zulu", "greet", "alpha-test"))).toBe(GLOBAL_HELP_WITH_COMMANDS);
  });

  it("is identical regardless of registration order and is plain text", () => {
    const a = renderGlobalHelp(registryOf("zulu", "greet", "alpha-test"));
    const b = renderGlobalHelp(registryOf("alpha-test", "zulu", "greet"));
    expect(a).toBe(b);
    // eslint-disable-next-line no-control-regex
    expect(a).not.toMatch(/\u001b/);
    expect(a.endsWith("\n")).toBe(true);
    expect(a).not.toMatch(/\r/);
  });
});

describe("command help", () => {
  it("matches the golden text with arguments and options", () => {
    expect(renderCommandHelp(greetCommand())).toBe(GREET_HELP);
  });

  it("omits empty sections", () => {
    expect(renderCommandHelp(simple("zulu"))).toBe(`Usage: rdd zulu [options]

The zulu command.

Global options:
  -h, --help    Show help and exit
  --version     Show the Toolkit version and exit
  --cwd <path>  Directory to operate on (default: current directory)

Exit codes:
  0    Success
  1    Operational failure or unexpected internal error
  2    Usage error
  130  Interrupted (SIGINT)
`);
  });
});

describe("help through run()", () => {
  it("prints global help for --help and -h identically, to stdout only", async () => {
    const long = await runHelp(["--help"]);
    const short = await runHelp(["-h"]);
    expect(long).toEqual({ code: 0, stdout: GLOBAL_HELP_WITH_COMMANDS, stderr: "" });
    expect(short).toEqual(long);
  });

  it("states that no commands exist when none are registered", async () => {
    expect(await runHelp(["--help"], [])).toEqual({ code: 0, stdout: GLOBAL_HELP_NO_COMMANDS, stderr: "" });
  });

  it("prints command help without running the handler", async () => {
    let called = false;
    const command = { ...greetCommand(), handler: () => { called = true; } };
    expect(await runHelp(["greet", "--help"], [command])).toEqual({ code: 0, stdout: GREET_HELP, stderr: "" });
    expect(called).toBe(false);
  });

  it("accepts the help option before or after the command name and as -h", async () => {
    const expected = { code: 0, stdout: GREET_HELP, stderr: "" };
    expect(await runHelp(["--help", "greet"])).toEqual(expected);
    expect(await runHelp(["greet", "-h"])).toEqual(expected);
  });

  it("treats an unregistered command with --help as a usage error", async () => {
    expect(await runHelp(["nope", "--help"])).toEqual({
      code: 2,
      stdout: "",
      stderr: 'rdd: error: unknown command "nope"\nRun "rdd --help" for usage.\n',
    });
  });
});
