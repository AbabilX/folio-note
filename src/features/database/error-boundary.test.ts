import { describe, expect, test } from "bun:test";
import { ErrorBoundary } from "./error-boundary";

const props = { message: "This view could not be shown.", resetKey: "1", children: "view" };

describe("ErrorBoundary", () => {
  test("shows the message in place of a view that failed", () => {
    const boundary = new ErrorBoundary(props);
    expect(boundary.render()).toBe("view");
    boundary.state = { failedKey: "1", ...ErrorBoundary.getDerivedStateFromError() } as typeof boundary.state;
    expect(JSON.stringify(boundary.render())).toContain("This view could not be shown.");
  });

  test("another view or a changed one gets a new chance", () => {
    const failed = { failedKey: "1", hasFailed: true };
    expect(ErrorBoundary.getDerivedStateFromProps(props, failed)).toBeNull();
    expect(ErrorBoundary.getDerivedStateFromProps({ ...props, resetKey: "2" }, failed)).toEqual({ failedKey: "2", hasFailed: false });
  });
});
