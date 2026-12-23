import { Component, type ReactNode } from "react";

interface ErrorBoundaryProps {
  message: string;
  resetKey?: string;
  children: ReactNode;
}

interface ErrorBoundaryState {
  failedKey: string | undefined;
  hasFailed: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failedKey: undefined, hasFailed: false };

  static getDerivedStateFromError(): Partial<ErrorBoundaryState> {
    return { hasFailed: true };
  }

  static getDerivedStateFromProps({ resetKey }: ErrorBoundaryProps, state: ErrorBoundaryState): Partial<ErrorBoundaryState> | null {
    return resetKey === state.failedKey ? null : { failedKey: resetKey, hasFailed: false };
  }

  render() {
    if (!this.state.hasFailed) return this.props.children;
    return (
      <div className="db-note" role="alert">
        <p>{this.props.message}</p>
        <button type="button" className="db-button" onClick={() => this.setState({ hasFailed: false })}>
          Try again
        </button>
      </div>
    );
  }
}
