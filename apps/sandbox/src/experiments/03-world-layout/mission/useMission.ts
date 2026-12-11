import { useCallback, useState } from "react";
import { ongoingNodeAt, ongoingRoot } from "../ongoing/data.js";
import { defaultLayout, type MissionLayout } from "./layout.js";
import { emptyWorkspace, type WorkspaceState } from "./workspaceState.js";

// Everything Mission Control remembers, kept by the page that hosts it (not by the room itself) so that leaving for Fundamental and coming
// back finds the same directory, the same open document and terminal setting, the same proportions, and the same unsaved edits.

export function useMission() {
  const [layout, setLayout] = useState<MissionLayout>(defaultLayout);
  const [path, setPath] = useState<string[]>([]);
  const [workspace, setWorkspace] = useState<WorkspaceState>(emptyWorkspace);
  const [drafts, setDrafts] = useState<Record<string, string>>({}); // in-memory edits per mock file, for this session only
  const [controlsOpen, setControlsOpen] = useState(false);
  const here = ongoingNodeAt(path) ?? ongoingRoot;
  const patch = useCallback((change: Partial<MissionLayout>) => setLayout((current) => ({ ...current, ...change })), []);
  return { layout, patch, reset: () => setLayout(defaultLayout), path, setPath, here, workspace, setWorkspace, drafts, setDrafts, controlsOpen, setControlsOpen };
}

export type MissionState = ReturnType<typeof useMission>;
