import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** called when the 3D subtree throws — App schedules a remount */
  onError?: () => void;
}
interface State {
  failed: boolean;
}

/**
 * Guards the fixed 3D backdrop: if the R3F subtree throws (context loss,
 * shader failure), the page keeps working on the static void background
 * instead of going blank.
 */
export class CanvasErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    // console + live diagnostics — the site remains fully usable without the 3D layer
    console.error("[PROTOBEAR] 3D backdrop failed:", error);
    const w = window as unknown as { __pbGLFailures?: number; __pbGLLastError?: string };
    w.__pbGLFailures = (w.__pbGLFailures ?? 0) + 1;
    w.__pbGLLastError = error instanceof Error ? error.message : String(error);
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) {
      return <div className="fixed inset-0 -z-0 bg-void" aria-hidden="true" />;
    }
    return this.props.children;
  }
}
