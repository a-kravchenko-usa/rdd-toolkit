// Story v2/004, plan PD-9 (FR-019, AC-021): a link in terminal output opens only on an explicit user gesture, only for `http` and `https`
// addresses, in a new browsing context that has no access to Studio's page and sends no referrer. Output never opens one by itself.

/** The address to open for a link a program printed, or undefined when it is not an `http` or `https` address (`javascript:`, `data:`, `file:` and the rest never open). */
export function safeLink(text: string): string | undefined {
  try {
    const url = new URL(text);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

/** The handler of an activated link: `open` is `window.open`. */
export function openLink(text: string, open: (url: string, target: string, features: string) => unknown): boolean {
  const address = safeLink(text);
  if (address === undefined) return false;
  open(address, "_blank", "noopener,noreferrer");
  return true;
}

/** The key that moves focus out of a terminal to the tab bar (xterm.js passes Tab to the program). */
export function isFocusEscape(event: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }): boolean {
  return event.key === "Escape" && event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey;
}
