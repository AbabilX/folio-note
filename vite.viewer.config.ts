import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { FILE_HOSTS } from "./src/web-viewer/note/file-hosts";

const pathOf = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** The same rules belong in the response header, with frame-ancestors and sandbox, which a page cannot set itself. */
function contentRules(mode: string): string {
  const files = FILE_HOSTS.map((host) => `https://${host}/docs/`);
  if (mode === "development") files.push("http://127.0.0.1:*");
  return [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    `img-src ${files.join(" ")}`,
    `media-src ${files.join(" ")}`,
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

function contentRulesInPage(mode: string): Plugin {
  const meta = { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: contentRules(mode) }, injectTo: "head-prepend" as const };
  return { name: "content-rules", apply: "build", transformIndexHtml: () => [meta] };
}

/** KaTeX brings each font three times. Every browser of today takes the first one. */
const onlyWoff2: Plugin = {
  name: "only-woff2",
  enforce: "pre",
  transform: (code, id) => (id.endsWith("katex.min.css") ? code.replace(/,url\([^)]+\.(?:woff|ttf)\) format\("(?:woff|truetype)"\)/g, "") : null),
};

const git = (...input: string[]) => execFileSync("git", input, { cwd: pathOf("."), encoding: "utf8" }).trim();

const versionFile: Plugin = {
  name: "version-file",
  generateBundle() {
    const changed = git("status", "--porcelain") ? " (with changes that are not committed)" : "";
    const source = `commit ${git("rev-parse", "HEAD")}${changed}\ndate ${new Date().toISOString()}\n`;
    this.emitFile({ type: "asset", fileName: "VERSION", source });
  },
};

/** Folio's page as a static web page for shared notes. The contract is in ababilx/FOLIO_SHARE.md. */
export default defineConfig(({ mode }) => ({
  root: pathOf("./src/web-viewer"),
  base: "./",
  publicDir: false,
  plugins: [react(), onlyWoff2, contentRulesInPage(mode), versionFile],
  resolve: { alias: { "@tauri-apps/api/core": pathOf("./src/web-viewer/desktop-stub.ts") } },
  build: {
    outDir: pathOf("./dist-viewer"),
    emptyOutDir: true,
    // No data: addresses and no fetch(), so the content rules can stay strict.
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
  },
}));
