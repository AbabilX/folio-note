import { useEffect, useState } from "react";
import { useToastStore } from "../../../stores/toast-store";
import { Group } from "../../settings/rows/group";
import { useAccountStore } from "../account-store";
import { chatGptIsHere, leaveAccount } from "../model/leave";
import { AccountRow } from "./account-row";

const NOTE = "Signing in sends nothing of your notes. The account shows who you are and lets you share a page or folder by link. Nothing is sent until you press Share.";

/** Settings → Profile. Shows nothing in a build that has no sign-in. */
export function AccountGroup() {
  const { status, step, problem, check, signIn, openAgain, cancel, forget } = useAccountStore();
  const [isAsking, setIsAsking] = useState(false);

  useEffect(() => {
    void check();
  }, [check]);

  if (!status?.available) return null;

  const showError = (error: unknown) => useToastStore.getState().show(String(error));

  async function leave(alsoChatGpt: boolean) {
    setIsAsking(false);
    useToastStore.getState().show(await leaveAccount(alsoChatGpt));
  }

  async function askOrLeave() {
    if (await chatGptIsHere()) setIsAsking(true);
    else await leave(false);
  }

  return (
    <Group title="AbabilX account" note={NOTE}>
      <AccountRow
        status={status}
        step={step}
        problem={problem}
        isAsking={isAsking}
        onSignIn={() => {
          setIsAsking(false);
          void signIn();
        }}
        onOpenAgain={() => void openAgain().catch(showError)}
        onCancel={() => void cancel().catch(showError)}
        onSignOut={() => void askOrLeave().catch(showError)}
        onLeave={(alsoChatGpt) => void leave(alsoChatGpt).catch(showError)}
        onStay={() => setIsAsking(false)}
        onForget={() => void forget().catch(showError)}
      />
    </Group>
  );
}
