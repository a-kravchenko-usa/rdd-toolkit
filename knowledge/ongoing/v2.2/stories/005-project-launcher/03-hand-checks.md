# Hand checks for your acceptance (slice 8, plan 10.5): Story 005

Prepared 2026-12-20. **Closed 2026-12-21: all macOS checks passed; H-5 (Ubuntu desktop) waived by the Product Owner, not performed** ([results](../../../../../tests/status/TEST-STATUS-by-hand.md)).

**Names used below.** **Mac Terminal**: a window of the Mac's own Terminal app (not the Claude app's terminal panel). **Studio terminal**: a terminal cloud inside Studio's page. **The tile**: the launcher object hanging at the top right of Studio's page.

Use the repository build, never the installed `rdd` command (2.1.0): it has no launcher and still has the old terminal-ending defect. Where a dialog says "run `rdd studio`", use the start command below.

## Start

1. Open a **Mac Terminal** and paste:

   ```sh
   cd /Users/you/Desktop/products/rdd_toolkit && node apps/cli/bin/rdd.js --cwd ~/rdd-launcher-acceptance studio
   ```

   You see: Studio opens in your browser. `~/rdd-launcher-acceptance` is a disposable project made for this.

## H-1: create

2. Press **the tile** (it says **Make a launcher**). Choose an icon, keep the name, press **Create launcher**.
   You see: the icon flies to the tile.
3. In Finder, choose **Go → Home**, open **Applications**.
   You see: the launcher with your name and icon.
4. Press Cmd-Space and type the name.
   You see: the launcher is listed.

## H-2: reveal

5. Press **the tile**, then **Reveal in Finder**.
   You see: Finder with the launcher selected.

## H-3: start from the launcher

6. In the page, press **Stop Studio** and confirm.
   You see: "Studio has stopped", and the **Mac Terminal** command has returned.
7. Double-click the launcher.
   You see: no terminal window; the browser opens Studio. macOS may ask whether "node" may access your Desktop folder (this build lives there): allow it.
8. Open a **Studio terminal** and type `which claude`.
   You see: a path, the same as in your Mac Terminal.

## H-4: come back to it

9. Quit the browser completely, then double-click the launcher.
   You see: the same Studio, with your **Studio terminal** still there.
10. Optional: change your default browser and double-click again.
    You see: it opens in that browser.

## H-6: after an update

11. Press **Stop Studio**. In the **Mac Terminal** paste `npm run build`, and wait for it to finish.
12. Double-click the launcher.
    You see: it starts as before.

## H-7: what it says when it cannot start

13. Press **Stop Studio**, then tell me **"ready, move it"**: I rename the project folder.
14. Double-click the launcher.
    You see: a dialog saying the folder was moved, renamed or deleted. Press OK and tell me, and I rename it back.
15. Run the start command of step 1 again, then press **Ctrl-Z** in that **Mac Terminal**.
16. Double-click the launcher and wait 15 seconds.
    You see: a dialog saying a Studio holds the project but does not answer, with a process number. Nothing is ended for you.
17. In the **Mac Terminal** type `fg`, then press Ctrl-C.

## Managing

18. Start Studio with step 1's command. Press **the tile**, **Rename**, type a new name, press Enter.
    You see: the new name in Finder (it may take a moment).
19. Press **Change icon**, choose **Choose a PNG…** and pick a square PNG of your own, then press **Change icon**.
    You see: your picture on the tile and in Finder (it may take a moment).
20. Press **Remove…**, read the text, press **Cancel**.
    You see: nothing changed.

## H-7 (last): Node.js missing

21. Press **Stop Studio**, then tell me **"ready, break it"**: I point the launcher at a Node.js that does not exist.
22. Double-click the launcher.
    You see: a dialog saying the Node.js this launcher uses is not there any more.
23. Run step 1's command and press **the tile**.
    You see: **Needs attention: altered**.
24. Press **Remove…**, then **Remove launcher**.
    You see: it says the changed launcher was left where it is. Delete it in Finder yourself.

## Please also note

How long the first creation and one launch take (recorded, not judged), and anything that looks or reads wrong.

## Not covered

- **H-5** (Ubuntu 24.04 desktop: menu entry, reveal, notification) needs the VM, which is not to be recreated yet. No Linux desktop behavior is verified.
- Other macOS versions, Intel Macs, Windows.

## Afterwards

Tell me the outcomes and I record them in [`TEST-STATUS-by-hand.md`](../../../../../tests/status/TEST-STATUS-by-hand.md) as you report them. Then delete `~/rdd-launcher-acceptance`, or ask me to.
