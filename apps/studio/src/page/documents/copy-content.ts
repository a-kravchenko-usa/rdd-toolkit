import type { WorkspaceModel } from "./controller.js";

// Copying a document's content for an external conversation: the whole text, framed by markers that carry its project-relative path, so that several documents pasted one after
// another into the same conversation stay apart. The framing is the only thing added; the text is copied as it stands.

/** The document's text between its BEGIN and END markers, each naming the project-relative path. */
export function framedForCopy(path: string, text: string): string {
  return `========== BEGIN FILE: ${path} ==========\n\n${text}\n\n========== END FILE: ${path} ==========\n`;
}

/** What a window's Copy control does: copy the text of the document it holds, framed with its path; a window with no open document has none. */
export function copyContentOf(model: Pick<WorkspaceModel, "phase" | "session">, host?: ClipboardHost): (() => Promise<boolean>) | undefined {
  const session = model.session;
  return model.phase === "open" && session !== undefined ? () => writeClipboard(framedForCopy(session.path, session.text), host) : undefined;
}

export interface ClipboardHost {
  readonly navigator?: { readonly clipboard?: { writeText(text: string): Promise<void> } | undefined } | undefined;
  readonly document?: Pick<Document, "createElement" | "body" | "execCommand"> | undefined;
}

/** Puts `text` on the system clipboard and tells whether it got there: false when the browser refuses, so that no success is shown for a copy that did not happen. */
export async function writeClipboard(text: string, host: ClipboardHost = globalThis as unknown as ClipboardHost): Promise<boolean> {
  try {
    if (host.navigator?.clipboard !== undefined) {
      await host.navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to the selection-based copy, which some browsers still allow in a user gesture
  }
  const page = host.document;
  if (page === undefined || page.body === null) return false;
  const area = page.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.opacity = "0";
  page.body.appendChild(area);
  try {
    area.select();
    return page.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
