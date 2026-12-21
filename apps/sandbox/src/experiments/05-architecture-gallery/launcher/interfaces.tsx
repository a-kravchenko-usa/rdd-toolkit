// Story v2.2/005 Sandbox (mock only): the CREATION interface, the MANAGEMENT interface (with the Remove confirmation) and the explanation of
// *unavailable*. Native controls with accessible names; every refusal names its reason and writes nothing; nothing here touches a disk. The
// frame is a plain non-modal window drawn with the world's own title bar; at implementation it is the world's floating window (move, resize,
// arrange keys), which is inherited and not part of this design.

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { TitleBar, type DocumentStyle } from "../../../world.js";
import { BUILTINS, DEFAULT_FACE, FaceImage, PNG_LIMITS, SAMPLES, faceName, refusalOf, sampleUrl, type Face, type Probe, type Sample } from "./faces.js";
import type { Reason, Unavailable } from "./candidates.js";

export type Platform = "macos" | "linux";
/** The one place a launcher is made, with no choice (FR-006, amended 2026-12-20): `~/Applications` on macOS, `${XDG_DATA_HOME:-~/.local/share}/applications` on Linux. Shown as the default path. */
export const FIXED: Record<Platform, { path: string; words: string }> = {
  macos: { path: "~/Applications", words: "your own Applications folder" },
  linux: { path: "~/.local/share/applications", words: "your own application menu folder" },
};
export const placeLabel = (platform: Platform): string => FIXED[platform].path;
/** What creation says when the standard folder's parent is absent: nothing is made (the folder itself, if absent, is made by Studio: O-1 approved). */
export const absentFolder = (platform: Platform): string => `The folder that should hold ${FIXED[platform].path} does not exist, so no launcher was made. Nothing was written.`;
export const fileManager = (platform: Platform): string => (platform === "macos" ? "Finder" : "the file manager");

// ---- the name (FR-004) ----

/** The reason a name is refused, in words, or `undefined`. Quotes, `%`, `$`, backticks, spaces, non-ASCII and a leading dot are all fine. */
export function nameRefusal(raw: string): string | undefined {
  const name = raw.trim();
  if (name.length === 0) return "Enter a name.";
  if ([...name].length > 60) return "Use 60 characters or fewer.";
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001F\u007F-\u009F\u2028\u2029]/.test(name)) return "A name can't contain a control character or a line break.";
  if (/[\u202A-\u202E\u2066-\u2069]/.test(name)) return "A name can't contain a text-direction control character.";
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(name)) return "A name can't contain an incomplete character.";
  return undefined;
}

// ---- the frame ----

export function Frame({ style, title, label, onClose, children, width = 380, role = "dialog" }: { style: DocumentStyle; title: string; label: string; onClose: () => void; children: ReactNode; width?: number; role?: "dialog" | "alertdialog" }): ReactNode {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // focus returns to the object when the window closes (the stage does that); on opening, focus goes to the window itself
    ref.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={ref} className="lc-win" role={role} aria-label={label} tabIndex={-1} style={{ width }} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } }}>
      <TitleBar style={style} title={title} closeLabel={`Close: ${title}`} onClose={onClose} />
      <div className="lc-body">{children}</div>
    </div>
  );
}

// ---- the icon chooser (shared by creation and "change icon") ----

export function IconChooser({ face, onFace, legend = "Icon" }: { face: Face; onFace: (face: Face) => void; legend?: string }): ReactNode {
  const input = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<{ face: Face & { kind: "upload" }; info: string } | undefined>(undefined);
  const [refusal, setRefusal] = useState<string | undefined>(undefined);
  const [sampleId, setSampleId] = useState("");
  const note = useId();

  const take = (probe: Probe, url: string, name: string): void => {
    const why = refusalOf(probe);
    if (why !== undefined) { setRefusal(why); return; }
    const next = { kind: "upload" as const, url, name };
    setRefusal(undefined);
    setUpload({ face: next, info: `${name} · ${String(probe.width)} × ${String(probe.height)} · ${probe.bytes >= 1_048_576 ? `${(probe.bytes / 1_048_576).toFixed(1)} MiB` : `${String(Math.round(probe.bytes / 1024))} KiB`}` });
    onFace(next);
  };
  const trySample = (sample: Sample): void => take(sample.probe, sampleUrl(sample), `${sample.id}.png`);
  const choose = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return;
    const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const signature = head.length === 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => head[i] === b);
    let width = 0;
    let height = 0;
    let complete = signature;
    if (signature) {
      try { const bitmap = await createImageBitmap(file); width = bitmap.width; height = bitmap.height; bitmap.close(); } catch { complete = false; }
    }
    take({ signature, complete, animated: false, width, height, bytes: file.size }, URL.createObjectURL(file), file.name);
  };
  return (
    <fieldset className="lc-field lc-icons">
      <legend>{legend}</legend>
      <div className="lc-grid" role="radiogroup" aria-label={legend}>
        {BUILTINS.map((b) => {
          const on = face.kind === "builtin" && face.id === b.id;
          return (
            <button key={b.id} type="button" role="radio" aria-checked={on} aria-label={b.id === "studio" ? "RDD Studio icon (default)" : `${b.name} icon`} title={b.name} className="lc-cell" data-on={on ? "1" : undefined} onClick={() => onFace({ kind: "builtin", id: b.id })}>
              <FaceImage face={{ kind: "builtin", id: b.id }} size={44} />
              {on ? <span className="lc-check" aria-hidden>✓</span> : null}
            </button>
          );
        })}
        {upload === undefined ? null : (
          <button type="button" role="radio" aria-checked={face.kind === "upload"} aria-label={`Your image: ${upload.info}`} title="Your image" className="lc-cell" data-on={face.kind === "upload" ? "1" : undefined} onClick={() => onFace(upload.face)}>
            <FaceImage face={upload.face} size={44} />
            {face.kind === "upload" ? <span className="lc-check" aria-hidden>✓</span> : null}
          </button>
        )}
      </div>
      <p className="lc-line" id={note}>
        <b>{faceName(face)}</b>
        {" · "}
        <button type="button" className="lc-link" onClick={() => input.current?.click()}>Choose a PNG…</button>
        <input ref={input} type="file" accept="image/png" hidden onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
      </p>
      <p className="lc-hint">A square PNG, {String(PNG_LIMITS.min)} to {PNG_LIMITS.max.toLocaleString("en-US")} pixels a side, at most 5 MiB. It stays on this computer.</p>
      <p className="lc-error" role="alert" aria-live="assertive">{refusal ?? ""}</p>
      <label className="lc-proto">
        Prototype: try an upload
        <select value={sampleId} onChange={(e) => { setSampleId(e.target.value); const s = SAMPLES.find((x) => x.id === e.target.value); if (s !== undefined) trySample(s); }}>
          <option value="">(choose a sample)</option>
          {SAMPLES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      </label>
    </fieldset>
  );
}

// ---- creation ----

export interface Spec { name: string; face: Face }

export function CreationWindow({ style, platform, project, working, onClose, onCreate, result }: { style: DocumentStyle; platform: Platform; project: string; working: boolean; onClose: () => void; onCreate: (spec: Spec) => void; result: string }): ReactNode {
  const [name, setName] = useState(project);
  const [face, setFace] = useState<Face>(DEFAULT_FACE);
  const [touched, setTouched] = useState(false);
  const why = nameRefusal(name);
  const shown = touched ? why : undefined;
  const nameId = useId();
  const errId = useId();
  const where = FIXED[platform];
  const kind = platform === "macos" ? "an application" : "an entry";
  return (
    <Frame style={style} title="Make a launcher" label="Make a launcher" onClose={onClose}>
      <p className="lc-lead">Makes {kind} on this computer that opens <b>this project's</b> Studio when you double-click it. It changes nothing in your project.</p>
      <div className="lc-field">
        <label htmlFor={nameId}>Name</label>
        <input id={nameId} className="lc-input" value={name} onChange={(e) => { setName(e.target.value); setTouched(true); }} onBlur={() => setTouched(true)} aria-invalid={shown !== undefined} aria-describedby={errId} autoComplete="off" spellCheck={false} />
        <p className="lc-count" aria-hidden>{[...name.trim()].length} / 60</p>
        <p className="lc-error" id={errId} role="alert" aria-live="assertive">{shown ?? ""}</p>
        <label className="lc-proto">Prototype: try a name
          <select value="" onChange={(e) => { if (e.target.value !== "") { setName(e.target.value === "long" ? "x".repeat(70) : e.target.value === "newline" ? "two\nlines" : e.target.value === "bidi" ? "name\u202Egnp.exe" : e.target.value); setTouched(true); } }}>
            <option value="">(choose)</option>
            <option value={`Bob's "$(date)" %s \`x\``}>quotes, $, %, backticks (accepted)</option>
            <option value="Проект ✦ 日本語">non-ASCII (accepted)</option>
            <option value=".hidden project">leading dot (accepted)</option>
            <option value="long">70 characters (refused)</option>
            <option value="newline">a line break (refused)</option>
            <option value="bidi">a direction control (refused)</option>
          </select>
        </label>
      </div>
      <IconChooser face={face} onFace={setFace} />
      <p className="lc-summary" aria-live="polite">Will make “<b>{name.trim() || "…"}</b>” in <b>{where.path}</b> ({where.words}), on this computer only.</p>
      <p className="lc-result" role="status">{result}</p>
      <div className="lc-actions">
        <button type="button" className="lc-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="lc-btn lc-primary" disabled={working || why !== undefined} onClick={() => onCreate({ name: name.trim(), face })}>{working ? "Working…" : "Create launcher"}</button>
      </div>
    </Frame>
  );
}

// ---- management ----

const WHAT: Record<Reason, { says: string; next: string }> = {
  missing: { says: "The launcher is no longer where Studio made it: it was deleted or moved. Studio does not search for it.", next: "Create it again, or forget it." },
  altered: { says: "The launcher was changed after Studio made it, so Studio will not rename, replace or remove it.", next: "Create a new one, or forget this one. The changed item stays where it is." },
  outdated: { says: "What the launcher points to has changed (the Toolkit or Node moved, or its format is older than this Toolkit).", next: "Repair rewrites it with the same name and icon." },
  unfinished: { says: "A creation was interrupted before it finished. Nothing usable was made.", next: "Create it again, or forget the leftover." },
  unreadable: { says: "Studio could not read the launcher or its record.", next: "Create it again, or forget the record." },
};

export interface ManageProps {
  style: DocumentStyle; platform: Platform; project: string; name: string; face: Face; reason: Reason | undefined;
  working: boolean; result: string; onClose: () => void;
  onRename: (name: string) => void; onFace: (face: Face) => void; onReveal: () => void; onRepair: () => void; onForget: () => void; onCreateAgain: () => void; onRemove: () => void;
}

export function ManagementWindow(p: ManageProps): ReactNode {
  const [mode, setMode] = useState<"main" | "rename" | "icon" | "remove">("main");
  const [draft, setDraft] = useState(p.name);
  const [pending, setPending] = useState<Face>(p.face);
  const [error, setError] = useState<string | undefined>(undefined);
  const cancel = useRef<HTMLButtonElement>(null);
  const attention = p.reason !== undefined;
  const missing = p.reason === "missing";
  const where = placeLabel(p.platform);
  useEffect(() => { if (mode === "remove") cancel.current?.focus(); }, [mode]);
  const saveName = (): void => {
    const why = nameRefusal(draft) ?? (draft.trim().toLowerCase() === "taken" ? `There is already an item with that name in ${where}. Choose another name.` : undefined);
    if (why !== undefined) { setError(why); return; }
    setError(undefined); setMode("main"); p.onRename(draft.trim());
  };
  return (
    <Frame style={p.style} title="Launcher" label="Launcher management" onClose={p.onClose} width={400}>
      <div className="lc-head">
        <FaceImage face={p.face} size={72} dim={attention} label={`Icon: ${faceName(p.face)}`} />
        <div>
          <h3 className="lc-name" title={p.name}>{p.name}</h3>
          <p className="lc-state" data-attention={attention ? "1" : undefined}>{attention ? `Needs attention: ${p.reason ?? ""}` : "Present: the launcher is in place and intact."}</p>
        </div>
      </div>
      {p.reason === undefined ? null : <p className="lc-why">{WHAT[p.reason].says} <b>{WHAT[p.reason].next}</b></p>}
      <dl className="lc-facts">
        <dt>Project</dt><dd>{p.project}</dd>
        <dt>Made in</dt><dd>{where}{missing ? " (not found there now)" : ""}</dd>
        <dt>Made</dt><dd>2026-12-20 · format 1</dd>
      </dl>

      {mode === "main" ? (
        <div className="lc-actions lc-wrap">
          <button type="button" className="lc-btn" disabled={p.working || attention} onClick={() => { setPending(p.face); setMode("icon"); }}>Change icon</button>
          <button type="button" className="lc-btn" disabled={p.working || attention} onClick={() => { setDraft(p.name); setError(undefined); setMode("rename"); }}>Rename</button>
          <button type="button" className="lc-btn" disabled={p.working || missing} onClick={p.onReveal} title={missing ? "The launcher is not at its recorded place" : undefined}>{p.platform === "macos" ? "Reveal in Finder" : "Show in file manager"}</button>
          {p.reason === "outdated" ? <button type="button" className="lc-btn lc-primary" disabled={p.working} onClick={p.onRepair}>Repair</button> : null}
          {attention && p.reason !== "outdated" ? <button type="button" className="lc-btn lc-primary" disabled={p.working} onClick={p.onCreateAgain}>Create again…</button> : null}
          {attention ? <button type="button" className="lc-btn" disabled={p.working} onClick={p.onForget}>Forget</button> : null}
          <button type="button" className="lc-btn lc-quiet" disabled={p.working} onClick={() => setMode("remove")}>Remove…</button>
        </div>
      ) : null}

      {mode === "rename" ? (
        <div className="lc-field">
          <label htmlFor="lc-rename">New name</label>
          <input id="lc-rename" className="lc-input" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") saveName(); }} autoComplete="off" spellCheck={false} aria-invalid={error !== undefined} />
          <p className="lc-error" role="alert" aria-live="assertive">{error ?? ""}</p>
          <p className="lc-hint">The name the system shows changes; the launcher itself, and what it opens, stay the same. Try “Taken” to see a collision.</p>
          <div className="lc-actions"><button type="button" className="lc-btn" onClick={() => setMode("main")}>Cancel</button><button type="button" className="lc-btn lc-primary" onClick={saveName}>Rename</button></div>
        </div>
      ) : null}

      {mode === "icon" ? (
        <div>
          <IconChooser face={pending} onFace={setPending} legend="New icon" />
          <p className="lc-hint">The system may take a moment to show the new icon where it keeps a copy.</p>
          <div className="lc-actions"><button type="button" className="lc-btn" onClick={() => setMode("main")}>Cancel</button><button type="button" className="lc-btn lc-primary" onClick={() => { setMode("main"); p.onFace(pending); }}>Change icon</button></div>
        </div>
      ) : null}

      {mode === "remove" ? (
        <div className="lc-confirm" role="group" aria-label="Confirm removal">
          <p><b>Remove “{p.name}”?</b></p>
          <p>This deletes <b>only what Studio made</b>: the launcher in {where}, its icon, and its record on this computer. It does not touch your project, the Toolkit, a Studio that is running, or anything else.</p>
          {missing ? <p className="lc-hint">The launcher is already gone: removing only clears the record.</p> : null}
          {p.reason === "altered" ? <p className="lc-hint">The launcher was changed after Studio made it, so Studio leaves it where it is and tells you. Only its record and icon copy are deleted.</p> : null}
          <div className="lc-actions">
            <button ref={cancel} type="button" className="lc-btn" onClick={() => setMode("main")}>Cancel</button>
            <button type="button" className="lc-btn lc-danger" onClick={() => { setMode("main"); p.onRemove(); }}>Remove launcher</button>
          </div>
        </div>
      ) : null}

      <p className="lc-result" role="status">{p.working ? "Working…" : p.result}</p>
      <p className="lc-hint">Terminals in a Studio this launcher starts do not see variables you export only in interactive shell startup files. The same programs and agent logins as in your terminal are found.</p>
    </Frame>
  );
}

// ---- unavailable ----

export function UnavailableWindow({ style, why, platform, onClose }: { style: DocumentStyle; why: Unavailable; platform: Platform; onClose: () => void }): ReactNode {
  const text: Record<Unavailable, { says: string; next: string }> = {
    platform: { says: "Launchers are made on macOS (Apple silicon) and on Linux (Debian and Ubuntu, x64 and arm64). This computer is neither.", next: "Studio itself works as usual: start it with rdd studio." },
    session: { says: "No graphical session was found, so a launcher has nowhere to appear.", next: "Start Studio from your desktop session to make one." },
    tool: { says: platform === "macos" ? "A tool the launcher needs is missing: sips (image conversion)." : "A tool the launcher needs is missing: the desktop's file-manager opener.", next: "Nothing was written. Install or restore the tool, then try again." },
  };
  return (
    <Frame style={style} title="Launcher unavailable" label="Why the launcher is unavailable" onClose={onClose} width={340}>
      <p className="lc-lead">{text[why].says}</p>
      <p className="lc-lead"><b>{text[why].next}</b></p>
      <div className="lc-actions"><button type="button" className="lc-btn" onClick={onClose}>Close</button></div>
    </Frame>
  );
}
