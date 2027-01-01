import type { ArrangeAction } from "./arrange.js";
import { createContext } from "react";
import type { DocumentStyle } from "../../look/skin.js";
import type { Limits, Rect, View } from "../window.js";

// What a floating window tells its title bar so that the bar can offer the move and resize key (Story v3/005, Slice 17): the frame's name, where it stands, the way to change that and what it may not
// leave. A title bar outside a frame that offers the key finds nothing and draws nothing.

export interface ArrangeFrame {
  readonly name: string;
  readonly rect: Rect;
  readonly onRect: (rect: Rect) => void;
  readonly view: View;
  readonly limits: Limits;
  readonly look: DocumentStyle;
}

export const ArrangeContext = createContext<ArrangeFrame | undefined>(undefined);

/** What a frame can do where it stands, for one that is tiled with others (Story v3.2/002, FR-048): the pad offers the rest pale, says so and does nothing. Left out, everything is offered. */
export const ArrangeCan = createContext<((action: ArrangeAction) => boolean) | undefined>(undefined);
