import { describe, expect, test } from "bun:test";
import { agentStatus, sessionInfo } from "./fixtures";
import { agentName, authMethodView, installableAgents, orderAuthMethods, orderedSetupAgents, pickAgent, secretFieldMeta, setupFor } from "./setup";

describe("setupFor", () => {
  test("a missing program shows how to install it", () => {
    const status = agentStatus({ found: false, ready: false, signed_in: null, problem: "Claude Code is not installed." });
    expect(setupFor(status, null)).toMatchObject({ status: "not_installed", install: status.install });
  });

  test("an installed agent that cannot start shows its problem", () => {
    expect(setupFor(agentStatus({ ready: false, signed_in: null, problem: "Bun is missing" }), null)).toEqual({
      status: "problem",
      message: "Bun is missing",
    });
  });

  test("a session that needs sign-in lists the agent's methods", () => {
    const methods = [{ id: "google", name: "Sign in with Google" }];
    const status = agentStatus({ id: "gemini", secrets: [{ name: "GEMINI_API_KEY", set: false }] });
    const setup = setupFor(status, sessionInfo({ agent: "gemini", needs_sign_in: true, auth_methods: methods }));
    expect(setup).toMatchObject({ status: "needs_sign_in", methods, secrets: status.secrets, loginCommand: "claude" });
  });

  test("an agent reported as signed_in=false exposes quick sign-in even before a session opens", () => {
    const gemini = agentStatus({ id: "gemini", name: "Antigravity", signed_in: false, login_command: "agy login" });
    expect(setupFor(gemini, null)).toMatchObject({
      status: "needs_sign_in",
      methods: [{ id: "oauth-personal", name: "Continue with Google" }],
      loginCommand: "agy login",
    });
    const claude = agentStatus({ id: "claude", signed_in: false, login_command: "claude auth login" });
    expect(setupFor(claude, null)).toMatchObject({
      status: "needs_sign_in",
      methods: [{ id: "claude-browser", name: "Sign in with Claude" }],
    });
  });

  test("sign-in of another agent's session does not count", () => {
    expect(setupFor(agentStatus({}), sessionInfo({ agent: "gemini", needs_sign_in: true }))).toEqual({ status: "ready" });
  });
});

describe("pickAgent", () => {
  const agents = [agentStatus({ ready: false, signed_in: null }), agentStatus({ id: "gemini", name: "Antigravity", signed_in: true })];

  test("keeps the saved agent when it is ready and signed in", () => {
    expect(pickAgent([agentStatus({}), agents[1]], "gemini")).toBe("gemini");
    expect(pickAgent([agentStatus({}), agents[1]], "claude")).toBe("claude");
  });

  test("prefers Antigravity for quick Google login when freshly installed and none are signed in", () => {
    const fresh = [
      agentStatus({ id: "claude", ready: true, signed_in: false }),
      agentStatus({ id: "gemini", name: "Antigravity", ready: true, signed_in: false }),
    ];
    expect(pickAgent(fresh, "claude")).toBe("gemini");
    expect(orderedSetupAgents(fresh).map((agent) => agent.id)).toEqual(["gemini", "claude"]);
  });

  test("falls back to the first ready agent", () => {
    expect(pickAgent(agents, "claude")).toBe("gemini");
  });

  test("keeps the saved agent or defaults to Antigravity when none is ready", () => {
    expect(pickAgent([agentStatus({ ready: false, signed_in: null })], "claude")).toBe("claude");
    expect(pickAgent([], "")).toBe("gemini");
  });
});

describe("agentName", () => {
  test("finds the agent display name or falls back cleanly", () => {
    const list = [agentStatus({}), agentStatus({ id: "gemini", name: "Antigravity" })];
    expect(agentName(list, "gemini")).toBe("Antigravity");
    expect(agentName(list, "claude")).toBe("Claude Code");
    expect(agentName([], "claude")).toBe("Claude Code");
    expect(agentName([], "gemini")).toBe("Antigravity");
    expect(agentName([], "openrouter")).toBe("OpenRouter");
    expect(agentName([], "chatgpt")).toBe("ChatGPT");
    expect(agentName([], "other")).toBe("Other");
    expect(agentName([], "")).toBe("Agent");
  });
});

describe("Gemini sign-in helpers", () => {
  test("keeps only Continue with Google for Gemini when available", () => {
    const methods = [
      { id: "oauth-personal", name: "Continue with Google" },
      { id: "gemini-api-key", name: "Gemini API key" },
      { id: "agent-platform", name: "Enterprise" },
    ];
    expect(orderAuthMethods("gemini", methods).map((m) => m.id)).toEqual(["oauth-personal"]);
    expect(orderAuthMethods("claude", methods).map((m) => m.id)).toEqual(["oauth-personal", "gemini-api-key", "agent-platform"]);
  });

  test("maps Gemini Google sign-in as primary without API key prompts", () => {
    expect(authMethodView("gemini", { id: "oauth-personal", name: "Continue with Google" }, [])).toEqual({
      id: "oauth-personal",
      label: "Continue with Google",
      primary: true,
    });
  });

  test("describes secret env fields cleanly", () => {
    expect(secretFieldMeta("API_KEY")).toMatchObject({ sensitive: true, defaultOpenWhenSignIn: false });
  });
});

describe("OpenRouter in setup", () => {
  const openrouter = agentStatus({ id: "openrouter", name: "OpenRouter", transport: "openrouter", ready: false, signed_in: false, install: [], path: "" });

  test("only programs to install count as installable", () => {
    const list = [agentStatus({ found: false }), openrouter];
    expect(installableAgents(list).map((agent) => agent.id)).toEqual(["claude"]);
  });

  test("a saved key makes OpenRouter the pick when no other agent is signed in", () => {
    const list = [agentStatus({ signed_in: false }), { ...openrouter, ready: true, signed_in: true }];
    expect(pickAgent(list, "claude")).toBe("openrouter");
  });
});

test("ChatGPT is not a program to install", () => {
  const chatgpt = agentStatus({ id: "chatgpt", name: "ChatGPT", transport: "chatgpt", install: [] });
  expect(installableAgents([agentStatus({}), chatgpt]).map((agent) => agent.id)).toEqual(["claude"]);
});
