export interface Arguments {
  help: boolean;
  workspaces: string[];
  affected: boolean;
  /** Run the complete ordinary set: every workspace, without the listed complex infrastructure tests. */
  ordinary: boolean;
  ingest: string;
  variant: string;
  vitestArgs: string[];
}

export const USAGE = `Usage: node tests/reporter/dist/cli.js [--workspace <dir|name>]... [--affected] [-- <vitest args>]
       node tests/reporter/dist/cli.js --ordinary
       node tests/reporter/dist/cli.js --ingest <bundle> --variant <name>

Runs the tests of the selected workspaces (default: all) and records the actual
results in tests/status/TEST-STATUS.md. Arguments after "--" go to \`vitest run\`.
--ordinary runs the complete ordinary set (Full Tests): every workspace, without
the files listed in tests/complex-tests.json. It stands alone.
Exit codes: 0 all executed tests passed and every vitest run exited with 0, 1 test or load failures
or a non-zero vitest exit (for example a failing global teardown), 2 reporter error.
--ingest records the results of a Linux run (made by tests/reporter/dist/linux.js) under the identity of their variant.`;

export function parseArguments(argv: readonly string[]): Arguments {
  const out: Arguments = { help: false, workspaces: [], affected: false, ordinary: false, ingest: "", variant: "", vitestArgs: [] };
  let separated = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--") {
      separated = true;
      out.vitestArgs = argv.slice(i + 1);
      break;
    } else if (arg === "--workspace") {
      const value = argv[++i];
      if (!value) throw new Error("--workspace requires a value");
      out.workspaces.push(value);
    } else if (arg === "--affected") out.affected = true;
    else if (arg === "--ordinary") out.ordinary = true;
    else if (arg === "--ingest") out.ingest = argv[++i] ?? "";
    else if (arg === "--variant") out.variant = argv[++i] ?? "";
    else if (arg === "--help" || arg === "-h") return { ...out, help: true };
    else throw new Error(`Unknown argument "${arg}"\n\n${USAGE}`);
  }
  const narrowed = out.workspaces.length > 0 || out.affected || out.vitestArgs.length > 0;
  if (out.ingest !== "" || out.variant !== "") {
    if (out.ingest === "" || out.variant === "") throw new Error(`--ingest and --variant go together\n\n${USAGE}`);
    if (narrowed || out.ordinary) throw new Error(`--ingest takes no workspace, --affected, --ordinary or vitest argument\n\n${USAGE}`);
  }
  if (out.ordinary && (narrowed || separated)) throw new Error(`--ordinary takes no workspace, --affected or vitest argument: it always runs the complete ordinary set\n\n${USAGE}`);
  return out;
}
