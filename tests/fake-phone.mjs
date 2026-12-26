// Stand-ins for what a browser gives the app: a small database that can also run out of space, and a file reader.
import { readFileSync } from "node:fs";
export const read = f => readFileSync(new URL("../" + f, import.meta.url), "utf8");

// Only what store.js uses of IndexedDB. A transaction is kept completely or not at all, like the real one.
export function fakeDatabase() {
  const kept = {}, state = { full: false };
  const later = (r, value) => { queueMicrotask(() => { r.result = value; r.onsuccess?.(); }); return r; };
  const db = {
    createObjectStore(name) { kept[name] = new Map(); },
    transaction(names) {
      const mine = {}, t = {}; let wrote = false;
      for (const n of [names].flat()) mine[n] = new Map(kept[n]);
      setTimeout(() => {
        if (wrote && state.full) { t.error = Object.assign(new Error("full"), { name: "QuotaExceededError" }); return t.onabort?.(); }
        if (wrote) Object.assign(kept, mine);
        t.oncomplete?.();
      });
      t.objectStore = n => ({
        put(v, k) { wrote = true; mine[n].set(k, structuredClone(v)); return later({}); },
        clear() { wrote = true; mine[n].clear(); return later({}); },
        getAll: () => later({}, [...mine[n].keys()].sort().map(k => mine[n].get(k))),
        getAllKeys: () => later({}, [...mine[n].keys()].sort()),
      });
      return t;
    },
  };
  return { state, kept, open(name) { const r = {}; queueMicrotask(() => { r.result = db; if (!kept.docs) r.onupgradeneeded?.(); r.onsuccess?.(); }); state.name = name; return r; } };
}
class FileReader { readAsDataURL(b) { b.arrayBuffer().then(a => { this.result = `data:${b.type};base64,${Buffer.from(a).toString("base64")}`; this.onload(); }); } }

// Opens store.js as a fresh start of the app on a phone with this database.
export async function openStore(indexedDB) {
  const Store = new Function("window", "indexedDB", "navigator", "FileReader", read("store.js") + "\nreturn Store;")({}, indexedDB, { storage: {} }, FileReader);
  const { db, assets } = await Store.start();
  const all = () => { let docs; const out = {}; for (const c of ["items", "log"]) { db.collection(c).onSnapshot(s => docs = s.docs); for (const d of docs) out[c + "/" + d.id] = d.data(); } db.doc("config/main").onSnapshot(s => { if (s.exists) out["config/main"] = s.data(); }); return out; };
  return { Store, db, assets: await assets, all };
}

// The rules out of index.html, without its screens. Categories, limits, weeks and logging a wear.
export function openRules(today = "2027-01-06") {
  const page = read("index.html"), cut = (from, to) => { const a = page.indexOf(from), b = page.indexOf(to, a); if (a < 0 || b < 0) throw new Error("index.html changed: cannot find " + (a < 0 ? from : to)); return page.slice(a, b); };
  const code = cut("const CATS=", "function h(tag") + cut("function setWorn(", "let tt;");
  class Day extends Date { constructor(...a) { super(...(a.length ? a : [today + "T12:00:00"])); } }
  const saved = [];
  const app = new Function("matchMedia", "localStorage", "save", "render", "Date", code + `
    return {CATS,ymd,shift,weekOf,worn,state,limitOf,setWorn,live,set items(v){items=v},get log(){return log},set log(v){log=v},set cfg(v){cfg=v}};`)(() => ({ matches: true }), { getItem: () => null }, p => saved.push(p), () => {}, Day);
  return Object.assign(app, { saved });
}
