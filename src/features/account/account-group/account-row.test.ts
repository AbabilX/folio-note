import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { AccountStatus } from "../model/account-api";
import { AccountRow, type AccountRowProps } from "./account-row";

const nothing = () => undefined;
const status = (state: AccountStatus["state"], more: Partial<AccountStatus> = {}): AccountStatus => ({
  available: true,
  state,
  name: "Nila Rahman",
  username: "nila",
  picture: null,
  ...more,
});

function shown(props: Partial<AccountRowProps>) {
  return renderToStaticMarkup(
    createElement(AccountRow, {
      status: status("signed_out", { name: "", username: "" }),
      step: "idle",
      problem: null,
      isAsking: false,
      onSignIn: nothing,
      onOpenAgain: nothing,
      onCancel: nothing,
      onSignOut: nothing,
      onLeave: nothing,
      onStay: nothing,
      onForget: nothing,
      ...props,
    }),
  );
}

const buttons = (html: string) => [...html.matchAll(/<button[^>]*>(.*?)<\/button>/g)].map((match) => match[1].replace(/<[^>]*>/g, ""));

test("signed out: one button, and it is optional", () => {
  const html = shown({});
  expect(html).toContain("Sign in with AbabilX");
  expect(html).toContain("Optional.");
  expect(buttons(html)).toEqual(["Sign in"]);
});

test("waiting: liquid, open again and cancel", () => {
  const html = shown({ step: "waiting" });
  expect(html).toContain("Finish in your browser");
  expect(html).toContain('role="progressbar"');
  expect(buttons(html)).toEqual(["Open again", "Cancel"]);
});

test("signed in: name, username, picture and sign out", () => {
  const html = shown({ status: status("signed_in", { picture: "data:image/png;base64,AA==" }) });
  expect(html).toContain("Nila Rahman");
  expect(html).toContain("@nila");
  expect(html).toContain('src="data:image/png;base64,AA=="');
  expect(buttons(html)).toEqual(["Sign out"]);
});

test("asking about ChatGPT: both, only AbabilX, or stay", () => {
  const html = shown({ status: status("signed_in"), isAsking: true });
  expect(html).toContain("Sign out of ChatGPT too?");
  expect(buttons(html)).toEqual(["Sign out of both", "Only AbabilX", "Cancel"]);
  expect(buttons(shown({ status: status("ended"), isAsking: true }))).toEqual(["Sign in", "Remove"]);
});

test("signed in without a name, username or picture", () => {
  const html = shown({ status: status("signed_in", { name: "", username: "" }) });
  expect(html).toContain("AbabilX account");
  expect(html).not.toContain("@");
});

test("ended elsewhere: sign in again or remove, and the notes are safe", () => {
  const html = shown({ status: status("ended") });
  expect(html).toContain("Sign in again");
  expect(html).toContain("All your notes are still here.");
  expect(buttons(html)).toEqual(["Sign in", "Remove"]);
});

test("a problem is read out and can be tried again", () => {
  const html = shown({ problem: "Could not sign in. Check your internet and try again." });
  expect(html).toContain('role="alert"');
  expect(buttons(html)).toEqual(["Try again"]);
  expect(buttons(shown({ status: status("ended"), problem: "No." }))).toEqual(["Try again", "Remove"]);
});

test("a name is text, never markup", () => {
  const html = shown({ status: status("signed_in", { name: "<img src=x onerror=alert(1)>" }) });
  expect(html).not.toContain("<img src=x");
});
