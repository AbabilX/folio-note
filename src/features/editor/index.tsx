import { EditorContent } from "@tiptap/react";
import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from "react";
import { LiquidFill } from "../../components/liquid-fill";
import { usePageReloadStore } from "../../stores/page-reload-store";
import { useTreeStore } from "../../stores/tree-store";
import { DatabaseView } from "../database";
import { useIsDatabase } from "../database/store/use-is-database";
import { AgentChangeBanner, ChangedPill, useLivePageSync } from "../live-sync";
import { firstNoteMessage } from "../profile/onboarding/onboarding-steps";
import { layoutVariables, parseLayout } from "../page-menu/model/page-layout";
import { TextBubbleMenu } from "./bubble-menu/text-bubble-menu";
import { typeInPageMargin } from "./click-to-type/click-to-type";
import { BacklinksSection } from "./backlinks";
import { DatabaseBlocks } from "./database-block";
import { BlockMenu } from "./drag-handle/block-menu";
import { FindBar } from "./find-replace";
import { InlineEdit } from "./inline-edit";
import { usePageEditor } from "./hooks/use-page-editor";
import { PageCover } from "./page-cover";
import { PageHeader } from "./page-header";
import { MentionMenu } from "./page-mention/mention-menu";
import { DateMenu } from "./date-chip/date-menu";
import { EmojiMenu } from "./emoji-menu/emoji-menu";
import { CalloutMenu } from "./callout-node/callout-menu";
import { PageOutline } from "./page-outline";
import { PagePreview } from "./page-preview";
import { PagePropertiesRow } from "./page-properties";
import { RowFields } from "./page-properties/row-fields";
import { PageTitle } from "./page-title/page-title";
import { TableMenu } from "./table/table-menu";
import { SlashMenu } from "./slash-menu/slash-menu";
import { insertFiles } from "./upload/insert-files";
import { useFilePicker } from "./upload/use-file-picker";
import "./editor.css";
import "./editor-content.css";
import "./editor-menus.css";

function usePageLook(pageId: number) {
  const layout = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.layout ?? "");
  const locked = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.locked ?? false);
  const style = useMemo(() => layoutVariables(parseLayout(layout)) as CSSProperties, [layout]);
  return { style, locked };
}

interface PageEditorProps {
  pageId: number;
  firstNoteSpace?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}

function PageEditorBody({ pageId, firstNoteSpace, leading, trailing }: PageEditorProps) {
  const pickFileRef = useRef<(accept: string) => void>(() => {});
  const rootRef = useRef<HTMLDivElement>(null);
  const { style, locked } = usePageLook(pageId);
  const isDatabase = useIsDatabase(pageId);
  const { editor, status, loaded, syncedContent, saveMine, takeStored } = usePageEditor(pageId, locked, (accept) => pickFileRef.current(accept));
  const { pickFile, inputProps } = useFilePicker((files) => insertFiles(editor, files));
  pickFileRef.current = pickFile;
  const live = useLivePageSync({ editor, pageId, status, loaded, syncedContent, saveMine, takeStored });

  useEffect(() => {
    if (firstNoteSpace && loaded && !locked && !editor.isFocused) editor.view.focus();
  }, [firstNoteSpace, loaded, locked, editor]);

  return (
    <div ref={rootRef} className={`page-editor${locked ? " page-editor-locked" : ""}`} style={style} onMouseDown={(event) => !isDatabase && typeInPageMargin(editor, event)}>
      <PageHeader editor={editor} pageId={pageId} status={status} leading={leading} trailing={trailing} />
      {live.hasConflict && <AgentChangeBanner onReload={live.reload} onKeepMine={live.keepMine} />}
      <div className="editor-dock">
        <FindBar editor={editor} rootRef={rootRef} />
        <PageOutline editor={editor} scrollRoot={rootRef} />
      </div>
      {!loaded && (
        <div className="page-loading">
          <LiquidFill size="sm" label="Opening page" />
        </div>
      )}
      <PageCover pageId={pageId} locked={locked} />
      <div className={`page-column${isDatabase ? " page-column-database" : ""}`}>
        <PageTitle pageId={pageId} locked={locked} onEnter={() => editor.chain().focus("start").run()} />
        {!isDatabase && <PagePropertiesRow pageId={pageId} locked={locked} />}
        {!isDatabase && <RowFields pageId={pageId} locked={locked} />}
        <EditorContent editor={editor} className="page-body" />
        {firstNoteSpace && (
          <p className="page-first-note-status" role="status">{loaded ? firstNoteMessage(status, firstNoteSpace) : ""}</p>
        )}
        {isDatabase && <DatabaseView databaseId={pageId} locked={locked} />}
        <BacklinksSection pageId={pageId} />
      </div>
      <TextBubbleMenu editor={editor} pageId={pageId} />
      <TableMenu editor={editor} />
      <SlashMenu editor={editor} />
      <BlockMenu editor={editor} />
      <MentionMenu editor={editor} />
      <DateMenu editor={editor} />
      <DatabaseBlocks editor={editor} pageId={pageId} />
      <EmojiMenu editor={editor} />
      <CalloutMenu editor={editor} />
      <InlineEdit editor={editor} pageId={pageId} />
      <PagePreview rootRef={rootRef} />
      <input {...inputProps} />
      {live.changedSpot && <ChangedPill spot={live.changedSpot} onDone={live.clearChangedSpot} />}
    </div>
  );
}

export function PageEditor(props: PageEditorProps) {
  const revision = usePageReloadStore((state) => state.revisions[props.pageId] ?? 0);
  return <PageEditorBody key={`${props.pageId}:${revision}`} {...props} />;
}
