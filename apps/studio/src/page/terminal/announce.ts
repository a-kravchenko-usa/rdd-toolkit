import type { Activity, SessionItem } from "./protocol.js";

// Story v3.1.1/003, plan 5 (FR-018, P-4): what is said aloud, once, when a terminal comes to wait or to finish. Pure: the page gives it the
// activities before and now, and the words its headers show. Working is not said, and neither is what was there when the page connected.

type Shown = Readonly<Record<string, Activity & { readonly there?: true }>>;

const keyOf = (activity: Activity | undefined): string => (activity === undefined || activity.state === "working" ? "" : activity.state === "waiting" ? "waiting" : `finished ${String(activity.id)}`);

export function announcements(before: Shown, now: Shown, sessions: readonly SessionItem[], wordOf: (session: SessionItem, activity: Activity) => string): readonly string[] {
  return sessions.flatMap((session) => {
    const activity = now[session.id];
    const key = keyOf(activity);
    if (activity === undefined || key === "" || activity.there === true || key === keyOf(before[session.id])) return [];
    return [`${session.label}: ${wordOf(session, activity).toLowerCase()}`];
  });
}
