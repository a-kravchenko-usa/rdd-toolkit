import type { RowAction } from "@rdd-toolkit/presentation/workbench";
import type { IconName } from "./icons.js";

// The sign of each command on a row and in its menu (Story v3.2/002), as in the approved case: a new thing, a defect, a release, a change, a refresh.

const SIGNS: Partial<Record<RowAction["request"]["command"], IconName>> = {
  "rdd-fix": "defect", "rdd-release-version": "release", "rdd-rename-version": "pencil", "rdd-superstory": "pencil", "rdd-sync-superstory": "refresh",
};
export const signOf = (command: RowAction["request"]["command"]): IconName => SIGNS[command] ?? "plus";
