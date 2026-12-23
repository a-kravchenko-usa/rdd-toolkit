import type { CSSProperties, ReactNode } from "react";
import type { StoryStages } from "./foundation.js";
import { HUBS, LONG, hubReach, type Hub } from "./hub.js";
import { Board, NewPartLetter, NewStoryLetter } from "./panels.js";
import { DONE, LATE, Picture, Pictures, SITE, THEMES, count, stages, story, superstory, type Entry } from "./picture.js";

// WHAT IS LEFT for this Sandbox, on one page: one finished proposal for each point, by day and by night.

const Point = ({ n, title, note, children }: { n: number; title: string; note: string; children: ReactNode }) => (
  <section id={`point-${n}`} style={{ borderTop: "1px solid #d9cfc6", marginTop: 26, paddingTop: 14 }}>
    <h2 style={{ fontSize: 20, margin: 0 }}>{n}. {title}</h2>
    <p style={text}>{note}</p>
    {children}
  </section>
);
const text: CSSProperties = { margin: "4px 0 0", maxWidth: 900, lineHeight: 1.45 };

/** One hub object, large; both pictures of a case have one size. */
const HubPair = ({ hub }: { hub: Hub }) => (
  <Pictures title={hub.title}>{THEMES.map(({ theme }) => (
    <Picture key={theme} entries={[{ id: `${hub.id}.md`, docs: 0, is: { as: "hub", hub } }]} theme={theme} label={`The hub of a Superstory: ${hub.title}`} tilt={-11} names={false} scale={684 / 444} close={{ share: 0, further: hubReach(hub) / 2, across: 0, width: 444, height: 192 }} />
  ))}</Pictures>
);

/** The level inside a Superstory. */
const INSIDE: readonly Entry[] = [
  { id: "004-snake-game.md", docs: 0, is: { as: "hub", hub: HUBS[1]! } }, story("006-online-play", 16, SITE), story("007-help-page", 18, SITE, true), story("005-levels", 20, DONE), { id: "new", docs: 9, is: { as: "new-story" } },
];
const FOUR: readonly Entry[] = [
  story("002-help-page", 18, SITE), { id: "003-old-game", docs: 18, is: { as: "neutral" } }, superstory("004-snake-game", 22, count("2-4")), { id: "notes", docs: 10, is: { as: "folder" } },
];
const CLOSE_TOGETHER: readonly Entry[] = [
  { id: "004-snake-game.md", docs: 0, is: { as: "hub", hub: HUBS[0]! } }, story("004-season-replay", 12, SITE, true), story("005-tournament-tables", 22, SITE), story("006-season-replay-export", 24, LATE, true), story("007-friends-and-family", 14, DONE),
];
const FAR: readonly Entry[] = [story("001-a", 20, SITE), story("002-b", 16, SITE, true), story("003-c", 22, DONE), story("004-d", 18, SITE), story("005-e", 20, SITE, true), story("006-f", 15, SITE)];

export const Remaining = () => (
  <>
    <Point n={1} title="The hub object" note="A list on the same framed paper as a Story's card, but broader. The parts stand in the table's order. A ring means not started, and “no folder yet” says that an approved part still has to be started.">
      {HUBS.map((hub) => <HubPair key={hub.title} hub={hub} />)}
      <HubPair hub={LONG} />
      <Pictures title="At its real size, inside the Superstory">{THEMES.map(({ theme }) => <Picture key={theme} entries={INSIDE} theme={theme} label="Inside a Superstory: its hub, three nested Stories and New Story" largest={26} scale={1} />)}</Pictures>
    </Point>
    <Point n={2} title="The neutral building" note="A closed block of bare concrete. Its windows are only dashed outlines, the city's sign for “no information”; its door says that it can be entered. It stands here between a Story, a Superstory and an ordinary folder.">
      <Pictures title="At its real size">{THEMES.map(({ theme }) => <Picture key={theme} entries={FOUR} theme={theme} label="A Story, a folder without a usable hub, a Superstory and an ordinary folder" largest={26} />)}</Pictures>
      <h3 style={{ fontSize: 14, margin: "14px 0 4px" }}>What the entries' list says beside it</h3>
      <ul style={{ margin: 0, paddingLeft: 20, lineHeight: 1.6 }}>
        <li>No information: the hub is missing. Put <code>003-old-game.md</code> back from Git or a backup.</li>
        <li>No information: the hub cannot be read. Check that <code>003-old-game.md</code> opens, or put it back from Git or a backup.</li>
        <li>No information: the hub shows neither a Story nor a Superstory. Open the hub and correct its sections: a Superstory has Parts and no Stages.</li>
      </ul>
    </Point>
    <Point n={3} title="The “paused” banner" note="It hangs from a thin bar at the top of the building and runs down the middle of its front. The floors stay recognizable on both sides, and the crane stays as it is.">
      <Pictures title="Near">{THEMES.map(({ theme }) => <Picture key={theme} entries={[story("004-season-replay", 20, SITE, true)]} theme={theme} label="A paused Story" largest={26} scale={684 / 360} close={{ share: 0.47, further: 0, across: 0, width: 360, height: 220 }} />)}</Pictures>
      <Pictures title="At its real size, buildings close together: every second one paused, all with long names">{THEMES.map(({ theme }) => <Picture key={theme} entries={CLOSE_TOGETHER} theme={theme} label="Nested Stories close together, some paused" largest={30} />)}</Pictures>
      <Pictures title="Far: six nested Stories at 40 %, two of them paused">{THEMES.map(({ theme }) => <Picture key={theme} entries={FAR} theme={theme} label="Six nested Stories, two paused" names={false} largest={26} scale={0.4} />)}</Pictures>
    </Point>
    <Point n={4} title="The actions board and the letters" note="The board of a Story, with two rows. Sync is suggested only while the table is out of date. The choices in the letters work here; nothing is sent.">
      <Pictures title="The board, as it usually is">{THEMES.map(({ theme }) => <Board key={theme} theme={theme} outOfDate={false} />)}</Pictures>
      <Pictures title="The board while the table is out of date">{THEMES.map(({ theme }) => <Board key={theme} theme={theme} outOfDate />)}</Pictures>
      <Pictures title="New Story in a version: a Story or a Superstory (“Story” is selected when the letter opens)">{THEMES.map(({ theme }) => <NewStoryLetter key={theme} theme={theme} superstory />)}</Pictures>
      <Pictures title="New Story inside a Superstory: an approved part, or another Story (nothing is selected when the letter opens)">{THEMES.map(({ theme }) => <NewPartLetter key={theme} theme={theme} />)}</Pictures>
    </Point>
  </>
);

// ---- the checks of the paused banner: every stage, short and tall buildings, every kind of neighbor, the whole range of tilts ----------------------------------------------------------------------

const STAGES: readonly { name: string; of: StoryStages | undefined }[] = [
  { name: "nothing begun", of: stages("not-started", "not-started", "not-started", "not-started", "not-started") },
  { name: "Specify awaits approval", of: stages("awaiting-approval", "not-started", "not-started", "not-started", "not-started") },
  { name: "Plan in progress", of: stages("completed", "in-progress", "not-started", "not-started", "not-started") },
  { name: "Tasks in progress", of: SITE }, { name: "Implement awaits approval", of: LATE },
  { name: "Reconcile awaits approval", of: stages("completed", "completed", "completed", "completed", "awaiting-approval") },
  { name: "all stages completed", of: DONE }, { name: "no stage information", of: undefined },
];
const LONG_NAME = "004-season-replay";
const NEIGHBORS: readonly { name: string; before: Entry; after: Entry }[] = [
  { name: "hub and New Story", before: { id: "004-snake-game.md", docs: 0, is: { as: "hub", hub: HUBS[1]! } }, after: { id: "new", docs: 9, is: { as: "new-story" } } },
  { name: "two paused Stories", before: story("003-season-replay-tables", 30, SITE, true), after: story("005-season-replay-export", 30, SITE, true) },
  { name: "finished Story and folder", before: story("003-season-replay-tables", 12, DONE), after: { id: "notes-of-the-whole-season", docs: 30, is: { as: "folder" } } },
  { name: "folder and finished Story", before: { id: "notes-of-the-whole-season", docs: 30, is: { as: "folder" } }, after: story("005-season-replay-export", 30, DONE) },
];
export const Checks = () => (
  <>
    <h2 style={{ fontSize: 16 }}>Every stage, day and night</h2>
    <Pictures>{STAGES.flatMap(({ name, of }) => THEMES.map(({ theme }) => <div key={`${name}${theme}`} data-check={`stage: ${name}`}><Picture entries={[story(LONG_NAME, 14, of, true)]} theme={theme} label={name} largest={26} scale={0.8} /></div>))}</Pictures>
    {[8, 30].map((docs) => NEIGHBORS.map(({ name, before, after }) => (
      <Pictures key={`${docs}${name}`} title={`${docs === 8 ? "Lowest" : "Tallest"} building, between ${name}`}>{[-45, -36, -27, -18, -10].map((tilt) => <div key={tilt} data-check={`${docs === 8 ? "lowest" : "tallest"}, ${name}, ${tilt} degrees`}><Picture entries={[before, story(LONG_NAME, docs, SITE, true), after]} theme="light" label={`${name}, ${tilt} degrees`} tilt={tilt} largest={30} scale={0.55} /></div>)}</Pictures>
    )))}
  </>
);
