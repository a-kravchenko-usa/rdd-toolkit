// Story v2/004, plan PD-13 (FR-020, D-5): the disclosure of what a terminal tab can do. ONE source: the page shows it (always, whenever a terminal
// can be opened, not dismissible), `rdd studio --help` prints it, the package statement and the reconciled knowledge repeat it word for word.

export const TERMINAL_NOTICE =
  "Terminals run with your normal user permissions on this computer. Anything you or a program run here can read, change or delete anything your account can. Studio does not sandbox, restrict, monitor or approve what runs in a terminal, and shows no approval of its own for an agent's actions. It shows only whether something is running, waiting for you or finished. Stopping Studio ends its terminals and the programs running in them; programs that detach themselves from a terminal, or that a command starts outside it (for example background servers or applications it opens), can keep running. Images you drop on a terminal are copied to a private temporary folder outside the project, kept until that terminal's program ends, and readable from there by what runs in it.";

/** How to leave a terminal with the keyboard, given as the cloud's tooltip and description (xterm.js passes the Tab key to the program). */
export const FOCUS_ESCAPE_HELP = "In a terminal, Tab goes to the program. Press Control+Shift+Escape to move focus to the close button of its cloud.";
