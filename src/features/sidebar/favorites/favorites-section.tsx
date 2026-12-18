import { useMemo, useState } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { Icon } from "../icons";
import { FavoriteRow } from "./favorite-row";
import { favoritesOf } from "./favorites";

export function FavoritesSection() {
  const nodes = useTreeStore((state) => state.nodes);
  const favorites = useMemo(() => favoritesOf(nodes), [nodes]);
  const [open, setOpen] = useState(true);
  if (favorites.length === 0) return null;

  return (
    <div className="sb-favorites" role="group" aria-label="Favorites">
      <button className="sb-section-title" onClick={() => setOpen(!open)}>
        <span className={`sb-chevron${open ? " sb-chevron-open" : ""}`}>
          <Icon name="chevron" size={12} />
        </span>
        Favorites
      </button>
      {open && favorites.map((node) => <FavoriteRow key={node.id} node={node} />)}
    </div>
  );
}
