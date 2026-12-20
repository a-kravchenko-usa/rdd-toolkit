import { useState } from "react";
import { InlineName } from "@rdd-toolkit/presentation/windows";
import { conversationWords, listedConversations, type Commands, type Conversation } from "@rdd-toolkit/presentation/commands";
import { NAME_MAX, terminalNameOf } from "../terminal/protocol.js";
import { NAME_RULE, NONE_YET, NOTE, NOT_KNOWN_YET, RENAMING, countWords, keptNone, refusalWords, renameWords, unavailableWords } from "./words.js";

// THE SESSION MANAGEMENT WINDOW'S CONTENT (Story v3/007, FR-003 to FR-008): the conversations the command dispatch form already holds (the page's commands model), in the form's own order,
// with its *Suggested* mark, its dots and its words, and, for a conversation that has ended and whose agent declares a rename, the pencil of a terminal's name (the package's `InlineName`): Enter or the tick saves,
// Escape or the cross discards. Nothing is requested to fill the window and nothing is kept; the name shown is what the agent confirmed. The window around it is the world's.

/** What the window needs of the page's rename (the controller's, as the world passes it). */
export interface SessionsRename {
  /** The conversation whose rename has no answer yet, if any (one at a time). */
  readonly renaming: string | undefined;
  /** What the last rename that changed nothing said, for the conversation it concerned. */
  readonly note: { readonly conversation: string; readonly reason: string } | undefined;
  /** Asks for the rename; whether it was sent (a name that breaks the rule is not). */
  readonly onRename: (conversation: string, name: string) => boolean;
  readonly onClearNote: () => void;
}

export interface SessionsWindowProps {
  /** What the page knows of the commands and the conversations; `undefined` before the server has said. */
  readonly commands: Commands | undefined;
  /** Absent, nothing can be renamed from here. */
  readonly rename?: SessionsRename | undefined;
}

/** What a conversation is called until it is renamed: the form's own label (the command and the terminal). */
export const labelOf = (item: Conversation): string => `/${item.started} · ${item.label}`;

export function SessionsWindow({ commands, rename }: SessionsWindowProps) {
  const [editing, setEditing] = useState<string | null>(null);
  if (commands === undefined) return <div className="sess-body"><p className="sess-sentence">{NOT_KNOWN_YET}</p></div>;
  if (commands.status === "unavailable") return <div className="sess-body"><p className="sess-sentence">{unavailableWords(commands.reason)}</p></div>;
  const agents = new Map(commands.agents.map((agent) => [agent.id, agent] as const));
  const shown = commands.conversations.filter((item) => agents.has(item.agent));
  const { listed, suggested } = listedConversations(shown);
  const busy = rename?.renaming !== undefined;
  return (
    <div className="sess-body">
      <div className="sess-head">
        <span>{shown.length === 0 ? "No sessions in this project" : countWords(shown.length)}</span>
        <span className="sess-muted">{NOTE}</span>
      </div>
      {commands.agents.filter((agent) => agent.continuationHint !== undefined).map((agent) => <p key={agent.id} className="sess-sentence">{keptNone(agent.displayName)}</p>)}
      {shown.length === 0 ? (
        <p className="sess-sentence">{NONE_YET}</p>
      ) : (
        <ul className="sess-list" aria-label="Sessions">
          {listed.map((item) => {
            const agent = agents.get(item.agent)!;
            const pending = rename?.renaming === item.id;
            const editable = rename !== undefined && agent.canRename === true && (item.state === "ended-normally" || item.state === "ended-forcibly") && !busy;
            const note = rename?.note?.conversation === item.id ? rename.note.reason : undefined;
            return (
              <li key={item.id} className="paper-row sess-row" data-state={item.state} data-editing={editing === item.id} data-pending={pending}>
                <span className="paper-row-dot sess-dot" aria-hidden="true" />
                <span className="sess-text">
                  <span className="sess-top">
                    <InlineName
                      shown={item.name ?? labelOf(item)}
                      editLabel={renameWords(item.name ?? labelOf(item))}
                      editTitle="Rename this session"
                      titled
                      fieldLabel={`Name of ${item.name ?? labelOf(item)}`}
                      max={NAME_MAX}
                      accept={terminalNameOf}
                      rule={NAME_RULE}
                      editable={editable}
                      editing={editing === item.id && editable}
                      onBegin={() => { rename?.onClearNote(); setEditing(item.id); }}
                      onSave={(name) => rename?.onRename(item.id, name) === true}
                      onLeave={() => setEditing((now) => (now === item.id ? null : now))}
                    />
                    {suggested === item.id && editing !== item.id ? <em className="sess-suggested">Suggested</em> : null}
                  </span>
                  <span className="sess-meta">
                    <span className="sess-agent">{agent.displayName}</span>
                    {item.name === undefined ? null : <><span aria-hidden="true">·</span><span>{`/${item.started} · ${item.label}`}</span></>}
                  </span>
                  <span className={item.state === "ended-forcibly" ? "paper-warning sess-words" : "sess-words"}>{pending ? RENAMING : conversationWords(item, agent.displayName)}</span>
                  {note === undefined ? null : <span className="sess-note sess-refused" role="alert">{refusalWords(note, agent.displayName)}</span>}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
