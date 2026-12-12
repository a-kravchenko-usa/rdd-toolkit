import type { ActivityItem, ObservationView } from "./observation";

// WHAT THE KNOWLEDGE WINDOW SAID THAT THE WORLD'S CAPTION DOES NOT (Story v2/009, FR-024, plan 2.9): the observation's status in words, including that it is current, and the activity the instance
// reports. The observation itself is unchanged; only the provisional window that showed it is gone. Both are plain text, never colour alone. "Possibly out of date" with its reason, and
// "Studio has stopped", stay in the world's caption (`city.ts`, `statusLines`), the last state staying drawn.

/** The observation's status in words, in the one polite live region of the observation: it is announced when the status or its reason changes. */
export function ObservationStatusChip({ view }: { view: ObservationView }) {
  return (
    <p className="world-observation-status" role="status" aria-live="polite">
      {view.status}
    </p>
  );
}

/** The activity the instance reports, in words; nothing at all when it reports none (none is produced today). Every value is text, never interpreted. */
export function ActivityNotes({ items }: { items: readonly ActivityItem[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-label="Activity" className="world-activity world-chip">
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            {item.kind}: {item.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
