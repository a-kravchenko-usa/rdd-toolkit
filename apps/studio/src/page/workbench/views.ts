import type { LayoutProps } from "../layout/props.js";

// WHAT STANDS IN THE KNOWLEDGE WINDOW (Story v3.2/002, plan 4.2; FR-006, FR-041, FR-042, FR-054): the tree, or for a while search, changes or sessions in its place. Pure. Whether something is searched
// or reviewed is the page's own state, which both presentations show; here is only which of them is seen.

export type Part = "knowledge" | "search" | "changes" | "sessions";

/** In a window too small for all of them one part is seen at a time. */
export type Seen = "knowledge" | "documents" | "terminals";

/** The difference stands among the documents under this key: no document's window has one below 0. */
export const DIFFERENCE = -1;

/** What the window held when this presentation was left. */
export interface LeftView {
  readonly part: Part;
  readonly searching: boolean;
  readonly reviewing: boolean;
}
export const NO_VIEW: LeftView = { part: "knowledge", searching: false, reviewing: false };

export const isSearching = ({ search }: Pick<LayoutProps, "search">): boolean => search?.model.open === true;
export const isReviewing = ({ workingTree }: Pick<LayoutProps, "workingTree">): boolean => workingTree?.model.review !== undefined;

/** What is seen when this presentation is shown (again): what was seen before, unless it was closed meanwhile; a review or a search that was opened meanwhile is seen. */
export function firstPart(left: LeftView, now: { readonly searching: boolean; readonly reviewing: boolean }): Part {
  if (now.reviewing && !left.reviewing) return "changes";
  if (now.searching && !left.searching) return "search";
  return (left.part === "changes" && !now.reviewing) || (left.part === "search" && !now.searching) ? "knowledge" : left.part;
}
