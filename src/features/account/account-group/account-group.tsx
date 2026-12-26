import { useEffect } from "react";
import { useToastStore } from "../../../stores/toast-store";
import { Group } from "../../settings/rows/group";
import { useAccountStore } from "../account-store";
import { AccountRow } from "./account-row";

const NOTE = "Signing in never sends your notes anywhere. The account only shows who you are.";
const LEFT_IN_LIST = "Signed out here. AbabilX could not be reached, so remove Folio Note from your device list in Talk.";

/** Settings → Profile. Shows nothing in a build that has no sign-in. */
export function AccountGroup() {
  const { status, step, problem, check, signIn, openAgain, cancel, signOut, forget } = useAccountStore();

  useEffect(() => {
    void check();
  }, [check]);

  if (!status?.available) return null;

  const showError = (error: unknown) => useToastStore.getState().show(String(error));

  async function leave() {
    const { reached_server } = await signOut();
    useToastStore.getState().show(reached_server ? "Signed out" : LEFT_IN_LIST);
  }

  return (
    <Group title="AbabilX account" note={NOTE}>
      <AccountRow
        status={status}
        step={step}
        problem={problem}
        onSignIn={() => void signIn()}
        onOpenAgain={() => void openAgain().catch(showError)}
        onCancel={() => void cancel().catch(showError)}
        onSignOut={() => void leave().catch(showError)}
        onForget={() => void forget().catch(showError)}
      />
    </Group>
  );
}
