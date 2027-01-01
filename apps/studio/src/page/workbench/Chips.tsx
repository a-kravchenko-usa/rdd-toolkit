import { ActivityNotes, ObservationStatusChip } from "@rdd-toolkit/presentation/world";
import { versionsNow } from "@rdd-toolkit/presentation/workbench";
import { useEffect, useMemo, type ReactNode, type RefObject } from "react";
import { switchLabel } from "../../shared/mode.js";
import { CHOICES } from "../../shared/theme.js";
import { accessibleName, plateWords } from "../launcher/words.js";
import type { LayoutProps } from "../layout/props.js";
import { useArrivedFocus, useNotRemembered } from "../mode/SwitchChip.js";
import { NOT_REMEMBERED, SENTENCE_MS } from "../mode/words.js";
import { StopKey } from "../stop/StopControl.js";
import { NAME, SENTENCE, WORD } from "../theme/words.js";
import { Icon } from "./icons.js";
import type { Seen } from "./views.js";
import { LAUNCHER, OUTDATED, versionWords } from "./words.js";

// THE LINE AT THE TOP OF THE WORKBENCH (Story v3.2/002, plan 4.1; FR-003, FR-045, FR-046): Studio's own chips. What they say is what the world's say; the theme's choices stand open, in plain words.

/** The parts of a small window, by their names, and the one that is seen. */
export interface SeenParts {
  readonly names: ReadonlyArray<{ readonly part: Seen; readonly name: string }>;
  readonly seen: Seen;
  readonly onSee: (part: Seen) => void;
}

/** `said`: what the layout has to say for a moment; `onSaid`: it has stood long enough; `onGoTo`: a version is to be shown in Knowledge. */
export function Chips({ layout, compact, said: told, onSaid, onGoTo, launcherKey, parts, line }: { layout: LayoutProps; compact: boolean; said: string; onSaid: () => void; onGoTo: (path: string) => void; launcherKey?: RefObject<HTMLButtonElement | null> | undefined; /** In a small window, which part is seen. */ parts?: SeenParts | undefined; line?: RefObject<HTMLElement | null> | undefined }): ReactNode {
  useEffect(() => {
    if (told === "") return undefined;
    const timer = setTimeout(onSaid, SENTENCE_MS);
    return () => clearTimeout(timer);
  }, [told]);
  const { identity, connection, observed, theme, mode, stop, city, launcher } = layout;
  const made = launcher?.model.view;
  const showTree = observed?.showTree === true;
  const versions = useMemo(() => versionWords(versionsNow(showTree, city?.snapshot)), [showTree, city?.snapshot]);
  // the terminal of a command that was on its way as the presentation was changed has the focus itself
  const switcher = useArrivedFocus(mode?.arrived === true && layout.commands?.model.draft?.phase !== "started");
  const viewForgotten = useNotRemembered(mode?.unremembered ?? 0) !== 0;
  const themeForgotten = useNotRemembered(theme?.unremembered ?? 0) !== 0;
  const said = viewForgotten ? NOT_REMEMBERED : themeForgotten ? SENTENCE : told;
  return (
    <header ref={line} className="wb-chips" data-compact={compact ? "" : undefined}>
      <div className="world-chip world-identity wb-identity">{identity}</div>
      <div className="world-chip world-connection">
        {connection}
        {stop === undefined ? null : <StopKey part={stop} />}
      </div>
      {parts === undefined ? null : (
        <div className="world-chip wb-keys wb-parts" role="group" aria-label="Part of the page">
          {parts.names.map(({ part, name }) => <button key={part} type="button" className="theme-choice" aria-pressed={part === parts.seen} onClick={() => parts.onSee(part)}>{name}</button>)}
        </div>
      )}
      {observed === undefined ? null : (
        <div className="world-chip world-observation">
          <ObservationStatusChip view={observed} />
          {observed.possiblyOutOfDate === undefined ? null : <p className="wb-outdated" title={observed.possiblyOutOfDate}>{OUTDATED}</p>}
        </div>
      )}
      {versions.length === 0 ? null : <div className="world-chip wb-versions">{versions.map(({ versions: some, text, title }) => (
        <span key={text} title={title}>
          {some.map(({ name, path }) => <button key={path} type="button" className="theme-key" title={`Show ${name} in Knowledge`} onClick={() => onGoTo(path)}>{name}</button>)}
          {text}
        </span>
      ))}</div>}
      {observed === undefined ? null : <ActivityNotes items={observed.activity} />}
      <span className="wb-space" />
      {launcher === undefined ? null : <p className="launcher-announce" role="status" aria-live="polite">{launcher.model.announce}</p>}
      <p className="mode-said wb-said" role="status" data-shown={said !== ""}>{said}</p>
      {mode === undefined ? null : (
        <div className="world-chip wb-keys">
          <button ref={switcher} type="button" className="theme-key" onClick={mode.onSwitch}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 5.5h10M10 3l2.5 2.500L10 8M13.500 10.500h-10M6 8l-2.500 2.500L6 13" /></svg>
            <span>{switchLabel(mode.mode)}</span>
          </button>
          {made === undefined || launcher === undefined ? null : (
            <button ref={launcherKey} type="button" className="theme-key" data-attention={made.state === "attention" ? "" : undefined} aria-label={accessibleName(made)} title={made.state === "present" ? made.name : undefined} aria-disabled={made.state === "working"} aria-haspopup="dialog" aria-expanded={launcher.model.panel !== "closed"} onClick={() => launcher.controller.press()}>
              <Icon name="launcher" size={12} />
              <span>{made.state === "present" ? LAUNCHER : plateWords(made)}</span>
            </button>
          )}
        </div>
      )}
      {theme === undefined ? null : (
        <div className="world-chip wb-keys" role="group" aria-label={NAME}>
          {compact ? null : <span className="wb-label" aria-hidden="true">{NAME}</span>}
          {CHOICES.map((choice) => (
            <button key={choice} type="button" className="theme-choice" aria-pressed={choice === theme.choice} onClick={() => { if (choice !== theme.choice) theme.onChoose(choice); }}>{WORD[choice]}</button>
          ))}
        </div>
      )}
    </header>
  );
}
