import type { ActivityItem, AreaView, Entry, ObservationView } from "./observation";

// The provisional, read-only view of the observed project (Story v2/003, FR-029, FR-030, NFR-6): plain nested lists of text.
// Every value is text to React, so a name with markup or control characters is shown as it is and never interpreted.
// Story v2/005 (OQ-1): a file entry is the way to open a document (a button; folders, links and other entries stay plain text). Nothing is fetched or stored.

const number = (value: number): string => String(Math.trunc(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export function describe(node: Entry): string {
  const parts: string[] = [];
  if (node.type === "directory") parts.push("folder");
  else if (node.type === "file") parts.push(node.size === undefined ? "file" : `file, ${number(node.size)} ${node.size === 1 ? "byte" : "bytes"}`);
  else if (node.type === "symbolic") parts.push("link");
  else parts.push("other");
  if (node.type === "directory") {
    if (node.unreadable === true) parts.push("contents not readable");
    else if (node.children === undefined) parts.push("not read");
    if (node.hidden !== undefined) parts.push(node.hidden === 1 ? "1 entry cannot be shown" : `${node.hidden} entries cannot be shown`);
  }
  return parts.join(" — ");
}

/** `base` is the project-relative path of the folder these entries are in; a FILE entry opens its document (Story v2/005, OQ-1), every other entry stays plain text. */
function Entries(props: { entries: readonly Entry[]; base: string; onOpen: ((path: string) => void) | undefined }) {
  return (
    <ul>
      {props.entries.map((entry) => {
        const path = `${props.base}/${entry.name}`;
        return (
          <li key={entry.name}>
            {entry.type === "file" && props.onOpen !== undefined ? (
              <button type="button" className="name open-entry" onClick={() => props.onOpen?.(path)}>{entry.name}</button>
            ) : (
              <span className="name">{entry.name}</span>
            )}{" "}
            — {describe(entry)}
            {entry.type === "directory" && entry.children !== undefined && entry.children.length > 0 ? <Entries entries={entry.children} base={path} onOpen={props.onOpen} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export const PRESENCE_WORDS: Readonly<Record<AreaView["presence"], string>> = {
  present: "",
  absent: "absent",
  symbolic: "not observable: it is a link",
  "not-directory": "not observable: it is not a folder",
};

export function AreaTree(props: { name: string; view: AreaView; onOpen?: ((path: string) => void) | undefined }) {
  const { view } = props;
  return (
    <section aria-label={`Area ${props.name}`} className="area">
      <h2>{props.name}</h2>
      {view.presence !== "present" ? <p className="marker">{PRESENCE_WORDS[view.presence]}</p> : null}
      {view.presence === "present" && view.node !== undefined ? (
        <>
          {view.node.unreadable === true ? <p className="marker">contents not readable</p> : view.node.children?.length === 0 ? <p className="marker">empty</p> : null}
          {view.node.hidden === undefined ? null : <p className="marker">{view.node.hidden === 1 ? "1 entry cannot be shown" : `${view.node.hidden} entries cannot be shown`}</p>}
          {view.node.children !== undefined && view.node.children.length > 0 ? <Entries entries={view.node.children} base={props.name} onOpen={props.onOpen} /> : null}
        </>
      ) : null}
      {view.incomplete === undefined ? null : (
        <div className="marker">
          <p>
            Incomplete: {number(view.incomplete.notRead.length + view.incomplete.more)} {view.incomplete.notRead.length + view.incomplete.more === 1 ? "folder" : "folders"} not read
          </p>
          <ul>
            {view.incomplete.notRead.map((path) => (
              <li key={path}>{path}</li>
            ))}
            {view.incomplete.more > 0 ? <li>and {number(view.incomplete.more)} more</li> : null}
          </ul>
        </div>
      )}
    </section>
  );
}

export function Activity(props: { items: readonly ActivityItem[] }) {
  return (
    <section aria-label="Activity" className="activity">
      <h2>Activity</h2>
      {props.items.length === 0 ? (
        <p>No activity.</p>
      ) : (
        <ul>
          {props.items.map((item) => (
            <li key={item.id}>
              {item.kind}: {item.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** The observation of the project: its status in words (one polite live region), what may be out of date, the tree and the activity. */
export function ProjectState(props: { view: ObservationView; onOpen?: ((path: string) => void) | undefined }) {
  const { view } = props;
  return (
    <section aria-label="Project state" className="observation">
      <p className="observation-status" role="status" aria-live="polite">
        {view.status}
      </p>
      {view.possiblyOutOfDate === undefined ? null : <p className="out-of-date">Possibly out of date. {view.possiblyOutOfDate}</p>}
      {view.showTree ? view.areas.map(({ name, view: area }) => <AreaTree key={name} name={name} view={area} onOpen={props.onOpen} />) : null}
      <Activity items={view.activity} />
    </section>
  );
}
