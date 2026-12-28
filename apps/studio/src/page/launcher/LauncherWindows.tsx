import { TitleBar, type DocumentStyle } from "@rdd-toolkit/presentation/windows";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { launcherName } from "../../shared/launcher.js";
import type { LauncherController, LauncherModel } from "./controller.js";
import { BUILTINS, DEFAULT_FACE, FaceTile, Picture, faceName, type Face } from "./faces.js";
import { faceOf } from "./LauncherObject.js";
import type { AttentionReason, UnavailableReason } from "./protocol.js";
import { ATTENTION, CANCEL, CHANGE_ICON, CHOOSE_PNG, CREATE_AGAIN, ENVIRONMENT_NOTE, FORGET, ICON_CHANGE_HINT, INFO_TITLE, LEAD_END, LEAD_STRONG, MAKE_TITLE, NAME_REFUSAL, NEW_NAME, NEXT, PNG_HINT, PRESENT, REMOVE, REMOVE_ALTERED, REMOVE_CONFIRM, REMOVE_MISSING, RENAME, RENAME_HINT, REPAIR, RUNS_NOTE, UNAVAILABLE, WHY_TITLE, YOUR_IMAGE, folderWords, leadStart, removeQuestion, removeWords, revealLabel } from "./words.js";

// Story v2.2/005 (FR-002, FR-003, FR-009; AC-002, AC-031): the launcher's interfaces, as approved in the Sandbox. Native controls with names; every refusal says its reason; nothing is
// written until Create. The frame is the world's floating window, given by the page.

export interface LauncherPart {
  readonly model: LauncherModel;
  readonly controller: Pick<LauncherController, "press" | "close" | "create" | "choose" | "createAgain" | "renameTo" | "changeIcon" | "reveal" | "repair" | "forget" | "remove">;
}

export const TITLES = { create: MAKE_TITLE, info: INFO_TITLE, why: WHY_TITLE } as const;

export const FaceImage = ({ face, size, dim = false, label }: { face: Face; size: number; dim?: boolean; label?: string }): ReactNode =>
  face.kind === "upload" ? (
    <span role={label === undefined ? undefined : "img"} aria-label={label} aria-hidden={label === undefined ? true : undefined} style={{ display: "block", flex: "none", ...(dim ? { filter: "saturate(0.35) opacity(0.78)" } : {}) }}>
      <Picture picture={face.picture} size={size} />
    </span>
  ) : (
    <svg width={size} height={size} viewBox="0 0 64 64" role={label === undefined ? undefined : "img"} aria-label={label} aria-hidden={label === undefined ? true : undefined} style={{ display: "block", flex: "none" }}>
      <FaceTile face={face} size={64} dim={dim} />
    </svg>
  );

const choiceOf = (face: Face) => (face.kind === "upload" ? ({ kind: "upload" } as const) : face.id === "studio" ? ({ kind: "default" } as const) : ({ kind: "builtin", id: face.id } as const));

/** The launcher's name, in the one text field of these interfaces: to make one and to rename it. */
function NameField({ label, value, refusal, onValue, field }: { label: string; value: string; refusal: string | undefined; onValue: (value: string) => void; field: { current: HTMLInputElement | null } }): ReactNode {
  const nameId = useId();
  const errorId = useId();
  return (
    <div className="launcher-field">
      <label htmlFor={nameId}>{label}</label>
      <input ref={field} id={nameId} className="launcher-input" value={value} onChange={(event) => onValue(event.target.value)} aria-invalid={refusal !== undefined} aria-describedby={errorId} autoComplete="off" spellCheck={false} />
      <p className="launcher-count" aria-hidden>{[...value.trim()].length} / 60</p>
      <p className="launcher-error" id={errorId} role="alert">{refusal ?? ""}</p>
    </div>
  );
}

function IconChooser({ part, face, onFace, legend = "Icon" }: { part: LauncherPart; face: Face; onFace: (face: Face) => void; legend?: string }): ReactNode {
  const file = useRef<HTMLInputElement | null>(null);
  const { upload, uploading, iconRefusal } = part.model;
  // an image that was accepted is chosen; one that is gone is not
  useEffect(() => {
    if (upload !== undefined) onFace({ kind: "upload", picture: upload.picture });
    else if (face.kind === "upload") onFace(DEFAULT_FACE);
  }, [upload]);
  return (
    <fieldset className="launcher-field launcher-icons">
      <legend>{legend}</legend>
      <div className="launcher-grid" role="radiogroup" aria-label={legend}>
        {BUILTINS.map((item) => {
          const on = face.kind === "builtin" && face.id === item.id;
          return (
            <button key={item.id} type="button" role="radio" aria-checked={on} aria-label={item.id === "studio" ? "RDD Studio icon (default)" : `${item.name} icon`} title={item.name} className="launcher-cell" data-on={on ? "1" : undefined} onClick={() => onFace({ kind: "builtin", id: item.id })}>
              <FaceImage face={{ kind: "builtin", id: item.id }} size={44} />
              {on ? <span className="launcher-check" aria-hidden>✓</span> : null}
            </button>
          );
        })}
        {upload === undefined ? null : (
          <button type="button" role="radio" aria-checked={face.kind === "upload"} aria-label={`${YOUR_IMAGE}: ${upload.info}`} title={YOUR_IMAGE} className="launcher-cell" data-on={face.kind === "upload" ? "1" : undefined} onClick={() => onFace({ kind: "upload", picture: upload.picture })}>
            <FaceImage face={{ kind: "upload", picture: upload.picture }} size={44} />
            {face.kind === "upload" ? <span className="launcher-check" aria-hidden>✓</span> : null}
          </button>
        )}
      </div>
      <p className="launcher-line">
        <b>{faceName(face)}</b>
        {" · "}
        <button type="button" className="launcher-link" onClick={() => file.current?.click()} aria-disabled={uploading}>{uploading ? "Reading…" : CHOOSE_PNG}</button>
        <input
          ref={file}
          type="file"
          accept="image/png"
          hidden
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen !== undefined) void part.controller.choose(chosen);
          }}
        />
      </p>
      <p className="launcher-hint">{PNG_HINT}</p>
      <p className="launcher-error" role="alert">{iconRefusal ?? ""}</p>
    </fieldset>
  );
}

export function CreationForm({ part, project }: { part: LauncherPart; project: string }): ReactNode {
  const [name, setName] = useState(part.model.again ? (part.model.view?.name ?? project) : project);
  const [face, setFace] = useState<Face>(DEFAULT_FACE);
  const [touched, setTouched] = useState(false);
  const named = launcherName(name);
  // nothing is said against the untouched default
  const why = "refused" in named && touched ? NAME_REFUSAL[named.refused] : undefined;
  const place = part.model.view?.place ?? "";
  const { sending, refusal } = part.model;
  const field = useRef<HTMLInputElement | null>(null);
  // After a refusal the focus is put back on the name: not every browser focuses a button that is clicked (WebKit does not), and the keys, Escape among them, must reach the window.
  useEffect(() => {
    if (refusal !== undefined) field.current?.focus({ preventScroll: true });
  }, [refusal]);
  return (
    <form
      className="launcher-form"
      onSubmit={(event) => {
        event.preventDefault();
        if ("name" in named) part.controller.create(named.name, choiceOf(face));
      }}
    >
      <p>{leadStart(place)}<b>{LEAD_STRONG}</b>{LEAD_END}</p>
      <NameField label="Name" value={name} refusal={why} onValue={(value) => { setName(value); setTouched(true); }} field={field} />
      <IconChooser part={part} face={face} onFace={setFace} />
      <p className="launcher-summary" aria-live="polite">Will make “<b>{name.trim() || "…"}</b>” in <b>{place}</b> ({folderWords(place)}), on this computer only.</p>
      <p className="launcher-error" role="alert">{refusal ?? ""}</p>
      <div className="launcher-actions">
        <button type="button" onClick={() => part.controller.close()}>Cancel</button>
        {/* while it works the button stays focusable, so that the focus and Escape stay in the window; a second press sends nothing */}
        <button type="submit" data-kind="primary" disabled={"refused" in named} aria-disabled={sending}>{sending ? "Working…" : "Create launcher"}</button>
      </div>
    </form>
  );
}

type Pane = "main" | "rename" | "icon" | "remove";

/** What there is to know of the launcher that exists, and what can be done with it. */
export function LauncherFacts({ part, project }: { part: LauncherPart; project: string }): ReactNode {
  const view = part.model.view;
  const { sending, refusal, notice } = part.model;
  const [pane, setPane] = useState<Pane>("main");
  const [draft, setDraft] = useState("");
  const [face, setFace] = useState<Face>(DEFAULT_FACE);
  const field = useRef<HTMLInputElement | null>(null);
  const actions = useRef<HTMLDivElement | null>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  const icons = useRef<HTMLDivElement | null>(null);
  // after a change the actions are back, with the focus among them: not every browser focuses a button that is clicked, and the keys must reach the window. It is moved with the change itself,
  // before the page is drawn, so that no key is lost between the two (Issue Q-086)
  useLayoutEffect(() => {
    if (notice === undefined) return;
    setPane("main");
  }, [notice]);
  useLayoutEffect(() => {
    if (pane === "remove") cancel.current?.focus({ preventScroll: true });
    else if (pane === "rename") field.current?.focus({ preventScroll: true });
    else if (pane === "icon") icons.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
    else if (pane === "main") actions.current?.querySelector<HTMLElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }, [pane, notice]);
  useEffect(() => {
    if (refusal !== undefined) (field.current ?? actions.current?.querySelector<HTMLElement>("button:not(:disabled)"))?.focus({ preventScroll: true });
  }, [refusal]);
  if (view === undefined || view.state === "none" || view.state === "unavailable") return null;
  const attention = view.state === "attention";
  const reason = view.reason as AttentionReason | undefined;
  // Repair rewrites with the record's own name and icon; a record of another format tells neither, so the launcher is made again instead (Issue Q-067).
  const repairable = reason === "outdated" && view.name !== undefined;
  const busy = sending || view.state === "working";
  const current = faceOf(view, part.model.picture);
  const named = launcherName(draft);
  return (
    <div className="launcher-facts">
      <div className="launcher-head">
        <FaceImage face={current} size={72} dim={attention} label={`Icon: ${faceName(current)}`} />
        <div>
          <h3 title={view.name}>{view.name ?? "Launcher"}</h3>
          <p className="launcher-state" data-attention={attention ? "1" : undefined}>{attention ? `Needs attention: ${reason ?? ""}` : view.state === "working" ? "Working…" : PRESENT}</p>
        </div>
      </div>
      {attention && reason !== undefined ? <p className="launcher-why">{ATTENTION[reason]} <b>{reason === "outdated" && !repairable ? NEXT.unreadable : NEXT[reason]}</b></p> : null}
      <dl>
        <dt>Project</dt>
        <dd>{project}</dd>
        <dt>Made in</dt>
        <dd>{view.place}{reason === "missing" ? " (not found there now)" : ""}</dd>
        {view.created === undefined ? null : (
          <>
            <dt>Made</dt>
            <dd>{view.created}</dd>
          </>
        )}
      </dl>

      {pane === "main" ? (
        <div className="launcher-actions launcher-wrap" ref={actions}>
          <button type="button" disabled={attention} aria-disabled={busy} onClick={() => { if (!busy) { setFace(current.kind === "builtin" ? current : DEFAULT_FACE); setPane("icon"); } }}>{CHANGE_ICON}</button>
          <button type="button" disabled={attention} aria-disabled={busy} onClick={() => { if (!busy) { setDraft(view.name ?? ""); setPane("rename"); } }}>{RENAME}</button>
          <button type="button" disabled={reason === "missing" || view.name === undefined} aria-disabled={busy} onClick={() => part.controller.reveal()}>{revealLabel(view.place)}</button>
          {repairable ? <button type="button" data-kind="primary" aria-disabled={busy} onClick={() => part.controller.repair()}>{REPAIR}</button> : null}
          {attention && !repairable ? <button type="button" data-kind="primary" aria-disabled={busy} onClick={() => part.controller.createAgain()}>{CREATE_AGAIN}</button> : null}
          {attention ? <button type="button" aria-disabled={busy} onClick={() => part.controller.forget()}>{FORGET}</button> : null}
          <button type="button" data-kind="quiet" aria-disabled={busy} onClick={() => { if (!busy) setPane("remove"); }}>{REMOVE}</button>
        </div>
      ) : null}

      {pane === "rename" ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if ("name" in named) part.controller.renameTo(named.name);
          }}
        >
          <NameField label={NEW_NAME} value={draft} refusal={"refused" in named ? NAME_REFUSAL[named.refused] : undefined} onValue={setDraft} field={field} />
          <p className="launcher-hint">{RENAME_HINT}</p>
          <div className="launcher-actions">
            <button type="button" onClick={() => setPane("main")}>{CANCEL}</button>
            <button type="submit" data-kind="primary" disabled={"refused" in named} aria-disabled={busy}>{RENAME}</button>
          </div>
        </form>
      ) : null}

      {pane === "icon" ? (
        <div ref={icons}>
          <IconChooser part={part} face={face} onFace={setFace} legend="New icon" />
          <p className="launcher-hint">{ICON_CHANGE_HINT}</p>
          <div className="launcher-actions">
            <button type="button" onClick={() => setPane("main")}>{CANCEL}</button>
            <button type="button" data-kind="primary" aria-disabled={busy || part.model.uploading} onClick={() => part.controller.changeIcon(choiceOf(face))}>{CHANGE_ICON}</button>
          </div>
        </div>
      ) : null}

      {pane === "remove" ? (
        <div className="launcher-confirm" role="group" aria-label="Confirm removal">
          <p><b>{removeQuestion(view.name ?? "this launcher")}</b></p>
          <p>{removeWords(view.place)}</p>
          {reason === "missing" ? <p className="launcher-hint">{REMOVE_MISSING}</p> : null}
          {reason === "altered" ? <p className="launcher-hint">{REMOVE_ALTERED}</p> : null}
          <div className="launcher-actions">
            <button ref={cancel} type="button" onClick={() => setPane("main")}>{CANCEL}</button>
            <button type="button" data-kind="danger" aria-disabled={busy} onClick={() => { if (!busy) { setPane("main"); part.controller.remove(); } }}>{REMOVE_CONFIRM}</button>
          </div>
        </div>
      ) : null}

      <p className="launcher-error" role="alert">{refusal ?? ""}</p>
      <p className="launcher-result" role="status">{sending ? "Working…" : (notice ?? "")}</p>
      <p className="launcher-hint">{RUNS_NOTE}</p>
      <p className="launcher-hint">{ENVIRONMENT_NOTE}</p>
    </div>
  );
}

export function LauncherWhy({ part }: { part: LauncherPart }): ReactNode {
  const reason = part.model.view?.reason as UnavailableReason | undefined;
  if (reason === undefined) return null;
  return (
    <div>
      <p>{UNAVAILABLE[reason].says}</p>
      <p><b>{UNAVAILABLE[reason].next}</b></p>
      <div className="launcher-actions">
        <button type="button" onClick={() => part.controller.close()}>Close</button>
      </div>
    </div>
  );
}

/** The inside of the launcher's window: its title bar and the interface that is open. */
export function LauncherPanelBody({ part, project, style, vars }: { part: LauncherPart; project: string; style: DocumentStyle; vars: CSSProperties }): ReactNode {
  const panel = part.model.panel;
  if (panel === "closed") return null;
  return (
    <>
      <TitleBar style={style} title={TITLES[panel]} closeLabel={`Close ${TITLES[panel]}`} onClose={() => part.controller.close()} />
      <div className="world-window-body" style={vars}>
        {panel === "create" ? <CreationForm part={part} project={project} /> : panel === "info" ? <LauncherFacts part={part} project={project} /> : <LauncherWhy part={part} />}
      </div>
    </>
  );
}
