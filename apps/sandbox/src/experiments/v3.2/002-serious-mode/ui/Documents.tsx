import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { Rect } from "@rdd-toolkit/presentation/windows";
import { DIFF, nameOf, type Doc } from "../bench.js";
import { useBench } from "./bits.js";
import { Body, Conflict, hintOf } from "./Document.js";
import { Icon } from "./icons.js";
import { DiffView } from "./Tools.js";
import { CheckMark, Control, CopyMark, Frame, PinMark } from "./Frame.js";

// THE DOCUMENT WINDOW, as Studio has it: title bar, pin, copy, move and resize, close; Preview and Source in its body. Two things are DERIVED, because Studio shows one document in a window: the
// titles of several documents stand in the one title bar, and the lines about the document (path, kind, status, view, actions) are one line.

const STATUS: Readonly<Record<Doc["status"], string>> = { saved: "Saved", unsaved: "Unsaved changes", saving: "Saving", conflict: "Conflict", "read-only": "Read-only" };

/** Studio's sentence (`DocumentWorkspace.tsx`, EMPTY_WORKSPACE_TEXT) reads "Documents open from the world: choose a document."; there is no world here. */
const EMPTY = "Documents open from Knowledge: choose a document.";

function Copy({ path, text }: { path: string; text: string }): ReactNode {
  const [done, setDone] = useState<"copied" | "failed" | undefined>(undefined);
  useEffect(() => {
    if (done === undefined) return undefined;
    const timer = setTimeout(() => setDone(undefined), 1500);
    return () => clearTimeout(timer);
  }, [done]);
  const copy = (): void => void navigator.clipboard.writeText(`========== BEGIN FILE: ${path} ==========\n\n${text}\n\n========== END FILE: ${path} ==========`).then(() => setDone("copied"), () => setDone("failed"));
  return <Control label="Copy file content" title={done === "copied" ? "Copied" : done === "failed" ? "Could not copy" : "Copy file content"} onPress={copy}>{done === "copied" ? <CheckMark /> : <CopyMark />}</Control>;
}

function Line({ doc }: { doc: Doc }): ReactNode {
  const { bench, state } = useBench();
  const folder = doc.path.split("/").slice(0, -1).join("/");
  return (
    <div className="d-docline">
      <span className="d-docstatus" role="status" data-status={doc.status} title={doc.why}>{state.stopped ? "Studio has stopped" : STATUS[doc.status]}</span>
      <span className="d-docpath" title={doc.path}>{doc.why ?? (folder === "" ? "Project file" : folder)}</span>
      <span className="d-mode" role="radiogroup" aria-label="View mode">
        {(["preview", "source"] as const).map((mode) => <label key={mode}><input type="radio" name={`d-mode-${doc.path}`} checked={doc.mode === mode} onChange={() => bench.mode(doc.path, mode)} /> {mode === "preview" ? "Preview" : "Source"}</label>)}
      </span>
      <button type="button" className="d-pill d-small" title="Check disk" aria-label="Check disk" disabled={state.offline} onClick={() => bench.say(doc.status === "conflict" ? "The file on disk is the one shown in the comparison." : `${nameOf(doc.path)} is up to date with the disk.`)}><Icon name="refresh" size={13} /><span>Check disk</span></button>
      {doc.status === "read-only" ? null : <button type="button" className="d-pill d-small" title="Save now" aria-label="Save now" disabled={state.offline || doc.status !== "unsaved"} onClick={() => bench.saveNow(doc.path)}><Icon name="save" size={13} /><span>Save now</span></button>}
    </div>
  );
}

export function DocumentWindow({ index, rect, view, onRect, merged = false }: { index: number; rect: Rect; view: { width: number; height: number }; onRect: (rect: Rect) => void; merged?: boolean }): ReactNode {
  const { bench, state } = useBench();
  const group = state.groups[index];
  const active = group?.active;
  const strip = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const inside = strip.current;
    const front = inside?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (inside === null || front === null || front === undefined) return;
    // the title in front is always whole
    const left = front.offsetLeft - inside.offsetLeft;
    const right = left + front.offsetWidth + 18;
    if (left < inside.scrollLeft) inside.scrollLeft = left;
    else if (right > inside.scrollLeft + inside.clientWidth) inside.scrollLeft = right - inside.clientWidth;
    inside.toggleAttribute("data-scrolled", inside.scrollLeft > 1);
  }, [active, rect.w]);
  if (group === undefined) return null;
  const doc = active === undefined ? undefined : state.docs[active];
  const tabs = merged ? state.groups.flatMap((one) => one.tabs) : group.tabs;
  const keys = (event: KeyboardEvent): void => {
    const next = tabs[tabs.indexOf(active ?? "") + (event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : Number.NaN)];
    if (next === undefined) return;
    event.preventDefault();
    bench.openDoc(next);
    requestAnimationFrame(() => strip.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus());
  };
  const controls = (
    <>
      <span ref={strip} className="d-tabs" role="tablist" aria-label="Open documents" onKeyDown={keys} onScroll={(event) => event.currentTarget.toggleAttribute("data-scrolled", event.currentTarget.scrollLeft > 1)}>
        {tabs.map((tab) => {
          const one = state.docs[tab];
          const near = tab.startsWith("@") ? undefined : hintOf(tab);
          const hint = near !== undefined && /^\d{3}$/.test(near) ? near : undefined;
          return (
            <button key={tab} type="button" role="tab" aria-selected={tab === active} tabIndex={tab === active ? 0 : -1} title={tab.startsWith("@") ? undefined : tab} data-state={one?.status === "unsaved" || one?.status === "saving" ? "unsaved" : one?.status === "conflict" ? "conflict" : undefined} onClick={() => bench.openDoc(tab)}>
              <span>{tab === DIFF ? "Changes" : nameOf(tab)}</span>{hint === undefined ? null : <small>{hint}</small>}{one?.status === "unsaved" || one?.status === "saving" || one?.status === "conflict" ? <i title={STATUS[one.status]} /> : null}
            </button>
          );
        })}
      </span>
      {doc !== undefined && state.replaceable === doc.path ? <Control label="Pin" title="Pinned: the next document opens in its place. Press to keep this one open" pressed onPress={() => bench.keep(doc.path)}><PinMark /></Control> : null}
      {doc === undefined ? null : <Copy path={doc.path} text={doc.text} />}
      {doc === undefined || merged ? null : <Control label="Show on the other side" onPress={() => bench.beside(doc.path)}><Icon name="split" size={14} /></Control>}
    </>
  );
  return (
    <Frame state={state} rect={rect} view={view} onRect={onRect} parts label={doc === undefined ? "Documents" : `Document: ${doc.path}`} title={active === undefined ? "Document" : ""} className="d-document" controls={controls} onRaise={() => { if (state.group !== index) bench.set({ group: index }); }} {...(active === undefined ? {} : { closeLabel: `Close ${active === DIFF ? "Changes" : nameOf(active)}`, onClose: () => bench.closeDoc(active) })}>
      {active === DIFF ? <DiffView /> : doc === undefined ? <p className="d-none">{EMPTY}</p> : <><Line doc={doc} />{doc.status === "conflict" ? <Conflict doc={doc} /> : null}<Body doc={doc} /></>}
    </Frame>
  );
}
