import { MenuFrame } from "../menu/menu-frame";
import { TrashRow } from "./trash-row";
import { useTrash } from "./use-trash";

interface TrashViewProps {
  at: { x: number; y: number };
  onClose: () => void;
}

export function TrashView({ at, onClose }: TrashViewProps) {
  const { items, restore, deleteForever } = useTrash();

  return (
    <MenuFrame at={at} onClose={onClose}>
      <div className="pm-heading">Trash</div>
      <div className="pm-trash-list">
        {items?.length === 0 && <p className="pm-trash-empty">Trash is empty</p>}
        {items?.map((node) => (
          <TrashRow key={node.id} node={node} onRestore={() => restore(node.id)} onDelete={() => deleteForever(node.id)} />
        ))}
      </div>
      <div className="pm-footer">Items in Trash are deleted for good after 30 days.</div>
    </MenuFrame>
  );
}
