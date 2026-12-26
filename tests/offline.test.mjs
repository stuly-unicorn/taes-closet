// The app opens without internet only if every file it needs is in the list in sw.js. Run: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { read } from "./fake-phone.mjs";

const sw = read("sw.js"), SHELL = JSON.parse(/const SHELL=(\[.*?\]);/s.exec(sw)[1]), here = f => existsSync(new URL("../" + f, import.meta.url));

test("every file the app uses is in the offline list, and every file in the list exists", () => {
  const page = read("index.html"), used = new Set(["./", "index.html"]);
  for (const [, f] of page.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)="([^"#:]+)"/g)) used.add(f.split("?")[0]);
  for (const text of [page, read("cloth.js"), read("store.js")]) for (const [f] of text.matchAll(/[\w./-]+\.(?:webp|png|jpg|svg|woff2?|js|css|webmanifest)\b/g)) if (here(f)) used.add(f);
  for (const { src } of JSON.parse(read("manifest.webmanifest")).icons) used.add(src.split("?")[0]);
  used.delete("sw.js"); // the phone keeps that one itself
  assert.ok(used.size > 8); assert.deepEqual([...used].filter(f => !SHELL.includes(f)), []);
  for (const f of SHELL) assert.ok(f === "./" || here(f), f);
});

test("the offline copy has a name of its own, and only its own old copies are removed", () => {
  assert.match(sw, /const CACHE="closet-v\d+";/); assert.ok(sw.includes("/^closet-v\\d+$/.test(x)&&x!==CACHE"));
});
