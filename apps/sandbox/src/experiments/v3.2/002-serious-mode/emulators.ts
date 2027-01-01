import { applyTheme, browserThemeHost, createXtermPort, type XtermPort } from "../../03-world-layout/terminal/studioTerminal.js";
import { cyan, green, red, type Script } from "./data/scripts.js";

// Terminals that outlive a layout (plan, 3.4): each emulator is made once, in an element of its own. A view ADOPTS the element and puts it back when it goes; a change of the presentation
// or of what is in view therefore keeps screen, scroll position and program. The emulator is Studio's own xterm adapter; what runs in it is a mock and executes nothing.

export type Activity = "working" | "waiting" | "done" | "done-error" | undefined;

const STEP_MS = 1500;
const PROMPT = `${green("millrace")} \x1b[2mmain\x1b[22m $ `;

const SHELL: Readonly<Record<string, readonly string[]>> = {
  help: ["Mock shell of the Sandbox: nothing you type is executed.", "Try: ls, git status, npm test, pwd, clear, exit"],
  ls: [`${cyan("docs")}  ${cyan("knowledge")}  ${cyan("migrations")}  ${cyan("src")}  ${cyan("test")}  package.json  README.md`],
  pwd: ["~/code/millrace"],
  "git status": ["On branch main", "Changes not staged for commit:", red("  modified:   src/cli/dead.ts"), red("  modified:   src/dead-letter/list.ts"), "Untracked files:", red("  src/dead-letter/requeue.ts")],
};

export interface Report {
  readonly activity: (state: Activity) => void;
  readonly tail: (rows: readonly string[]) => void;
  readonly exit: () => void;
  readonly leave: () => void;
}

export class Emulator {
  readonly element: HTMLDivElement;
  readonly #port: XtermPort;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #line = "";
  #live: readonly string[] = [];
  #at = 0;
  #script: Script | undefined;
  #shell: boolean;
  #report: Report;

  constructor(kind: { readonly script?: Script | undefined; readonly shell: boolean }, report: Report) {
    this.#report = report;
    this.element = document.createElement("div");
    this.element.className = "sm-emulator";
    park(this.element, 640, 300);
    this.#shell = kind.shell;
    this.#port = createXtermPort(this.element, () => this.#report.leave());
    this.#port.onData((data) => this.#input(data));
    this.#port.watchTail((rows) => this.#report.tail(rows));
    if (kind.script !== undefined) this.play(kind.script);
    else this.#port.write(PROMPT);
  }

  play(script: Script): void {
    this.#script = script;
    this.#at = 0;
    this.#live = script.live;
    for (const line of script.start) this.#port.write(`${line}\r\n`);
    if (script.live.length === 0) return this.#finish();
    this.#report.activity("working");
    this.#next();
  }

  #next(): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      const line = this.#live[this.#at++];
      if (line !== undefined) this.#port.write(`${line}\r\n`);
      if (this.#at < this.#live.length) return this.#next();
      if (this.#script?.loop === true) {
        this.#at = 0;
        this.#port.write("\r\n");
        return this.#next();
      }
      this.#finish();
    }, STEP_MS);
  }

  #finish(): void {
    const then = this.#script?.then;
    this.#port.write(then === "waiting" ? "\r\n> " : this.#shell ? PROMPT : "\r\n> ");
    this.#report.activity(then);
  }

  /** What a user, or a command sent into a running conversation, puts at the prompt. */
  typed(text: string): void {
    for (const line of text.split("\n")) this.#port.write(`${line}\r\n`);
    this.#answer(["", `${cyan("▸")} Mock agent: read the message`, "", "  Nothing was changed. What next?"]);
  }

  #answer(lines: readonly string[]): void {
    this.#script = { start: [], live: lines, then: "waiting" };
    this.#live = lines;
    this.#at = 0;
    this.#report.activity("working");
    this.#next();
  }

  #input(data: string): void {
    if (this.#timer !== undefined && this.#at < this.#live.length) return; // the mock program takes no input while it works
    for (const ch of data) {
      if (ch === "\r") {
        const line = this.#line.trim();
        this.#line = "";
        this.#port.write("\r\n");
        if (!this.#shell) {
          if (line === "") this.#port.write("> ");
          else this.#answer(["", `${cyan("▸")} Mock agent: understood "${line.slice(0, 40)}"`, "", "  Nothing was changed. What next?"]);
          return;
        }
        if (line === "exit") return this.#report.exit();
        if (line === "clear") this.#port.write("\x1b[2J\x1b[H");
        else if (line === "npm test") {
          this.#script = { start: [], live: ["", ` ${green("✓")} claim/claim.test.ts (18 tests)`, ` ${green("✓")} dead-letter/list.test.ts (9 tests)`, "", `  Tests  ${green("386 passed")}`, ""], then: "done" };
          this.#live = this.#script.live;
          this.#at = 0;
          this.#report.activity("working");
          return this.#next();
        } else if (line !== "") for (const answer of SHELL[line] ?? [`${red(line.split(" ")[0] ?? "")}: not available in this mock shell (type help)`]) this.#port.write(`${answer}\r\n`);
        this.#port.write(PROMPT);
      } else if (ch === "\x7f") {
        if (this.#line === "") continue;
        this.#line = this.#line.slice(0, -1);
        this.#port.write("\b \b");
      } else if (ch >= " ") {
        this.#line += ch;
        this.#port.write(ch);
      }
    }
  }

  adopt(container: HTMLElement): void {
    this.element.style.cssText = "width:100%;height:100%";
    container.appendChild(this.element);
    this.#port.fit();
  }

  /** Back to the hidden place, at the size it had, so that no program is resized. Only by the view that holds it. */
  release(container: HTMLElement): void {
    if (this.element.parentElement === container) park(this.element, container.clientWidth, container.clientHeight);
  }

  focus(): void {
    this.#port.focus();
  }

  dispose(): void {
    clearTimeout(this.#timer);
    this.#port.dispose();
    this.element.remove();
  }
}

function park(element: HTMLElement, width: number, height: number): void {
  let place = document.getElementById("sm-parking");
  if (place === null) {
    place = document.createElement("div");
    place.id = "sm-parking";
    place.setAttribute("aria-hidden", "true");
    place.style.cssText = "position:fixed;left:-9999px;top:0;visibility:hidden;pointer-events:none";
    document.body.appendChild(place);
  }
  element.style.cssText = `width:${String(Math.max(80, width))}px;height:${String(Math.max(40, height))}px`;
  place.appendChild(element);
}

export const setEmulatorTheme = (theme: "light" | "dark"): void => applyTheme(browserThemeHost(), theme);
