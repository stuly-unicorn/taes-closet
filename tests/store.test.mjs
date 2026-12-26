// Saving, backups and restoring. Invented clothes only. Run: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { fakeDatabase, openStore } from "./fake-phone.mjs";

const TEE = { id: "tee-1", cat: "tee", name: "Test tee", color: "#ffffff", temps: ["Hot"], skies: ["Sun"], order: 1 };
const PNG = new Blob([Uint8Array.from({ length: 300 }, (_, i) => i % 256)], { type: "image/png" });
async function filled() {
  const phone = fakeDatabase(), app = await openStore(phone), { id } = await app.assets.upload(PNG);
  await app.db.doc("items/tee-1").set({ ...TEE, photo: id }); await app.db.doc("log/2027-01").set({ d: { "06": ["tee-1"], "07": [] } }); await app.db.doc("config/main").set({ weekStart: 0 });
  return { phone, app, id };
}
const file = data => new Blob([typeof data === "string" ? data : JSON.stringify(data)]);

test("everything is still there after closing and opening the app", async () => {
  const { phone, app, id } = await filled(), again = await openStore(phone);
  assert.equal(phone.state.name, "taes-closet"); // the older closet app on the same address uses "closet"
  assert.deepEqual(again.all(), app.all()); assert.equal(Object.keys(again.all()).length, 3); assert.match(again.Store.photo(id), /^blob:/);
});

test("a backup restores every piece, wear, setting and photo on a new phone", async () => {
  const { app, id } = await filled(), backup = await app.Store.backup(), phone = fakeDatabase(), fresh = await openStore(phone);
  await fresh.db.doc("items/tee-9").set({ ...TEE, id: "tee-9" }); // replaced, not mixed
  await fresh.Store.restore(backup); const again = await openStore(phone);
  assert.deepEqual(again.all(), app.all());
  const photo = phone.kept.photos.get(id); assert.equal(photo.type, "image/png"); assert.deepEqual(await photo.bytes(), await PNG.bytes());
  assert.deepEqual(JSON.parse(await (await again.Store.backup()).text()), JSON.parse(await backup.text()));
});

test("a backup from the claude.ai version, with wears but no pieces, opens", async () => {
  const text = JSON.stringify({ app: "closet", version: 1, docs: { "log/2026-12": { d: { "07": ["tee-1", "shorts-2"], "08": [] } } }, photos: {} }), phone = fakeDatabase(); await (await openStore(phone)).Store.restore(file(text));
  assert.deepEqual((await openStore(phone)).all(), JSON.parse(text).docs);
});

test("a wrong or damaged file is refused with a sentence, and changes nothing", async () => {
  const { phone, app } = await filled(), before = app.all(), good = JSON.parse(await (await app.Store.backup()).text());
  const bad = {
    "another app": { app: "body-app", docs: {} }, "nothing": null, "a number": 5, "no docs": { app: "closet" }, "docs is null": { app: "closet", docs: null }, "docs is a list": { app: "closet", docs: [] },
    "an unknown place": { ...good, docs: { "secrets/a": {} } }, "an empty piece": { ...good, docs: { "items/tee-1": null } }, "a piece that is text": { ...good, docs: { "items/tee-1": "tee" } },
    "a month without days": { ...good, docs: { "log/2027-01": {} , "log/2027-02": { d: 5 } } }, "a day that is no list": { ...good, docs: { "log/2027-01": { d: { "06": "tee-1" } } } }, "weather that is no list": { ...good, docs: { "items/tee-1": { ...TEE, skies: 3 } } },
    "a damaged photo": { ...good, photos: { p1: "data:image/png;base64,@@@@@" } },
  };
  for (const [name, data] of Object.entries(bad)) await assert.rejects(app.Store.restore(file(data)), { message: "That isn't a closet backup." }, name);
  await assert.rejects(app.Store.restore(file(JSON.stringify(good).slice(0, -20))), SyntaxError); // cut off halfway. The app turns this into the same sentence
  assert.deepEqual((await openStore(phone)).all(), before);
});

test("on a full phone a change or a restore fails as a whole, and the closet stays as it was", async () => {
  const { phone, app } = await filled(), before = app.all(), backup = await (await (await openStore(fakeDatabase())).Store.backup()).text(); phone.state.full = true;
  await assert.rejects(app.db.doc("items/tee-2").set(TEE)); await assert.rejects(app.assets.upload(PNG), /out of space/); await assert.rejects(app.Store.restore(file(backup)));
  assert.deepEqual(app.all(), before); assert.deepEqual((await openStore(phone)).all(), before);
});
