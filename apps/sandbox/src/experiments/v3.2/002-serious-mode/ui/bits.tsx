import { createContext, useContext, useSyncExternalStore, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Activity } from "../emulators.js";
import type { Bench, State, Term } from "../bench.js";
import type { Mark, Stage } from "../records.js";
import { Icon, type IconName } from "./icons.js";

const Context = createContext<Bench | undefined>(undefined);
export const BenchProvider = Context.Provider;
export function useBench(): { readonly bench: Bench; readonly state: State } {
  const bench = useContext(Context);
  if (bench === undefined) throw new Error("no bench");
  return { bench, state: useSyncExternalStore(bench.subscribe, bench.get, bench.get) };
}

/** An icon with a name in words, also as its tooltip. */
export function IconButton({ icon, label, on, ...rest }: { icon: IconName; label: string; on?: boolean | undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children">): ReactNode {
  return <button type="button" className="sm-ib" aria-label={label} title={label} {...(on === undefined ? {} : { "aria-pressed": on })} {...rest}><Icon name={icon} /></button>;
}

/** One stage's state: told by shape, never by color alone. */
export function StageMark({ mark, size = 12 }: { mark: Mark; size?: number }): ReactNode {
  return (
    <svg className="sm-mark" data-mark={mark} width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
      {mark === "completed" ? <><circle className="f" cx="6" cy="6" r="5.500" /><path className="k" d="m3.600 6.200 1.700 1.700 3.100-3.600" /></>
      : mark === "progress" ? <><circle className="l" cx="6" cy="6" r="5" /><path className="f" d="M6 1a5 5 0 0 0 0 10z" /></>
      : mark === "awaiting" ? <><circle className="l" cx="6" cy="6" r="5" /><circle className="f" cx="6" cy="6" r="2.300" /></>
      : mark === "skipped" ? <><circle className="l" cx="6" cy="6" r="5" /><path className="l" d="M4 6h4" /></>
      : mark === "unknown" ? <><circle className="l" cx="6" cy="6" r="5" strokeDasharray="2 1.300" /><path className="l" d="M4.700 4.800a1.300 1.300 0 1 1 1.900 1.150c-.45.25-.6.400-.6.800" /><path className="l" d="M6 8.400v.1" /></>
      : <circle className="l" cx="6" cy="6" r="5" />}
    </svg>
  );
}

export function StageStrip({ stages, size = 12 }: { stages: readonly Stage[]; size?: number }): ReactNode {
  return <span className="sm-strip" role="img" aria-label={stages.map((stage) => `${stage.name} ${stage.words}`).join(", ")} title={stages.map((stage) => `${stage.name}: ${stage.words}`).join("\n")}>{stages.map((stage) => <StageMark key={stage.name} mark={stage.mark} size={size} />)}</span>;
}

const WORDS: Readonly<Record<NonNullable<Activity>, string>> = { working: "Working", waiting: "Your turn", done: "Done", "done-error": "Done, with error" };
export const activityWord = (term: Term, offline: boolean): string | undefined => (offline ? "Reconnecting…" : term.activity === undefined ? undefined : WORDS[term.activity]);
