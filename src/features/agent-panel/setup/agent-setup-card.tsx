import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Download04Icon, Loading03Icon, Login03Icon, RefreshIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { useAgentStore } from "../../../stores/agent-store";
import type { AgentStatus, SessionInfo, SetupIssue } from "../model/agent-types";
import { installSingleAgent, quickSignIn } from "../model/session-actions";
import { restartSession, switchAgent } from "../model/session-lifecycle";
import { authMethodView, orderAuthMethods, secretFieldMeta, setupFor } from "../model/setup";
import { ApiKeyForm } from "./api-key-form";
import { ManualCommand } from "./manual-command";
import "./setup.css";

interface AgentSetupCardProps {
  agent: AgentStatus;
  session: SessionInfo | null;
  active: boolean;
  issue?: SetupIssue | null;
  onSelect?: () => void;
}

function statusBadge(status: ReturnType<typeof setupFor>["status"], installing: boolean) {
  if (installing) return { label: "Setting up…", tone: "busy" };
  if (status === "ready") return { label: "Ready", tone: "ready" };
  if (status === "not_installed") return { label: "Not installed", tone: "muted" };
  if (status === "needs_sign_in") return { label: "Sign in", tone: "warn" };
  return { label: "Needs setup", tone: "warn" };
}

export function AgentSetupCard({ agent, session, active, issue, onSelect }: AgentSetupCardProps) {
  const setup = setupFor(agent, session);
  const install = useAgentStore((state) => state.installState[agent.id]);
  const loadAgents = useAgentStore((state) => state.loadAgents);
  const installing = install?.phase === "installing";
  const installError = install?.phase === "error" ? install.error : null;
  const badge = statusBadge(setup.status, installing);
  const [authBusy, setAuthBusy] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [openSignals, setOpenSignals] = useState<Record<string, number>>({});
  const primaryInstall = agent.install.find((item) => item.recommended) ?? agent.install[0];

  function openSecret(name: string) {
    setOpenSignals((prev) => ({ ...prev, [name]: (prev[name] ?? 0) + 1 }));
  }

  async function onAuthenticate(methodId: string, needsSecret?: string) {
    if (needsSecret) {
      setAuthError(null);
      openSecret(needsSecret);
      return;
    }
    setAuthError(null);
    setAuthBusy(methodId);
    const result = await quickSignIn(agent.id, methodId);
    setAuthBusy(null);
    if (result.ok) {
      onSelect?.();
    } else if (result.error) {
      setAuthError(result.error);
    }
  }

  const orderedMethods = setup.status === "needs_sign_in" ? orderAuthMethods(agent.id, setup.methods) : [];

  return (
    <div className={`ap-setup-card${active ? " ap-setup-card-active" : ""}`}>
      <div className="ap-setup-head">
        <div className="ap-setup-title-wrap">
          <span className="ap-setup-name">{agent.name}</span>
          {agent.version && <span className="ap-setup-version">{agent.version}</span>}
        </div>
        <span className={`ap-setup-badge ap-setup-badge-${badge.tone}`}>
          {installing && <HugeiconsIcon icon={Loading03Icon} size={11} strokeWidth={2.2} className="ap-step-spin" />}
          {!installing && setup.status === "ready" && <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} />}
          {badge.label}
        </span>
      </div>

      {setup.status === "not_installed" && (
        <div className="ap-setup-block">
          {installing ? (
            <div className="ap-setup-inline-progress" role="status" aria-live="polite">
              <p className="ap-setup-hint">Setting up {agent.name} in the background…</p>
              <progress className="ap-setup-bar" aria-label={`Setting up ${agent.name}`} />
            </div>
          ) : (
            <>
              <p className="ap-setup-hint">
                {agent.id === "gemini"
                  ? "Install Antigravity CLI in the background, then sign in with Google."
                  : "Install Claude Code in the background, then sign in with your Claude account."}
              </p>
              {installError && (
                <div className="ap-setup-problem" role="alert">
                  <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
                  <span>{installError}</span>
                </div>
              )}
              <div className="ap-setup-actions">
                <button
                  type="button"
                  className="ap-setup-btn ap-setup-btn-primary"
                  onClick={() => void installSingleAgent(agent.id)}
                >
                  <HugeiconsIcon icon={installError ? RefreshIcon : Download04Icon} size={13} strokeWidth={2} />
                  {installError ? "Retry setup" : `Set up ${agent.name}`}
                </button>
                {installError && (
                  <button type="button" className="ap-setup-btn" onClick={() => void loadAgents()}>
                    Check again
                  </button>
                )}
              </div>
              {primaryInstall && (
                <ManualCommand
                  summary={`Install manually (${primaryInstall.label})`}
                  command={primaryInstall.command}
                  defaultOpen={Boolean(installError)}
                />
              )}
            </>
          )}
        </div>
      )}

      {setup.status === "problem" && (
        <div className="ap-setup-problem" role="alert">
          <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
          <span>{setup.message}</span>
        </div>
      )}

      {setup.status === "needs_sign_in" && (
        <div className="ap-setup-block">
          <p className="ap-setup-hint">
            {issue?.message ||
              (agent.id === "gemini"
                ? "Sign in with your Google account to start chatting with Antigravity."
                : "Sign in with your Claude account to start chatting with Claude Code.")}
          </p>
          {authError && (
            <div className="ap-setup-problem" role="alert">
              <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
              <span>{authError}</span>
            </div>
          )}
          {orderedMethods.length > 0 && (
            <div className="ap-setup-actions">
              {orderedMethods.map((method) => {
                const view = authMethodView(agent.id, method, agent.secrets);
                const isBusy = authBusy === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    className={`ap-setup-btn${view.primary ? " ap-setup-btn-primary" : ""}`}
                    disabled={authBusy !== null}
                    onClick={() => void onAuthenticate(method.id, view.needsSecret)}
                  >
                    <HugeiconsIcon
                      icon={isBusy ? Loading03Icon : Login03Icon}
                      size={13}
                      strokeWidth={2}
                      className={isBusy ? "ap-step-spin" : undefined}
                    />
                    {isBusy ? "Opening browser…" : view.label}
                  </button>
                );
              })}
            </div>
          )}
          {setup.loginCommand && (authError || orderedMethods.length === 0) && (
            <ManualCommand summary="Or sign in manually" command={setup.loginCommand} defaultOpen={orderedMethods.length === 0}>
              {active && (
                <div className="ap-setup-actions">
                  <button type="button" className="ap-setup-btn" onClick={() => void restartSession()}>
                    Retry after sign-in
                  </button>
                </div>
              )}
            </ManualCommand>
          )}
        </div>
      )}

      {agent.found && agent.secrets.length > 0 && (
        <div className="ap-setup-secrets">
          {agent.secrets.map((secret) => (
            <ApiKeyForm
              key={secret.name}
              agentId={agent.id}
              secretName={secret.name}
              isSet={secret.set}
              startOpen={setup.status === "needs_sign_in" && !secret.set && secretFieldMeta(secret.name).defaultOpenWhenSignIn}
              openSignal={openSignals[secret.name] ?? 0}
              onSaved={() => setAuthError(null)}
            />
          ))}
        </div>
      )}

      {!active && setup.status === "ready" && (
        <div className="ap-setup-actions">
          <button
            type="button"
            className="ap-setup-btn"
            onClick={() => {
              void switchAgent(agent.id);
              onSelect?.();
            }}
          >
            Use {agent.name}
          </button>
        </div>
      )}
    </div>
  );
}
