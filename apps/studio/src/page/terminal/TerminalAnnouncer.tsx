import { useRef, useState } from "react";
import { announcements } from "./announce.js";
import { headingOf } from "./TerminalCloud.js";
import type { TerminalsModel } from "./terminals.js";

// Story v3.1.1/003: the one polite, invisible live region of the terminals' states. A new text is a new element, so that the same words are read again.

export function TerminalAnnouncer({ model }: { model: TerminalsModel | undefined }) {
  const before = useRef(model?.activities);
  const [said, setSaid] = useState({ text: "", number: 0 });
  const now = model?.activities;
  if (before.current !== now) {
    const lines = model === undefined ? [] : announcements(before.current ?? {}, now ?? {}, model.sessions, (session, activity) => headingOf(session, model.live, activity).word ?? "");
    before.current = now;
    if (lines.length > 0) setSaid({ text: lines.join(". "), number: said.number + 1 });
  }
  return (
    <p className="terminal-announce" role="status" aria-live="polite">
      <span key={said.number}>{said.text}</span>
    </p>
  );
}
