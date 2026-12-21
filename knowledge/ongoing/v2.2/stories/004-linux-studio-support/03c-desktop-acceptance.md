# 004-linux-studio-support — Desktop acceptance (decision D-4, scenario SC-002)

For the Product Owner, on an **Ubuntu 24.04 desktop in a virtual machine on an Apple-silicon Mac (arm64)**, with its default browser. About 20 minutes. This is the only check that exercises what containers cannot: the real default browser, a real desktop, the real `xdg-open`, and a real agent. Until you report it, **no document may claim a desktop or browser verification of Studio on Linux**, and x64 desktop stays "not verified".

The package is `rdd-toolkit-2.1.0.tgz` (242 files, SHA-256 `be46646c38f3ee11d759a0ed7084e49ffa1a4bfa52e636558b5e089be03e2bec`) in `~/Desktop/rdd-linux-acceptance/` on the Mac, built from the working tree of this Story. It is the same package for macOS and Linux.

## 0. Prepare the VM (once)
1. Copy the package into the VM (shared folder, `scp`, or `python3 -m http.server` on the Mac and `wget` in the VM). Check it: `sha256sum rdd-toolkit-2.1.0.tgz` must print the digest above.
2. Node.js in the declared range, without root (the distribution's own Node 18 is too old):
   ```
   cd ~ && wget https://nodejs.org/dist/v22.12.0/node-v22.12.0-linux-arm64.tar.xz
   tar -xf node-v22.12.0-linux-arm64.tar.xz && export PATH="$HOME/node-v22.12.0-linux-arm64/bin:$PATH"
   node --version        # v22.12.0
   ```
3. Install the package into your home, with no root:
   ```
   npm install -g --prefix "$HOME/rdd" ./rdd-toolkit-2.1.0.tgz && export PATH="$HOME/rdd/bin:$PATH"
   rdd --version
   ```
4. Git and an agent: `git --version` (install with `sudo apt install git` if missing) and **Claude Code installed and logged in with your own account**, as you would use it (step 4 below needs it; nothing here installs or logs in an agent for you).
5. A project: `mkdir ~/project && cd ~/project && git init && rdd init --agent claude-code && git add -A && git commit -m start`

## SC-002, step by step (from `~/project`, in a terminal window of the desktop)
1. Run `rdd studio`. **Expect:** the default browser opens Studio by itself (no address to paste) and the terminal window prints a ready report. Note which browser it was and its version.
2. Look at the page. Open a Knowledge document, change one line, wait for it to save. **Expect:** the page shows it saved; `cat` the file in another terminal: the new line is there.
3. Open a terminal in Studio and run `ls`. **Expect:** it lists the project. Also try resizing the terminal and running `sleep 300 &`.
4. Start the agent from Studio (send it a command from the page), then drag an image from the **file manager** onto its terminal. **Expect:** the agent shows the image as attached.
5. Press Ctrl-C in the terminal window of step 1. **Expect:** Studio ends, the prompt returns, and `ls ~/project/.rdd` shows no `studio.lock`.

## Send me
- Ubuntu version and desktop (`lsb_release -d`, GNOME or other), VM program, `uname -m`.
- Browser name and version, and whether it is a snap package.
- For each of the 5 steps: passed or failed, and anything odd (a prompt, a delay, a message in the terminal window).
- If step 1 did not open the browser: what the terminal window printed instead (Studio prints the launch address when it cannot open one).

I will record your report in `tests/status/TEST-STATUS-by-hand.md` and, at Reconcile, the pages that may then say "run on a Linux desktop" (only for what you report as passed, only for this VM: arm64 Ubuntu 24.04).

Not checked by this acceptance, and not to be claimed: x64, other distributions or desktops, other browsers, screen readers, a snap-confined browser reading a file Studio made in `/tmp`.
