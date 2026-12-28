import { Component, type ReactNode } from "react";

interface ProblemBoundaryProps {
  onProblem: () => void;
  children: ReactNode;
}

/** A block that fails while it is drawn becomes a "problem", never an empty page. */
export class ProblemBoundary extends Component<ProblemBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onProblem();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
