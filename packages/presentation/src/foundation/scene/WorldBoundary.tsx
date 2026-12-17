import { Component, type ReactNode } from "react";

// The world is PRESENTATION: no Studio capability depends on it drawing (Story v2/007, FR-019). The world is mounted inside this boundary and every capability region is its
// SIBLING, outside it. If anything in the scene throws while drawing, the world falls away and the windows, the cloud and the controls stay. By default nothing is drawn in the
// failed state; Story v2/008 (F-5) lets the consumer give a `fallback` to draw there (the open country) and a `resetKey`: when it changes, a failed boundary tries to draw its
// children again. Left out, both behave exactly as before.

interface Props { children?: ReactNode; fallback?: ReactNode; resetKey?: unknown; /** Told once when the drawing inside failed. */ onError?: (() => void) | undefined }
interface State { failed: boolean; key?: unknown }

export class WorldBoundary extends Component<Props, State> {
  override state: State = { failed: false, key: this.props.resetKey };

  /** Any error while drawing the world turns into the failed state. */
  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(): void {
    this.props.onError?.();
  }

  /** A new reset key clears a failed state (the next state of the consumer may draw); the same key leaves it as it is. */
  static getDerivedStateFromProps(props: Props, state: State): State | null {
    return Object.is(props.resetKey, state.key) ? null : { failed: false, key: props.resetKey };
  }

  override render(): ReactNode {
    return this.state.failed ? (this.props.fallback ?? null) : this.props.children;
  }
}
