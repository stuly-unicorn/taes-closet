# Tae's closet
Weekly wardrobe tracker. See CLAUDE.md for how it works.

## Put it on your iPhone
1. Open https://stuly-unicorn.github.io/taes-closet/ in Safari.
2. Share → Add to Home Screen, and open the app from there.
3. In the app: ⋮ → Rules → Restore, and pick `data/closet-backup-from-claude.json` (AirDrop it to your phone first).

## Check that everything still works
`node --test` in this folder runs the automatic tests: the weekly rules, saving and backups, and the offline list. Nothing needs installing except Node.
