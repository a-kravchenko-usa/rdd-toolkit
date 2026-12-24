import os from "node:os";
import path from "node:path";

// Story v2.2/005, plan PD-6 and PD-12 (FR-025): where a user's launcher records and the Linux launcher log are, per user and outside every project, by the operating system's own
// convention. This is the one server module that reads the two variables below, and a test supplies its own environment and home.

export interface Locations {
  /** The folder that holds one folder per project: `<records>/<rootkey>/`. */
  readonly records: string;
  /** The log of launch failures, used on Linux when no dialog exists. */
  readonly log: string;
}

export interface LocationFacts {
  readonly platform?: NodeJS.Platform | undefined;
  readonly environment?: NodeJS.ProcessEnv | undefined;
  readonly home?: string | undefined;
}

export function locations(facts: LocationFacts = {}): Locations {
  const platform = facts.platform ?? process.platform;
  const home = facts.home ?? os.homedir();
  const environment = facts.environment ?? process.env;
  const base = (name: "XDG_DATA_HOME" | "XDG_STATE_HOME", fallback: string): string => {
    const value = environment[name];
    return value !== undefined && path.isAbsolute(value) ? value : path.join(home, fallback);
  };
  const records = platform === "darwin" ? path.join(home, "Library", "Application Support", "RDD Toolkit", "launchers") : path.join(base("XDG_DATA_HOME", ".local/share"), "rdd-toolkit", "launchers");
  return { records, log: path.join(base("XDG_STATE_HOME", ".local/state"), "rdd-toolkit", "launcher.log") };
}

/** The folder of the user's settings (Story v3.1/007, FR-016): the one that holds the launcher records' folder. */
export function settingsFolder(facts: LocationFacts = {}): string {
  return path.dirname(locations(facts).records);
}

/** What creating a launcher needs to know about this computer and this Studio. A test supplies single facts. */
export interface Machine {
  readonly platform: NodeJS.Platform;
  readonly arch: string;
  readonly home: string;
  readonly dataHome: string | undefined;
  /** Studio's own executable search path, which the launcher records. */
  readonly path: string;
  /** Linux: whether there is a graphical session. */
  readonly graphical: boolean;
}

export function machine(facts: Partial<Machine> = {}, environment: NodeJS.ProcessEnv | undefined = undefined): Machine {
  const env = environment ?? process.env;
  return {
    platform: process.platform,
    arch: process.arch,
    home: os.homedir(),
    dataHome: env["XDG_DATA_HOME"],
    path: env["PATH"] ?? "",
    graphical: (env["DISPLAY"] ?? "") !== "" || (env["WAYLAND_DISPLAY"] ?? "") !== "",
    ...facts,
  };
}
