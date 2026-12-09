export const packageName = "@rdd-toolkit/studio";

export { runStudio } from "./server/run.js";
export { createSystemOpener } from "./server/opener.js";
export { FOCUS_ESCAPE_HELP, TERMINAL_NOTICE } from "./shared/terminal-notice.js";
export type { SystemOpener, SystemOpenerOptions } from "./server/opener.js";
export type {
  OpenResult,
  Opener,
  StudioEvent,
  StudioHooks,
  StudioInstanceControl,
  StudioOutput,
  StudioPausePoint,
  StudioRequest,
  StudioResult,
  StudioSignal,
} from "./server/types.js";
