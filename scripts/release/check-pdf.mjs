// Starts a built app hidden and has its note tools make a PDF and a picture.
// Only for a computer without real notes: it writes a page into <data dir>.
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";

const [app, mcp, dataDir, out] = process.argv.slice(2);
if (!out) throw new Error("usage: bun scripts/release/check-pdf.mjs <app> <folio-mcp> <data dir> <result.pdf>");
if (existsSync(join(dataDir, "folio.db")) && !process.env.FOLIO_CHECK_AGAIN) throw new Error(`${dataDir} already has notes`);

const MARKDOWN = "বাংলা লেখা and **English**.\n\n| নাম | Price |\n| --- | --- |\n| আম | 120 |\n\n$$\nE = mc^2\n$$\n\n```mermaid\nflowchart LR\n  A[Start] --> B[শেষ]\n```";
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"><rect width="400" height="200" fill="#fff4e6"/><circle cx="200" cy="90" r="60" fill="#e03131"/><text x="200" y="185" text-anchor="middle" font-size="24">আপেল Apple</text></svg>';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const running = spawn(app, ["--hidden"], { stdio: "inherit" });
let server;
try {
  for (let tries = 0; !existsSync(join(dataDir, "folio.db")); tries += 1) {
    if (tries > 60) throw new Error("the app did not start");
    await wait(1000);
  }
  await wait(5000);
  server = spawn(mcp, ["--data-dir", dataDir], { stdio: ["pipe", "pipe", "ignore"] });
  const lines = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
  let id = 0;
  const ask = async (method, params) => {
    server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: (id += 1), method, params })}\n`);
    return JSON.parse((await lines.next()).value).result;
  };
  const tool = async (name, args) => {
    const result = await ask("tools/call", { name, arguments: args });
    const text = result.content[0].text;
    console.log(`${name}: ${text}`);
    if (result.isError) throw new Error(`${name} failed`);
    return text;
  };
  await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "check", version: "1" } });
  const space = Number((await tool("list_spaces", {})).match(/\d+/)[0]);
  const page = Number((await tool("create_page", { space_id: space, title: "PDF check", markdown: MARKDOWN })).match(/page (\d+)/)[1]);
  await tool("draw_picture", { page_id: page, name: "Apple", svg: SVG });
  await tool("make_pdf", { page_id: page });
  const files = join(dataDir, "files");
  const pdf = readdirSync(files).find((name) => name.endsWith(".pdf"));
  if (!readFileSync(join(files, pdf)).subarray(0, 5).equals(Buffer.from("%PDF-"))) throw new Error("the file is no PDF");
  copyFileSync(join(files, pdf), out);
  console.log(`✔ ${out}`);
} finally {
  server?.kill();
  running.kill();
}
process.exit(0);
