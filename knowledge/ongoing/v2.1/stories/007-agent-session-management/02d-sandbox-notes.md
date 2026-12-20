# 007-agent-session-management — Sandbox notes

Scope (plan section 7, Product Owner direction of 2026-12-18): the archive cloud and its placement, the Session Management window with names, agents and the existing indicators, inline rename with save and cancel, a scrollable list of at least 30 sessions, light and dark themes, no archive, restore or delete control.

## Iteration 1 (2026-12-18): first prototype, awaiting approval

**Case: the existing composition case, by the Product Owner's instruction ("don't create a new case; update the existing one that contains the composition of all actual functionality").** `apps/sandbox/src/experiments/04-two-cities/` (the default case "Two cities, one planet"), route `#/04-two-cities` (the Sandbox's default address). No `v3/007-…` case was created; this departs from the version-scoped case convention on purpose. Mock only, in memory. Run: `npm run dev -w @rdd-toolkit/sandbox` (a Sandbox dev server was already running on `http://127.0.0.1:5199/` and picked the change up).

### What changed in the case (Sandbox files only)

| File | Change |
|---|---|
| `04-two-cities/index.tsx` | A second placeholder cloud beside the terminal one, the window's open state, a block in the "Two cities controls" panel |
| `04-two-cities/archiveCloud.tsx` (new) | The archive cloud: the foundation's own `Cloud`, its plus made transparent, the cabinet drawn over it in the plus's stroke, width and opacity rule; the placement rule |
| `04-two-cities/SessionsWindow.tsx`, `sessions.css` (new) | The window, in the world's floating window and title bar; the rows; the inline rename (the terminal-naming pencil, tick and cross) |
| `04-two-cities/sessionsMock.ts` (new) | 36 invented sessions in the dispatch form's order, its words and its name rule |

No production file, package or test was changed. The foundation's `Cloud` has no glyph option yet (that is Slice A of the plan); here its plus is hidden and the cabinet is overlaid.

### What to look at

- **Archive cloud.** Same dashed cloud, size, hover fill and button as the terminal placeholder, with the archive cabinet (a body, two drawers, two handles) instead of the plus. Placed **left** of the terminal cloud, on the same row.
- **Window.** "Session Management", a floating window with the document title bar, a count and a one-line note, then a scrolling list of 36 sessions (also "3" and "none" through the controls). Each row: the dot, the **name**, a pencil where renaming is possible, *Suggested* on the first, the **agent**, and the state in the dispatch form's words. Running and "being continued" rows have no pencil. Unnamed sessions show the dispatch form's own label (`/rdd-plan · Terminal 35`); once renamed, the command and terminal label move to the second line.
- **Indicators:** exactly the dispatch form's: green running or being continued, amber ended forcibly (with its warning words), grey ended by itself.
- **Rename:** pencil, field with the name selected, **Enter or the tick saves, Escape or the cross discards**, an empty or over-long name is refused in words, the row says "Renaming…" for about 0.6 s and then shows the name. The control "the agent's rename command fails" shows the refusal sentence and leaves the name unchanged.
- **Other controls** (panel "Two cities controls" → "Session Management"): open the window; 36, 3 or no sessions; failure of the rename; a second agent (Codex) offered with no sessions, which adds the sentence "Studio keeps no sessions for it"; the archive cloud's side; "force day" and "force night" for the light and dark themes.
- **No archive, restore or delete control or word exists** in the cloud, the window or the panel.

### Verified in the browser (1360 × 860, in both themes, and 520 × 760)

Cloud and window open by pointer; rename saves, discards with Escape, refuses on failure; the list scrolls; no console errors; the window re-clamps when the viewport shrinks (an early version stayed off-screen after a resize; fixed). Not verified: touch, VoiceOver, screen sizes in between.

## Observations for your decision

1. **Placement (differs from the plan).** The plan said the archive cloud stands to the *right* of the terminal cloud, to the left when it does not fit. In the prototype the right side collides with the release satellite and its chip, so the prototype puts it on the **left** by default (the panel can switch to the right). If you approve the left, plan section 2, item 2 needs a one-line change (default side left, right as the fallback). That is a plan refinement for `/rdd-plan`, not a requirement change.
2. **Narrow screens.** At 520 px wide the archive cloud sits on the kite and the terminal cloud already sits on the fruit tree (the world's existing behavior at that width); no new overlap rule was designed. Production uses the placeholder's own clamping; say if you want a specific narrow rule.
3. **Accessible name.** The foundation's cloud hard-codes its button name "Open terminal"; the prototype renames it to "Agent sessions". Production needs the shared cloud to take that name as a property along with the glyph: an implementation detail of plan Slice A (section 2, items 1 and 3), no change to requirements or plan text.
4. **Words.** The state words are the dispatch form's verbatim and therefore long for running rows (two lines). Left as they are to keep one vocabulary; shortening would change the dispatch form too.

## Impact on requirements and plan

None on FR, AC or SC. One plan refinement pending approval: observation 1 (default side of the cloud). No new Issue, no constitutional or product-obligation change (PM-1 unchanged).

## Decision (2026-12-18)

The Product Owner approved the prototype ("Approve Sandbox") in answer to "Approve the Sandbox, with the cloud on the left?". Approved as presented: the cloud on the left, the window, rows, indicators, rename behavior and both themes.

## Closure

The plan refinement was applied and approved on 2026-12-18 (plan section 2, item 2). The Product Owner confirmed the prototype as presented, with no further changes. Sandbox is `Completed`.

## (Resolved) Pending

The approved left default differs from plan section 2, item 2. By the Sandbox gate the plan is revised first: the Product Owner invokes `/rdd-plan` (one line: default side left, right as the fallback), then repeats `/rdd-sandbox` to mark it `Completed`. Observations 2 to 4 need no plan change.
