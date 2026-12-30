# Into The Darkness — Build Plan (Dec 27, 2026)

## Current State (Verified)

### Project Structure
- **Phaser 3.90** CDN, no bundler, 1280×720, `src/game.js` (2412 lines)
- Scenes: `BootScene`, `TitleScene`, `LevelOneScene`
- Tilemaps wired: `dark_forest.tmj`, `spaceship_windows.tmj`, `v10_gunstar_heroes_spaceship.tmj`
- `LEVEL_SEQUENCE`: 7 levels planned, only 2 TMJs exist in `assets/tilemaps/`

### Asset Inventory (Verified)
```
assets/tilemaps/:
  dark_forest.tmj         ✅ exists (4620 tiles, HauntedForest pack)
  spaceship_windows.tmj   ⚠️ exists but not wired to LEVEL_SEQUENCE
  v10_gunstar_heroes_spaceship.tmj ✅ exists

assets/tilesets/ has:
  HauntedForest/          ✅ for dark_forest
  gunstar-heroes/         ⚠️ folder exists, files missing?
  caverns-files-web/      ✅
  level3/                 ✅
```

### Known Issues (Verified via Chrome CDP)
1. **dark_forest tiles appear orange** — using HauntedForest pack but TMJ expects a different visual
2. `LEVEL_SEQUENCE` expects 7 maps, only 2 TMJs exist in `assets/tilemaps/`
3. Tileset warnings: "Image tile area not tile size multiple" (auto-padded by `fixTilesetTexture`)
4. Audio manifest has music but no SFX for many actions

### Project Status (from project_status.json)
- ✅ Implemented: movement, triple_jump, wall_jump, dash, flash_step, flight, guard, combo_system, energy_projectiles, tilemap_loading, asset_path_verification, audio_integration, tileset_dimension_runtime_fix, tilemap_path_normalization, tilemap_layer_depth_fix, background_naming_collision_fix, backdrop_isolation
- 🟡 Partial: enemy_variation, boss_phases, combat_balancing, sfx_asset_creation
- 🟢 Planned: save_system, story_mode, upgrade_system, achievements

## Build Phases

### Phase 1: Fix Current Levels (P1)
**Goal**: Make `dark_forest` and `gunstar_spaceship` playable with correct visuals.

#### 1.1 Create Missing Tilemaps
Create placeholder TMJs for missing levels or repurpose existing ones:
- `city_roofs` → create new burning London rooftop level
- `city_part2` → extend rooftops with bridges
- `slug_1` → metal slug-inspired section
- `demonrealm_map` → gargoyle nest, lava pits
- `space_bridge` → connect to spaceship
- `gunstar_spaceship` → already exist as `v10_gunstar_heroes_spaceship.tmj`

**Action**: Create 5 new TMJ files in `assets/tilemaps/` with appropriate tilesets.

#### 1.2 Fix Tileset Paths in game.js
For each level, ensure:
- `this.load.tilemapTiledJSON()` path is correct
- All layers use valid tileset keys (from TMJ)
- Object data (`OBJ Collisions`, etc.) are parsed

**Action**: Audit and fix tileset references.

#### 1.3 Add Enemy Spawns to dark_forest
Currently no enemies spawn in the level.
**Action**: Read `dark_forest.tmj` OBJ layer, parse spawn points, wire to enemy factory.

#### 1.4 Wire Basic Enemies (Gargoyles, Demons)
- Goblin sprite (running/idle/attack)
- Gargoyle sprite (soar/dive/crash)
- Demon sprite (fireball/dash/claw)
**Action**: Add `spawnEnemy(type, x, y)` calls in LevelOneScene after loading tilemap.

---

### Phase 2: Build Level 1 — City Rooftops (P2)
**Goal**: Create a new level matching the cover art style.

#### 2.1 Design Doc
- **Setting**: Burning London rooftops at night, rainy alleyways below
- **Hazards**: Falling through gaps, fire traps, collapsing tiles
- **Enemies**: Gargoyles (patrol roofs), shadow figures (stealth ambushes)
- **Boss**: Demon Steward — horned, blue-coat rival, energy whip + claw combo

#### 2.2 Create `city_roofs.tmj`
- Parallax layers: dark sky, burning skyline backdrops, rain mid-layer
- Gameplay layer: rooftops (32×32 tiles), sloped eaves, fire traps (16×16)
- Collision: roof edges, fire zones, gaps
**Action**: Generate TMJ using Tiled or manual JSON.

#### 2.3 Add Enemy Spawns
- Gargoyle patrol points on ledges
- Shadow figure ambush spots in alleyways
- Demon Steward spawn after halfway point

---

### Phase 3: Boss Fight — Demon Steward (P3)
**Goal**: Create a boss with phases and mechanics matching the dark fantasy aesthetic.

#### 3.1 Boss Design
- **Phase 1**: Whips + summons lesser demons
- **Phase 2**: Enraged — lightning attacks, teleports
- **Death**: Gate opens, portal to next level

#### 3.2 Boss Sprite
- Idle, hurt, hit, die (4 keyframes × 6 frames each)
- Attack: whip wind-up + swing
- Phase transition animation

**Action**: Create sprite sheets or use existing enemy art.

---

### Phase 4: Cutscene Wiring (P4)
**Goal**: Add victory/end cutscenes for bosses and levels.

#### 4.1 Victory Banner System
When boss dies → show "GATE UNSEALED" or "DEMON FALLEN" banner with particle effects.

#### 4.2 Portal Activation
Boss death → spawn portal sprite at death location → trigger next level transition.

---

### Phase 5: Audio Polish (P5)
**Goal**: Replace placeholder audio with proper SFX.

- Dash, jump, attack sounds
- Enemy hit, death sounds
- Music tracks per level

---

## Execution Order

1. **Phase 1A**: Create missing TMJs (city_roofs, slug_1, demonrealm_map, space_bridge)
2. **Phase 1B**: Wire enemies to existing dark_forest tilemap
3. **Phase 2**: Add city_roofs level with hazards + enemies
4. **Phase 3**: Implement boss fight mechanics
5. **Phase 4**: Cutscenes and banners
6. **Phase 5**: Audio integration

---

## Verification Checklist

After each phase:
- [ ] Game boots without console errors
- [ ] Title screen shows correctly
- [ ] Level starts with player on expected spawn point
- [ ] Tilemaps render with correct colors/parallax
- [ ] Enemies spawn and have animations
- [ ] Movement (A/D jump) works
- [ ] Attack button (V) deals damage
- [ ] Boss fight triggers when HP ≤ X

---

## Notes

- No git commits (Neelo's Quest rule — not applicable here)
- Read `game_asset_paths.json` before any tileset work
- Every `load.image()` must match TMJ `ts.name`
- Prefer extending existing systems over rewriting
