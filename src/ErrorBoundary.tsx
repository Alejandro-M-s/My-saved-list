import { Component, type ReactNode } from "react";
import { href } from "./lib/router";

/** Fallback view shown if a screen throws during render. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="page">
        <p className="empty">Something went wrong loading this screen.</p>
        <p className="muted small">{this.state.error.message}</p>
        <div className="btns">
          <a className="btn pri" href={href({ name: "home" })}>Back to Home</a>
          <button className="btn" onClick={() => location.reload()}>Reload</button>
        </div>
      </div>
    );
  }
}
