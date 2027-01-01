import { conversationWords } from "@rdd-toolkit/presentation/commands";
import { InlineName, type Rect } from "@rdd-toolkit/presentation/windows";
import { useState, type CSSProperties, type ReactNode } from "react";
import type { View } from "../bench.js";
import { useBench } from "./bits.js";
import { Icon, type IconName } from "./icons.js";
import { ChangesView, SearchView } from "./Tools.js";
import { Control, Frame } from "./Frame.js";
import { rowVars } from "./look.js";
import { Tree } from "./Tree.js";

// THE LEFT SIDE: one window from the chips to the lower edge. It holds the tree; Search, Changes and Agent sessions take its place while they are open.

const VIEWS: readonly (readonly [View, IconName, string])[] = [["search", "search", "Search knowledge"], ["changes", "changes", "Uncommitted changes"], ["sessions", "sessions", "Agent sessions"]];
const TITLES: Readonly<Record<View, string>> = { knowledge: "Knowledge", search: "Search", changes: "Changes", sessions: "Sessions" };

interface Placed { readonly rect: Rect; readonly view: { width: number; height: number }; readonly onRect: (rect: Rect) => void }

/** The rows are the letter's and the sessions window's own (`.paper-row`, `InlineName`: real); the lines in them follow `studio.css`, `.sess-*` (copied). */
function Sessions(): ReactNode {
  const { bench, state } = useBench();
  const [editing, setEditing] = useState<string | undefined>(undefined);
  const { commands } = state;
  if (commands.status !== "available") return null;
  return (
    <div className="d-sessions" style={rowVars(state.theme) as CSSProperties}>
      <ul>
        {[...commands.conversations].reverse().map((item) => {
          const agent = commands.agents.find((one) => one.id === item.agent);
          const ended = item.state === "ended-normally" || item.state === "ended-forcibly";
          const title = item.name ?? `/${item.started}`;
          return (
            <li key={item.id} className="paper-row" data-state={item.state}>
              <span className="paper-row-dot" aria-hidden="true" />
              <span className="d-session">
                <span className="d-session-top"><InlineName shown={title} titled editLabel={`Rename session ${title}`} editTitle="Rename this session" fieldLabel={`Name of session ${title}`} max={60} accept={(text) => (text.trim() === "" ? undefined : text.trim())} editable={ended && agent?.canRename === true} editing={editing === item.id} onBegin={() => setEditing(item.id)} onSave={(name) => { bench.renameSession(item.id, name); return true; }} onLeave={() => setEditing(undefined)} /></span>
                <small><b>{agent?.displayName}</b> {item.name === undefined ? item.label : `/${item.started} · ${item.label}`}</small>
                <small>{item.state === "running" ? "still running" : conversationWords(item, agent?.displayName ?? "the agent")}</small>
              </span>
              {item.state === "running" && state.terms.some((term) => term.id === item.id) ? <button type="button" className="d-pill d-small" onClick={() => bench.show(item.id, true)}>Show</button> : null}
            </li>
          );
        })}
      </ul>
      <p>Conversations that this Studio started. OpenAI Codex terminals are listed only while they run.</p>
    </div>
  );
}

export function Navigation({ rect, view, onRect }: Placed): ReactNode {
  const { bench, state } = useBench();
  const controls = VIEWS.map(([one, icon, label]) => (
    <Control key={one} label={label} pressed={state.view === one} count={one === "changes" && !state.offline && state.changes.length > 0 ? state.changes.length : undefined} onPress={() => bench.set({ view: state.view === one ? "knowledge" : one })}><Icon name={icon} size={14} /></Control>
  ));
  return (
    <Frame state={state} rect={rect} view={view} onRect={onRect} parts label={TITLES[state.view]} title={TITLES[state.view]} controls={controls} className="d-nav">
      {state.view === "search" ? <SearchView /> : state.view === "changes" ? <ChangesView /> : state.view === "sessions" ? <Sessions /> : (
        <div className="d-scroll"><Tree /></div>
      )}
    </Frame>
  );
}
