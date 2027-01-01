// What the fruit tree of a working tree says (Story v2/011, FR-022, NFR-2; here since Story v3/005, Slice 10): every state in words. Pure. What the review window says stays with that window.

/** A working tree's state, as far as the tree on the ground shows it. */
export type WorldTreeState =
  | { readonly kind: "clean" }
  | { readonly kind: "changes"; readonly total: number }
  | { readonly kind: "unknown"; readonly reason: "no-git" | "not-a-repository" | "refused" | "timeout" | "failed" };

const plural = (count: number, one: string): string => `${String(count)} ${one}${count === 1 ? "" : "s"}`;

/** The label under the fruit tree. `undefined`: not read yet, or the connection is lost. */
export const treeLabel = (state: WorldTreeState | undefined): string =>
  state === undefined ? "changes unknown" : state.kind === "clean" ? "clean" : state.kind === "changes" ? plural(state.total, "change") : state.reason === "not-a-repository" ? "no Git repository" : state.reason === "no-git" ? "Git not available" : "changes unknown";

const UNREAD: Record<Extract<WorldTreeState, { kind: "unknown" }>["reason"], string> = {
  "no-git": "Git is not available",
  "not-a-repository": "no Git repository here",
  refused: "working tree cannot be read (Studio will not run Git here)",
  timeout: "working tree cannot be read (Git took too long)",
  failed: "working tree cannot be read (Git could not report it)",
};

/** What is known of the working tree, in words; `at` is when the state was read. */
export function treeState(state: WorldTreeState | undefined, at: string | undefined): string {
  if (state === undefined) return "working tree not read";
  if (state.kind === "unknown") return UNREAD[state.reason];
  const what = state.kind === "clean" ? "working tree clean" : plural(state.total, "change");
  return `${what}${at === undefined ? "" : ` (read ${at})`}`;
}
/** The name of the button over the tree. */
export const treeName = (state: WorldTreeState | undefined, at: string | undefined): string => `Review changes: ${treeState(state, at)}`;
