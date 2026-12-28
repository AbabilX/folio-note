import { createRoot } from "react-dom/client";
import { guardLinks } from "./links/guard-links";
import { Viewer } from "./viewer";
import "../styles.css";
import "../features/editor/editor.css";
import "../features/editor/editor-content.css";
import "../features/editor/editor-menus.css";
import "../features/editor/text-color/text-colors.css";
import "../features/editor/page-cover/page-cover.css";
import "./viewer.css";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
document.documentElement.classList.toggle("reduce-motion", reducedMotion);
guardLinks(document);

createRoot(document.getElementById("root") as HTMLElement).render(<Viewer />);
