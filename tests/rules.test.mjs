// The weekly rules: when a piece is used up, and when it is clean again. Run: node --test
import test from "node:test";
import assert from "node:assert/strict";
import { openRules } from "./fake-phone.mjs";

const piece = (cat, more = {}) => ({ id: cat + "-1", cat, name: cat, ...more });
// Wednesday, January 6, 2027. Its week runs from Monday the 4th to Sunday the 10th.
const MON = "2027-01-04", TUE = "2027-01-05", WED = "2027-01-06", SUN = "2027-01-10", NEXT = "2027-01-11";
const wear = (app, it, ...days) => { for (const d of days) app.setWorn(it.id, d, true); };

test("the week runs from Monday to Sunday, also over New Year and the clock changes", () => {
  const app = openRules();
  for (const d of [MON, WED, SUN]) assert.deepEqual([app.weekOf(d)[0], app.weekOf(d)[6]], [MON, SUN]);
  assert.deepEqual(app.weekOf("2027-01-01"), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  for (const d of ["2027-03-14", "2027-11-07"]) { const w = app.weekOf(d); assert.equal(new Set(w).size, 7); assert.equal(w[6], d); }
});

test("everything is clean again on Monday, and not before", () => {
  const app = openRules(), tee = piece("tee");
  wear(app, tee, MON);
  assert.equal(app.state(tee, WED).spent, true); assert.equal(app.state(tee, SUN).spent, true);
  assert.deepEqual([app.state(tee, NEXT).spent, app.state(tee, NEXT).n], [false, 0]);
  assert.equal(app.state(tee, "2027-01-03").spent, false); // the Sunday before belongs to last week
  assert.deepEqual(app.worn(MON), [tee.id]); // the wear itself stays in the history
});

test("the week can start on Sunday instead", () => {
  const app = openRules(), tee = piece("tee"); wear(app, tee, MON); app.cfg = { weekStart: 0 };
  assert.deepEqual([app.weekOf(WED)[0], app.weekOf(WED)[6]], ["2027-01-03", "2027-01-09"]);
  assert.equal(app.state(tee, "2027-01-09").spent, true); assert.equal(app.state(tee, SUN).spent, false);
});

test("each category has its own weekly limit", () => {
  const limits = { tee: 1, long: 2, jacket: 0, shorts: 2, pants: 2, dshirt: 0, dpants: 0, suit: 0, gtee: 1, gshorts: 1 };
  assert.deepEqual(Object.keys(openRules().CATS).sort(), Object.keys(limits).sort());
  const check = (it, limit) => {
    const app = openRules(), days = app.weekOf(WED); assert.equal(app.limitOf(it), limit, it.cat);
    // Every other day, so the rest day of the dress pants does not get in the way.
    [days[0], days[2], days[4], days[6]].forEach((d, i) => { wear(app, it, d); const s = app.state(it, d); assert.equal(s.n, i + 1); assert.equal(s.spent, limit > 0 && i + 1 >= limit, `${it.cat}, wear ${i + 1}`); });
  };
  for (const [cat, limit] of Object.entries(limits)) check(piece(cat), limit);
  check(piece("pants", { jeans: true }), 4);
});

test("clinical dress pants rest a day, on both sides of a wear", () => {
  const app = openRules(), pants = piece("dpants"); wear(app, pants, WED);
  assert.deepEqual([MON, TUE, WED, "2027-01-07", "2027-01-08"].map(d => app.state(pants, d).rest), [false, true, false, true, false]);
  assert.equal(app.state(pants, TUE).spent, true); assert.equal(app.state(pants, WED).today, true);
  const other = openRules(); wear(other, pants, SUN); assert.equal(other.state(pants, NEXT).rest, true); // a new week does not cancel the rest day
  const shirt = piece("dshirt"); wear(app, shirt, WED); assert.equal(app.state(shirt, TUE).rest, false); // only the pants
});

test("a wear is logged once, can be undone, and is saved in its own month", () => {
  const app = openRules(), tee = piece("tee"), shorts = piece("shorts");
  wear(app, tee, WED, WED); wear(app, shorts, WED, "2026-12-31"); assert.deepEqual(app.worn(WED), [tee.id, shorts.id]);
  app.setWorn(tee.id, WED, false); assert.deepEqual(app.worn(WED), [shorts.id]); assert.deepEqual(app.worn("2026-12-31"), [shorts.id]);
  assert.deepEqual([...new Set(app.saved)], ["log/2027-01", "log/2026-12"]);
});

test("removed pieces leave the closet but not the history", () => {
  const app = openRules(), a = piece("tee", { order: 2 }), b = { ...piece("tee", { order: 1 }), id: "tee-2" }, gone = { ...piece("tee"), id: "tee-3", retired: true };
  app.items = { a, b, gone }; assert.deepEqual(app.live().map(i => i.id), ["tee-2", "tee-1"]);
});
