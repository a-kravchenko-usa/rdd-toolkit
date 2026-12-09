import { describe, expect, it } from "vitest";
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
} from "../src/commands/studio-output.js";

// Story v2/002, slice 1: the wording of `rdd studio` as pure functions (FR-014, FR-033; AC-019, AC-042).

describe("rdd studio wording", () => {
  it("words the fixed notices", () => {
    expect(STOPPED_MESSAGE).toBe("Studio stopped.\n");
    expect(PORT_USAGE_MESSAGE).toBe('option "--port" must be a whole number from 1 to 65535');
  });

  it("words the interruption for each signal", () => {
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) expect(interruptedMessage(signal)).toBe(`Studio was not started: the run was interrupted (${signal})`);
  });

  it("words a second launch with the address and process, while starting, and when the record is unreadable", () => {
    expect(alreadyRunningMessage(12, "http://127.0.0.1:4000/")).toBe("Studio is already running for this project at http://127.0.0.1:4000/ (process 12)");
    expect(alreadyRunningMessage(12, undefined)).toBe("Studio is already starting for this project (process 12)");
    expect(alreadyRunningMessage(undefined, undefined)).toBe("Studio is already running or starting for this project");
    expect(alreadyRunningMessage(undefined, "http://127.0.0.1:4000/")).toBe("Studio is already running or starting for this project");
  });

  it("words the failures without a stack trace, escaping every value taken from outside", () => {
    expect(portUnavailableMessage(80)).toBe("port 80 is not available; omit --port to let the system choose a port, or choose another one");
    expect(noPortMessage("EMFILE")).toBe("no port could be obtained (EMFILE)");
    expect(noPortMessage("a\nb")).toBe("no port could be obtained (a\\u000ab)");
    expect(exclusivityMessage("exclusive access is supported only on macOS")).toBe("Studio cannot ensure that it is the only instance for this project: exclusive access is supported only on macOS");
    expect(notInstalledMessage("ENOENT")).toBe("Studio cannot start: its page is missing from this installation (ENOENT)");
    expect(failureAfterStartMessage("EPIPE")).toBe("Studio stopped because of an unexpected server failure (EPIPE)");
    expect(failureAfterStartMessage("x\u001b[0m")).toBe("Studio stopped because of an unexpected server failure (x\\u001b[0m)");
  });

  it("words the ready output with the escaped root, the credential-free address and how to stop, and no escape sequence", () => {
    const text = renderEvent({ kind: "ready", address: "http://127.0.0.1:51234/", launchAddress: undefined }, "/tmp/a b/\u001b[31mx\ny");
    expect(text).toBe('Studio is running for the project at "/tmp/a b/\\u001b[31mx\\u000ay".\nAddress: http://127.0.0.1:51234/\nPress Ctrl-C to stop Studio.\n');
    expect(text).not.toContain("\u001b");
    expect(text.split("\n").filter((line) => line.includes("?key=")).length).toBe(0);
  });

  it("prints the launch address only when the browser is not opened or could not be opened (FR-014, FR-015)", () => {
    const launch = "http://127.0.0.1:51234/launch?key=abc";
    expect(renderEvent({ kind: "ready", address: "http://127.0.0.1:51234/", launchAddress: launch }, "/p")).toBe(
      `Studio is running for the project at "/p".\nAddress: http://127.0.0.1:51234/\nOpen this address in your browser to start (it works once): ${launch}\nPress Ctrl-C to stop Studio.\n`,
    );
    expect(renderEvent({ kind: "opened" }, "/p")).toBe("The browser was opened.\n");
    expect(renderEvent({ kind: "open-failed", reason: "no display\n", launchAddress: launch }, "/p")).toBe(
      `The browser could not be opened (no display\\u000a).\nOpen this address in your browser to start (it works once): ${launch}\n`,
    );
  });
});
