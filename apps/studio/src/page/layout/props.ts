import type { ReactNode } from "react";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import type { DocumentView } from "@rdd-toolkit/presentation/windows";
import type { CommandsController, CommandsModel } from "../commands/controller.js";
import type { LauncherPart } from "../launcher/LauncherWindows.js";
import type { ObservationView } from "../observation";
import type { SearchPart } from "../search/KiteSearch.js";
import type { Kept } from "./kept.js";
import type { StopPart } from "../stop/StopControl.js";
import type { BodyHooks } from "../terminal/TerminalCloud.js";
import type { TerminalsModel } from "../terminal/terminals.js";
import type { Theme } from "../theme/root.js";
import type { Light } from "../theme/useLight.js";
import type { WorkingTreeController, WorkingTreeModel } from "../workingTree/controller.js";
import type { ReviewActions } from "../workingTree/ReviewWindow.js";
import type { Mode } from "../../shared/mode.js";
import type { Choice } from "../../shared/theme.js";

// What the page gives its layout: every part of Studio as `App.tsx` holds it. Moved out of `WorldLayout.tsx` when the second layout came (Story v3.2/002).

/** What the page gives the world to draw the city from (Story v2/008). */
export interface CityPart {
  /** The observed view of the project: its words about the observation and the connection. */
  readonly view: ObservationView;
  /** The snapshot the world draws (Story v3/005, FR-011): the observed `knowledge` area and the recorded facts; `undefined` before the observation has given the page that area. */
  readonly snapshot: Snapshot | undefined;
  /** Open a Markdown document by its project-relative path (the call a billboard or a document object makes). */
  readonly onOpen: (path: string) => void;
  /** Open it and keep it, so that the next one opens beside it (Story v3.2/002). */
  readonly onKeep?: ((path: string) => void) | undefined;
}

export interface TerminalPart {
  readonly model: TerminalsModel;
  /** The body of one terminal's cloud (the emulator and what is said below it), given by the page; `visible` gives the emulator the focus, `onFocusEscape` hands focus to the cloud's close puff. */
  /** `frozen`: the model this terminal was last seen in, while its cloud dissolves after it was closed (it is no longer in the live model). */
  readonly bodyOf: (id: string, options: { visible: boolean; /** The cloud is wrapped: it takes no drop. */ wrapped: boolean; /** Nothing of the screen is shown: the emulator is held at the size it has (Story v3.2/002). */ resting?: boolean | undefined; onFocusEscape: () => void; onTail?: BodyHooks["onTail"]; frozen?: TerminalsModel }) => ReactNode;
  /** The user named a terminal: whether the name was taken (an empty or too long one is not). */
  readonly onRename?: ((id: string, name: string) => boolean) | undefined;
  /** Spawn a new terminal (the placeholder's activation). */
  readonly onNew: () => void;
  /** Close a terminal, with the existing confirmation when a program may still be running in it. */
  readonly onClose: (id: string) => void;
  /** The user took hold of a terminal's cloud: it becomes the one that has the focus. */
  readonly onSelect: (id: string) => void;
  /** The user saw that a terminal finished. */
  readonly onSeen?: ((id: string, finished: number) => void) | undefined;
}

/** The command dispatch as the page holds it (Story v2/010). */
export interface CommandsPart {
  readonly model: CommandsModel;
  readonly controller: CommandsController;
}

/** What `App.tsx` gives to the one of the two layouts that it draws (Story v3.2/002, plan 3.1; FR-002). Neither layout makes a controller. */
export interface LayoutProps {
  /** The user's clock, renewed every minute: the season follows it, and in Auto so do the sun, the moon and whether the page is light or dark. */
  readonly now: Date;
  /** The theme pill and its light (Story v3.1/007); left out, there is no pill and the light is the clock's. */
  readonly theme?: ThemePart | undefined;
  readonly identity: ReactNode;
  readonly connection: ReactNode;
  /** The observed view of the project: its status stands in words beside the connection, and the activity it reports, when it reports any, is shown (FR-024). */
  readonly observed?: ObservationView | undefined;
  /** The document windows there are (Story v2/011, FR-033): the pinned one, when it holds something, and those unpinned from it. */
  readonly documents: readonly PageDocument[];
  /** The document window that last came forward. */
  readonly documentFront?: { readonly key: number; readonly serial: number } | undefined;
  /** A window's close control: saves first, and stays open (saying why) when it cannot. */
  readonly onCloseDocument: (key: number) => void;
  /** The pinned window's document is to be kept in a window of its own. */
  readonly onUnpinDocument: (key: number) => void;
  readonly terminal: TerminalPart | undefined;
  /** The Project README scroll (Story v3/008): present only while the project's root README.md opens; activating it opens that file in the document window. */
  readonly readme?: { readonly onOpen: () => void } | undefined;
  /** The data the city is drawn from; left out, the world is the open country. */
  readonly city?: CityPart | undefined;
  /** The command dispatch; left out, nothing in the world opens a composer. */
  readonly commands?: CommandsPart | undefined;
  /** Working Tree Review (Story v2/011); left out, no tree stands and no window opens. */
  readonly workingTree?: WorkingTreePart | undefined;
  /** Knowledge Search (Story v2/011); left out, no kite flies. */
  readonly search?: SearchPart | undefined;
  /** Stop Studio (Story v2.2/005): the key in the connection chip and its confirmation. */
  readonly stop?: StopPart | undefined;
  /** The project's launcher (Story v2.2/005): the object at the top right and its window. */
  readonly launcher?: (LauncherPart & { readonly project: string }) | undefined;
  /** The page's presentation and the change to the other (Story v3.2/002); left out, there is no control for it. */
  readonly mode?: ModePart | undefined;
  /** What each presentation keeps while the other is shown (Story v3.2/002); left out, it begins anew each time. */
  readonly kept?: Kept | undefined;
  /** The page's viewport; the page supplies it so a test can render at a size. */
  readonly viewport?: { readonly width: number; readonly height: number } | undefined;
}

/** The choice of this page (Story v3.1/007): the light that is shown for it, the theme that goes with that light, and what the pill does. */
export interface ThemePart {
  readonly theme: Theme;
  readonly light: Light;
  readonly choice: Choice;
  readonly unremembered: number;
  readonly onChoose: (next: Choice) => void;
}

/** What the page gives the world for Working Tree Review: the state the tree shows and the window it opens. */
export interface WorkingTreePart {
  readonly model: WorkingTreeModel;
  readonly controller: ReviewActions & Pick<WorkingTreeController, "open" | "close" | "atRoot">;
}

/** An open document, with what its title says of it where several titles stand together (Story v3.2/002). */
export interface PageDocument extends DocumentView {
  /** Its text is not on the disk yet, it is in conflict, or it waits for the user in another way; none otherwise. */
  readonly state?: "unsaved" | "conflict" | "attention" | undefined;
  /** What stands there is no file: its title, instead of a path (Story v3.2/002). */
  readonly title?: string | undefined;
}

/** The switch between the two presentations (Story v3.2/002). */
export interface ModePart {
  readonly mode: Mode;
  /** Which choice could not be remembered, counted from 1; 0 when the current one is remembered. */
  readonly unremembered: number;
  /** The page changed its presentation: the control that leads back takes the focus that the change let go. */
  readonly arrived: boolean;
  /** Changes to the other presentation, at once. */
  readonly onSwitch: () => void;
}
