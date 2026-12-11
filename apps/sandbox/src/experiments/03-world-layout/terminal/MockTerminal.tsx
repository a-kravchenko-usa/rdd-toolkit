import { useEffect, useRef } from "react";
import { MockShell, type ShellEnv } from "./mockShell.js";
import { createXtermPort } from "./studioTerminal.js";

// The terminal emulator in a window: Studio's production xterm adapter (createXtermPort) fed by the mock shell. It mounts the emulator
// in its own element, keeps it fitted to that element as the window is resized, and gives it the keyboard focus once, when it opens.
// The shell's answers come from `env`, which is read fresh each time (the world may have moved to another folder meanwhile).

interface Props {
  env: ShellEnv;
  /** Control+Shift+Escape: the keyboard's way out of the emulator (it passes Tab to the program). */
  onFocusEscape: () => void;
}

export function MockTerminal({ env, onFocusEscape }: Props) {
  const host = useRef<HTMLDivElement | null>(null);
  const latest = useRef({ env, onFocusEscape });
  latest.current = { env, onFocusEscape };

  useEffect(() => {
    const element = host.current;
    if (element === null) return undefined;
    const port = createXtermPort(element, () => latest.current.onFocusEscape());
    const shell = new MockShell((text) => port.write(text), {
      cwd: () => latest.current.env.cwd(),
      list: () => latest.current.env.list(),
      exit: () => latest.current.env.exit(),
      cols: () => port.size().cols,
    });
    port.onData((data) => shell.input(data));
    port.fit();
    shell.start();
    port.focus();
    return () => port.dispose();
  }, []);

  return <div ref={host} className="tw-emulator" style={{ width: "100%", height: "100%" }} />;
}
