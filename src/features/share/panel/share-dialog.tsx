import { useEffect } from "react";
import { CenterDialog } from "../../../components/center-dialog";
import { LiquidFill } from "../../../components/liquid-fill";
import { useAccountStore } from "../../account/account-store";
import { useEscapeWithLostFocus } from "../../trash-dialog/use-escape-with-lost-focus";
import { useShareStore } from "../share-store";
import { FirstShare } from "./first-share";
import { LiveLinkView } from "./live-link-view";
import { Sending } from "./sending";
import { SignInFirst } from "./sign-in-first";
import { useKeepFocus } from "./use-keep-focus";
import "./share.css";

export function ShareDialog() {
  const share = useShareStore();
  const account = useAccountStore((state) => state.status);
  const title = share.node?.title || "Untitled";
  const isFolder = share.node?.kind === "folder";
  const bodyRef = useKeepFocus(`${share.step} ${account?.state} ${share.link?.url}`);
  useEscapeWithLostFocus(share.close);

  useEffect(() => {
    if (!useAccountStore.getState().status) void useAccountStore.getState().start().catch(() => undefined);
  }, []);

  function body() {
    if (share.step === "loading" || !account) return <Waiting label={isFolder ? "Looking at the folder" : "Looking at the page"} />;
    if (share.step === "sending") return <Sending progress={share.progress} isFolder={isFolder} onCancel={() => void share.cancel()} />;
    if (account.state !== "signed_in") return <SignInFirst />;
    if (share.link) return <LiveLinkView link={share.link} preview={share.preview} isFolder={isFolder} folder={share.folder} days={share.days} isBusy={share.step === "changing"} onDays={share.chooseDays} onUpdate={share.send} onTurnOff={share.turnOff} />;
    return <FirstShare name={account.name} preview={share.preview} isFolder={isFolder} folder={share.folder} days={share.days} onDays={share.chooseDays} onShare={share.send} />;
  }

  return (
    <CenterDialog open onClose={share.close} title="Share by link" width={480}>
      <div className="share-body" ref={bodyRef}>
        <p className="share-page-title">{title}</p>
        {share.problem && <p className="share-problem" role="alert">{share.problem}</p>}
        {body()}
      </div>
    </CenterDialog>
  );
}

function Waiting({ label }: { label: string }) {
  return (
    <div className="share-waiting">
      <LiquidFill size="md" label={label} />
    </div>
  );
}
