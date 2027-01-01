import {
  AGENT_DESCRIPTORS, COMMAND_IDS, answered, blocker, composeCommand, destinationOf, edit, lost, offeredAgent, openDraft, previewed, sending, sentText, targetWords,
  type CommandId, type Commands, type ComposerRequest, type Conversation, type Draft,
} from "@rdd-toolkit/presentation/commands";
import { deriveSnapshot, type Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { factsOf, initialFacts, startableParts, type Facts } from "@rdd-toolkit/presentation/world";
import { CHANGES, PROJECT, projectFiles, projectOf, type Change, type Files } from "./data/project.js";
import { IMPLEMENT, PLAN_WAITING, TESTS_DONE, scriptFor, type Script } from "./data/scripts.js";
import { PLAN_003_DISK, PLAN_003_MINE } from "./data/texts.js";
import { Emulator, type Activity } from "./emulators.js";

// THE CASE'S STATE, in memory only. One object for Serious Mode and for the still picture of the world, so that a change of the presentation loses nothing: that is the requirement the case is
// to make visible. It imitates what Studio's controllers do, with mock data; it is no draft of them.

export type Theme = "light" | "dark";
export type View = "knowledge" | "search" | "changes" | "sessions";
export type Part = "knowledge" | "documents" | "terminals";
export const SCREENS = ["work", "command", "states", "changes", "search", "sessions", "launcher", "stop", "small"] as const;
export type Screen = (typeof SCREENS)[number];

export const ONGOING = "knowledge/ongoing";
export const FUNDAMENTAL = "knowledge/fundamental";
const V11 = `${ONGOING}/v1.1`;
const STORY_002 = `${V11}/stories/002-dead-letter-inspection`;
const STORY_003 = `${V11}/stories/003-lease-renewal-under-load`;
const STORY_004 = `${V11}/stories/004-batch-enqueue`;
/** The tab that is no document. */
export const DIFF = "@changes";

export type Status = "saved" | "unsaved" | "saving" | "conflict" | "read-only";
export interface Doc {
  readonly path: string;
  readonly text: string;
  readonly mode: "preview" | "source";
  readonly status: Status;
  readonly why?: string;
  /** What the disk holds, in a conflict. */
  readonly disk?: string;
}
interface Group { readonly tabs: readonly string[]; readonly active: string | undefined }

export interface Term {
  readonly id: string;
  readonly name: string;
  readonly command?: CommandId | undefined;
  readonly target?: string | undefined;
  readonly activity: Activity;
  readonly exited?: true;
}

type Dialog = undefined | { readonly kind: "stop" } | { readonly kind: "launcher" };
export interface Launcher { readonly made: boolean; readonly name: string; readonly icon: number }

export interface State {
  readonly theme: Theme;
  readonly choice: "light" | "dark" | "auto";
  readonly size: "normal" | "full";
  readonly screen: Screen;
  /** Where the switch to the world stands: with the launcher, or beside the connection. */
  readonly place: "right" | "left";
  readonly presentation: "workbench" | "world";
  readonly offline: boolean;
  readonly stopped: boolean;
  readonly files: Files;
  readonly snapshot: Snapshot | undefined;
  readonly facts: Facts;
  readonly expanded: ReadonlySet<string>;
  readonly selected: string;
  readonly view: View;
  readonly part: Part;
  readonly docs: Readonly<Record<string, Doc>>;
  readonly groups: readonly Group[];
  readonly group: number;
  /** The document that the next chosen one replaces. */
  readonly replaceable: string | undefined;
  readonly terms: readonly Term[];
  readonly shown: readonly string[];
  readonly chosen: string | undefined;
  readonly closing: string | undefined;
  readonly tails: Readonly<Record<string, readonly string[]>>;
  readonly commands: Commands;
  readonly draft: Draft | undefined;
  readonly query: string;
  readonly inside: boolean;
  readonly changes: readonly Change[];
  readonly change: string | undefined;
  readonly asking: boolean;
  readonly dialog: Dialog;
  readonly launcher: Launcher;
  readonly said: string | undefined;
}

const agents = AGENT_DESCRIPTORS.map((descriptor) => offeredAgent(descriptor, COMMAND_IDS.map((id) => ({ id, location: { root: "/home/dev/millrace", skillPath: `.agents/skills/${id}/SKILL.md` } }))));
const EARLIER: readonly Conversation[] = [
  { id: "c-2", agent: "claude-code", label: "Terminal 2", started: "rdd-tasks", state: "ended-normally", exit: { code: 0 }, name: "Slices for dead letters" },
  { id: "c-3", agent: "claude-code", label: "Terminal 3", started: "rdd-fix", state: "ended-forcibly", exit: { signal: "SIGHUP" } },
  { id: "t-4", agent: "claude-code", label: "Terminal 4", started: "rdd-implement", state: "running" },
  { id: "t-5", agent: "claude-code", label: "Terminal 5", started: "rdd-plan", state: "running" },
];

const NOTHING_OPEN: readonly Group[] = [{ tabs: [], active: undefined }];
export const nameOf = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
export const versionOf = (path: string): string | undefined => (path.startsWith(`${ONGOING}/`) ? path.split("/")[2] : undefined);

/** What each screen of the case opens with. Everything on it can be used from there. */
const WORK: Partial<State> = {
  selected: STORY_002, view: "knowledge", part: "documents", draft: undefined, dialog: undefined, asking: false, offline: false, group: 0,
  groups: [{ tabs: [`${STORY_002}/01-spec.md`, `${FUNDAMENTAL}/technical/claim-protocol.md`], active: `${STORY_002}/01-spec.md` }, { tabs: [`${STORY_002}/02-plan.md`, `${STORY_002}/03-tasks.md`], active: `${STORY_002}/02-plan.md` }],
  replaceable: `${FUNDAMENTAL}/technical/claim-protocol.md`,
};

export class Bench {
  #state: State;
  readonly #listeners = new Set<() => void>();
  readonly emulators = new Map<string, Emulator>();
  /** Raised when a terminal is to take the keyboard focus. */
  focusTerm: string | undefined;
  #number = 3;
  #saving = new Map<string, ReturnType<typeof setTimeout>>();
  #derived = 0;

  constructor(from: Partial<State>) {
    const size = from.size ?? "normal";
    this.#state = {
      theme: "light", choice: "light", size, screen: "work", place: "right", presentation: "workbench", offline: false, stopped: false,
      files: projectOf(size), snapshot: undefined, facts: initialFacts(),
      expanded: new Set([ONGOING, V11, `${V11}/stories`, STORY_002, FUNDAMENTAL]), selected: STORY_002, view: "knowledge", part: "documents",
      docs: {}, groups: NOTHING_OPEN, group: 0, replaceable: undefined,
      terms: [], shown: [], chosen: undefined, closing: undefined, tails: {},
      commands: { type: "commands", status: "available", agents, lastAgent: "claude-code", conversations: EARLIER }, draft: undefined,
      query: "", inside: false, changes: CHANGES, change: undefined, asking: false, dialog: undefined, launcher: { made: false, name: PROJECT.name, icon: 0 }, said: undefined, ...from,
    };
  }

  /** Not in the constructor: React may make a bench that it never shows. */
  begin(): void {
    if (this.emulators.size > 0) return;
    this.#populate();
    this.open(this.#state.screen);
    void this.#derive();
  }

  #populate(): void {
    this.#make({ id: "t-4", name: "Terminal 4", command: "rdd-implement", target: STORY_002, activity: undefined }, IMPLEMENT);
    this.#make({ id: "t-5", name: "Terminal 5", command: "rdd-plan", target: STORY_003, activity: undefined }, PLAN_WAITING);
    this.#make({ id: "t-6", name: "tests", activity: undefined }, TESTS_DONE);
    this.#number = 6;
  }

  get = (): State => this.#state;
  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => void this.#listeners.delete(listener);
  };
  set(patch: Partial<State>): void {
    this.#state = { ...this.#state, ...patch };
    for (const listener of [...this.#listeners]) listener();
  }

  async #derive(): Promise<void> {
    const turn = ++this.#derived;
    const snapshot = await deriveSnapshot(projectFiles(this.#state.files), { bundledMethodologyVersion: "3.1.1" });
    if (turn === this.#derived) this.set({ snapshot, facts: factsOf(snapshot.records) });
  }

  // ---- the case's own switches ----------------------------------------------------------------------------------------------------------------------------------------------------

  resize(size: "normal" | "full"): void {
    this.set({ size, files: projectOf(size) });
    void this.#derive();
  }

  open(screen: Screen): void {
    if (this.#state.stopped) this.#populate();
    // one terminal is whole and keeps more than 80 columns at 1280; the others are minimized
    const first = this.#state.terms.slice(0, 1).map((term) => term.id);
    this.set({ ...WORK, screen, stopped: false, presentation: "workbench", shown: first, chosen: first[0], closing: undefined, asking: false });
    for (const path of [`${STORY_002}/01-spec.md`, `${STORY_002}/02-plan.md`, `${STORY_002}/03-tasks.md`, `${FUNDAMENTAL}/technical/claim-protocol.md`]) this.#load(path);
    if (screen === "work") {
      const path = `${STORY_002}/02-plan.md`;
      const doc = this.#state.docs[path] as Doc;
      if (doc.status === "saved") this.#doc(path, { mode: "source", status: "unsaved", text: doc.text.replace("It runs in batches of 500, each in its own transaction.", "It runs in batches of 500, each in its own transaction, and stops at the first batch that fails.") });
    }
    if (screen === "command") {
      const spec = `${STORY_004}/01-spec.md`;
      this.#load(spec);
      this.set({ selected: STORY_004, expanded: new Set([...this.#state.expanded, STORY_004]), groups: [{ tabs: [`${STORY_002}/01-spec.md`, spec], active: spec }], replaceable: spec });
      this.command({ command: "rdd-specify", target: { kind: "story", path: STORY_004 } });
      this.draft((draft) => edit(draft, `${draft.text}One call stores up to 1,000 jobs. If one payload is invalid, nothing is stored and the message names its position.`));
    }
    if (screen === "states") {
      const mine = `${STORY_003}/02-plan.md`;
      const old = `${ONGOING}/v1.0/stories/001-claim-and-acknowledge/01-spec.md`;
      this.#load(mine);
      this.#load(old);
      this.#doc(mine, { text: PLAN_003_MINE, disk: PLAN_003_DISK, status: "conflict", mode: "source" });
      this.set({ selected: STORY_003, groups: [{ tabs: [mine], active: mine }, { tabs: [old], active: old }], replaceable: undefined });
    }
    if (screen === "changes") {
      this.set({ view: "changes", part: "knowledge", change: "src/dead-letter/list.ts", groups: [{ tabs: [`${STORY_002}/01-spec.md`, DIFF], active: DIFF }], replaceable: undefined });
    }
    if (screen === "search") this.set({ view: "search", part: "knowledge", query: "requeue", inside: true });
    if (screen === "sessions") this.set({ view: "sessions", part: "knowledge" });
    if (screen === "launcher") this.set({ dialog: { kind: "launcher" } });
    if (screen === "stop") this.set({ dialog: { kind: "stop" } });
  }

  choose(choice: State["choice"]): void {
    const hour = new Date().getHours();
    this.set({ choice, theme: choice === "auto" ? (hour >= 7 && hour < 18 ? "light" : "dark") : choice });
  }

  /** The connection as the case switches it: nothing is sent while it is lost, and nothing is thrown away. */
  offline(offline: boolean): void {
    this.set({ offline, ...(offline && this.#state.draft !== undefined ? { draft: lost(this.#state.draft) } : {}) });
    if (!offline) this.#preview();
  }

  // ---- knowledge ------------------------------------------------------------------------------------------------------------------------------------------------------------------

  toggle(path: string, open?: boolean): void {
    const expanded = new Set(this.#state.expanded);
    if (open ?? !expanded.has(path)) expanded.add(path);
    else expanded.delete(path);
    this.set({ expanded });
  }

  select(path: string): void {
    this.set({ selected: path });
  }

  /** Shows an entry in the navigation: its folders are opened and it is selected. */
  reveal(path: string): void {
    const parts = path.split("/");
    const expanded = new Set(this.#state.expanded);
    for (let at = 2; at < parts.length; at++) expanded.add(parts.slice(0, at).join("/"));
    this.set({ expanded, selected: path, view: "knowledge" });
  }

  // ---- documents ------------------------------------------------------------------------------------------------------------------------------------------------------------------

  #load(path: string): void {
    if (this.#state.docs[path] !== undefined) return;
    const text = this.#state.files[path] ?? "";
    const version = versionOf(path);
    const facts = this.#state.facts;
    const released = version === "v1.0" || (facts.kind === "read" && version !== undefined && facts.versions[`${ONGOING}/${version}`]?.status === "Released");
    const linked = !path.startsWith("knowledge/");
    this.set({ docs: { ...this.#state.docs, [path]: { path, text, mode: "preview", status: released || linked ? "read-only" : "saved", ...(released ? { why: `Read-only: ${version ?? ""} is recorded Released. Studio does not change released history.` } : linked ? { why: "Read-only: a project file outside knowledge/." } : {}) } } });
  }

  #doc(path: string, patch: Partial<Doc>): void {
    const doc = this.#state.docs[path];
    if (doc !== undefined) this.set({ docs: { ...this.#state.docs, [path]: { ...doc, ...patch } } });
  }

  /** Opens a document where it already is, else in the place of the replaceable one, else beside the others. */
  openDoc(path: string, options: { readonly keep?: boolean; readonly beside?: boolean } = {}): void {
    if (path !== DIFF) {
      if (this.#state.files[path] === undefined) return;
      this.#load(path);
    }
    let { groups, group, replaceable } = this.#state;
    const home = groups.findIndex((one) => one.tabs.includes(path));
    if (home >= 0) {
      groups = groups.map((one, at) => (at === home ? { ...one, active: path } : one));
      group = home;
    } else {
      if (options.beside === true && groups.length === 1) groups = [...groups, { tabs: [], active: undefined }];
      if (options.beside === true) group = groups.length - 1;
      group = Math.min(group, groups.length - 1);
      const special = path === DIFF;
      const old = replaceable;
      const give = !special && old !== undefined && options.beside !== true ? groups.findIndex((one) => one.tabs.includes(old)) : -1;
      if (give >= 0) group = give;
      groups = groups.map((one, at) => (at !== group ? one : { tabs: give >= 0 ? one.tabs.map((tab) => (tab === old ? path : tab)) : [...one.tabs, path], active: path }));
      if (!special) replaceable = options.keep === true || options.beside === true ? (give >= 0 ? undefined : replaceable) : path;
    }
    if (options.keep === true && replaceable === path) replaceable = undefined;
    this.set({ groups, group, replaceable, part: "documents" });
  }

  keep(path: string): void {
    if (this.#state.replaceable === path) this.set({ replaceable: undefined });
  }

  /** The document goes to the other of two groups. */
  beside(path: string): void {
    const from = this.#state.groups.findIndex((one) => one.tabs.includes(path));
    let groups = this.#state.groups.length === 1 ? [...this.#state.groups, { tabs: [], active: undefined } as Group] : [...this.#state.groups];
    const to = from === 0 ? 1 : 0;
    groups = groups.map((one, at) => {
      if (at === from) {
        const tabs = one.tabs.filter((tab) => tab !== path);
        return { tabs, active: one.active === path ? tabs.at(-1) : one.active };
      }
      return at === to ? { tabs: [...one.tabs, path], active: path } : one;
    });
    groups = groups.filter((one) => one.tabs.length > 0);
    this.set({ groups, group: Math.max(0, groups.findIndex((one) => one.tabs.includes(path))), replaceable: this.#state.replaceable === path ? undefined : this.#state.replaceable });
  }

  closeDoc(path: string): void {
    const doc = this.#state.docs[path];
    if (doc?.status === "conflict") {
      this.openDoc(path);
      return this.say("This document cannot be saved while the conflict is open, so it stays open.");
    }
    if (doc?.status === "unsaved") this.#save(path, 0);
    let groups: readonly Group[] = this.#state.groups.map((one) => {
      const at = one.tabs.indexOf(path);
      if (at < 0) return one;
      const tabs = one.tabs.filter((tab) => tab !== path);
      return { tabs, active: one.active === path ? tabs[Math.min(at, tabs.length - 1)] : one.active };
    });
    groups = groups.filter((one) => one.tabs.length > 0);
    if (groups.length === 0) groups = NOTHING_OPEN;
    this.set({ groups, group: Math.min(this.#state.group, groups.length - 1), replaceable: this.#state.replaceable === path ? undefined : this.#state.replaceable });
  }

  mode(path: string, mode: Doc["mode"]): void {
    this.#doc(path, { mode });
  }

  editDoc(path: string, text: string): void {
    const doc = this.#state.docs[path];
    if (doc === undefined || doc.text === text) return;
    if (doc.status === "conflict") return this.#doc(path, { text });
    this.#doc(path, { text, status: "unsaved" });
    this.keep(path);
    this.#save(path, 1000);
  }

  #save(path: string, after: number): void {
    clearTimeout(this.#saving.get(path));
    this.#saving.set(path, setTimeout(() => {
      if (this.#state.offline) return;
      this.#doc(path, { status: "saving" });
      this.#saving.set(path, setTimeout(() => {
        const doc = this.#state.docs[path];
        if (doc === undefined || doc.status !== "saving") return;
        this.#doc(path, { status: "saved" });
        this.set({ files: { ...this.#state.files, [path]: doc.text } });
        void this.#derive();
      }, 250));
    }, after));
  }
  saveNow = (path: string): void => {
    if (this.#state.docs[path]?.status === "unsaved") this.#save(path, 0);
  };

  settle(path: string, which: "mine" | "disk"): void {
    const doc = this.#state.docs[path];
    if (doc?.disk === undefined || this.#state.offline) return;
    const text = which === "mine" ? doc.text : doc.disk;
    const { disk, ...rest } = doc;
    void disk;
    this.set({ docs: { ...this.#state.docs, [path]: { ...rest, text, status: "saved" } }, files: { ...this.#state.files, [path]: text } });
    void this.#derive();
  }

  // ---- terminals ------------------------------------------------------------------------------------------------------------------------------------------------------------------

  #make(term: Term, script?: Script): void {
    const id = term.id;
    this.set({ terms: [...this.#state.terms, term] });
    this.emulators.set(id, new Emulator({ script, shell: term.command === undefined }, {
      activity: (activity) => {
        this.set({ terms: this.#state.terms.map((one) => (one.id === id ? { ...one, activity } : one)) });
      },
      tail: (rows) => {
        const before = this.#state.tails[id];
        if (before === undefined || before.join("\n") !== rows.join("\n")) this.set({ tails: { ...this.#state.tails, [id]: rows } });
      },
      exit: () => this.closeTerm(id, true),
      leave: () => document.querySelector<HTMLElement>(`[data-term="${id}"] .ct-close`)?.focus(),
    }));
  }

  newTerm(): void {
    const id = `t-${String(++this.#number)}`;
    this.#make({ id, name: `Terminal ${String(this.#number)}`, activity: undefined });
    this.show(id);
  }

  /** In view: in the place of the chosen one, or beside it. */
  show(id: string, beside = false): void {
    const { shown, chosen } = this.#state;
    const next = shown.includes(id) ? shown : beside || shown.length === 0 ? [...shown, id].slice(-3) : shown.map((one) => (one === (chosen ?? shown[0]) ? id : one));
    this.focusTerm = id;
    this.set({ shown: next.includes(id) ? next : [...next.slice(1), id], chosen: id, part: "terminals", terms: this.#seen(id) });
  }

  /** A finished terminal that the user looks at is no longer marked. */
  #seen(id: string): readonly Term[] {
    return this.#state.terms.map((one) => (one.id === id && (one.activity === "done" || one.activity === "done-error") ? { ...one, activity: undefined } : one));
  }

  touch(id: string): void {
    this.set({ chosen: id, terms: this.#seen(id) });
  }

  minimize(id: string): void {
    const shown = this.#state.shown.filter((one) => one !== id);
    this.set({ shown, chosen: this.#state.chosen === id ? shown.at(-1) : this.#state.chosen });
  }

  renameTerm(id: string, name: string): void {
    this.set({ terms: this.#state.terms.map((one) => (one.id === id ? { ...one, name } : one)) });
  }

  closeTerm(id: string, sure = false): void {
    const term = this.#state.terms.find((one) => one.id === id);
    if (term === undefined) return;
    if (!sure && (term.command !== undefined || term.activity === "working")) return this.set({ closing: id, shown: this.#state.shown.includes(id) ? this.#state.shown : [...this.#state.shown, id].slice(-3), chosen: id });
    this.emulators.get(id)?.dispose();
    this.emulators.delete(id);
    const shown = this.#state.shown.filter((one) => one !== id);
    const terms = this.#state.terms.filter((one) => one.id !== id);
    this.set({ terms, shown, closing: undefined, chosen: this.#state.chosen === id ? shown.at(-1) : this.#state.chosen });
    this.#conversations((all) => all.map((item) => (item.id === id ? { ...item, state: "ended-forcibly", exit: { signal: "SIGHUP" } } : item)));
  }

  // ---- commands -------------------------------------------------------------------------------------------------------------------------------------------------------------------

  #conversations(change: (all: readonly Conversation[]) => readonly Conversation[]): void {
    const { commands } = this.#state;
    if (commands.status === "available") this.set({ commands: { ...commands, conversations: change(commands.conversations) } });
  }

  renameSession(id: string, name: string): void {
    this.#conversations((all) => all.map((item) => (item.id === id ? { ...item, name } : item)));
  }

  /** One composer at a time: another request leaves the one that is out as it is. */
  command(request: ComposerRequest): void {
    if (this.#state.draft !== undefined) return this.say("Another command is still open. Send or cancel it first.");
    const { path, kind } = request.target;
    const parts = kind === "superstory" && path !== null && request.command === "rdd-specify" ? startableParts(this.#state.facts, path) : undefined;
    this.set({ draft: openDraft(request, this.#state.commands, parts === undefined || "no" in parts ? undefined : parts), part: "documents" });
    this.#preview();
  }

  draft(change: (draft: Draft) => Draft): void {
    const { draft } = this.#state;
    if (draft === undefined) return;
    this.set({ draft: change(draft) });
    this.#preview();
  }

  /** The exact command, by the agent's own rule, as Studio's server answers it. */
  #preview(): void {
    const { draft } = this.#state;
    if (draft === undefined || draft.agent === null || draft.phase !== "editing" || draft.preview?.revision === draft.revision) return;
    const descriptor = AGENT_DESCRIPTORS.find((one) => one.id === draft.agent);
    if (descriptor === undefined) return;
    const composed = composeCommand(descriptor.invocation, draft.command, sentText(draft), { root: "/home/dev/millrace", skillPath: `.agents/skills/${draft.command}/SKILL.md` });
    this.set({ draft: previewed(draft, { type: "preview-result", request: "r", revision: draft.revision, ...composed }) });
  }

  cancel(): void {
    this.set({ draft: undefined });
  }

  send(): void {
    const { draft, commands, offline } = this.#state;
    if (draft === undefined || blocker(draft, commands, !offline) !== undefined) return;
    const prompt = draft.preview?.outcome === "composed" ? draft.preview.prompt : "";
    this.set({ draft: sending(draft, "r") });
    setTimeout(() => {
      const now = this.#state.draft;
      if (now?.phase !== "sending") return;
      const where = destinationOf(now, commands);
      if (where.kind === "running") {
        const done = answered(now, { type: "dispatch-result", request: "r", outcome: "delivered", session: where.conversation, label: "", agent: now.agent ?? "", command: now.command }, commands);
        this.set({ draft: done.phase === "started" ? undefined : done });
        this.emulators.get(where.conversation)?.typed(prompt);
        return this.show(where.conversation);
      }
      const id = `t-${String(++this.#number)}`;
      const label = `Terminal ${String(this.#number)}`;
      const target = now.target.path ?? undefined;
      this.set({ draft: undefined, commands: commands.status === "available" ? { ...commands, lastAgent: now.agent } : commands });
      this.#conversations((all) => [...all.filter((item) => where.kind !== "continue" || item.id !== where.conversation), { id, agent: now.agent ?? "", label, started: now.command, state: "running" }]);
      this.#make({ id, name: label, command: now.command, target, activity: undefined }, scriptFor(now.command, prompt));
      this.show(id);
    }, 350);
  }

  // ---- changes, launcher, stop ----------------------------------------------------------------------------------------------------------------------------------------------------

  pick(path: string): void {
    this.set({ change: path });
    this.openDoc(DIFF);
  }

  discard(): void {
    const changes = this.#state.changes.filter((change) => change.discard === "keep");
    const gone = this.#state.changes.length - changes.length;
    this.set({ changes, asking: false, change: changes[0]?.path });
    this.say(`${String(gone)} files were discarded.`);
  }

  stop(): void {
    this.set({ stopped: true, offline: true, dialog: undefined, draft: undefined });
    for (const term of this.#state.terms) this.emulators.get(term.id)?.dispose();
    this.emulators.clear();
    this.set({ terms: [], shown: [], chosen: undefined, tails: {} });
  }

  #quiet: ReturnType<typeof setTimeout> | undefined;
  say(said: string): void {
    clearTimeout(this.#quiet);
    this.set({ said });
    this.#quiet = setTimeout(() => this.set({ said: undefined }), 6000);
  }

  dispose(): void {
    clearTimeout(this.#quiet);
    for (const timer of this.#saving.values()) clearTimeout(timer);
    for (const emulator of this.emulators.values()) emulator.dispose();
    this.emulators.clear();
    document.getElementById("sm-parking")?.remove();
  }
}

/** Where a command applies, in Studio's words. */
export const appliesTo = (term: Term): string => (term.command === undefined ? "shell" : term.target === undefined ? "New version" : (targetWords(term.command, term.target, /stories\/\d{3}-[^/]+$/.test(term.target) && /superstory/.test(term.command) ? "superstory" : undefined) ?? "Project"));
