// Draws the app icon as pixel art, in the same style as the Body and Library apps: a cream T-shirt on a brass hanger
// between two others, in a lit wooden closet. Nothing here is needed by the app itself.
// Run: node tools/make-icons.mjs [folder], then bump CACHE in sw.js.
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const S = 64, out = process.argv[2] || fileURLToPath(new URL('../icons', import.meta.url));

// Every surface is a ramp of 10 colours, from deep shadow (0) to full light (9). The light picks the step.
const ramp = (s) => s.split(' ').map((c) => parseInt(c, 16));
const M = {
  walnut: ramp('0f0908 190f0c 251611 341f17 472a1e 5f3926 7a4b2f 996439 bd854b e3b273'),
  wood: ramp('110b08 1d130c 2a1a11 3b2517 51331e 6d4526 8a5a33 ab7640 cf9a58 efc583'),
  brass: ramp('1a1007 30200d 4d3415 6f4e20 946d2e b88d42 d4ad60 ecca86 f9e3b0 fff6d8'),
  cream: ramp('1d1510 32261c 4d3d2d 6b5742 8b7557 ad9572 ccb58d e5d3af f5e8cc fffaea'),
  blue: ramp('0c0f14 131b24 1c2a37 28394a 344b5e 446076 5c7a8d 7d98a3 a9b9b5 dcd9c0'),
  leaf: ramp('090e0a 101910 182617 23371f 334c28 486535 648144 879f58 b1be78 dedda3'),
};
const mat = Array(S * S).fill(M.walnut), val = new Float32Array(S * S), who = new Uint8Array(S * S);

// small helpers
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => t * t * (3 - 2 * t);
const noise = (x, y, k) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j); return (noise(i, j, k) * (1 - u) + noise(i + 1, j, k) * u) * (1 - v) + (noise(i, j + 1, k) * (1 - u) + noise(i + 1, j + 1, k) * u) * v; };
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const put = (x, y, m, v, id = 0) => { if (x >= 0 && y >= 0 && x < S && y < S) { const i = y * S + x; mat[i] = m; val[i] = v; who[i] = id; } };
const each = (fn) => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) fn(x, y, y * S + x); };

// back of the closet: upright planks
each((x, y) => put(x, y, M.walnut, ((x + 6) % 13 < 1 ? -2 : -0.3) + (smooth(x / 2.2, y / 30, 36) - 0.5) * 0.9));

// the rail
const RAIL = 11;
for (let x = 0; x < S; x++) { [2.6, 1.2, -0.6].forEach((v, k) => put(x, RAIL + k, M.brass, v)); val[(RAIL + 3) * S + x] -= 2; val[(RAIL + 4) * S + x] -= 1; }

// a T-shirt on its hanger. (cx, top) is the middle of the collar, k its size.
function shirt(id, cx, top, k, m, { lift = 0, long = false } = {}) {
  const at = (pts) => pts.concat(pts.map(([x, y]) => [-x, y]).reverse()).map(([x, y]) => [cx + x * k, top + y * k]);
  const body = at([[5, 0], [9.5, 1.6], [12, 4], [11, 13], [11.4, 34]]);
  const sleeve = long ? [[9, 1.4], [14, 5], [17.5, 29], [12.5, 30], [10.5, 12]] : [[9, 1.4], [13.5, 4.2], [19.5, 12], [14, 16.6], [10.5, 12]];
  const sleeves = [1, -1].map((s) => sleeve.map(([x, y]) => [cx + s * x * k, top + y * k]));
  const neck = (x, y, r = 0) => ((x - cx) / ((5.6 + r) * k)) ** 2 + ((y - top + 0.4) / ((4.4 + r) * k)) ** 2 < 1;
  const mine = new Uint8Array(S * S);
  // its shadow on the wood
  each((x, y, i) => { if (inside(body, x - 1.5, y - 1.5) || sleeves.some((p) => inside(p, x - 1.5, y - 1.5))) val[i] -= 1.6; });
  each((x, y, i) => {
    const px = x + 0.5, py = y + 0.5, u = (px - cx) / k, v = (py - top) / k;
    const b = inside(body, px, py), s = !b && sleeves.some((p) => inside(p, px, py)); if (!b && !s) return;
    let z = lift;
    if (neck(px, py)) { if (v < 0.3) return; z += -3.2; } // the inside of the back
    else if (neck(px, py, 1.7)) z += 1.3; // collar
    else if (neck(px, py, 2.7)) z -= 1.2; // the stitching under it
    else if (b) { // round in the middle, with a few soft folds that fan out from the armpits and the hem
      z += 1 - Math.max(0, Math.abs(u + 2.5) - 3.5) * 0.2;
      const fold = (a, b, w, from, to) => { const d = u - (a + (b - a) * clamp((v - from) / (to - from))); if (v > from && v < to && Math.abs(d) < w) z -= 1.1 * (1 - Math.abs(d) / w) + 0.3; else if (v > from && v < to && d < 0 && d > -w * 2) z += 0.45; };
      fold(9.5, 4.5, 1.1, 11, 22); fold(-9.5, -6, 1, 12, 20); fold(6.2, 7.4, 1.1, 21, 31); fold(-4.6, -6.2, 1, 23, 31);
      if (v > 31 && v < 32.1) z -= 1.7; }
    else { z += u < 0 ? 0.5 : -0.5; z -= clamp((v - (long ? 20 : 9)) / 9) * 0.7; if (Math.abs(u) < (long ? 12.2 : 11.6)) z -= 1.3; // armhole
      if (!long && Math.abs(u) * 0.62 + v * 0.78 > 20.3 && Math.abs(u) * 0.62 + v * 0.78 < 21.5) z -= 1; } // cuff
    mine[i] = 1; put(x, y, m, z, id);
  });
  // an outline one pixel wide, in a dark version of its own colour
  each((x, y, i) => { if (mine[i]) return; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < S && y + b >= 0 && y + b < S && mine[(y + b) * S + x + a])) put(x, y, m, -3.6 + Math.min(lift, 0), id); });
  // hanger: arms inside the collar, neck, and a hook over the rail
  const X = Math.round(cx) - 1, Y = Math.round(top);
  for (let d = 0; d <= Math.round(4.4 * k); d++) for (const s of [-1, 1]) { const x = X + s * d, y = Y - 1 + Math.round(d * 0.42); put(x, y, M.brass, 1.6 + lift, id); put(x, y + 1, M.brass, -1 + lift, id); }
  for (let y = RAIL + 2; y < Y; y++) put(X, y, M.brass, 1.8 + lift, id);
  [[0, 2], [1, 1], [2, 0], [2, -1], [1, -2], [0, -3], [-1, -3], [-2, -2]].forEach(([x, y]) => put(X + x, RAIL + y, M.brass, 2.4 + lift, id));
}
shirt(1, 11.5, 20, 0.86, M.blue, { lift: -0.7, long: true });
shirt(2, 53.5, 20, 0.86, M.leaf, { lift: -0.5 });
shirt(3, 32.5, 19, 1, M.cream, { lift: 1.3 });

// the closet floor
const FLOOR = 56;
each((x, y) => { if (y < FLOOR) return; const j = y - FLOOR; put(x, y, M.wood, (j < 1 ? 2.6 : j < 2 ? 1.2 : j < 4 ? 0.2 : -1.6) + smooth(x / 26, y / 1.7, 37) - 0.5); });

// light from the lamp above, mixed into steps with the same 4x4 dither the other apps use
const GRID = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const pic = new Int32Array(S * S);
each((x, y, i) => {
  const light = 2.7 + 3.2 * clamp(1 - Math.hypot((x - 32) / 38, (y - 26) / 40)) ** 0.9, rough = who[i] ? 0.35 : 0.6;
  pic[i] = mat[i][clamp(Math.round(light + val[i] + GRID[(y & 3) * 4 + (x & 3)] * rough), 0, 9)];
});

// save. Each art pixel becomes a whole block, so nothing blurs. 180 trims two art pixels from every side.
const chunk = (type, body) => { const d = Buffer.concat([Buffer.from(type), body]), o = Buffer.alloc(d.length + 8); o.writeUInt32BE(body.length, 0); d.copy(o, 4); o.writeUInt32BE(crc32(d) >>> 0, d.length + 4); return o; };
for (const [size, art, px] of [[180, 60, 3], [192, 64, 3], [512, 64, 8]]) {
  const cut = (S - art) / 2, raw = Buffer.alloc((size * 3 + 1) * size), head = Buffer.alloc(13);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) raw.writeUIntBE(pic[(cut + Math.floor(y / px)) * S + cut + Math.floor(x / px)], y * (size * 3 + 1) + 1 + x * 3, 3);
  head.writeUInt32BE(size, 0); head.writeUInt32BE(size, 4); head[8] = 8; head[9] = 2;
  writeFileSync(`${out}/icon-${size}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
