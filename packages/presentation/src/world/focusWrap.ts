// FOCUS KEPT INSIDE AN OPEN WINDOW (Story v2/011, NFR-2): the review window and the search sail keep Tab within themselves while open. The browser makes every step inside; only the
// step that would leave is turned back to the other end.

/** The next control when Tab would leave the window, or `undefined` when the browser's own step stays inside it. */
export function wrapTarget<T>(controls: readonly T[], focused: T | null, backwards: boolean): T | undefined {
  const at = focused === null ? -1 : controls.indexOf(focused);
  if (controls.length === 0) return undefined;
  if (at === -1) return backwards ? controls.at(-1) : controls[0];
  return backwards ? (at === 0 ? controls.at(-1) : undefined) : at === controls.length - 1 ? controls[0] : undefined;
}

/** What Tab stops at inside such a window. */
export const CONTROLS = 'button:not([disabled]), input:not([disabled]), pre[tabindex="0"]';

export const firstControl = (within: ParentNode | null): HTMLElement | undefined => within?.querySelector<HTMLElement>(CONTROLS) ?? undefined;

export function keepFocusInside(event: { key: string; shiftKey: boolean; currentTarget: ParentNode & { ownerDocument: { activeElement: Element | null } }; preventDefault(): void }): void {
  if (event.key !== "Tab") return;
  const controls = [...event.currentTarget.querySelectorAll<HTMLElement>(CONTROLS)];
  const next = wrapTarget(controls, event.currentTarget.ownerDocument.activeElement as HTMLElement | null, event.shiftKey);
  if (next === undefined) return;
  event.preventDefault();
  next.focus();
}
