import { useEffect, useRef, useState, type ReactNode } from "react";
import { FloatingWindow, TitleBar, approved, clampRect, type DocumentStyle, type Rect, type Theme } from "../../world.js";
import { NAME_MAX, canRename, listed, nameOf, stateWords, type MockSession } from "./sessionsMock.js";
import "./sessions.css";

// Story v3/007 Sandbox (mock): the SESSION MANAGEMENT WINDOW. The list is the dispatch form's (its order, its *Suggested* mark, its words and its dots: green running or being continued,
// amber ended forcibly, grey ended by itself); the pencil is the terminal-naming pencil (Enter or the tick saves, Escape or the cross discards). There is no archive, restore or delete
// control, and no disabled stand-in for one: those functions are deferred. Everything here is mock: a rename "takes" about 0.6 s and changes only this page's memory.

export interface SessionsMockFlags {
  /** The mock agent's command fails (exit code 1): the rename is refused and nothing changes. */
  readonly renameFails: boolean;
  /** A second integration without any session Studio keeps (Codex today). */
  readonly codexOffered: boolean;
}

const AGENTS: Readonly<Record<string, string>> = { "claude-code": "Claude Code", codex: "OpenAI Codex" };

const Pencil = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" style={{ display: "block" }}>
    <path d="M7.6 2.1 9.9 4.4 4 10.3 1.5 10.5 1.7 8z" /><path d="M6.6 3.1 8.9 5.4" />
  </svg>
);
const Tick = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block" }}><path d="M2.2 6.4 4.8 9 9.8 3.2" /></svg>
);
const Cross = () => (
  <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" style={{ display: "block" }}><path d="M2.8 2.8 9.2 9.2M9.2 2.8 2.8 9.2" /></svg>
);

const without = (record: Readonly<Record<string, string>>, key: string): Record<string, string> => Object.fromEntries(Object.entries(record).filter(([id]) => id !== key));

type Pending = { readonly id: string; readonly name: string } | null;

function Row({ item, suggested, shown, editing, pending, refusal, onBegin, onSave, onLeave }: {
  item: MockSession; suggested: boolean; shown: string; editing: boolean; pending: boolean; refusal: string | undefined;
  onBegin: () => void; onSave: (name: string) => void; onLeave: () => void;
}) {
  const [draft, setDraft] = useState(shown);
  const [invalid, setInvalid] = useState(false);
  const field = useRef<HTMLInputElement | null>(null);
  const pencil = useRef<HTMLButtonElement | null>(null);
  const back = useRef(false);
  useEffect(() => {
    if (editing) { setDraft(shown); setInvalid(false); field.current?.focus({ preventScroll: true }); field.current?.select(); }
    else if (back.current) { back.current = false; pencil.current?.focus({ preventScroll: true }); }
  }, [editing]);
  const save = (): void => { const name = nameOf(draft); if (name === undefined) return setInvalid(true); if (name === shown) { back.current = true; return onLeave(); } back.current = true; onSave(name); };
  const leave = (): void => { back.current = true; onLeave(); };
  const keep = (event: { preventDefault(): void }): void => event.preventDefault();
  const warning = item.state === "ended-forcibly";
  return (
    <li className="sess-row" data-state={item.state} data-editing={editing} data-pending={pending}>
      <span className="sess-dot" aria-hidden="true" />
      <span className="sess-text">
        <span className="sess-top">
          {editing ? (
            <span className="sess-edit" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) onLeave(); }}>
              <input
                ref={field} className="sess-field" type="text" value={draft} maxLength={NAME_MAX} spellCheck={false} autoComplete="off" aria-label={`Name of ${shown}`} aria-invalid={invalid}
                onChange={(event) => { setDraft(event.target.value); setInvalid(false); }}
                onKeyDown={(event) => { event.stopPropagation(); if (event.nativeEvent.isComposing) return; if (event.key === "Enter") { event.preventDefault(); save(); } else if (event.key === "Escape") { event.preventDefault(); leave(); } }}
              />
              <button type="button" className="sess-key" aria-label="Save name" title="Save name" disabled={draft.trim() === ""} onMouseDown={keep} onClick={save}><Tick /></button>
              <button type="button" className="sess-key" aria-label="Discard name change" title="Discard name change" onMouseDown={keep} onClick={leave}><Cross /></button>
            </span>
          ) : (
            <>
              <b className="sess-name" title={shown}>{shown}</b>
              {canRename(item) && !pending
                ? <button ref={pencil} type="button" className="sess-key" aria-label={`Rename ${shown}`} title="Rename this session" onClick={onBegin}><Pencil /></button>
                : null}
              {suggested ? <em className="sess-suggested">Suggested</em> : null}
            </>
          )}
        </span>
        <span className="sess-meta"><span className="sess-agent">{AGENTS[item.agent] ?? item.agent}</span>{item.name === undefined ? null : <><span aria-hidden="true">·</span><span>/{item.started}</span><span aria-hidden="true">·</span><span>{item.label}</span></>}</span>
        <span className={warning ? "sess-words sess-warning" : "sess-words"}>{pending ? "Renaming…" : stateWords(item, AGENTS[item.agent] ?? item.agent)}</span>
        {editing && invalid ? <span className="sess-note" role="alert">A name is 1 to {NAME_MAX} characters, with no line breaks or control characters.</span> : null}
        {refusal === undefined ? null : <span className="sess-note sess-refused" role="alert">{refusal}</span>}
      </span>
    </li>
  );
}

export function SessionsWindow({ doc, theme, view, z, onRaise, onClose, sessions, setSessions, flags }: {
  doc: DocumentStyle; theme: Theme; view: { width: number; height: number }; z: number; onRaise: () => void; onClose: () => void;
  sessions: readonly MockSession[]; setSessions: (next: readonly MockSession[]) => void; flags: SessionsMockFlags;
}) {
  const [rect, setRect] = useState<Rect>(() => {
    const w = Math.min(560, view.width - 16);
    const h = Math.min(640, view.height - 76);
    return { w, h, x: Math.max(8, view.width - w - 24), y: 56 };
  });
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [refusals, setRefusals] = useState<Readonly<Record<string, string>>>({});
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const save = (item: MockSession, name: string): void => {
    setEditing(null);
    setRefusals((now) => without(now, item.id));
    setPending({ id: item.id, name });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setPending(null);
      if (flags.renameFails) setRefusals((now) => ({ ...now, [item.id]: `${AGENTS[item.agent] ?? "The agent"} could not rename it (its command ended with an error). Nothing was changed.` }));
      else setSessions(sessions.map((one) => (one.id === item.id ? { ...one, name } : one)));
    }, 600);
  };

  const { rows, suggested } = listed(sessions);
  const sentence = (text: ReactNode) => <p className="sess-sentence">{text}</p>;
  const vars = { "--sess-bg": doc.bodyBackground, "--sess-ink": doc.bodyText, "--sess-muted": doc.muted, "--sess-line": doc.frameBorder, "--sess-accent": doc.accent, "--sess-control": doc.controlBackground, "--sess-hover": doc.controlHover, "--sess-font": doc.bodyFont, "--sess-code": doc.codeBackground } as React.CSSProperties;

  return (
    <FloatingWindow rect={clampRect(rect, view, approved.windows.documentLimits)} onRect={setRect} view={view} limits={approved.windows.documentLimits} z={z} onRaise={onRaise} frame={doc} scheme={theme} label="Session Management">
      <TitleBar style={doc} title="Session Management" onClose={onClose} closeLabel="Close Session Management" />
      <div className="sess-body" style={vars} onKeyDown={(event) => { if (event.key === "Escape" && editing === null) onClose(); }}>
        <div className="sess-head">
          <span>{sessions.length === 0 ? "No sessions" : `${String(sessions.length)} session${sessions.length === 1 ? "" : "s"}`} in this project</span>
          <span className="sess-muted">The ones Studio started; the dispatch form lists the same</span>
        </div>
        {flags.codexOffered ? sentence("OpenAI Codex: Studio keeps no sessions for it, so there is nothing to show or rename.") : null}
        {sessions.length === 0 ? (
          sentence("Studio has started no session in this project that can be continued yet.")
        ) : (
          <ul className="sess-list" aria-label="Sessions">
            {rows.map((item) => (
              <Row
                key={item.id} item={item} suggested={suggested === item.id} shown={pending?.id === item.id ? pending.name : item.name ?? `/${item.started} · ${item.label}`}
                editing={editing === item.id} pending={pending?.id === item.id} refusal={refusals[item.id]}
                onBegin={() => { setEditing(item.id); setRefusals((now) => without(now, item.id)); }} onSave={(name) => save(item, name)} onLeave={() => setEditing(null)}
              />
            ))}
          </ul>
        )}
      </div>
    </FloatingWindow>
  );
}
