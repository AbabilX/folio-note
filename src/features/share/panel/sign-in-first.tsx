import { AccountRow } from "../../account/account-group/account-row";
import { useAccountStore } from "../../account/account-store";
import "../../settings/settings-rows.css";

const nothing = () => undefined;

/** The sign-in of Settings → Profile, right where it is needed. */
export function SignInFirst() {
  const { status, step, problem, signIn, openAgain, cancel, forget } = useAccountStore();
  if (!status) return null;

  return (
    <>
      <p className="share-text">A link needs an AbabilX account, so that only you can change it or turn it off. People who read it need no account.</p>
      <div className="st-group-card">
        <AccountRow
          status={status}
          step={step}
          problem={problem}
          isAsking={false}
          onSignIn={() => void signIn()}
          onOpenAgain={() => void openAgain()}
          onCancel={() => void cancel()}
          onForget={() => void forget()}
          onSignOut={nothing}
          onLeave={nothing}
          onStay={nothing}
        />
      </div>
      <p className="share-text share-text-quiet">Signing in sends nothing of your notes.</p>
    </>
  );
}
