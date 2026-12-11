// A mock shell for the terminal window. NOTHING is executed: it only knows a handful of harmless commands and answers them itself, so
// the Sandbox can show a live-feeling terminal with no process, no filesystem and no server. It writes to an emulator through `out`
// and reads what the user types through `input`. Pure TypeScript, no DOM.

export interface ShellEnv {
  /** The world's current directory, as a path ("/fundamental/architecture"). */
  cwd(): string;
  /** What stands on the planet there: folders and Markdown files. */
  list(): { dirs: readonly string[]; files: readonly string[] };
  /** The `exit` command: close the terminal. */
  exit(): void;
}

/** What the shell asks of its host: the world (ShellEnv) and the emulator's current width in columns. */
export interface ShellHost extends ShellEnv {
  cols(): number;
}

const RESET = "\x1b[0m";
const color = (code: string, text: string): string => `\x1b[${code}m${text}${RESET}`;

const BANNER = [
  color("1", "Mock terminal") + " (Sandbox stand-in for Studio's terminal)",
  "Nothing you type here is executed. Try: " + color("33", "help") + ", " + color("33", "ls") + ", " + color("33", "pwd") + ".",
  "",
];

const HELP = [
  "Commands in this mock shell:",
  "  help            this list",
  "  ls              the folders and Markdown files of the world's current folder",
  "  pwd             the world's current folder",
  "  echo <text>     print text",
  "  date            the current date and time",
  "  whoami          who you are in this mock",
  "  uname           what this is",
  "  history         what you typed",
  "  clear           clear the screen (Control+L too)",
  "  exit            close the terminal",
];

export class MockShell {
  private line = "";
  private readonly history: string[] = [];
  private cursor = -1; // position while browsing history; -1 = the line being typed

  constructor(private readonly out: (text: string) => void, private readonly env: ShellHost) {}

  start(): void {
    for (const line of BANNER) this.out(`${line}\r\n`);
    this.prompt();
  }

  private prompt(): void {
    this.out(`${color("1;32", "studio")}:${color("1;34", this.env.cwd())}$ `);
  }

  /** Handles what the emulator reports as typed: printable characters, Enter, Backspace, Control keys, and the history arrows. */
  input(data: string): void {
    let i = 0;
    while (i < data.length) {
      const ch = data[i]!;
      if (ch === "\x1b") {
        const arrow = data.slice(i, i + 3);
        if (arrow === "\x1b[A") this.recall(1);
        else if (arrow === "\x1b[B") this.recall(-1);
        // any other escape sequence (cursor keys, function keys) is ignored: consume it up to its final letter
        const end = /[A-Za-z~]/.exec(data.slice(i + 2));
        i += end === null ? data.length : 2 + end.index + 1;
        continue;
      }
      i++;
      if (ch === "\r" || ch === "\n") this.submit();
      else if (ch === "\x7f" || ch === "\b") this.backspace();
      else if (ch === "\x03") {
        this.out("^C\r\n");
        this.line = "";
        this.cursor = -1;
        this.prompt();
      } else if (ch === "\x0c") {
        this.out("\x1b[2J\x1b[H");
        this.prompt();
        this.out(this.line);
      } else if (ch >= " " && ch !== "\x7f") {
        this.line += ch;
        this.out(ch);
      }
    }
  }

  private backspace(): void {
    if (this.line === "") return;
    this.line = this.line.slice(0, -1);
    this.out("\b \b");
  }

  private recall(direction: 1 | -1): void {
    if (this.history.length === 0) return;
    this.cursor = Math.min(this.history.length - 1, Math.max(-1, this.cursor + direction));
    const next = this.cursor === -1 ? "" : this.history[this.history.length - 1 - this.cursor]!;
    this.out("\r\x1b[2K"); // clear the line and redraw the prompt with the recalled text
    this.prompt();
    this.out(next);
    this.line = next;
  }

  private submit(): void {
    const text = this.line.trim();
    this.line = "";
    this.cursor = -1;
    this.out("\r\n");
    if (text !== "") {
      this.history.push(text);
      this.run(text);
    }
    this.prompt();
  }

  /** Lays names out in lines no wider than the emulator, never splitting a name (one too long for a line gets a line to itself). */
  private columns(entries: readonly { shown: string; width: number }[]): string[] {
    const limit = Math.max(20, this.env.cols());
    const lines: string[] = [];
    let line = "";
    let used = 0;
    for (const { shown, width } of entries) {
      if (used > 0 && used + 2 + width > limit) {
        lines.push(line);
        line = "";
        used = 0;
      }
      line += (used > 0 ? "  " : "") + shown;
      used += (used > 0 ? 2 : 0) + width;
    }
    if (line !== "") lines.push(line);
    return lines;
  }

  private print(lines: readonly string[]): void {
    for (const line of lines) this.out(`${line}\r\n`);
  }

  private run(text: string): void {
    const [command = "", ...args] = text.split(/\s+/);
    switch (command) {
      case "help":
        this.print(HELP);
        break;
      case "ls": {
        const { dirs, files } = this.env.list();
        if (dirs.length + files.length === 0) this.print([color("2", "(empty)")]);
        else this.print(this.columns([...dirs.map((d) => ({ shown: color("1;34", `${d}/`), width: d.length + 1 })), ...files.map((f) => ({ shown: f, width: f.length }))]));
        break;
      }
      case "pwd":
        this.print([this.env.cwd()]);
        break;
      case "echo":
        this.print([args.join(" ")]);
        break;
      case "date":
        this.print([new Date().toString()]);
        break;
      case "whoami":
        this.print(["sandbox"]);
        break;
      case "uname":
        this.print(["Sandbox mock shell (not a real shell)"]);
        break;
      case "history":
        this.print(this.history.map((h, n) => `${String(n + 1).padStart(4)}  ${h}`));
        break;
      case "clear":
        this.out("\x1b[2J\x1b[H");
        break;
      case "exit":
        this.env.exit();
        break;
      case "cd":
      case "cat":
      case "rm":
      case "mv":
      case "cp":
      case "mkdir":
        this.print([color("33", `${command}: this is a mock shell; it has no file access`)]);
        break;
      default:
        this.print([color("31", `${command}: command not found`) + color("2", " (mock shell; type help)")]);
    }
  }
}
