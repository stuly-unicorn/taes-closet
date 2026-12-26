# Tae's closet

A weekly wardrobe tracker that runs as a Home Screen web app (PWA). Tap what you wear each day. Pieces grey out as they hit their weekly limit, everything resets each Monday, and Stats shows most-worn pieces, top/bottom pairings and what to buy.

Moved here from a claude.ai artifact on 2026-12-25. It is plain HTML/CSS/JS with **no build step and no dependencies**.

## Run it
- `python3 -m http.server 8000` in this folder, then open http://localhost:8000
- Must be served over http(s), not opened as a file, or the service worker won't register.
- To test on the iPhone over Wi-Fi: open `http://<mac-ip>:8000` in Safari (the service worker needs https, so offline mode only works once hosted).

## Publishing: do this after every change
The owner's standing instruction: whenever you change files, without being asked again,
1. bump `CACHE` in `sw.js` (e.g. closet-v3 → closet-v4, always `closet-v<number>`),
2. commit,
3. push to `main`.

GitHub Pages serves `main` at https://stuly-unicorn.github.io/taes-closet/ about a minute later. The phone downloads the update the first time the app is opened and shows it the next time. The repo is public, so never commit photos, new backups or anything private.

## Files
- `index.html` — all UI and logic: views Today, Closet (showcase carousel + grid toggle), This week, Stats, Rules; item editor; backup/restore.
- `store.js` — storage layer. On claude.ai it uses `window.claude.use("db")`; anywhere else it uses IndexedDB (`taes-closet` DB, stores `docs` and `photos`). Same Firestore-like API either way (`doc(path).set`, `onSnapshot`, `collection(c).onSnapshot`).
- `cloth.js` — WebGL cloth renderer that tints and lights the pre-rendered garments.
- `art.js` — ~1 MB of base64 WebP garment renders (`ART[cat] = {s, n, a, h}`). Don't hand-edit; regenerate if garments change.
- `room-tall.webp`, `room-wide.webp` — wardrobe backgrounds (phone / desktop). `GEO` in index.html maps lamp and pedestal positions on them.
- `sw.js` — offline cache. **Bump `CACHE` whenever you change files**, or phones keep the old copy. Other apps share the stuly-unicorn.github.io address, so it must only delete caches named `closet-v<number>`. A new file the app needs must be added to `SHELL`.
- `manifest.webmanifest`, `icons/` — Home Screen app name and icon. The icon is pixel art in the same style as the Body and Library apps, drawn by `tools/make-icons.mjs` (`node tools/make-icons.mjs`). After changing it, raise the `?v=` on the icon links in `index.html` and the manifest too, or phones keep the old picture.
- `tests/` — run with `node --test`. They read the rules straight out of `index.html` (from `const CATS=` to `function h(tag`, and `setWorn`), so keep those together.
- Backups, such as the wears logged on the claude.ai version, stay out of this public repo (git ignores `data/` and `closet-backup-*.json`). Restore one via ⋮ → Rules → Restore.

## Data model (paths in the docs store)
- `items/<id>` — `{id, cat, name, color, photo?, jeans?, temps[], skies[], order, retired?}`. When no items are saved, the app shows built-in starter items (`starter()`); saving any item writes it here.
- `log/YYYY-MM` — `{d: {"DD": [itemId, ...]}}` wears per day.
- `config/main` — `{weekStart: 1}` (Monday).
- Categories and weekly limits live in `CATS` at the top of the main script: tee 1/wk, long sleeve 2, shorts 2, pants 2 (jeans 4), gym tee/shorts 1, clinical dress pants not on back-to-back days.

## Known limits / ideas
- Data stays on one device (IndexedDB). Phone and Mac don't sync. For sync, swap `store.js`'s local backend for a hosted DB (e.g. Supabase or Firebase) keeping the same API.
- Keep `store.js`'s claude.ai branch unless the artifact is retired.

## Owner's style preferences
- Dark spruce wood, warm amber light, brown (not teal) highlights, Times New Roman.
- Quick to log on the phone: Today screen first, tap and close.
