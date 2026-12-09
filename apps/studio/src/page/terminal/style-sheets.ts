// Story v2/004, plan PD-3: the adapter that xterm.js's `<style>` elements are replaced by at build time (`xterm-styles.mjs`).
//
// The page's content security policy (`style-src 'self'`) blocks the text of a `<style>` element that a script creates. The element
// returned here is an inert, hidden holder: xterm.js appends it, removes it and assigns its `textContent` exactly as before, but the
// assigned text becomes a constructed stylesheet adopted by the document (CSSOM), which the policy does not govern. Whether every
// supported browser agrees is the by-hand obligation of plan R-1; the policy is never relaxed to make it work.

/** A hidden element standing in for `<style>`; its `textContent` setter writes a constructed stylesheet that the document adopts. */
export function styleElement(doc: Document): HTMLElement {
  const holder = doc.createElement("span");
  holder.hidden = true;
  let text = "";
  let sheet: CSSStyleSheet | undefined;
  const drop = (): void => {
    if (sheet !== undefined) doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter((candidate) => candidate !== sheet);
    sheet = undefined;
  };
  Object.defineProperty(holder, "textContent", {
    configurable: true,
    get: () => text,
    set: (value: string | null) => {
      text = value ?? "";
      if (sheet === undefined) {
        sheet = new CSSStyleSheet();
        doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
      }
      sheet.replaceSync(text);
    },
  });
  const remove = holder.remove.bind(holder);
  holder.remove = (): void => {
    drop();
    remove();
  };
  return holder;
}
