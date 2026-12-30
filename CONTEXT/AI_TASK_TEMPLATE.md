# AI Task Template

## Read first:
- CODEX.json
- project_status.json
- game_asset_paths.json
- intodarkness_assets_list.txt (TRUE SOURCE OF TRUTH FOR ASSETS)

## Rules:
1. Do not invent asset paths. Validate against `intodarkness_assets_list.txt`.
2. Do not rewrite existing movement or combat systems.
3. Prefer extending current architecture.
4. Explain planned file modifications before coding.
5. Cap all placeholder audio volumes at 0.45 max to prevent loud spikes.

## Current Focus (Completed/In-Progress):
- [x] Verified all tilemap paths in `game.js` against true asset list.
- [x] Updated `l-soul-animations.json` to reflect actual disk state (fixed somersault, wall_slide, hover, and attack_combo paths).
- [x] Wired missing SFX in `game.js` using low-volume existing sounds as safe placeholders.
- [x] Updated `audio_manifest.json` to mark missing SFX as "placeholder_wired" with volume caps.
- [x] Implemented `fixTilesetTexture` runtime utility in `game.js` to dynamically pad misaligned tilesets, resolving black background issues.
- [x] Audited and fixed internal image paths in all `.tmj` tilemaps (removed dozens of external project references like `Phaser_Claude`).
- [x] Established local development server on port 5173.
- [x] Updated `project_status.json` and `AI_TASK_TEMPLATE.md` to reflect current state.

## Task:
<insert task here>