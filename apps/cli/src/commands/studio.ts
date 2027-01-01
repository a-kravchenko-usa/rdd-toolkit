import { RddFailure, STUDIO_LOCK_PATH, readProjectManifest } from "@rdd-toolkit/core";
import type { ProjectManifestReading } from "@rdd-toolkit/core";
import { TERMINAL_NOTICE, runStudio } from "@rdd-toolkit/studio";
import type { Opener, StudioHooks, StudioRequest, StudioResult, StudioSignal } from "@rdd-toolkit/studio";
import { CommandInterrupted } from "../command.js";
import type { CommandDefinition } from "../command.js";
import { NOT_INITIALIZED_MESSAGE } from "./update-output.js";
import {
  PORT_USAGE_MESSAGE,
  STOPPED_MESSAGE,
  alreadyRunningMessage,
  exclusivityMessage,
  failureAfterStartMessage,
  interruptedMessage,
  noPortMessage,
  notInstalledMessage,
  portUnavailableMessage,
  renderEvent,
} from "./studio-output.js";

export interface StudioDependencies {
  /** The Studio run. Tests supply one that records its request; the shipped command uses Studio's own. */
  run?: (request: StudioRequest) => Promise<StudioResult>;
  /** Reads the project manifest through Core. Tests supply one to prove an order of checks. */
  readManifest?: (root: string) => Promise<ProjectManifestReading>;
  /** Opens the browser. Tests supply one that records the launch address; the shipped command uses the system's opener. */
  opener?: Opener;
  /** Test seams of Studio's startup (pause points, a failure after start). Only the test fixture supplies them. */
  hooks?: StudioHooks;
}

/** The decimal digits of a port: no sign, no space, no prefix, no leading zero, one to five digits. */
const PORT_SYNTAX = /^[1-9][0-9]{0,4}$/;

const DESCRIPTION = [
  "Start Studio for the RDD project in the working directory: a local, browser-based environment that",
  "shows the project. The working directory must be an initialized project (see rdd init and rdd adopt).",
  "Studio runs in the foreground: it exists exactly as long as this command. Stop it with Ctrl-C",
  "(SIGINT), with SIGTERM, by closing the terminal (SIGHUP) or with Stop Studio in its page; it then shuts down",
  "and exits with status 0. This command has no background mode, and Studio never reads standard input. A",
  "launcher that you make in Studio's page starts Studio with no terminal; that Studio runs until you stop it.",
  "",
  "Studio listens only on the loopback address 127.0.0.1. Without --port the system chooses a free port for",
  "each launch; with --port <number> (1 to 65535) Studio uses exactly that port or fails, and never",
  "uses another one. A port that another program holds on loopback is refused. On macOS a port that",
  "another program holds on all network interfaces cannot be detected: Studio then shares it on loopback.",
  "On Linux a port held on all network interfaces is refused as well.",
  "",
  "Unless --no-open is given, Studio asks the system to open your default browser at a launch address that",
  "carries a single-use credential. With --no-open, or when the browser cannot be opened, the launch address",
  "is printed instead: open it in your browser once. It works only once; the browser then keeps its",
  "session, and the credential-free address printed at start works in it.",
  "",
  `Only one Studio runs per project. A second "rdd studio" for the same project fails and names the running`,
  `address and process. Exclusivity is held by the running process on ${STUDIO_LOCK_PATH} in the project;`,
  "apart from your choices of theme and of view, and a launcher you make and its record, in your per-user data",
  "folder, nothing is recorded outside the project. After a crash or a kill the next launch starts normally and there is nothing to clean up.",
  "",
  "Terminals: in Studio you can open terminals. Each runs your own login shell in the project folder, and",
  "only when you ask for one.",
  TERMINAL_NOTICE,
  "",
  "Commands: when you send a command from Studio, it starts the project's recorded agent in a new terminal,",
  "with your text as its first prompt, after asking it for its version. The prompt, the model and effort you",
  "chose and the conversation's identity are arguments of that process: anyone who can list processes on this",
  "computer can read them. Nothing is sent without your own press of Send.",
  "Studio can continue a conversation it started, once its agent has ended, by starting the agent again to resume",
  "it. If you resume the same conversation by hand while Studio continues it, both write to one transcript.",
  "",
  "Launcher: on macOS on Apple silicon and on Linux (Debian and Ubuntu, x64 and arm64; Beta) you can make one",
  "in the page. For it Studio runs only these programs, by their full paths and without a shell: /usr/bin/sips",
  "and /usr/bin/iconutil to make its icon and /usr/bin/open to show it (macOS), /usr/bin/xdg-open to show it",
  "(Linux). A launch runs the Node.js and the Toolkit the launcher recorded, with the executable search path",
  "recorded then, so no shell startup file is read; it opens the browser with /usr/bin/open or",
  "/usr/bin/xdg-open and reports a problem with /usr/bin/osascript (macOS) or notify-send, zenity or kdialog",
  "(Linux). A macOS privacy prompt for a Studio a launcher started names node, not the launcher. Not covered:",
  "on Linux a missing Node.js or Toolkit is not reported, and no launcher reports a folder that is gone from",
  "its recorded search path.",
  "",
  "Apart from the terminals you open and the agent you send a command to, Studio starts no program except your",
  "system's browser opener, /bin/ps to find the programs running in its terminals, the system's tools for a",
  "launcher you make, on Linux /usr/bin/flock for its locks and, when you review the working tree, the Git",
  "installed on your computer. On Linux, Studio does not start without /usr/bin/flock (package util-linux).",
  "Without /bin/ps (package procps on Linux) it cannot confirm that a terminal's programs have ended. Without",
  "Git, only Working Tree Review is unavailable.",
  "Studio makes no connection to any address other than loopback, and itself changes nothing in the project",
  `except ${STUDIO_LOCK_PATH}, the Knowledge documents you save in it and the files you confirm to discard in`,
  "Working Tree Review.",
  "Exit 0 after a requested stop; exit 1 when Studio cannot start or stops because of a server failure;",
  "exit 2 for a usage error; exit 130 (or termination by SIGTERM) when the run was interrupted before",
  "Studio was serving.",
].join("\n");

/** The signal that aborted the run: the abort reason names it; anything else is taken as SIGINT. */
function abortingSignal(signal: AbortSignal): StudioSignal {
  const reason: unknown = signal.reason;
  return reason === "SIGTERM" || reason === "SIGHUP" ? reason : "SIGINT";
}

export function createStudioCommand(dependencies: StudioDependencies = {}): CommandDefinition {
  const run = dependencies.run ?? runStudio;
  const readManifest = dependencies.readManifest ?? readProjectManifest;
  return {
    name: "studio",
    summary: "Start Studio, the local browser environment for this project",
    description: DESCRIPTION,
    handlesInterruption: true,
    foregroundService: true,
    options: [
      { name: "port", type: "string", valueName: "number", description: "Listen on exactly this port (1 to 65535); by default the system chooses one" },
      { name: "no-open", type: "boolean", description: "Do not open the browser; print the launch address instead" },
    ],
    async handler(context) {
      // Phase A (no effects): usage first, then the project. Nothing is read before the arguments are valid.
      const requested = context.options["port"];
      let port: number | undefined;
      if (typeof requested === "string") {
        if (!PORT_SYNTAX.test(requested) || Number(requested) > 65535) throw new RddFailure("usage", PORT_USAGE_MESSAGE);
        port = Number(requested);
      }
      const interruptedBefore = (): void => {
        if (context.signal.aborted) {
          const signal = abortingSignal(context.signal);
          throw new CommandInterrupted(interruptedMessage(signal), signal);
        }
      };
      const reading = await readManifest(context.cwd);
      interruptedBefore();
      if (reading.status === "absent") throw new RddFailure("operational", NOT_INITIALIZED_MESSAGE);

      const result = await run({
        root: context.cwd,
        port,
        open: context.options["no-open"] !== true,
        signal: context.signal,
        report: (event) => context.stdout.write(renderEvent(event, context.cwd)),
        onForcedEnding: context.onForcedEnding,
        ...(dependencies.opener === undefined ? {} : { opener: dependencies.opener }),
        ...(dependencies.hooks === undefined ? {} : { hooks: dependencies.hooks }),
      });
      switch (result.status) {
        case "stopped":
          context.stdout.write(STOPPED_MESSAGE);
          return;
        case "interrupted":
          throw new CommandInterrupted(interruptedMessage(result.signal), result.signal);
        case "already-running":
          throw new RddFailure("operational", alreadyRunningMessage(result.pid, result.address));
        case "port-unavailable":
          throw new RddFailure("operational", portUnavailableMessage(result.port));
        case "no-port":
          throw new RddFailure("operational", noPortMessage(result.code));
        case "exclusivity-unavailable":
          throw new RddFailure("operational", exclusivityMessage(result.reason));
        case "failed":
          throw new RddFailure("operational", failureAfterStartMessage(result.code));
        case "not-installed":
          throw new RddFailure("operational", notInstalledMessage(result.reason));
      }
    },
  };
}
