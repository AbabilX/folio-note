import { describe, expect, test } from "bun:test";
import { readAttachments, trustedFileUrl } from "./attachments";

const GOOD_URL = "https://assetsbox.ababilx.com/docs/0f8fad5b-d9cb-469f-a165-70867728950e.png";
const picture = { url: GOOD_URL, name: "a.png", mime: "image/png", size: 10, sha256: "ab", kind: "image" };

describe("trustedFileUrl", () => {
  test("takes a file of the share on the file server", () => {
    expect(trustedFileUrl(GOOD_URL)).toBe(GOOD_URL);
  });

  test("refuses every other address", () => {
    const bad = [
      "http://assetsbox.ababilx.com/docs/a.png",
      "https://assetsbox.ababilx.com/chat/a.png",
      "https://assetsbox.ababilx.com/docs/../chat/a.png",
      "https://assetsbox.ababilx.com/docs/%2e%2e/chat/a.png",
      "https://assetsbox.ababilx.com/docs/..%2fchat/a.png",
      "https://assetsbox.ababilx.com/docs/",
      "https://assetsbox.ababilx.com/docs/a.png?x=1",
      "https://assetsbox.ababilx.com/docs/a.png#x",
      "https://assetsbox.ababilx.com:8443/docs/a.png",
      "https://user:pass@assetsbox.ababilx.com/docs/a.png",
      "https://assetsbox.ababilx.com.evil.test/docs/a.png",
      "https://evil.test/docs/a.png",
      "https://evil.test\\@assetsbox.ababilx.com/docs/a.png",
      "//assetsbox.ababilx.com/docs/a.png",
      "javascript:alert(1)//assetsbox.ababilx.com/docs/",
      "http://127.0.0.1:9000/docs/a.png",
      "", null, 7, {},
    ];
    for (const url of bad) expect(trustedFileUrl(url)).toBeNull();
  });

  test("a local file server is for a development build only", () => {
    expect(trustedFileUrl("http://127.0.0.1:9000/docs/a.png", true)).toBe("http://127.0.0.1:9000/docs/a.png");
    expect(trustedFileUrl("http://192.168.0.5:9000/docs/a.png", true)).toBeNull();
  });
});

describe("readAttachments", () => {
  test("gives the attachments in the shape Folio's components use", () => {
    const found = readAttachments({ abc: picture });
    expect(found.get("abc")).toEqual({ id: "abc", name: "a.png", mime: "image/png", size: 10, kind: "image", path: GOOD_URL });
  });

  test("leaves out a file with a bad address or a wrong shape", () => {
    const found = readAttachments({ a: { ...picture, url: "https://evil.test/docs/a.png" }, b: null, c: "x", d: { ...picture, name: 5 }, e: picture });
    expect([...found.keys()]).toEqual(["e"]);
  });

  test("a picture the server will not show as a picture becomes a file card", () => {
    expect(readAttachments({ a: { ...picture, name: "a.svg", mime: "image/svg+xml" } }).get("a")?.kind).toBe("other");
  });

  test("an unknown kind or size is made safe", () => {
    const file = readAttachments({ a: { ...picture, kind: "virus", mime: "text/x", size: "big" } }).get("a");
    expect(file).toMatchObject({ kind: "other", size: 0 });
  });

  test("names from the object prototype are not files", () => {
    const found = readAttachments(JSON.parse(`{"__proto__":${JSON.stringify(picture)}}`));
    expect(found.get("constructor")).toBeUndefined();
    expect(found.get("toString")).toBeUndefined();
    expect(({} as Record<string, unknown>).url).toBeUndefined();
    for (const wrong of [null, undefined, 1, "x", [picture]]) expect(readAttachments(wrong).size).toBe(0);
  });
});
