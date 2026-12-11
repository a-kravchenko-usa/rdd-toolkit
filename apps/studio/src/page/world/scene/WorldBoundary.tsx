import { Component, type ReactNode } from "react";

// The world is PRESENTATION: no Studio capability depends on it drawing (Story v2/007, FR-019). The world is mounted inside this boundary and every capability region is its
// SIBLING, outside it. If anything in the scene throws while drawing, the world falls away (nothing is drawn) and the windows, the cloud and the controls stay.

interface State { failed: boolean }

export class WorldBoundary extends Component<{ children?: ReactNode }, State> {
  override state: State = { failed: false };

  /** Any error while drawing the world turns into the failed state. */
  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}
