import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UsageLimitCard } from "../usage-limit-card";
import { ChatGptView, type ChatGptViewProps } from "../chatgpt-view";
import type { ChatGptStatus } from "./chatgpt-api";
import { planLine, signInProblem } from "./chatgpt-text";

const nothing = () => undefined;
const status = (change: Partial<ChatGptStatus> = {}): ChatGptStatus => ({ state: "signed_out", email: "", model: "", show_welcome: false, ...change });

function shown(change: Partial<ChatGptViewProps> = {}) {
  return renderToStaticMarkup(
    createElement(ChatGptView, { status: status(), step: "idle", problem: null, onSignIn: nothing, onOpenAgain: nothing, onCancel: nothing, onSignOut: nothing, onManageUsage: nothing, ...change }),
  );
}

const buttons = (html: string) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((match) => match[1].replace(/<[^>]*>/g, ""));

describe("ChatGptView", () => {
  test("signed out: one button, and it says where the notes go", () => {
    const html = shown();
    expect(buttons(html)).toEqual(["Continue with ChatGPT"]);
    expect(html).toContain("sent to OpenAI");
  });

  test("signed out after an earlier account: the same one or another", () => {
    const html = shown({ status: status({ email: "nila@example.com" }) });
    expect(html).toContain("nila@example.com");
    expect(buttons(html)).toEqual(["Continue with ChatGPT", "Use a different account"]);
  });

  test("waiting: liquid, open again and cancel", () => {
    const html = shown({ step: "waiting" });
    expect(html).toContain("Finish in your browser");
    expect(html).toContain('role="progressbar"');
    expect(buttons(html)).toEqual(["Open again", "Cancel"]);
  });

  test("signed in: the email, usage and sign out", () => {
    const html = shown({ status: status({ state: "signed_in", email: "nila@example.com" }) });
    expect(html).toContain("nila@example.com");
    expect(buttons(html)).toEqual(["Manage usage", "Sign out"]);
  });

  test("ended elsewhere: says so and offers to sign in again", () => {
    const html = shown({ status: status({ state: "ended", email: "nila@example.com" }) });
    expect(html).toContain("has ended");
    expect(buttons(html)[0]).toBe("Continue with ChatGPT");
  });

  test("not signed in yet is calm, only a real problem is red", () => {
    for (const state of ["signed_out", "ended"] as const) {
      const html = shown({ status: status({ state }) });
      expect(html).toContain("ap-setup-badge-muted");
      expect(html).toContain("Sign in");
      expect(html).not.toContain("ap-setup-problem");
      expect(html).not.toContain("ap-setup-badge-warn");
    }
    const failed = shown({ problem: "Could not reach OpenAI." });
    expect(failed).toContain("ap-setup-problem");
    expect(buttons(failed)).toEqual(["Continue with ChatGPT"]);
    expect(shown({ status: status({ state: "signed_in" }) })).toContain("ap-setup-badge-ready");
  });

  test("a problem is read out, and an email is text, never markup", () => {
    expect(shown({ problem: "That took too long. Try again." })).toContain('role="alert"');
    expect(shown({ status: status({ state: "signed_in", email: "<img src=x>" }) })).not.toContain("<img");
  });
});

test("a usage limit offers to manage usage first", () => {
  const html = renderToStaticMarkup(createElement(UsageLimitCard, { message: "You reached a usage limit." }));
  expect(html).toContain("ChatGPT");
  expect(html).toContain("Usage limit reached");
  expect(buttons(html)).toEqual(["Manage usage"]);
});

test("the line under the composer is for ChatGPT only and tells when nobody is signed in", () => {
  expect(planLine("claude", status({ state: "signed_in" }))).toBeNull();
  expect(planLine("chatgpt", null)).toBeNull();
  expect(planLine("chatgpt", status({ state: "signed_in" }))).toEqual({ text: "Using ChatGPT plan", action: "Manage usage", signedIn: true });
  expect(planLine("chatgpt", status({ state: "ended" }))).toEqual({ text: "Not signed in to ChatGPT", action: "Sign in", signedIn: false });
});

test("every sign-in problem has words, a cancelled one has none", () => {
  expect(signInProblem("cancelled")).toBeNull();
  for (const problem of ["declined", "too_late", "no_browser", "refused", "wrong_account", "not_trusted", "unreachable", "not_saved", "new one"]) {
    expect(signInProblem(problem)).toBeTruthy();
  }
  expect(signInProblem("declined")).toContain("plan");
  expect(signInProblem("wrong_account")).toContain("different account");
});
