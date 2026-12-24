import type { ConnectionState } from "./connection";

// The two pieces of content of the page (FR-024, FR-025). Every value is text to React, so a project path
// with spaces, non-ASCII or control characters is shown as it is and never interpreted (EC-8).

export const PRODUCT_NAME = "RDD Studio";

/** The browser tab title: it includes the directory name, so that the user can tell instances apart. */
export const titleOf = (name: string): string => `${name} — ${PRODUCT_NAME}`;

export const STATUS_TEXT: Readonly<Record<ConnectionState, string>> = {
  connecting: "Connecting…",
  connected: "Connected",
  disconnected: "Disconnected. Trying to reconnect…",
  stopped: "Studio has stopped. Run `rdd studio` in the project to start it again.",
  "gave-up": "Disconnected. Studio may have stopped. Run `rdd studio` in the project to start it again.",
};

export function ProjectIdentity(props: { name: string; root: string }) {
  return (
    <section aria-label="Project">
      <h1>{props.name}</h1>
      <p className="root" title={props.root}>
        <code>{props.root}</code>
      </p>
    </section>
  );
}

export function ConnectionStatus(props: { state: ConnectionState }) {
  return (
    <p className="status" data-state={props.state} role="status">
      {STATUS_TEXT[props.state]}
    </p>
  );
}
