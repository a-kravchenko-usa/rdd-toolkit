// The arrival: Studio's terminal emulator on the Sandbox's mock shell, which first prints what WOULD have been started. Nothing is run.

import { useEffect, useRef } from "react";
import { MockShell } from "../03-world-layout/terminal/mockShell.js";
import { createXtermPort } from "../03-world-layout/terminal/studioTerminal.js";

export function DispatchedTerminal({ lines, onExit, onFocusEscape }: { lines: readonly string[]; onExit: () => void; onFocusEscape: () => void }) {
  const host = useRef<HTMLDivElement | null>(null);
  const latest = useRef({ lines, onExit, onFocusEscape });
  latest.current = { lines, onExit, onFocusEscape };

  useEffect(() => {
    const element = host.current;
    if (element === null) return undefined;
    const port = createXtermPort(element, () => latest.current.onFocusEscape());
    const shell = new MockShell((text) => port.write(text), {
      cwd: () => "/ongoing/v2/stories",
      list: () => ({ dirs: ["001-offline-sync", "002-team-invites", "003-export-reports", "004-dark-mode"], files: [] }),
      exit: () => latest.current.onExit(),
      cols: () => port.size().cols,
    });
    port.onData((data) => shell.input(data));
    port.fit();
    for (const line of latest.current.lines) port.write(`${line}\r\n`);
    port.write("\r\n");
    shell.start();
    port.focus();
    return () => port.dispose();
  }, []);

  return <div ref={host} className="tw-emulator" style={{ width: "100%", height: "100%" }} />;
}
