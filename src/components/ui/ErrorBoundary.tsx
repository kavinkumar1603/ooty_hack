import React from "react";

interface Props {
  children: React.ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-alert/40 bg-alert/10 p-4 text-sm">
          <p className="font-medium text-alert">
            {this.props.fallbackTitle ?? "Something went wrong in this panel"}
          </p>
          <p className="mt-1 font-mono text-xs text-[var(--text-secondary)]">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: "" })}
            className="mt-3 rounded border border-[var(--hairline-strong)] px-3 py-1 text-xs hover:bg-[var(--surface-elevated)]"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
