import { CenterDialog } from "../../components/center-dialog";
import { LiquidFill } from "../../components/liquid-fill";
import { useSpacesStore } from "../../stores/spaces-store";
import { filesText } from "../share/model/share-text";
import { useKeepFocus } from "../share/panel/use-keep-focus";
import { useEscapeWithLostFocus } from "../trash-dialog/use-escape-with-lost-focus";
import { useOpenSharedStore } from "./open-shared-store";
import { SharedItems } from "./shared-items";
import "../share/panel/share.css";
import "./open-shared.css";

export function OpenSharedDialog() {
  const { step, shared, content, progress, problem, save, close } = useOpenSharedStore();
  const bodyRef = useKeepFocus(step);
  useEscapeWithLostFocus(close);
  const isWorking = step === "looking" || step === "saving";

  return (
    <CenterDialog open onClose={close} title="Open shared note" width={460}>
      <div className="share-body" ref={bodyRef}>
        {shared && (
          <div>
            <p className="share-page-title">{shared.title || "Untitled"}</p>
            <p className="share-text">{`${shared.owner ? `Shared by ${shared.owner}. ` : ""}${filesText(shared.files, shared.bytes)}.`}</p>
          </div>
        )}
        {content && "folder" in content && <SharedItems items={content.folder.items} />}
        {problem && <p className="share-problem" role="alert">{problem}</p>}
        {isWorking && (
          <div className="share-waiting">
            <LiquidFill size="lg" label={step === "saving" ? "Saving the note" : "Looking at the note"} value={progress} />
          </div>
        )}
        {content && !isWorking && <SpaceChoice kind={"folder" in content ? "folder" : "page"} />}
        <div className="share-actions">
          <button type="button" className="cd-button" autoFocus={!content} onClick={close}>
            {content || isWorking ? "Cancel" : "Close"}
          </button>
          {content && !isWorking && (
            <button type="button" className="cd-button share-main" autoFocus onClick={() => void save()}>
              Save to my notes
            </button>
          )}
        </div>
      </div>
    </CenterDialog>
  );
}

function SpaceChoice({ kind }: { kind: "page" | "folder" }) {
  const spaces = useSpacesStore((state) => state.spaces);
  const spaceId = useOpenSharedStore((state) => state.spaceId);
  const chooseSpace = useOpenSharedStore((state) => state.chooseSpace);

  return (
    <>
      <p className="share-text">A copy is saved as a new {kind}. It is yours: the link and its writer never see it.</p>
      <div className="open-spaces" role="radiogroup" aria-label="Save it in">
        {spaces.map((space) => (
          <button key={space.id} type="button" role="radio" aria-checked={space.id === spaceId} className={`open-space${space.id === spaceId ? " open-space-on" : ""}`} onClick={() => chooseSpace(space.id)}>
            {space.name}
          </button>
        ))}
      </div>
    </>
  );
}
