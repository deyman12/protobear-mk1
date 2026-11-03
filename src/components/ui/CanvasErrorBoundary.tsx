import { Component, type ReactNode } from "react";

interface Props {
  children: ReactNode;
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
    // console only — the site remains fully usable without the 3D layer
    console.error("[PROTOBEAR] 3D backdrop failed:", error);
  }

  render() {
    if (this.state.failed) {
      return <div className="fixed inset-0 -z-0 bg-void" aria-hidden="true" />;
    }
    return this.props.children;
  }
}
