import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { CopyButton } from "../messages/copy-button";
import type { AgentStatus, SessionInfo, SetupIssue } from "../model/agent-types";
import { authenticateSession } from "../model/session-actions";
import { restartSession, switchAgent } from "../model/session-lifecycle";
import { authMethodView, orderAuthMethods, secretFieldMeta, setupFor } from "../model/setup";
import { ApiKeyForm } from "./api-key-form";
import "./setup.css";

interface AgentSetupCardProps {
  agent: AgentStatus;
  session: SessionInfo | null;
  active: boolean;
  issue?: SetupIssue | null;
  onSelect?: () => void;
}

function statusBadge(status: ReturnType<typeof setupFor>["status"]) {
  if (status === "ready") return { label: "Ready", tone: "ready" };
  if (status === "not_installed") return { label: "Not installed", tone: "muted" };
  if (status === "needs_sign_in") return { label: "Needs sign-in", tone: "warn" };
  return { label: "Needs setup", tone: "warn" };
}

export function AgentSetupCard({ agent, session, active, issue, onSelect }: AgentSetupCardProps) {
  const setup = setupFor(agent, session);
  const badge = statusBadge(setup.status);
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
    const result = await authenticateSession(methodId);
    setAuthBusy(null);
    if (!result.ok && result.error) {
      setAuthError(result.error);
      if (agent.id === "gemini") openSecret("GEMINI_API_KEY");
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
          {setup.status === "ready" && <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} />}
          {badge.label}
        </span>
      </div>

      {setup.status === "not_installed" && primaryInstall && (
        <div className="ap-setup-block">
          <p className="ap-setup-hint">{agent.setup}</p>
          <div className="ap-install-cmd">
            <code>{primaryInstall.command}</code>
            <CopyButton text={primaryInstall.command} />
          </div>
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
          <p className="ap-setup-hint">{issue?.message || agent.setup}</p>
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
                return (
                  <button
                    key={method.id}
                    type="button"
                    className={`ap-setup-btn${view.primary ? " ap-setup-btn-primary" : ""}`}
                    disabled={authBusy !== null}
                    onClick={() => void onAuthenticate(method.id, view.needsSecret)}
                  >
                    {authBusy === method.id ? "Signing in…" : view.label}
                  </button>
                );
              })}
            </div>
          )}
          {orderedMethods.length === 0 && setup.loginCommand && (
            <div className="ap-install-cmd">
              <code>{setup.loginCommand}</code>
              <CopyButton text={setup.loginCommand} />
            </div>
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

      {!active && agent.ready && (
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

      {active && setup.status === "needs_sign_in" && orderedMethods.length === 0 && (
        <div className="ap-setup-actions">
          <button type="button" className="ap-setup-btn" onClick={() => void restartSession()}>
            Retry after sign-in
          </button>
        </div>
      )}
    </div>
  );
}
