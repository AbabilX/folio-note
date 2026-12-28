import { WindowsFrame } from "../../../app/windows-frame";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLayoutStore } from "../../../stores/layout-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { ProfileAvatar } from "../avatar/profile-avatar";
import { useAvatarPicker } from "../avatar/use-avatar-picker";
import { useProfileStore } from "../profile-store";
import { firstNoteSpace, nextOnboardingStep, previousOnboardingStep, restoreOnboardingStep, shouldShowWelcome, type OnboardingStep } from "./onboarding-steps";
import { SETUP_COPY, SetupAccount, SetupAgents, SetupProfile } from "./setup-steps";
import "./onboarding.css";

const WELCOME_KEY = "folio.first-run-welcome";
const AI_EXAMPLES = [
  { label: "Study", prompt: "Summarize my lecture notes and quiz me on the key ideas." },
  { label: "Work", prompt: "Pull out the decisions and next steps from my meeting notes." },
  { label: "Code", prompt: "Read my project notes and remind me where I left off." },
] as const;

type AiExample = (typeof AI_EXAMPLES)[number];

const STEP_ART = {
  welcome: "/onboarding-characters.webp",
  profile: "/onboarding-profile.webp",
  account: "/onboarding-account.webp",
  agents: "/onboarding-agents.webp",
} satisfies Record<OnboardingStep, string>;

export function Onboarding({ onFirstNote }: { onFirstNote: (id: number) => void }) {
  const loaded = useProfileStore((state) => state.loaded);
  const profile = useProfileStore((state) => state.profile);
  const [session, setSession] = useState(() => {
    const stored = localStorage.getItem(WELCOME_KEY);
    return { step: stored, started: stored !== null, completed: stored === "done" };
  });

  useEffect(() => {
    useProfileStore.getState().load().catch((error) => useToastStore.getState().show(String(error)));
  }, []);

  function finish() {
    setSession({ ...session, completed: true });
    localStorage.setItem(WELCOME_KEY, "done");
  }

  function navigate(next: OnboardingStep) {
    localStorage.setItem(WELCOME_KEY, next);
    setSession({ step: next, started: true, completed: false });
  }

  if (!shouldShowWelcome(loaded, profile !== null && !session.started, session.completed)) return null;
  return <Welcome step={restoreOnboardingStep(session.step, profile !== null)} onStep={navigate} onDone={finish} onFirstNote={onFirstNote} />;
}

function Welcome({ step, onStep, onDone, onFirstNote }: {
  step: OnboardingStep;
  onStep: (step: OnboardingStep) => void;
  onDone: () => void;
  onFirstNote: (id: number) => void;
}) {
  const profile = useProfileStore((state) => state.profile);
  const [name, setName] = useState(profile?.name ?? "");
  const picker = useAvatarPicker(profile?.avatar_attachment ?? null);
  const isWelcome = step === "welcome";
  const copy = isWelcome
    ? { title: "A home for your notes", description: "Write and find notes offline. Saved on this device." }
    : SETUP_COPY[step];
  const onBack = () => onStep(previousOnboardingStep(step));
  const onNext = () => onStep(nextOnboardingStep(step));
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const space = firstNoteSpace(spaces, activeSpaceId);
  const dialog = useRef<HTMLDialogElement>(null);
  const creating = useRef(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.scrollTop = 0;
    const target = step === "profile" ? element.querySelector<HTMLInputElement>("#welcome-name") : heading.current;
    target?.focus({ preventScroll: true });
  }, [step]);

  async function createNote() {
    if (!space || creating.current) return;
    creating.current = true;
    setBusy(true);
    setProblem(false);
    try {
      const tree = useTreeStore.getState();
      if (tree.spaceId !== space.id) await tree.load(space.id);
      const node = await tree.create(null, "page", "Untitled");
      if (!node) {
        setProblem(true);
        return;
      }
      const layout = useLayoutStore.getState();
      if (!layout.leftOpen) layout.toggle("left");
      useSpacesStore.getState().switchTo(space.id);
      useTreeStore.getState().select(node.id);
      onFirstNote(node.id);
      onDone();
    } catch {
      setProblem(true);
    } finally {
      creating.current = false;
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="welcome-dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      onCancel={(event) => {
        event.preventDefault();
        if (creating.current || dialog.current?.querySelector('[aria-busy="true"]')) return;
        if (!isWelcome) onBack();
      }}
    >
      <div className="welcome-window-bar" data-tauri-drag-region />
      <WindowsFrame />
      <div className={isWelcome ? "welcome-layout" : "welcome-layout welcome-layout-setup"}>
        <section key={`copy-${step}`} className="welcome-copy" data-onboarding-step={step}>
          <div className="welcome-brand">
            <img src="/app-icon.png" alt="" width="28" height="28" />
            Folio Note
          </div>
          <h1 id="welcome-title" ref={heading} tabIndex={-1}>{copy.title}</h1>
          <p className="welcome-lead">{copy.description}</p>
          {isWelcome && (
            <>
              <div className="welcome-actions">
                <button type="button" className="welcome-create" onClick={onNext}>Get started</button>
              </div>
              <WelcomeAi />
            </>
          )}
          {step === "profile" && <SetupProfile name={name} onName={setName} picker={picker} onBack={onBack} onNext={onNext} />}
          {step === "account" && <SetupAccount onBack={onBack} onNext={onNext} />}
          {step === "agents" && (
            <SetupAgents
              onBack={onBack}
              onNext={() => void createNote()}
              onSkip={onDone}
              creating={busy}
              problem={problem}
              canCreate={Boolean(space)}
            />
          )}
        </section>
        <div className="welcome-scene" aria-hidden="true" key={`art-${step}`}>
          <div className="welcome-art" data-art-step={step}>
            <img src={STEP_ART[step]} alt="" />
            {isWelcome ? (
              <>
                <span className="welcome-paper" />
                <span className="welcome-glint" />
              </>
            ) : <span className="welcome-scene-accent" />}
            {step === "profile" && (
              <div className="welcome-portrait">
                {(name.trim() || picker.imageId)
                  ? <ProfileAvatar name={name} imageId={picker.imageId} size={84} />
                  : <span className="welcome-portrait-placeholder" />}
              </div>
            )}
          </div>
          {isWelcome && space && <span className="welcome-location">Your first note goes to {space.name}</span>}
        </div>
      </div>
    </dialog>
  );
}

function WelcomeAi() {
  const [example, setExample] = useState<AiExample | null>(null);

  return (
    <aside className="welcome-ai" aria-labelledby="welcome-ai-title">
      <div className="welcome-ai-header">
        <h2 id="welcome-ai-title">Use the AI you already have</h2>
      </div>
      <p>Explore what ChatGPT, Claude Code, and other agents can do with your notes.</p>
      <div className="welcome-ai-examples" role="group" aria-label="Example AI prompts">
        {AI_EXAMPLES.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-expanded={example === option}
            aria-controls="welcome-ai-prompt"
            onClick={() => setExample(example === option ? null : option)}
          >{option.label}</button>
        ))}
      </div>
      <div id="welcome-ai-prompt" className="welcome-ai-prompt" aria-live="polite" hidden={!example}>
        {example && <p><strong>Try asking</strong> “{example.prompt}”</p>}
      </div>
    </aside>
  );
}
