# L-Soul — Animation Master Guide
**Version:** 2.0 | **Updated:** May 2026
> Sprite style: Neon-green outline, transparent background

---

## State Priority (highest = always wins)
`hurt` → `guard_break` → `wall_grab` → `wall_jump` → `dash_guard` → `dash_punch` → `forward_attack` → `v_attack` → `air_energy_blast` → `ice_blast` → `ice_floor_attack` → `special_energy_attack` → `guard` → `flash_step` → `dash` → `double_jump` → `jump_movement` → `jump_neutral` → `fall` → `fly_fast` → `fly_idle` → `walk_run` → `idle`

---

## Movement

### Idle — `Idle/`
| Frames | Rate | Loop |
|--------|------|------|
| frame_000–004— 5 frames | 8 fps | ✅ |

Trigger: on ground. Subtle coat and posture variation.

---

### Walk / Run — `move_forward/`
| Frame | File | State |
|-------|------|-------|
| 1 | `frame_01_standing` | Neutral upright |
| 2 | `frame_02_liftoff` | Weight shift / lean |
| 3 | `frame_03_intheair` | Airborne stride |
| 4 | `frame_04_moving` | Full sprint, coat trailing — **held while moving** |
| 5 | `frame_05_fall` | Deceleration |
| 6 | `frame_06_land` | Stop / land |

**Playback logic:**
- While key held → play frames 1–4, lock on frame 4
- On key release (only if velocity was above run threshold) → play frames 5–6 once → idle
- SFX: `snd_step2.ogg` fires on frame 3

---

### Dash — `dash/`
| Frames | Rate | Loop | Physics |
|--------|------|------|---------|
| dash_000–003 (4 frames) | 18 fps | ❌ | velX: 700, gravY: 0, duration: 250ms |

Trigger: Space. SFX: `Dash.wav` on frame 0.

---

### Flash Step — `flash_step/`
| Frames | Rate | Loop | Physics |
|--------|------|------|---------|
| frame_0, frame_01–05 (6 frames) | 20 fps | ❌ | velX: 900, gravY: 0, duration: 150ms |

Trigger: B + direction. SFX: `Dash.wav` at 60% volume.
Frame 0-1 is the start of the flash step, frame 2 is played while character moves and frame 3-5 is end of flash step plus player landing on floor.
VFX: **Phaser ghost duplicates at 30% alpha + directional motion blur + full-screen flash on frame 2**

---

### Fly Idle (Hover) — `fly/fly_idle/`
| Frames | Rate | Loop |
|--------|------|------|
| fly_idle_01–02 (2 frames) | 4 fps | ✅ |

Trigger: Shift held, airborne, **no directional input**. Stamina: unlimited (testing).
SFX: ❌ missing — needs ambient energy hum loop.
VFX: Cyan particle trail emitter attached to feet.

---

### Fly Forward — `fly/`
| Frames | Rate | Loop |
|--------|------|------|
| fly_forward (1 frames) | 4 fps | ✅ |

Trigger: Shift held, airborne, *up directional input**. Stamina: unlimited (testing).
SFX: ❌ missing — needs ambient energy hum loop.
VFX: Cyan particle trail emitter attached to feet.


### Fly Up — `fly/`
| Frames | Rate | Loop |
|--------|------|------|
| fly_up (1 frames) | 4 fps | ✅ |

Trigger: Shift held, airborne, *up directional input**. Stamina: unlimited (testing).
SFX: ❌ missing — needs ambient energy hum loop.
VFX: Cyan particle trail emitter attached to feet.


### Fly Down — `fly/`
| Frames | Rate | Loop |
|--------|------|------|
| fly_down (1 frames) | 4 fps | ✅ |

Trigger: Shift held, airborne, *up directional input**. Stamina: unlimited (testing).
SFX: ❌ missing — needs ambient energy hum loop.
VFX: Cyan particle trail emitter attached to feet.

### Fly Hurt — `fly/`
| Frames | Rate | Loop |
|--------|------|------|
| fly_hurt (1 frames) | 4 fps | ✅ |

Trigger: Shift held, airborne, *player takes damage**.
SFX: ❌ missing — needs ambient energy hum loop.
VFX: Cyan particle trail emitter attached to feet.

---

### Fly Fast — `fly/`
| Frames | Rate | Loop | Physics |
|--------|------|------|---------|
| fly_fast_01–05 (5 frames) | 14 fps | ✅ | velX: 600, gravY: 0 |

Trigger: Shift held + directional input while airborne + speed above 60% max.
VFX: Cyan particle trail emitter attached to feet.
SFX: ❌ missing — needs fly whoosh / energy hum.

---

## Jumping

### Jump Neutral — `jump/jump up/`
| Frames | Rate | Loop | SFX |
|--------|------|------|-----|
| jump_up_01–04 (4 frames) | 12 fps | ❌ | `jump.ogg` on frame 0 |

Trigger: W / Up, no horizontal movement. Transitions to: fall.

---

### Jump + Movement — `jump/jump+movement/`
| Frames | Rate | Notes |
|--------|------|-------|
| 01, 02, 04, 05, 06 — **5 frames** (03 missing on disk) | 12 fps | Keys mapped jm_f1→jm_f5 |

Trigger: W / Up while moving. SFX: `jump.ogg`. Transitions to: fall.

---

### Double Jump — reuses `jump/jump up/`
Same frames as jump neutral at 16 fps. SFX: `double_jump.ogg`. 


### Triple Jump — uses `jump/somersault/`
somersault_1, somersault_2 - **2 frames**


---

### Fall — `jump/jump_fall/`
| Frames | Rate | Loop |
|--------|------|------|
| jump_fall_01–03 (3 frames) | 10 fps | ✅ |

Trigger: velocity Y > 0 and airborne. Land SFX: `JumpLand.ogg` on ground contact.

---

## Wall Movement

### Wall Grab — `wall_jump/wall_grab_01`
Single frame held while player contacts wall airborne + holds direction into wall.

### Wall Jump — `wall_jump/`
| Frames | Rate | Physics |
|--------|------|---------|
| wall_jump_01, wall_jump_02 (2 frames) | 14 fps | velX: away from wall (−400), velY: −900 |

Trigger: W / Up while in wall_grab state. SFX: `jump.ogg`. Transitions to: fall.


## Wall slide - 'wall_jump/wall_slide_01'
Single frame held while player is sliding down wall



---

## Defense

### Guard — `guard/guard_01`
Single frame held while B is pressed (not during dash). Freezes X velocity. Releases to idle.
SFX: ❌ missing — needs shield thud.

### Guard Break — `guard/`
| Frames | Rate | Loop |
|--------|------|------|
| guard_break_01–05_recovery (5 frames) | 10 fps | ❌ |
Trigger: enemy breaks guard. Uncancelable. SFX: ❌ missing.

### Dash Guard — `attack/dash_attacks/dash_guard/`
| Frames | Trigger |
|--------|---------|
| frame_01, frame_02_impact (2 frames) | B pressed **after** or **during** active dash |

---

## Hurt — `hurt/`
| Frames | Rate | Priority |
|--------|------|----------|
| hurt1, hurt2, hurt3_recover (3 frames) | 10 fps | 99 — always interrupts |

SFX: `PlayerHurt.ogg` on frame 0.

---

## Attacks

### V Attack — `attack/punch_combo/` ⭐
> punch_combo sprites used for V input. 8 frames across 3 hits.

| Hit | Frames | Combo advance |
|-----|--------|---------------|
| Hit 1 | 4 frames | V press |
| Hit 2 | 2 frames | V press |
| Hit 3 | 2 frames | V press |

Combo reset delay: 1200ms. SFX: ❌ missing — needs 2–3 punch/kick variants.

---

### Dash Punch — `attack/dash_attacks/dash_punch/`
| Frames | Trigger | Physics |
|--------|---------|---------|
| 0, 01, 02, 03, 04 (5 frames) | V during active dash | velX: 500 |

---

### Forward Attack — `attack/forward_attack/`
| Frames | Trigger |
|--------|---------|
| frame_001–004_hit (4 frames) | Forward + V on ground |

---

### Air Energy Blast — `attack/air_attacks/energy_blast/`
| Frames | Trigger | VFX |
|--------|---------|-----|
| b0, b00–b03_fire, b04_blast, b1 (7 frames) | V while airborne | Golden aura glow |

SFX: `EnemyShot.ogg` on frame 4 (placeholder).

---

### Ice Blast — `attack/ice_blast/`
9 frames + projectile + impact. Trigger: C. SFX: `EnemyShot.ogg` on frame 3 (placeholder).

---

### Ice Floor Attack — `attack/ice_floor_attack/`
4 frames + projectile + impact. Trigger: G. SFX: ❌ missing — needs ice crack/shatter.

---

### Special Energy Attack — `attack/special_energy_attack/`
| Stage | Frames | Trigger | Loop |
|-------|--------|---------|------|
| Charge | special_blast_attack_01–03 | C held | ✅ |
| Fire | special_blast_attack_04–06 | C released | ❌ |
| Cooldown | special_blast_attack_07–08 | after fire | ❌ |
| Projectile | projectile_01–04 | spawned on fire | ✅ |

SFX: ❌ charge needs energy hum loop, fire needs beam SFX.

---

## ⚠️ Missing Sprites
| Animation | Status |
|-----------|--------|
| Wall Slide | No folder yet |
| Somersault | Reference JPEG only |

## ❌ Deferred (not in scope for Level 1)
- Crouch attack
- Ledge grab
- Air recovery
