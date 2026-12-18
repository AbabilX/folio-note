import { describe, expect, test } from "bun:test";
import { agentStatus, sessionInfo } from "./fixtures";
import { agentName, authMethodView, orderAuthMethods, pickAgent, secretFieldMeta, setupFor } from "./setup";

describe("setupFor", () => {
  test("a missing program shows how to install it", () => {
    const status = agentStatus({ found: false, ready: false, problem: "Claude Code is not installed." });
    expect(setupFor(status, null)).toMatchObject({ status: "not_installed", install: status.install });
  });

  test("an installed agent that cannot start shows its problem", () => {
    expect(setupFor(agentStatus({ ready: false, problem: "Bun is missing" }), null)).toEqual({ status: "problem", message: "Bun is missing" });
  });

  test("a session that needs sign-in lists the agent's methods", () => {
    const methods = [{ id: "google", name: "Sign in with Google" }];
    const status = agentStatus({ id: "gemini", secrets: [{ name: "GEMINI_API_KEY", set: false }] });
    const setup = setupFor(status, sessionInfo({ agent: "gemini", needs_sign_in: true, auth_methods: methods }));
    expect(setup).toMatchObject({ status: "needs_sign_in", methods, secrets: status.secrets, loginCommand: "claude" });
  });

  test("sign-in of another agent's session does not count", () => {
    expect(setupFor(agentStatus({}), sessionInfo({ agent: "gemini", needs_sign_in: true }))).toEqual({ status: "ready" });
  });
});

describe("pickAgent", () => {
  const agents = [agentStatus({ ready: false }), agentStatus({ id: "gemini", name: "Gemini CLI" })];

  test("keeps the saved agent when it is ready", () => {
    expect(pickAgent([agentStatus({}), agents[1]], "gemini")).toBe("gemini");
  });

  test("falls back to the first ready agent", () => {
    expect(pickAgent(agents, "claude")).toBe("gemini");
  });

  test("keeps the saved agent when none is ready", () => {
    expect(pickAgent([agentStatus({ ready: false })], "claude")).toBe("claude");
    expect(pickAgent([], "")).toBe("claude");
  });
});

describe("agentName", () => {
  test("finds the agent display name or falls back cleanly", () => {
    const list = [agentStatus({}), agentStatus({ id: "gemini", name: "Gemini CLI" })];
    expect(agentName(list, "gemini")).toBe("Gemini CLI");
    expect(agentName(list, "claude")).toBe("Claude Code");
    expect(agentName([], "claude")).toBe("Claude");
    expect(agentName([], "")).toBe("Agent");
  });
});

describe("Gemini sign-in helpers", () => {
  test("orders gemini-api-key first for Gemini", () => {
    const methods = [
      { id: "oauth-personal", name: "Log in with Google" },
      { id: "gemini-api-key", name: "Gemini API key" },
      { id: "vertex-ai", name: "Vertex AI" },
    ];
    expect(orderAuthMethods("gemini", methods).map((m) => m.id)).toEqual(["gemini-api-key", "oauth-personal", "vertex-ai"]);
    expect(orderAuthMethods("claude", methods).map((m) => m.id)).toEqual(["oauth-personal", "gemini-api-key", "vertex-ai"]);
  });

  test("maps Gemini auth methods and required secrets", () => {
    const unset = [{ name: "GEMINI_API_KEY", set: false }];
    const saved = [{ name: "GEMINI_API_KEY", set: true }];
    expect(authMethodView("gemini", { id: "gemini-api-key", name: "Gemini API key" }, unset)).toMatchObject({
      primary: true,
      needsSecret: "GEMINI_API_KEY",
    });
    expect(authMethodView("gemini", { id: "gemini-api-key", name: "Gemini API key" }, saved)).toMatchObject({
      primary: true,
      needsSecret: undefined,
    });
    expect(authMethodView("gemini", { id: "oauth-personal", name: "Log in with Google" }, unset)).toMatchObject({
      label: "Google Cloud / Enterprise",
      primary: false,
    });
  });

  test("describes secret vs non-secret env fields", () => {
    expect(secretFieldMeta("GEMINI_API_KEY")).toMatchObject({ sensitive: true, defaultOpenWhenSignIn: true });
    expect(secretFieldMeta("GOOGLE_CLOUD_PROJECT")).toMatchObject({ sensitive: false, defaultOpenWhenSignIn: false });
  });
});
