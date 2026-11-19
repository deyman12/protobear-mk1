import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  /** called when the 3D subtree throws — App schedules a remount */
  onError?: () => void;
  /** changing this key clears a previous failure so a remount can retry */
  resetKey?: number;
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

  // A failed boundary used to be permanent: App remounted the children into a
  // boundary that still rendered the static fallback, so "recovering…" never
  // recovered (audit 3D-002). A new resetKey clears the flag.
  componentDidUpdate(prev: Props) {
    if (this.state.failed && prev.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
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
      return (
        <div className="fixed inset-0 -z-0 bg-void" aria-hidden="true">
          {/* the world keeps its aurora so the page never looks broken */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgb(var(--pb-cyan)/0.10),transparent_65%)]" />
        </div>
      );
    }
    return this.props.children;
  }
}
