const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const WORLD_SCALE = 3; 
const WORLD_WIDTH = 3840 * WORLD_SCALE; 
const LORD_SOUL_HEIGHT = 136; // On-screen player height in world px (smaller, proportional to the backgrounds & 3.0–4.5x tile maps)
const LORD_SOUL_FLY_FAST_WIDTH = 300;
const RUN_SPEED = 560;
const RUN_ACCEL_GROUND = 9200;
const RUN_ACCEL_AIR = 5200;
const RUN_DECEL_GROUND = 9800;
const RUN_DECEL_AIR = 2600;
const COYOTE_TIME = 90;
const JUMP_BUFFER_TIME = 120;
const MAX_JUMPS = 3;
const COMBO_WINDOW = 720;
const JUMP_CUT_VELOCITY = -380;
const ENERGY_FULL_CHARGE_MS = 1200;
const CHARGE_STATES = [
  { tint: 0x3fd7ff, particleTint: [0x3fd7ff, 0x176bff, 0xffffff], aura: 0.16 },
  { tint: 0x9b5cff, particleTint: [0x9b5cff, 0x72f7ff, 0xffffff], aura: 0.24 },
  { tint: 0xff4d16, particleTint: [0xff4d16, 0xffc15a, 0xffffff], aura: 0.32 },
  { tint: 0xfff0a8, particleTint: [0xffffff, 0xfff0a8, 0x72f7ff], aura: 0.46 },
];
const DASH_SPEED = 1450;
const DASH_DURATION = 320;
const FLASH_STEP_SPEED = 2050;
const FLASH_STEP_DURATION = 210;
const SOMERSAULT_SPIN_DEGREES = 720;
const COMBO_FLOW = {
  ground: [
    { duration: 300, lock: 170, lunge: 260, hitbox: 140, detune: 80 },
    { duration: 320, lock: 180, lunge: 310, hitbox: 150, detune: 170 },
    { duration: 360, lock: 210, lunge: 340, hitbox: 170, detune: 260 },
    { duration: 720, lock: 470, lunge: 560, hitbox: 330, detune: 420 },
  ],
  air: [
    { duration: 430, lock: 300, lunge: 300, lift: -130, hitbox: 230, detune: 460 },
    { duration: 520, lock: 360, lunge: 360, lift: -70, hitbox: 280, detune: 620 },
  ],
};
const FLY_NORMAL_SPEED = 820;
const FLY_MAX_SPEED = 2200;
const FLY_FAST_THRESHOLD = FLY_MAX_SPEED * 0.65;
const FLY_ACCEL = 3600;
// Bug aliens hover at Lord Soul's chest height, a short gap in front of him, so
// melee swings and energy blasts can both reach them.
const ALIEN_HOVER_GAP = 120;
const ALIEN_HOVER_LIFT = 45;
const ALIEN_BOB = 15;

const A = "assets/";
const V = "?v=" + Date.now();

const LEVEL_SEQUENCE = [
  "london",
  "sewer",
  "dark_forest",
  "demonrealm_map",
  "space_bridge",
  "gunstar_spaceship"
];
let currentLevelIndex = 0;

// ── Story cutscenes (assets/images/cutscenes/) ──
// Art order matches the invasion arc: fleet in space → pyramid over London →
// landing ships unleash demons → Lord Soul rises in the pyramid's beam.
const CUTSCENE_LINES = {
  armada: {
    key: "cutscene_1",
    caption: "DEEP SPACE — The armada closes on Earth. Its holds are full of demons.",
  },
  pyramid: {
    key: "cutscene_2",
    caption: "LONDON, DUSK — A black pyramid splits the sky above the street. Lord Soul walks on, unafraid.",
  },
  invasion: {
    key: "cutscene_3",
    caption: "THE SKY FALLS — Landing ships tear the city open. Demons and spiders pour into the burning streets.",
  },
  ascension: {
    key: "cutscene_5",
    caption: "LORD SOUL AWAKENS — The pyramid's beam finds him, and ancient power floods his veins.",
  },
  londonFalls: {
    key: null,
    title: "LONDON CLEARED",
    caption: "The night falls silent. The pyramid still hangs over London — and Lord Soul walks into the dark.",
  },
  sewerEntry: {
    key: null,
    title: "THE SEWERS",
    caption: "BENEATH LONDON — A rusted grate gives way. Lord Soul drops into the old tunnels, where demons have made their nest.",
  },
  warden: {
    key: null,
    title: "THE SEWER WARDEN",
    caption: "THE DEEP TUNNELS — Something vast drags its hammer through the green water.",
  },
  surface: {
    key: "cutscene_4",
    caption: "THE SURFACE — The tunnels fall silent behind him. Lord Soul rises back into the night air over London.",
  },
};

// ── LEVEL 1 — LONDON: one level made of three painted scenes ────────────────
// Scene 1 → 2 → 3 play in order inside the same level. Each scene tiles its
// 1280x720 painted backdrop 3x across a 3-screen world (camera follows the
// player) + invisible road collider at groundY + 3 enemy waves, one per screen.
// Cutscenes play before each scene so the waves match the story beats.
const IMAGE_LEVEL_BG_TILES = 3;
const IMAGE_LEVELS = {
  london: {
    scenes: [
      {
        key: "london_1",
        part: 1,
        bgKey: "bg_london_street",
        music: "level1",
        title: "SCENE 1 / 3 — LONDON STREET: RED SKY",
        groundY: 596,
        spawnX: 150,
        introCutscenes: [CUTSCENE_LINES.armada, CUTSCENE_LINES.pyramid],
        waves: [
          // First contact: alien scouts and spider drones probe the street
          [{ kind: "walker", side: "right" }, { kind: "walker", side: "left" }, { kind: "walker", side: "right" }],
          [{ kind: "alien", side: "right" }, { kind: "walker", side: "left" }, { kind: "walker", side: "right" }, { kind: "spider", side: "right" }],
          [{ kind: "demon", variant: 1, side: "right" }, { kind: "alien", side: "left" }, { kind: "walker", side: "right" }, { kind: "walker", side: "left" }],
        ],
      },
      {
        key: "london_2",
        part: 2,
        bgKey: "bg_london_westminster",
        music: "level1",
        title: "SCENE 2 / 3 — WESTMINSTER: FALLEN SKY",
        groundY: 582,
        spawnX: 150,
        introCutscenes: [CUTSCENE_LINES.invasion],
        waves: [
          // Landing ships disgorge spiders and demons on Westminster
          [{ kind: "spider", side: "right" }, { kind: "spider", side: "left" }, { kind: "walker", side: "right" }],
          [{ kind: "demon", variant: 1, side: "right" }, { kind: "demon", variant: 2, side: "left" }, { kind: "alien", side: "right" }, { kind: "walker", side: "right" }],
          [{ kind: "cyborg", side: "right" }, { kind: "demon", variant: 3, side: "left" }, { kind: "spider", side: "right" }],
        ],
      },
      {
        key: "london_3",
        part: 3,
        bgKey: "bg_london_dark",
        music: "level3",
        title: "SCENE 3 / 3 — DARK STREET: NIGHT SIEGE",
        groundY: 534,
        spawnX: 150,
        introCutscenes: [CUTSCENE_LINES.ascension],
        outroCutscenes: [CUTSCENE_LINES.londonFalls],
        waves: [
          // Lord Soul, newly awakened, holds the dark street against the full swarm
          [{ kind: "alien", side: "right" }, { kind: "alien", side: "left" }, { kind: "spider", side: "right" }, { kind: "spider", side: "left" }],
          [{ kind: "demon", variant: 2, side: "left" }, { kind: "demon", variant: 3, side: "right" }, { kind: "cyborg", side: "right" }],
          [{ kind: "alien_large", side: "right" }, { kind: "cyborg", side: "left" }, { kind: "demon", variant: 3, side: "right" }, { kind: "walker", side: "right" }, { kind: "walker", side: "left" }],
        ],
      },
    ],
  },
};


const SPRITES = {
  idle: ["frame_000", "frame_001", "frame_002", "frame_003", "frame_004"].map((name) => ({
    key: `idle_${name}`,
    path: `${A}sprites/L-soul/Idle/${name}.png${V}`,
  })),
  run: [
    "frame_01_standing",
    "frame_02_liftoff",
    "frame_03_intheair",
    "frame_04_moving",
    "frame_05_fall",
    "frame_06_land",
  ].map((name) => ({ key: `run_${name}`, path: `${A}sprites/L-soul/move_forward/${name}.png${V}` })),
  jumpNeutral: ["jump_up_01", "jump_up_02", "jump_up_03", "jump_up_04"].map((name) => ({
    key: `jump_${name}`,
    path: `${A}sprites/L-soul/jump/jump%20up/${name}.png${V}`,
  })),
  jumpMove: ["jump_up_01", "jump_up_02", "jump_up_04", "jump_up_05", "jump_up_06"].map((name) => ({
    key: `jump_move_${name}`,
    path: `${A}sprites/L-soul/jump/jump+movement/${name}.png${V}`,
  })),
  fall: ["jump_fall_01", "jump_fall_02", "jump_fall_03"].map((name) => ({
    key: `fall_${name}`,
    path: `${A}sprites/L-soul/jump/jump_fall/${name}.png${V}`,
  })),
  somersault: ["somersault_1", "somersault_2"].map((name) => ({
    key: `somersault_${name}`,
    path: `${A}sprites/L-soul/jump/somersault/${name}.png${V}`,
  })),
  dash: ["dash_000", "dash_001", "dash_002", "dash_003"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/dash/${name}.png${V}`,
  })),
  flash: ["frame_0", "frame_01", "frame_02", "frame_03", "frame_04", "frame_05"].map((name) => ({
    key: `flash_${name}`,
    path: `${A}sprites/L-soul/flash_step/${name}.png${V}`,
  })),
  flyIdle: ["fly_idle_01", "fly_idle_02"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/fly_idle/${name}.png${V}`,
  })),
  flyFast: ["fly_fast_01", "fly_fast_02", "fly_fast_03", "fly_fast_04", "fly_fast_05"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/${name}.png${V}`,
  })),
  flyDirectional: ["fly_forward", "fly_up", "fly_down", "fly_air_hurt"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/${name}.png${V}`,
  })),
  wall: ["wall_grab_01", "wall_jump_01", "wall_jump_02_jump", "wall_slide_01"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/wall_jump/${name}.png${V}`,
  })),
  guard: ["guard_01", "guard_break_01", "guard_break_02", "guard_break_03", "guard_break_04", "guard_break_05_recovery"].map(
    (name) => ({ key: name, path: `${A}sprites/L-soul/guard/${name}.png${V}` }),
  ),
  hurt: ["hurt1", "hurt2", "hurt3_recover"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/hurt/${name}.png${V}`,
  })),
  combo1: ["hit1_jab1", "hit1_jab2", "hit1_jab3", "hit1_jab4"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png${V}`,
  })),
  combo2: ["hit2_1", "hit2_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png${V}`,
  })),
  combo3: ["hit3_1", "hit3_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png${V}`,
  })),
  combo4: ["hit4_melee7_01", "hit4_melee7_02", "hit4_melee7_03", "hit4_melee7_04"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png${V}`,
  })),
  airCombo1: ["air_punch_hit1_1", "air_punch_hit1_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/air_attacks/punch_air/${name}.png${V}`,
  })),
  airCombo2: ["air_punch_hit2_1", "air_punch_hit2_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/air_attacks/punch_air/${name}.png${V}`,
  })),
  airBlast: ["b01", "b02", "b03_fire", "b04_blast_projectile"].map((name) => ({
    key: `air_${name}`,
    path: `${A}sprites/L-soul/attack/air_attacks/energy_blast_air/${name}.png${V}`,
  })),
  iceBlast: [
    "ice_blast_01",
    "ice_blast_02",
    "ice_blast_03",
    "ice_blast_04",
    "ice_blast_05",
    "ice_blast_06",
    "ice_blast_07",
    "ice_blast_08",
    "ice_blast_09",
  ].map((name) => ({ key: name, path: `${A}sprites/L-soul/attack/ice_blast/${name}.png${V}` })),
  iceFloor: ["ice_slide_01", "ice_slide_02", "ice_slide_03", "ice_slide_04"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/ice_floor_attack/${name}.png${V}`,
  })),
  energyCharge: ["special_blast_attack_01", "special_blast_attack_02", "special_blast_attack_03"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/1.charge/${name}.png${V}`,
  })),
  energyFire: ["special_blast_attack_04", "special_blast_attack_05", "special_blast_attack_06"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/2.fire/${name}.png${V}`,
  })),
  energyOneHand: ["1hb_01", "1hb_02", "1hb_03", "1hb_04", "1hb_05"].map((name) => ({
    key: `1hb_${name}`,
    path: `${A}sprites/L-soul/attack/energy_blast_one_hand/${name}.png${V}`,
  })),
  energyProjectile: [
    "special_blast_attack_projectile_01",
    "special_blast_attack_projectile_02",
    "special_blast_attack_projectile_03",
    "special_blast_attack_projectile_04",
  ].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/special_blast_projectile_animation/${name}.png${V}`,
  })),
  dodge: ["frame_001", "frame_002"].map((name) => ({
    key: `dodge_${name}`,
    path: `${A}sprites/L-soul/dodge/${name}.png${V}`,
  })),

  cyborg_idle: ["sprite_001", "sprite_002"].map(n => ({ key: `cyborg_idle_${n}`, path: `${A}sprites/Enemies/cyborg/idle/${n}.png${V}` })),
  cyborg_run: ["sprite_004", "sprite_005", "sprite_006", "sprite_007", "sprite_008"].map(n => ({ key: `cyborg_run_${n}`, path: `${A}sprites/Enemies/cyborg/run/${n}.png${V}` })),
  cyborg_attack: ["melee_01_left_punch", "melee_02_right_punch", "melee_03_uppercut", "melee_04_kick"].map(n => ({ key: `cyborg_attack_${n}`, path: `${A}sprites/Enemies/cyborg/attack/${n}.png${V}` })),
  cyborg_hurt: ["hurt1", "hurt2", "death"].map(n => ({ key: `cyborg_hurt_${n}`, path: `${A}sprites/Enemies/cyborg/hurt/${n}.png${V}` })),
  
  demon_walk: ["walk_01", "walk_02", "walk_03", "walk_04", "walk_05"].map(n => ({ key: `demon_walk_${n}`, path: `${A}sprites/Enemies/demon_grunt/walk/${n}.png${V}` })),
  demon_attack: ["melee_01", "melee_02", "melee_03"].map(n => ({ key: `demon_attack_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/melee_attack/${n}.png${V}` })),
  demon_barge: ["barge_01", "barge_02", "barge_03", "barge_04", "barge_05"].map(n => ({ key: `demon_barge_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/barge_attack/${n}.png${V}` })),
  
  spider_idle: ["idle", "idle_02"].map(n => ({ key: `spider_idle_${n}`, path: `${A}sprites/Enemies/robot_spider/${n}.png${V}` })),
  spider_shoot: ["shoot_01", "shoot_02", "shoot_03", "shoot_04"].map(n => ({ key: `spider_shoot_${n}`, path: `${A}sprites/Enemies/robot_spider/shoot/${n}.png${V}` })),
  spider_hurt: ["hurt_01", "hurt_02", "hurt_03"].map(n => ({ key: `spider_hurt_${n}`, path: `${A}sprites/Enemies/robot_spider/hurt/${n}.png${V}` })),
  
  alien_fly: ["1", "2", "3", "4", "5", "6", "7", "8"].map(n => ({ key: `alien_fly_${n}`, path: `${A}sprites/Enemies/alien-flying-enemy/sprites/alien-enemy-flying${n}.png${V}` })),
  demon_hammer: ["hammer_hit_01", "hammer_hit_02", "hammer_hit_03", "hammer_hit_04"].map(n => ({ key: `demon_hammer_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/hammer_attack/${n}.png${V}` })),
};

const AUDIO = {
  title: `${A}audio/music/Original_Sountrack/IntoDarkness_ThemeSong_Moonlit_Gate.mp3`,
  level1: `${A}audio/music/Original_Sountrack/Levels/Level1_Dark_City.ogg`,
  level2: `${A}audio/music/Original_Sountrack/Levels/Level2_DarkForgottenRuins.mp3`,
  level3: `${A}audio/music/Original_Sountrack/Levels/Level3_DarkNeonShadows.mp3`,
  boss_music: `${A}audio/music/Original_Sountrack/Boss_Theme_Music.ogg`,
  jump: `${A}audio/sfx/jump.ogg`,
  doubleJump: `${A}audio/sfx/double_jump.ogg`,
  land: `${A}audio/sfx/JumpLand.ogg`,
  dash: `${A}audio/sfx/Dash.wav`,
  footstep: `${A}audio/sfx/snd_step2.ogg`,
  hurt: `${A}audio/sfx/PlayerHurt.ogg`,
  shoot: `${A}audio/sfx/EnemyShot.ogg`,
  blastHit: `${A}audio/sfx/BlastHit.ogg`,
  enemyDeath: `${A}audio/sfx/EnemyDeath.ogg`,
  bossDeath: `${A}audio/sfx/BossDeath.ogg`,
  doorSwitch: `${A}audio/sfx/door_switch.wav`,
  select: `${A}audio/sfx/select.ogg`,
  gameOver: `${A}audio/sfx/GameOver.ogg`,
};


// ── Lord Soul v2: the new character, sliced from the Gemini sheets by
// scripts/slice_lord_soul_v2.py into assets/sprites/lord_soul_v2/<group>/ ──
// Most groups use frame_00.png ... frame_NN.png with the count below. The
// hand-organised folders in V2_FILES use their own file names: the walk folder
// is the "run" cycle, sprint is sprint_01..sprint_10 (a loop), the combo folders
// mix pose frames and *_hit frames, and airCombo1 holds one flying kick.
// Later sheets were sliced by hand into _frames/: green charge (charge_0..5)
// fills energyCharge + energyChargeFull, green beam (beam_0..5) fills energyFire,
// purple strike (pstrike_0..5) fills energyOneHand, purple blast (pblast_0..5)
// fills airBlast, and the teleport sheet (teleport_0..7) fills flashStep.
const V2_FILES = {
  run: { dir: "walk", files: ["frame_01.png", "frame_001.png", "frame_03.png", "frame_04.png", "frame_05.png"] },
  sprint: { dir: "sprint", files: ["sprint_01.png", "sprint_02.png", "sprint_03.png", "sprint_04.png", "sprint_05.png", "sprint_06.png", "sprint_07.png", "sprint_08.png", "sprint_09.png", "sprint_10.png"] },
  combo1: { dir: "combo1", files: ["frame_00.png", "frame_01_hit.png", "frame_02.png", "frame_03_hit.png", "frame_04.png", "frame_05_hit.png"] },
  combo2: { dir: "combo2", files: ["frame_00.png", "frame_01_hit.png", "frame_02.png", "frame_03_hit.png", "frame_04.png", "frame_05_hit.png"] },
  combo3: { dir: "combo3", files: ["frame_00.png", "frame_01_hit.png"] },
  combo4: { dir: "combo4", files: ["frame_00_hit.png", "frame_01_hit.png"] },
  airCombo1: { dir: "airCombo1", files: ["frame_02 2.png"] },
};
const V2_ANIMS = {
  idle: 6, guard: 6, run: 5, dash: 4, sprint: 10, flashStep: 8, jumpNeutral: 4, jumpMove: 4, fall: 2,
  somersault: 6, dodge: 2, guardBreak: 2, hurt: 1, combo1: 6, combo2: 6, combo3: 2, combo4: 2,
  airCombo1: 1, airBlast: 6, iceBlast: 1, iceFloor: 1, energyCharge: 3,
  energyChargeFull: 2, energyFire: 6, energyOneHand: 6,
};
// The v2 combo folders mark their real hit frames with the `_hit` suffix
// (combo1: frame_01_hit, frame_03_hit, frame_05_hit). The melee hitbox is
// switched on only for those frames, so one combo press lands each marked hit.
const V2_HIT_FRAMES = {};
Object.entries(V2_FILES).forEach(([group, { files }]) => {
  const hits = files.map((file, i) => (file.includes("_hit") ? i : -1)).filter((i) => i >= 0);
  if (hits.length) V2_HIT_FRAMES[group] = hits;
});
const SPRITES_V2 = {};
Object.entries(V2_ANIMS).forEach(([group, count]) => {
  const custom = V2_FILES[group];
  const dir = custom ? custom.dir : group;
  const files = custom ? custom.files : Array.from({ length: count }, (_, i) => `frame_${String(i).padStart(2, "0")}.png`);
  SPRITES_V2[group] = files.map((file, i) => ({
    key: `ls2_${group}_${i}`,
    path: `${A}sprites/lord_soul_v2/${dir}/${encodeURIComponent(file)}${V}`,
  }));
});

function flattenSprites() {
  return Object.values(SPRITES).flat();
}

// ── Playable characters ─────────────────────────────────────────────────────
// "original" = the first L-Soul sprite set (assets/sprites/L-soul).
// "v2" = the new hand-drawn Lord Soul set (assets/sprites/lord_soul_v2).
// Both are picked on the title screen and never share frames.
const CHARACTER_ORDER = ["original", "v2"];
const CHARACTERS = {
  original: {
    id: "original",
    name: "L-SOUL",
    tag: "ORIGINAL",
    idleTexture: "idle_frame_000",
    previewAnim: "preview_original",
    flyUpTexture: "fly_up",
    flyDownTexture: "fly_down",
    frames: SPRITES,
    singleAnims: {
      fly_forward: ["fly_forward"],
      wall_slide: ["wall_slide_01"],
      wall_grab: ["wall_grab_01"],
      wall_jump: ["wall_jump_01", "wall_jump_02_jump"],
    },
  },
  v2: {
    id: "v2",
    name: "LORD SOUL",
    tag: "NEW LOOK",
    idleTexture: "ls2_idle_0",
    previewAnim: "preview_v2",
    flyUpTexture: "ls2_jumpNeutral_0",
    flyDownTexture: "ls2_fall_1",
    frames: SPRITES_V2,
    // The new sheets have no flight or wall poses. These v2 frames stand in.
    singleAnims: {
      fly_forward: ["ls2_jumpNeutral_1"],
      wall_slide: ["ls2_fall_0"],
      wall_grab: ["ls2_jumpNeutral_0"],
      wall_jump: ["ls2_somersault_1", "ls2_somersault_2", "ls2_somersault_3", "ls2_somersault_4"],
    },
  },
};
let selectedCharacterId = "v2";

// Move animations per character: key -> [frame group, fps, repeat, optional frame indices].
// "original" keeps the timings of the first character. "v2" uses the hand-organised
// frames (see V2_FILES above): the walk folder is the run cycle, sprint is the
// 10-frame loop, and each heavy blast holds its fire pose for the full move lock.
const CHARACTER_ANIMS = {
  original: {
    idle: ["idle", 8, -1],
    run: ["run", 12, 0],
    dodge: ["dodge", 10, 0],
    jump_neutral: ["jumpNeutral", 12, 0],
    jump_move: ["jumpMove", 12, 0],
    fall: ["fall", 10, -1],
    somersault: ["somersault", 28, 0],
    dash: ["dash", 18, 0],
    flash_step: ["flash", 20, 0],
    fly_idle: ["flyIdle", 4, -1],
    fly_fast: ["flyFast", 14, -1],
    guard: ["guard", 1, -1, [0]],
    guard_break: ["guard", 10, 0],
    hurt: ["hurt", 10, 0],
    combo1: ["combo1", 18, 0],
    combo2: ["combo2", 16, 0],
    combo3: ["combo3", 13, 0],
    combo4: ["combo4", 8, 0],
    air_combo1: ["airCombo1", 10, 0],
    air_combo2: ["airCombo2", 9, 0],
    air_blast: ["airBlast", 12, 0],
    ice_blast: ["iceBlast", 14, 0],
    ice_floor: ["iceFloor", 12, 0],
    energy_charge: ["energyCharge", 8, -1],
    energy_fire: ["energyFire", 14, 0],
    energy_one_hand: ["energyOneHand", 18, 0],
  },
  v2: {
    idle: ["idle", 6, -1],
    run: ["run", 10, -1],            // walk folder cycle while building speed
    sprint: ["sprint", 20, -1],       // top-speed 10-frame sprint loop
    dodge: ["dodge", 5, 0],
    jump_neutral: ["jumpNeutral", 12, 0],
    jump_move: ["jumpMove", 12, 0],
    fall: ["fall", 6, -1],
    somersault: ["somersault", 24, 0],   // 6-frame somersault, 250 ms like the old 720 spin
    dash: ["dash", 13, 0],            // 4 frames over DASH_DURATION (320 ms)
    flash_step: ["flashStep", 38, 0], // 8 teleport frames, 210 ms (FLASH_STEP_DURATION)
    fly_idle: ["fall", 4, -1],
    fly_fast: ["sprint", 12, -1],
    guard: ["guard", 4, -1],
    guard_break: ["guardBreak", 4, 0],
    hurt: ["hurt", 1, 0],
    combo1: ["combo1", 15, 0],   // jab, jab, right straight (6 frames, 400 ms)
    combo2: ["combo2", 15, 0],   // left hook, kick, kick (6 frames, 400 ms)
    combo3: ["combo3", 8, 0],    // hook
    combo4: ["combo4", 5, 0],    // heavy energy punches
    air_combo1: ["airCombo1", 3.3, 0], // one flying kick, holds for the 300 ms lock
    air_combo2: ["airCombo1", 2.8, 0], // same kick, holds for the 360 ms lock
    air_blast: ["airBlast", 16, 0],   // 6 frames, ~375 ms (lock 380)
    ice_blast: ["iceBlast", 2.4, 0],  // one fire pose, ~417 ms (lock 420)
    ice_floor: ["iceFloor", 2.5, 0],  // one ground kick pose, ~400 ms (lock 380)
    energy_charge: ["energyCharge", 8, -1],       // 3-frame green orb charge loop
    energy_charge_full: ["energyChargeFull", 8, -1], // 2-frame full-charge loop
    energy_fire: ["energyFire", 12, 0], // 6-frame green beam, ~500 ms (lock 360 / 520)
    energy_one_hand: ["energyOneHand", 20, 0], // 6 frames gather -> purple burst, ~300 ms (lock 300)
  },
};

/**
 * Runtime fix for tilesets whose dimensions aren't multiples of tile size.
 * Pads the texture to the nearest multiple so tile slicing is consistent.
 */
function fixTilesetTexture(scene, key, tileW, tileH) {
  if (!scene.textures.exists(key)) {
    console.warn(`⚠️ fixTilesetTexture: Texture key "${key}" does not exist.`);
    return key;
  }
  
  const texture = scene.textures.get(key);
  const source = texture.getSourceImage();
  
  if (!source || !source.width || !source.height) {
    console.warn(`⚠️ fixTilesetTexture: Source image for "${key}" is invalid.`);
    return key;
  }
  
  // Calculate padded dimensions to the next multiple of tile size
  const newW = Math.ceil(source.width / tileW) * tileW;
  const newH = Math.ceil(source.height / tileH) * tileH;

  // If already correct, return original key
  if (source.width === newW && source.height === newH) return key;

  const fixedKey = `${key}_fixed_${tileW}x${tileH}`;
  // Don't recreate if it already exists
  if (scene.textures.exists(fixedKey)) return fixedKey;

  try {
    const canvas = scene.textures.createCanvas(fixedKey, newW, newH);
    canvas.context.drawImage(source, 0, 0);
    canvas.refresh();
    console.log(`%c 🔧 Padded tileset: ${key} (${source.width}x${source.height}) -> ${fixedKey} (${newW}x${newH}) `, "background: #222; color: #00ffaa;");
    return fixedKey;
  } catch (err) {
    console.error(`❌ fixTilesetTexture failed for "${key}":`, err);
    return key;
  }
}

class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    this.load.image("cover", `${A}into_darkness_cover_plain.png${V}`);
    this.load.image("title_bg", `${A}into_the_darkness_background.png${V}`);
    this.load.image("title_logo", `${A}into_the_darkness_logo_transparent.png${V}`);
    this.load.image("background", `${A}background.png${V}`);
    
    // gunstar_spaceship — warped + gunstar + rocky_pass packs
    this.load.image("GUNSTAR-HEROES",             `${A}tilesets/GUNSTAR-HEROES.png${V}`);
    this.load.image("mars_back",                  `${A}tilesets/mars_back.png${V}`);
    this.load.image("gunstar-heroes-assets_053",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_053.png${V}`);
    this.load.image("gunstar-heroes-assets_054",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_054.png${V}`);
    this.load.image("gunstar-heroes-assets_050",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_050.png${V}`);
    this.load.image("gunstar-heroes-assets_028",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_028.png${V}`);
    this.load.image("gunstar-heroes-assets_030",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_030.png${V}`);
    this.load.image("gunstar-heroes-assets_004",  `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_004.png${V}`);
    this.load.image("77187",                      `${A}tilesets/warped/77187.png${V}`);
    this.load.image("77201",                      `${A}tilesets/warped/77201.png${V}`);
    this.load.image("77217",                      `${A}tilesets/warped/77217.png${V}`);
    this.load.image("middleground-no-fungus",     `${A}tilesets/warped/middleground-no-fungus.png${V}`);
    this.load.image("middleground",               `${A}tilesets/warped/middleground.png${V}`);
    this.load.image("tilesets",                   `${A}tilesets/warped/tilesets.png${V}`);
    this.load.image("walls",                      `${A}tilesets/warped/walls.png${V}`);
    this.load.image("near",                       `${A}tilesets/rocky_pass/near.png${V}`);

    // dark_forest — HauntedForest pack
    const H = `${A}tilesets/HauntedForest/Layers/`;
    this.load.image("back-tileset",  `${H}back-tileset.png`);
    this.load.image("back",          `${H}back.png`);
    this.load.image("middle",        `${H}middle.png`);
    this.load.image("props",         `${H}props.png`);
    this.load.image("tileset-old",   `${H}tileset-old.png`);
    this.load.image("tree-2",        `${H}tree-2.png`);
    this.load.image("water-tileset", `${H}water-tileset.png`);
    this.load.image("tileset",       `${H}tileset.png`);
    this.load.image("Neo Geo _ NGCD - Metal Slug 2 _ Metal Slug X - Stages - Mission 1 (X)", `${A}tilesets/Neo Geo _ NGCD - Metal Slug 2 _ Metal Slug X - Stages - Mission 1 (X).png${V}`);

    // city_roofs / city_part2 / slug_1 / demonrealm_map / space_bridge — real Invasion26 tilesets
    // Keys match ts.name in each TMJ exactly (see game_asset_paths.json).
    this.load.image("sewer_front",                `${A}tilesets/sewer/sewer_front.png${V}`);
    this.load.image("sewer_mid",                  `${A}tilesets/sewer/sewer_mid.png${V}`);
    this.load.image("sewer_tiles",                `${A}tilesets/sewer/sewer_tiles.png${V}`);
    this.load.image("cave_parallax_layers",       `${A}tilesets/level3/cave_parallax_layers.png${V}`);
    this.load.image("parallax_background_layers", `${A}tilesets/level3/parallax_background_layers.png${V}`);
    this.load.image("underground_cave_tileset",   `${A}tilesets/level3/underground_cave_tileset.png${V}`);
    this.load.image("urban_gothic_tileset",       `${A}tilesets/level3/urban_gothic_tileset.png${V}`);
    this.load.image("Gemini_Generated_Image_sunmzisunmzisunm", `${A}tilesets/Gemini_Generated_Image_sunmzisunmzisunm.png${V}`);
    this.load.image("Pixel_art_tilemap_horror_platformer_202606012356", `${A}tilesets/Pixel_art_tilemap_horror_platformer_202606012356.jpeg${V}`);
    this.load.image("MSlug3_UndegroundM1",        `${A}tilesets/MSlug3_UndegroundM1.png${V}`);
    this.load.image("frame_000",                  `${A}tilesets/level2/frame_000.png${V}`);
    this.load.image("frame_053",                  `${A}tilesets/level2/frame_053.png${V}`);
    this.load.image("sheey",                      `${A}tilesets/level2/sheey.png${V}`);
    this.load.image("demonrealm",                 `${A}tilesets/demonrealm.png${V}`);
    this.load.image("Gemini_Generated_Image_3c1die3c1die3c1d", `${A}tilesets/Gemini_Generated_Image_3c1die3c1die3c1d.png${V}`);

    // London alien-invasion backdrop art for the image-background levels
    this.load.image("bg_london_street",       `${A}level1.png${V}`);
    this.load.image("bg_london_westminster",  `${A}level1_part2.png${V}`);
    this.load.image("bg_london_dark",         `${A}London_street_alien_demon_invasion_202607010239.jpeg${V}`);

    // Story cutscenes from assets/images/cutscenes/
    this.load.image("cutscene_1", `${A}images/cutscenes/1.png${V}`);
    this.load.image("cutscene_2", `${A}images/cutscenes/2.png${V}`);
    this.load.image("cutscene_3", `${A}images/cutscenes/3.png${V}`);
    this.load.image("cutscene_4", `${A}4.png${V}`);
    this.load.image("cutscene_5", `${A}images/cutscenes/5.jpeg${V}`);

// Tilemaps
this.load.tilemapTiledJSON("dark_forest", `${A}tilemaps/dark_forest.tmj${V}`);
this.load.tilemapTiledJSON("gunstar_spaceship", `${A}tilemaps/v10_gunstar_heroes_spaceship.tmj${V}`);
this.load.tilemapTiledJSON("city_roofs", `${A}tilemaps/city_roofs.tmj${V}`);
this.load.tilemapTiledJSON("city_part2", `${A}tilemaps/city_part2.tmj${V}`);
this.load.tilemapTiledJSON("slug_1", `${A}tilemaps/slug_1.tmj${V}`);
this.load.tilemapTiledJSON("demonrealm_map", `${A}tilemaps/demonrealm_map.tmj${V}`);
this.load.tilemapTiledJSON("space_bridge", `${A}tilemaps/space_bridge.tmj${V}`);

    this.load.image("boss1", `${A}sprites/Enemies/boss1.png${V}`);
    this.load.image("demon_idle", `${A}sprites/Enemies/demon_grunt/idle.png${V}`);
    
    // Enemy Sprites
    this.load.image("enemy_walker", `${A}sprites/Enemies/alien-walking-enemy/PNG/idle/sprite_001.png${V}`);

    flattenSprites().forEach((sprite) => this.load.image(sprite.key, sprite.path));
    Object.values(SPRITES_V2).flat().forEach((sprite) => this.load.image(sprite.key, sprite.path));
    Object.entries(AUDIO).forEach(([key, path]) => this.load.audio(key, path));
  }

  create() {
    this.scene.start("TitleScene");
  }
}

class TitleScene extends Phaser.Scene {
  constructor() {
    super("TitleScene");
  }

  create() {
    this.cameras.main.setBackgroundColor("#030206");
    
    // Set up background
    const bg = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, "title_bg");
    bg.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    // Set up logo
    const logo = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 40, "title_logo");
    logo.setScale(0.38); // Centered and compact

    // Floating animation for logo
    this.tweens.add({
      targets: logo,
      y: GAME_HEIGHT / 2 - 54,
      duration: 2000,
      yoyo: true,
      repeat: -1,
      ease: "Sine.inOut"
    });

    const fire = this.add.particles(0, 0, "idle_frame_000", {
      x: { min: 0, max: GAME_WIDTH },
      y: { min: GAME_HEIGHT - 80, max: GAME_HEIGHT + 90 },
      lifespan: { min: 1400, max: 3200 },
      speedY: { min: -180, max: -40 },
      speedX: { min: -28, max: 28 },
      scale: { start: 0.13, end: 0 },
      alpha: { start: 0.34, end: 0 },
      tint: [0xff3b16, 0xb31214, 0xffba4a],
      blendMode: "ADD",
      quantity: 4,
      frequency: 70,
    });
    fire.setDepth(2);

    this.add
      .text(GAME_WIDTH / 2, 480, "A sorrow-burning gate waits beneath the city.", {
        fontFamily: "Georgia, serif",
        fontSize: "24px",
        color: "#d8a36f",
        stroke: "#050204",
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setAlpha(0.86);

    const prompt = this.add
      .text(GAME_WIDTH / 2, 590, "PRESS ENTER", {
        fontFamily: "Georgia, serif",
        fontSize: "28px",
        color: "#ffe6bf",
        stroke: "#220306",
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: prompt, alpha: 0.32, duration: 850, yoyo: true, repeat: -1 });

    // ── Character select: the original L-Soul or the new Lord Soul ──
    if (!this.anims.exists("preview_original")) {
      this.anims.create({
        key: "preview_original",
        frames: SPRITES.idle.map((f) => ({ key: f.key })),
        frameRate: 7,
        repeat: -1,
      });
    }
    if (!this.anims.exists("preview_v2")) {
      this.anims.create({
        key: "preview_v2",
        frames: SPRITES_V2.idle.map((f) => ({ key: f.key })),
        frameRate: 6,
        repeat: -1,
      });
    }

    this.add
      .text(GAME_WIDTH / 2, 636, "A / D  or  LEFT / RIGHT  —  CHANGE CHARACTER", {
        fontFamily: "Georgia, serif",
        fontSize: "16px",
        color: "#b9997a",
        stroke: "#050204",
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setAlpha(0.9);

    this.selectedLabel = this.add
      .text(GAME_WIDTH / 2, 664, "", {
        fontFamily: "Georgia, serif",
        fontSize: "20px",
        color: "#ffcf8a",
        stroke: "#220306",
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    this.cards = CHARACTER_ORDER.map((id, index) => {
      const character = CHARACTERS[id];
      const cx = index === 0 ? 210 : GAME_WIDTH - 210;
      const cy = 566;
      const panel = this.add
        .rectangle(cx, cy, 310, 226, 0x0a0710, 0.8)
        .setStrokeStyle(3, 0x3a2a4a, 0.8)
        .setInteractive({ useHandCursor: true });
      panel.on("pointerdown", (_pointer, _x, _y, event) => {
        if (event) event.stopPropagation();
        this.selectCharacter(index);
      });
      const sprite = this.add.sprite(cx, cy - 18, character.idleTexture);
      sprite.setScale(140 / Math.max(1, sprite.height));
      sprite.play(character.previewAnim);
      const name = this.add
        .text(cx, cy + 74, character.name, {
          fontFamily: "Georgia, serif",
          fontSize: "22px",
          color: "#ffe6bf",
          stroke: "#070209",
          strokeThickness: 4,
          fontStyle: "bold",
        })
        .setOrigin(0.5);
      const tag = this.add
        .text(cx, cy + 98, character.tag, {
          fontFamily: "Georgia, serif",
          fontSize: "15px",
          color: "#ffb347",
          stroke: "#070209",
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      return { panel, sprite, name, tag };
    });

    this.selectCharacter(Math.max(0, CHARACTER_ORDER.indexOf(selectedCharacterId)), false);

    const cycle = (step) => {
      const current = Math.max(0, CHARACTER_ORDER.indexOf(selectedCharacterId));
      this.selectCharacter((current + step + CHARACTER_ORDER.length) % CHARACTER_ORDER.length);
    };
    this.input.keyboard.on("keydown-LEFT", () => cycle(-1));
    this.input.keyboard.on("keydown-A", () => cycle(-1));
    this.input.keyboard.on("keydown-RIGHT", () => cycle(1));
    this.input.keyboard.on("keydown-D", () => cycle(1));

    this.titleMusic = this.sound.add("title", { loop: true, volume: 0.45 });
    this.titleMusic.play();
    const start = () => {
      if (this.titleMusic) this.titleMusic.stop();
      this.sound.play("jump", { volume: 0.5 });
      currentLevelIndex = 0;
      this.scene.start("LevelOneScene");
    };
    this.input.keyboard.once("keydown-ENTER", start);
    this.input.on("pointerdown", (_pointer, currentlyOver) => {
      if (currentlyOver && currentlyOver.length) return; // clicking a card only selects
      start();
    });
  }

  selectCharacter(index, playSound = true) {
    selectedCharacterId = CHARACTER_ORDER[index];
    const character = CHARACTERS[selectedCharacterId];
    this.cards.forEach((card, i) => {
      const on = i === index;
      card.panel.setStrokeStyle(3, on ? 0xffc15a : 0x3a2a4a, on ? 1 : 0.8);
      card.panel.setFillStyle(0x0a0710, on ? 0.88 : 0.5);
      card.sprite.setAlpha(on ? 1 : 0.4);
      card.name.setColor(on ? "#ffe6bf" : "#8d7b90");
      card.tag.setColor(on ? "#ffb347" : "#6b5b70");
    });
    if (this.selectedLabel) {
      this.selectedLabel.setText(`CHARACTER: ${character.name} — ${character.tag}`);
    }
    if (playSound) this.sound.play("select", { volume: 0.35 });
  }
}

class LordSoul {
  constructor(scene, x, y) {
    this.scene = scene;
    this.character = selectedCharacterId;
    const character = CHARACTERS[this.character] || CHARACTERS.v2;
    this.sprite = scene.physics.add.sprite(x, y, character.idleTexture);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDragX(0);
    this.sprite.setMaxVelocity(2500, 1200);
    this.sprite.setDepth(20);
    this.sprite.body.setSize(62, 220);
    this.sprite.body.setOffset(62, 120);

    this.facing = 1;
    this.jumps = 0;
    this.wasGrounded = false;
    this.lockedUntil = 0;
    this.guardHeld = false;
    this.lastWallSide = 0;
    this.isCharging = false;
    this.chargeStartedAt = 0;
    this.lastGroundedAt = 0;
    this.jumpQueuedUntil = 0;
    this.justJumpedUntil = 0;
    this.jumpHeld = false;
    this.nextFlightFxAt = 0;
    this.nextFlightWarpFxAt = 0;
    this.lastChargeStateIndex = -1;
    this.jumpSpinTween = null;
    
    // Combo & Free-Flow Tracking
    this.comboStep = 0;
    this.comboTimer = 0;
    this.airComboStep = 0;
    this.airComboTimer = 0;
    this.lastAttackTime = 0;

    // Melee Hitbox — sits in front of Lord Soul and covers his body height plus a
    // little air above, so standing enemies and low-hovering bug aliens are hit.
    this.attackHitbox = scene.add.rectangle(0, 0, 120, 170, 0xff0000, 0);
    scene.physics.add.existing(this.attackHitbox);
    this.attackHitbox.body.allowGravity = false;
    this.attackHitbox.body.enable = false;
    this.attackHitboxOffCall = null;

    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => {
      this.normalizeFrame();
      this.onAttackFrame();
    });
    this.sprite.on(Phaser.Animations.Events.ANIMATION_COMPLETE, (anim) => this.onAnimationComplete(anim));
    this.normalizeFrame();

    this.health = 100;
    this.isDead = false;
    this.isHurt = false;
  }

  takeHit(damage = 10, sourceX = 0) {
    if (this.isDead || this.isHurt || this.isInvincible) return;

    // Timing checks: If player is actively attacking or charging, they dodge/ignore damage
    const animKey = this.sprite.anims.currentAnim?.key || "";
    const activeAttacks = ["combo1", "combo2", "combo3", "combo4", "air_combo1", "air_combo2", "air_blast", "ice_floor", "energy_fire", "energy_one_hand"];
    if (activeAttacks.includes(animKey) || this.isCharging) {
      // Emit defensive spark visual to show the clean bypass
      this.scene.emitHitParticles(this.sprite.x, this.sprite.y - 80, "energy");
      return; 
    }

    // Guard (B) absorbs the blow: plays the guard_break reaction and only chips health
    if (this.guardHeld) {
      this.guardHeld = false;
      this.health -= 2;
      this.isHurt = true;
      this.lock(this.scene.time.now, 520);
      this.play("guard_break", false);
      this.sprite.body.setVelocity((this.sprite.x > sourceX ? 1 : -1) * 240, -140);
      this.scene.sound.play("hurt", { volume: 0.45 });
      this.scene.triggerDamageFlash(this.sprite, "white");
      this.scene.emitHitParticles(this.sprite.x, this.sprite.y - 60, "energy");
      if (this.health <= 0) this.die();
      else this.scene.time.delayedCall(850, () => { this.isHurt = false; });
      return;
    }
    
    this.health -= damage;
    this.isHurt = true;
    this.lock(this.scene.time.now, 600);
    this.play("hurt", false);
    
    // Stronger Player Knockback
    const kbDir = this.sprite.x > sourceX ? 1 : -1;
    this.sprite.body.setVelocity(kbDir * 600, -450);
    
    this.scene.sound.play("hurt", { volume: 0.6 });
    this.scene.triggerDamageFlash(this.sprite, "red");
    this.scene.cameras.main.shake(300, 0.008);
    
    // Hit Stop on Player
    this.scene.triggerHitStop(150, 1.2);
    
    if (this.health <= 0) {
      this.die();
    } else {
      this.scene.time.delayedCall(1000, () => {
        this.isHurt = false;
      });
    }
  }

  die() {
    this.isDead = true;
    this.sprite.setTint(0x550000);
    this.scene.physics.world.pause();
    if (this.scene.levelMusic) {
      this.scene.levelMusic.stop();
    }
    this.scene.time.delayedCall(1500, () => {
      this.scene.physics.world.resume(); // prevent freeze on restart
      this.scene.scene.restart();
    });
  }

  normalizeFrame() {
    const frame = this.sprite.frame;

    // Uniform character size across every animation. Source frames are already
    // tightly cropped, so scaling to the same on-screen height (LORD_SOUL_HEIGHT)
    // keeps Lord Soul the same size in idle, guard, hurt, attacks, dash and flight
    // (previously guard was ×1.5 and hurt ×1.43, making him balloon mid-combat).
    const H = LORD_SOUL_HEIGHT;
    const targetHeight = H;

    const frameHeight = frame?.realHeight || this.sprite.height || targetHeight;

    const scale = targetHeight / frameHeight;

    this.sprite.setScale(scale * this.facing, scale);
    // Stable hitbox in WORLD pixels. Body.setSize() takes unscaled (source) pixels and
    // multiplies them by the sprite's scale in updateBounds(). Animation frames have very
    // different realHeight/realWidth, so a fixed source size made the physics body pulse
    // between ~166px and ~340px tall on every frame change — Phaser then rejected floor
    // contacts as "tunneling" (overlap > deltaY + bias) and the player fell through the map.
    // Dividing the desired world size by the current scale keeps the collider constant
    // no matter which frame is showing.
    const safeScale = Math.max(0.0001, Math.abs(scale));
    const bodyWorldW = 46;
    const bodyWorldH = H * 0.86;
    this.sprite.body.setSize(bodyWorldW / safeScale, bodyWorldH / safeScale, true);
  }

  play(key, ignoreIfPlaying = true) {
    if (!this.scene.anims.exists(key)) return;
    this.sprite.play(key, ignoreIfPlaying);
    this.normalizeFrame();
  }

  setFacing(direction) {
    if (!direction) return;
    this.facing = direction > 0 ? 1 : -1;
    this.normalizeFrame();
  }

  isLocked(time) {
    return time < this.lockedUntil;
  }

  lock(time, duration) {
    this.lockedUntil = time + duration;
  }

  enableAttackHitbox(activeMs) {
    if (this.attackHitboxOffCall) this.attackHitboxOffCall.remove(false);
    this.attackHitbox.body.enable = true;
    this.attackHitboxOffCall = this.scene.time.delayedCall(activeMs, () => {
      this.attackHitbox.body.enable = false;
      this.attackHitboxOffCall = null;
    });
  }

  disableAttackHitbox() {
    if (this.attackHitboxOffCall) {
      this.attackHitboxOffCall.remove(false);
      this.attackHitboxOffCall = null;
    }
    this.attackHitbox.body.enable = false;
  }

  // v2 combo folders mark their real hit frames with `_hit`. Switch the hitbox
  // on for those frames only, so one combo press lands each marked hit.
  onAttackFrame() {
    if (this.character !== "v2") return;
    const anim = this.sprite.anims.currentAnim;
    const hits = anim && V2_HIT_FRAMES[anim.key];
    if (!hits) return;
    const frame = this.sprite.anims.currentFrame;
    const index = frame ? frame.index - 1 : -1;
    if (hits.includes(index)) {
      this.enableAttackHitbox(1000 / (anim.frameRate || 12) + 15);
    } else {
      this.disableAttackHitbox();
    }
  }

  approach(current, target, maxDelta) {
    if (current < target) return Math.min(current + maxDelta, target);
    if (current > target) return Math.max(current - maxDelta, target);
    return target;
  }

  update(time, delta, controls, walls) {
    const body = this.sprite.body;
    const dt = Phaser.Math.Clamp(delta || 16.67, 1, 34) / 1000;
    const grounded = body.blocked.down || body.touching.down;

    // Reset combos if timer expires
    if (this.comboTimer && time > this.comboTimer) this.comboStep = 0;
    if (this.airComboTimer && time > this.airComboTimer) this.airComboStep = 0;

    // Update Hitbox Position (centred on the body, not above the head)
    this.attackHitbox.x = this.sprite.x + (this.facing * 100);
    this.attackHitbox.y = this.sprite.y - 35;

    const left = controls.left.isDown || controls.a.isDown;
    const right = controls.right.isDown || controls.d.isDown;
    const upPressed = Phaser.Input.Keyboard.JustDown(controls.up) || Phaser.Input.Keyboard.JustDown(controls.w);
    const horizontal = Number(right) - Number(left);
    const wallSide = this.getWallSide(walls);
    const airborne = !grounded;

    if (upPressed) this.jumpQueuedUntil = time + JUMP_BUFFER_TIME;

    if (grounded) {
      this.jumps = 0;
      this.lastWallSide = 0;
      this.lastGroundedAt = time;
      this.jumpHeld = false;
      if (this.jumpSpinTween) {
        this.jumpSpinTween.stop();
        this.jumpSpinTween = null;
      }
      this.sprite.angle = 0;
      if (!this.wasGrounded) this.scene.sound.play("land", { volume: 0.35 });
    }
    this.wasGrounded = grounded;

    if (horizontal) this.setFacing(horizontal);

    if (Phaser.Input.Keyboard.JustDown(controls.hurt)) {
      this.scene.sound.play("hurt", { volume: 0.55 });
      this.lock(time, 360);
      this.play("hurt", false);
      body.setVelocityX(-this.facing * 260);
      return;
    }

    if (this.isLocked(time)) return;

    // --- DODGE / DIVE ROLL (X) ---
    if (Phaser.Input.Keyboard.JustDown(controls.x)) {
      this.scene.sound.play("dash", { volume: 0.45 });
      this.lock(time, 420);
      this.play("dodge", false);
      this.isInvincible = true;
      this.scene.time.delayedCall(420, () => { this.isInvincible = false; });

      // Long leap/roll — far enough to clear an enemy hitbox
      body.setVelocityX(this.facing * 1600);
      if (grounded) body.setVelocityY(-200);
      return;
    }

    // --- MELEE ATTACK (V) ---
    if (Phaser.Input.Keyboard.JustDown(controls.v)) {
      if (grounded) {
        // Ground Combo (1-4)
        this.comboStep = (this.comboStep % 4) + 1;
        const anim = `combo${this.comboStep}`;
        const flow = COMBO_FLOW.ground[this.comboStep - 1];
        // Let the whole combo animation play (all of its `_hit` frames) before
        // control returns, and keep the combo window open after it ends.
        const animMs = this.scene.anims.get(anim)?.duration || flow.duration;
        const lockMs = Math.max(flow.lock, animMs + 20);

        this.lock(time, lockMs);
        this.play(anim, false);

        // Lunge, then stop the slide at the old lock time
        body.setVelocityX(this.facing * flow.lunge);
        this.scene.time.delayedCall(flow.lock, () => {
          if (this.sprite.anims.currentAnim?.key === anim) body.setVelocityX(0);
        });

        // Sound & Hitbox
        this.scene.sound.play("shoot", { volume: 0.4, detune: flow.detune });
        if (this.character === "v2") this.onAttackFrame(); // frame 0 can be a hit frame
        else this.enableAttackHitbox(flow.hitbox);

        this.comboTimer = time + lockMs + COMBO_WINDOW;
      } else {
        // Air Combo (1-2)
        this.airComboStep = (this.airComboStep % 2) + 1;
        const anim = `air_combo${this.airComboStep}`;
        const flow = COMBO_FLOW.air[this.airComboStep - 1];
        
        this.lock(time, flow.lock);
        this.play(anim, false);
        
        // Slight air lunge
        body.setVelocityX(this.facing * flow.lunge);
        body.setVelocityY(Math.min(body.velocity.y, flow.lift));
        
        this.scene.sound.play("shoot", { volume: 0.45, detune: flow.detune });
        this.enableAttackHitbox(flow.hitbox);
        
        this.airComboTimer = time + COMBO_WINDOW;
      }
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(controls.g)) {
      if (grounded) {
        this.lock(time, 380);
        this.play("ice_floor", false);
      } else {
        // Ice blast in the air (G)
        this.lock(time, 420);
        this.play("ice_blast", false);
        this.scene.sound.play("shoot", { volume: 0.45, detune: 160 });
        this.scene.time.delayedCall(120, () => {
          this.scene.spawnEnergyProjectile(this.sprite, this.facing, false, 0.85);
        });
      }
      return;
    }

    // Air blast (tap C while airborne)
    if (airborne && Phaser.Input.Keyboard.JustDown(controls.c)) {
      this.lock(time, 380);
      this.play("air_blast", false);
      this.sprite.body.setVelocityX(this.sprite.body.velocity.x * 0.4);
      this.scene.sound.play("shoot", { volume: 0.5, detune: -60 });
      this.scene.time.delayedCall(120, () => {
        this.scene.spawnEnergyProjectile(this.sprite, this.facing, false, 0.9);
      });
      return;
    }

    if (controls.c.isDown && grounded) {
      if (!this.isCharging) {
        this.isCharging = true;
        this.chargeStartedAt = time;
        // Don't start FX immediately, wait to see if it's a hold
      }
      
      const chargeDuration = time - this.chargeStartedAt;
      if (chargeDuration > 200) {
          if (!this.startedChargeFx) {
              this.startedChargeFx = true;
              this.scene.startEnergyChargeFx(this.sprite);
          }
          const chargePct = Phaser.Math.Clamp(chargeDuration / ENERGY_FULL_CHARGE_MS, 0, 1);
          body.setVelocityX(0);
          // New character: aura stance first, wind-up pose from half charge.
          const chargeAnim = this.character === "v2" && chargePct >= 0.5 ? "energy_charge_full" : "energy_charge";
          this.play(chargeAnim);
          this.scene.updateEnergyChargeFx(this.sprite, this.facing, chargePct, time);
      }
      return;
    }

    if (this.isCharging && Phaser.Input.Keyboard.JustUp(controls.c)) {
      const chargeDuration = time - this.chargeStartedAt;
      this.isCharging = false;
      
      if (chargeDuration < 200) {
          // SINGLE TAP - One handed blast
          this.lock(time, 300);
          this.play("energy_one_hand", false);
          this.scene.sound.play("shoot", { volume: 0.4, detune: 100 });
          this.scene.time.delayedCall(100, () => {
              this.scene.spawnEnergyProjectile(this.sprite, this.facing, false, 0.6); // Small fast projectile
          });
      } else {
          // RELEASE CHARGE
          const chargePct = Phaser.Math.Clamp(chargeDuration / ENERGY_FULL_CHARGE_MS, 0, 1);
          const isFullCharge = chargePct >= 1;
          this.startedChargeFx = false;
          this.scene.releaseEnergyChargeFx(this.sprite, this.facing, isFullCharge);
          this.scene.sound.play("shoot", { volume: isFullCharge ? 0.68 : 0.5, detune: isFullCharge ? -120 : 0 });
          this.lock(time, isFullCharge ? 520 : 360);
          this.play("energy_fire", false);
          this.scene.time.delayedCall(95, () => {
            if (isFullCharge) this.scene.spawnEnergyBeam(this.sprite, this.facing);
            else this.scene.spawnEnergyProjectile(this.sprite, this.facing);
          });
      }
      return;
    }

    if (airborne && wallSide && horizontal === wallSide && body.velocity.y > -80) {
      this.lastWallSide = wallSide;
      body.setVelocityY(Math.min(body.velocity.y, 90));
      body.setVelocityX(0);
      if (upPressed) {
        this.scene.sound.play("jump", { volume: 0.45 });
        this.setFacing(-wallSide);
        body.setVelocity(-wallSide * 470, -840);
        this.lock(time, 260);
        this.play("wall_jump", false);
        return;
      }
      this.play(body.velocity.y > 10 ? "wall_slide" : "wall_grab");
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(controls.space) && !controls.shift.isDown) {
      this.scene.sound.play("dash", { volume: 0.58 });
      body.allowGravity = false;
      body.setVelocity(this.facing * DASH_SPEED, 0);
      this.scene.flashGhost(this.sprite, 7);
      this.scene.time.delayedCall(DASH_DURATION, () => {
        body.allowGravity = true;
      });
      this.lock(time, DASH_DURATION);
      this.play("dash", false);
      return;
    }

    if (Phaser.Input.Keyboard.JustDown(controls.b) && horizontal) {
      this.scene.sound.play("dash", { volume: 0.35 });
      body.allowGravity = false;
      body.setVelocity(this.facing * FLASH_STEP_SPEED, 0);
      this.scene.flashGhost(this.sprite, 10);
      this.scene.time.delayedCall(FLASH_STEP_DURATION, () => {
        body.allowGravity = true;
      });
      this.lock(time, FLASH_STEP_DURATION);
      this.play("flash_step", false);
      return;
    }

    if (controls.b.isDown && grounded) {
      this.guardHeld = true;
      body.setVelocityX(0);
      this.play("guard");
      return;
    }
    this.guardHeld = false;

    if (controls.shift.isDown && airborne) {
      this.updateFlight(controls, horizontal, dt);
      return;
    }

    const canUseGroundJump = grounded || time - this.lastGroundedAt <= COYOTE_TIME;
    const canJump = time <= this.jumpQueuedUntil && (canUseGroundJump || this.jumps < MAX_JUMPS);
    if (canJump) {
      const moving = Boolean(horizontal);
      if (canUseGroundJump) {
        this.jumps = 1;
      } else {
        this.jumps = Math.max(1, this.jumps + 1);
      }
      const isAirJump = this.jumps > 1;
      const isSomersault = this.jumps >= MAX_JUMPS;
      this.jumpQueuedUntil = 0;
      this.jumpHeld = true;
      if (this.jumpSpinTween) {
        this.jumpSpinTween.stop();
        this.jumpSpinTween = null;
      }
      this.sprite.angle = 0;
      body.setVelocityY(isSomersault ? -900 : isAirJump ? -860 : -920);
      this.scene.sound.play(isAirJump ? "doubleJump" : "jump", { volume: 0.52 });
      this.justJumpedUntil = time + 120;
      this.play(isSomersault ? "somersault" : moving ? "jump_move" : "jump_neutral", false);
      // The v2 somersault frames draw the flip themselves; only the original
      // 2-frame somersault needs the extra 720-degree sprite spin.
      if (isSomersault && this.character !== "v2") {
        this.jumpSpinTween = this.scene.tweens.add({
          targets: this.sprite,
          angle: SOMERSAULT_SPIN_DEGREES,
          duration: 240,
          ease: "Cubic.out",
        });
      }
      return;
    }

    if (this.jumpHeld && !controls.up.isDown && !controls.w.isDown && body.velocity.y < JUMP_CUT_VELOCITY) {
      body.setVelocityY(JUMP_CUT_VELOCITY);
      this.jumpHeld = false;
    }

    const targetVelocityX = horizontal * RUN_SPEED;
    if (horizontal) {
      const accel = grounded ? RUN_ACCEL_GROUND : RUN_ACCEL_AIR;
      body.setVelocityX(this.approach(body.velocity.x, targetVelocityX, accel * dt));
    } else if (grounded || Math.abs(body.velocity.x) > 12) {
      const decel = grounded ? RUN_DECEL_GROUND : RUN_DECEL_AIR;
      body.setVelocityX(this.approach(body.velocity.x, 0, decel * dt));
    }

    if (!grounded) {
      if (body.velocity.y > 80) this.play("fall");
      return;
    }

    // On the tick a jump starts the body can still report blocked.down; don't let
    // the grounded idle/run logic stomp the jump animation before he leaves the floor.
    if (time < this.justJumpedUntil) return;

    if (Math.abs(body.velocity.x) > 35) {
      if (horizontal !== 0) {
        if (this.character === "v2") {
          // New character: walk cycle while he builds speed, then the top-speed
          // sprint loop is his fast run.
          this.play(body.velocity.x * horizontal >= RUN_SPEED * 0.85 ? "sprint" : "run", true);
        } else {
          this.play("run", true);
          if (this.sprite.anims.currentFrame && this.sprite.anims.currentFrame.index === 4) {
            this.sprite.anims.pause();
          } else if (!this.sprite.anims.isPlaying) {
            this.sprite.anims.resume();
          }
        }
      } else if (this.character === "v2") {
        this.play("idle", true);
      } else {
        // Playing decelerate frames 5-6 (indices 4 and 5) on release
        if (this.sprite.anims.currentAnim && this.sprite.anims.currentAnim.key === "run") {
          this.sprite.anims.resume();
          if (this.sprite.anims.currentFrame && this.sprite.anims.currentFrame.index >= 6) {
            this.play("idle", true);
          }
        } else {
          this.play("idle", true);
        }
      }
    } else {
      this.play("idle", true);
    }
  }

  updateFlight(controls, horizontal, dt) {
    const body = this.sprite.body;
    body.allowGravity = false;
    const vertical = Number(controls.down.isDown) - Number(controls.up.isDown || controls.w.isDown);

    if (horizontal) {
      const targetSpeed = controls.space.isDown ? FLY_MAX_SPEED : FLY_NORMAL_SPEED;
      const targetVelocity = horizontal * targetSpeed;
      body.setVelocityX(this.approach(body.velocity.x, targetVelocity, FLY_ACCEL * dt));
    } else {
      body.setVelocityX(this.approach(body.velocity.x, 0, FLY_ACCEL * 0.85 * dt));
    }
    body.setVelocityY(vertical * 560);

    const character = CHARACTERS[this.character] || CHARACTERS.v2;
    if (vertical < 0) {
      this.sprite.anims.stop();
      this.sprite.setTexture(character.flyUpTexture);
    } else if (vertical > 0) {
      this.sprite.anims.stop();
      this.sprite.setTexture(character.flyDownTexture);
    } else if (horizontal) {
      this.play(Math.abs(body.velocity.x) > FLY_FAST_THRESHOLD ? "fly_fast" : "fly_forward");
    } else {
      this.play("fly_idle");
    }
    this.scene.updateFlightWarpFx(this.sprite, this.facing, Math.abs(body.velocity.x), this.scene.time.now);
    this.normalizeFrame();
  }

  getWallSide(walls) {
    const bounds = this.sprite.getBounds();
    for (const wall of walls) {
      const wb = wall.getBounds();
      const verticalOverlap = bounds.bottom > wb.top + 12 && bounds.top < wb.bottom - 12;
      if (!verticalOverlap) continue;
      if (Math.abs(bounds.right - wb.left) < 14) return 1;
      if (Math.abs(bounds.left - wb.right) < 14) return -1;
    }
    return 0;
  }

  onAnimationComplete(anim) {
    if (anim.key === "dodge") {
      this.setFacing(-this.facing);
    }
    
    if (["dash", "flash_step", "combo1", "combo2", "combo3", "combo4", "air_combo1", "air_combo2", "air_blast", "ice_blast", "ice_floor", "energy_fire", "energy_one_hand", "guard_break", "hurt", "wall_jump", "somersault", "dodge"].includes(anim.key)) {
      this.play(this.sprite.body.blocked.down ? "idle" : "fall", false);
    }
  }
}

class Enemy {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(x, y, "enemy_walker");
    this.sprite.setDepth(15);
    // Standard scaling for pixel art walker
    if (this.sprite.texture.key === "enemy_walker") {
        // 34x30 source art → ~112x99 world px (shorter than the 136px Lord Soul)
        this.sprite.setScale(3.3);
        this.sprite.body.setSize(30, 28);
        this.sprite.body.setOffset(2, 2);
    }
    this.sprite.body.setCollideWorldBounds(true);

    this.health = 3;
    this.speed = 120;
    this.chaseSpeed = 190;
    this.senseRadius = 720;
    this.loseRadius = 980;
    this.aggroUntil = 0;
    this.facing = -1;
    this.isDead = false;
    this.stunnedUntil = 0;

    // Enemy art is cropped per frame, so animation frames have different sizes.
    // Arcade bodies are anchored to the frame's top-left, so re-centre the body
    // on every frame change: otherwise the body jumps when an attack animation
    // starts (shorter frames push it into the floor and the enemy tunnels
    // through it).
    this.sprite.on(Phaser.Animations.Events.ANIMATION_START, () => this.fitBodyToFrame());
    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.fitBodyToFrame());
  }

  fitBodyToFrame() {
    const body = this.sprite.body;
    if (body) body.setSize(body.sourceWidth, body.sourceHeight, true);
  }

  update(time) {
    if (this.isDead) return;
    
    // Ignore updates while stunned or recovering from knockback
    if (time < this.stunnedUntil) {
      // Apply deceleration to slide to a stop when stunned on ground
      const body = this.sprite.body;
      const grounded = body.blocked.down || body.touching.down;
      if (grounded) {
        body.setVelocityX(body.velocity.x * 0.88);
      }
      return;
    }

    const player = this.scene.player?.sprite;
    const dx = player ? player.x - this.sprite.x : 0;
    const dy = player ? Math.abs(player.y - this.sprite.y) : Number.MAX_SAFE_INTEGER;
    const distance = player ? Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y) : Number.MAX_SAFE_INTEGER;
    const verticalOk = dy < 220;

    if (player && verticalOk && distance <= this.senseRadius) {
      this.aggroUntil = time + 450;
    }

    const chasing = player && verticalOk && (distance <= this.senseRadius || (distance <= this.loseRadius && time < this.aggroUntil));
    if (chasing) {
      this.facing = dx >= 0 ? 1 : -1;
      this.sprite.setFlipX(this.facing < 0);
      this.sprite.setVelocityX(this.chaseSpeed * this.facing);
    } else {
      this.sprite.setVelocityX(this.speed * this.facing);
    }

    if (this.sprite.body.blocked.left || this.sprite.body.blocked.right) {
      this.facing *= -1;
      this.sprite.setFlipX(this.facing < 0);
    }
  }

  takeHit(damage = 1, sourceX = 0, stunDuration = 550) {
    if (this.isDead) return;
    this.health -= damage;
    
    // Hit Flash
    this.sprite.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (!this.isDead) this.sprite.clearTint();
    });

    // Stun state
    this.stunnedUntil = this.scene.time.now + stunDuration;

    // Apply knockback
    const kbDir = this.sprite.x > sourceX ? 1 : -1;
    this.sprite.setVelocity(kbDir * 480, -320);

    if (this.health <= 0) {
      this.die();
    } else {
      this.scene.sound.play("blastHit", { volume: 0.4 });
    }
  }

  die() {
    this.isDead = true;
    this.sprite.body.enable = false;
    this.scene.sound.play("enemyDeath", { volume: 0.75 });
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0,
      y: this.sprite.y - 100,
      angle: 180,
      duration: 600,
      onComplete: () => this.sprite.destroy()
    });
  }
}


class CyborgEnemy extends Enemy {
  constructor(scene, x, y) {
    super(scene, x, y);
    this.sprite.setTexture("cyborg_idle_sprite_001");
    this.sprite.play("cyborg_idle");
    this.health = 6;
    this.speed = 180;
    this.chaseSpeed = 320;
    
    // 262x396 source art → ~118x178 world px (1.3x player height)
    this.sprite.setScale(0.45);
    this.sprite.body.setSize(200, 370);
    this.sprite.body.setOffset(31, 24);
    
    // Variety: Random tint
    const tints = [0xffffff, 0x00ff00, 0x00ffff, 0xff00ff, 0xffff00];
    this.baseTint = tints[Math.floor(Math.random() * tints.length)];
    this.sprite.setTint(this.baseTint);
    
    this.nextAttackAt = 0;
  }
  
  update(time) {
    if (this.isDead || this.isAttacking) return;
    super.update(time);
    
    const player = this.scene.player?.sprite;
    const distance = player ? Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y) : 9999;
    
    if (player && distance < 250 && time > this.nextAttackAt) {
      this.attack(time);
    } else if (Math.abs(this.sprite.body.velocity.x) > 10) {
      this.sprite.play("cyborg_run", true);
    } else {
      this.sprite.play("cyborg_idle", true);
    }
  }
  
  attack(time) {
    this.isAttacking = true;
    this.sprite.setVelocityX(0);
    this.sprite.play("cyborg_attack");
    this.nextAttackAt = time + 2000;
    
    this.scene.time.delayedCall(400, () => {
      if (!this.isDead) this.isAttacking = false;
    });
  }
}

class DemonEnemy extends Enemy {
  constructor(scene, x, y, variant = 1) {
    super(scene, x, y);
    this.variant = variant; // 1: hammer, 2: melee, 3: both
    this.sprite.setTexture("demon_idle");
    this.sprite.play("demon_walk");
    this.health = 8;
    this.speed = 120;
    this.chaseSpeed = 180;
    // 203x322 walk frames → ~126x200 world px (1.45x player height)
    this.sprite.setScale(0.62);
    this.sprite.body.setSize(180, 300);
    
    // Variant Colors
    if (variant === 1) this.baseTint = 0xffffff; // Normal
    else if (variant === 2) this.baseTint = 0xffaa00; // Orange-ish
    else this.baseTint = 0xff00ff; // Purple/Evil
    
    this.sprite.setTint(this.baseTint);
    this.nextAttackAt = 0;
  }
  
  update(time) {
    if (this.isDead || this.isAttacking) return;
    super.update(time);
    
    const player = this.scene.player?.sprite;
    const distance = player ? Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y) : 9999;
    
    if (player && distance < 300 && time > this.nextAttackAt) {
      this.attack(time);
    } else {
      this.sprite.play("demon_walk", true);
    }
  }
  
  attack(time) {
    this.isAttacking = true;
    this.sprite.setVelocityX(0);
    
    let anim = "demon_attack";
    if (this.variant === 1) anim = "demon_hammer";
    else if (this.variant === 3) anim = Math.random() > 0.5 ? "demon_hammer" : "demon_attack";
    
    this.sprite.play(anim);
    this.nextAttackAt = time + 2500;
    
    this.scene.time.delayedCall(600, () => {
      if (!this.isDead) this.isAttacking = false;
    });
  }
}

class DemonWardenEnemy extends DemonEnemy {
  constructor(scene, x, y) {
    super(scene, x, y, 2);
    this.sprite.setTexture("demon_idle");
    this.sprite.play("demon_walk");
    // Bigger than the tunnel demons, ember-red tint
    this.sprite.setScale(0.95);
    this.sprite.body.setSize(180, 300);
    this.baseTint = 0xff5a3a;
    this.sprite.setTint(this.baseTint);
    this.health = 16;
    this.maxHealth = 16;
    this.speed = 70;
    this.chaseSpeed = 190;
    this.senseRadius = 1400;
    this.loseRadius = 2000;
    this.nextAttackAt = 0;
    this.isMiniBoss = true;
  }

  update(time) {
    if (this.isDead || this.isAttacking) return;
    Enemy.prototype.update.call(this, time);
    const player = this.scene.player?.sprite;
    const distance = player ? Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y) : 9999;
    if (player && distance < 430 && time > this.nextAttackAt) {
      this.attack(time);
    } else {
      this.sprite.play("demon_walk", true);
    }
  }

  attack(time) {
    this.isAttacking = true;
    this.sprite.setVelocityX(0);
    const anim = Math.random() > 0.5 ? "demon_hammer" : "demon_attack";
    this.sprite.play(anim);
    this.nextAttackAt = time + 1900;
    this.scene.cameras.main.shake(120, 0.004);
    this.scene.time.delayedCall(700, () => {
      if (!this.isDead) this.isAttacking = false;
    });
  }

  takeHit(damage = 1, sourceX = 0, stunDuration = 550) {
    super.takeHit(damage, sourceX, stunDuration);
    // Enemy.takeHit clears the tint after the hit flash — put the Warden's ember tint back
    if (!this.isDead) {
      this.scene.time.delayedCall(120, () => { if (!this.isDead) this.sprite.setTint(this.baseTint); });
    }
  }

  die() {
    super.die();
    this.scene.sound.play("bossDeath", { volume: 0.85 });
    if (this.scene.onSewerBossDefeated) this.scene.onSewerBossDefeated(this);
  }
}

class SpiderEnemy extends Enemy {
  constructor(scene, x, y) {
    super(scene, x, y);
    this.sprite.setTexture("spider_idle_idle");
    this.sprite.play("spider_idle");
    this.health = 4;
    this.speed = 80;
    this.nextShootAt = 0;
    
    // 504x399 source art → ~192x152 world px
    this.sprite.setScale(0.38);
    this.sprite.body.setSize(440, 340);
    this.sprite.body.setOffset(32, 30);
    
    // Variety
    this.baseTint = [0xffffff, 0xff5555, 0x55ff55][Math.floor(Math.random() * 3)];
    this.sprite.setTint(this.baseTint);
  }
  
  update(time) {
    if (this.isDead) return;
    
    const player = this.scene.player?.sprite;
    if (player) {
      // Faces player even when stationary
      this.facing = player.x > this.sprite.x ? 1 : -1;
      this.sprite.setFlipX(this.facing < 0);
      
      const dist = Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y);
      if (time > this.nextShootAt && dist < 800) {
        this.sprite.play("spider_shoot", true);
        this.nextShootAt = time + 3000;
        this.scene.time.delayedCall(500, () => {
          if (!this.isDead) this.shoot();
        });
      } else {
        this.sprite.play("spider_idle", true);
      }
    }
    this.sprite.setVelocityX(0); // Explicitly stationary
  }
  
  shoot() {
    const player = this.scene.player?.sprite;
    if (!player) return;
    const proj = this.scene.physics.add.sprite(this.sprite.x, this.sprite.y, "energy_projectile");
    proj.setScale(0.8);
    proj.setTint(0xff3300);
    proj.body.allowGravity = false;
    this.scene.physics.moveToObject(proj, player, 450);
    
    this.scene.physics.add.overlap(proj, this.scene.player.sprite, () => {
      this.scene.player.takeHit(15, proj.x);
      proj.destroy();
    });
    
    this.scene.time.delayedCall(2000, () => proj.active && proj.destroy());
  }
}

class AlienEnemy extends Enemy {
  constructor(scene, x, y, isLarge = false) {
    super(scene, x, y);
    this.isLarge = isLarge;
    this.sprite.setTexture("alien_fly_1");
    this.sprite.play("alien_fly");
    this.health = isLarge ? 8 : 3;
    this.sprite.body.allowGravity = false;
    this.speed = isLarge ? 160 : 280;
    this.floatY = y;
    
    // Scaling: small ~108x83 world px, large ~183x141 world px
    const baseScale = isLarge ? 2.2 : 1.3;
    this.sprite.setScale(baseScale);
    this.sprite.body.setSize(isLarge ? 60 : 56, isLarge ? 44 : 34);
    
    this.sprite.setTint(isLarge ? 0xff0055 : 0x00ffff);
    this.nextAttackAt = 0;
    this.isDashing = false;
  }
  
  update(time) {
    if (this.isDead) return;
    const player = this.scene.player?.sprite;
    const stunned = time < this.stunnedUntil;
    const nearPlayer = player && Math.abs(player.x - this.sprite.x) < this.loseRadius;

    if (!this.isDashing) {
      if (nearPlayer && !stunned) {
        // Hover at the player's chest height, a short gap in front of him, so
        // melee swings and energy blasts can both reach the bug.
        const dx = this.sprite.x - player.x;
        const side = dx >= 0 ? 1 : -1;
        const gap = Math.abs(dx);
        this.sprite.setVelocityX(side * Phaser.Math.Clamp((ALIEN_HOVER_GAP - gap) * 5, -this.speed, this.speed));
        this.facing = player.x >= this.sprite.x ? 1 : -1;
        this.sprite.setFlipX(this.facing < 0);
        this.floatY = Phaser.Math.Linear(this.floatY, player.y - ALIEN_HOVER_LIFT, 0.08);
      } else {
        super.update(time);
      }
      this.sprite.y = this.floatY + Math.sin(time / 200) * ALIEN_BOB;
    }
    
    if (player && time > this.nextAttackAt && Phaser.Math.Distance.Between(player.x, player.y, this.sprite.x, this.sprite.y) < 500) {
      this.dashAttack(time);
    }
  }
  
  dashAttack(time) {
    this.nextAttackAt = time + 3000;
    const player = this.scene.player?.sprite;
    if (!player) return;
    
    this.isDashing = true;
    this.scene.physics.moveToObject(this.sprite, player, 600);
    this.scene.time.delayedCall(500, () => {
      if (!this.isDead) {
         this.sprite.setVelocity(0);
         this.floatY = this.sprite.y;
      }
      this.isDashing = false;
    });
  }
}



class LevelOneScene extends Phaser.Scene {
  constructor() {
    super("LevelOneScene");
  }

  create() {
    this.createAnimations();
    this.cameras.main.setBackgroundColor("#07070d");

    const mapKey = LEVEL_SEQUENCE[currentLevelIndex];
    this.mapKey = mapKey; // Store for use in createAmbient / createShaderGrade
    this.imageLevelConfig = null; // scene instance is reused on restart — reset each create
    this.sewerActive = false;
    if (mapKey === "sewer") {
      this.createSewerLevel();
      return;
    }
    const imageLevelCfg = IMAGE_LEVELS[mapKey];
    if (imageLevelCfg) {
      this.createImageLevel(mapKey, imageLevelCfg);
      return;
    }
    console.log("Loading Level:", mapKey);

    // ── Level Specific Scaling ──
    let lvlScale = 3.0;
    if (mapKey === "city_roofs")       lvlScale = 3.2; // Level 1 roofs
    if (mapKey === "city_part2")       lvlScale = 3.4; // Level 1 Part 2
    if (mapKey === "city_underground") lvlScale = 3.8; // Underground tunnels — player needs to fit
    if (mapKey === "tunnels")          lvlScale = 3.0; // Test tunnel map
    if (mapKey === "slug_1")           lvlScale = 4.5; // Metal Slug level — raw height only 224px, must scale up
    if (mapKey === "dark_forest")      lvlScale = 4.5; // Dark Forest — 7 tiles tall × 16px = 112px raw, must scale up
    if (mapKey === "demonrealm_map")   lvlScale = 3.0; // Large epic demonrealm
    if (mapKey === "space_bridge")     lvlScale = 3.2; // Large epic space bridge
    if (mapKey === "gunstar_spaceship") lvlScale = 4.2; // Gunstar spaceship — scaled up

    // ── Tilemap Integration ──
    const map = this.make.tilemap({ key: mapKey });

    // Auto-Match Tilesets: Look at all tilesets in the map JSON and find matching textures
    const allTilesets = map.tilesets.map(ts => {
      const available = this.textures.getTextureKeys();
      let textureKey = ts.name;
      
      // 1. Exact or Case-Insensitive Match
      let match = available.find(k => k.toLowerCase() === ts.name.toLowerCase());
      
      // 2. Filename-only match (strip path prefix from ts.image)
      // NOTE: The generic "background" key intentionally skipped here — it
      // mapped every level's background tileset to the same assets/background.png.
      
      // 3. Filename Matching (if ts.image exists)
      if (!match && ts.image) {
          const filename = ts.image.split('/').pop().split('.')[0];
          match = available.find(k => k.toLowerCase() === filename.toLowerCase());
      }
      
      // 4. Loose Substring Match (as last resort before failure)
      if (!match) {
          match = available.find(k => ts.name.toLowerCase().includes(k.toLowerCase())) ||
                  available.find(k => k.toLowerCase().includes(ts.name.toLowerCase()));
      }

      textureKey = match || ts.name;

      if (this.textures.exists(textureKey)) {
          console.log(`%c ✅ Mapping tileset "${ts.name}" to texture key "${textureKey}" `, "color: #00ff00;");
          // Only pad when the raw texture's column count doesn't match the Tiled
          // tileset's `columns` (e.g. 1333px wide / 32 = 41 cols, padding to 1344
          // would create 42 cols and shift every row).
          const rawSrc = this.textures.get(textureKey).getSourceImage();
          const rawCols = rawSrc ? Math.floor(rawSrc.width / ts.tileWidth) : 0;
          const fixedKey = (!ts.columns || rawCols === ts.columns)
            ? textureKey
            : fixTilesetTexture(this, textureKey, ts.tileWidth, ts.tileHeight);
          return map.addTilesetImage(ts.name, fixedKey, ts.tileWidth, ts.tileHeight, ts.tileMargin, ts.tileSpacing, ts.firstgid);
      }
      
      console.warn(`%c ❌ No texture found for tileset: ${ts.name} `, "color: #ff0000; background: #222;");
      return null;
    }).filter(Boolean);

    console.log(`🔗 Auto-mapped ${allTilesets.length}/${map.tilesets.length} tilesets for ${mapKey}`);

    // ── Parallax Layer Configuration ──
    // Per-level scroll factor tables: layer name fragment -> [scrollX, scrollY]
    // Vertical scroll factor is 1.0 for baked full-map art maps: these TMJs paint
    // the floor/skyline into the layer at world coordinates, so vertical parallax
    // pushed the art off-screen when the camera sat at the bottom of the map.
    const PARALLAX_CONFIG = {
      city_roofs:       { sky: [0.04, 1], background: [0.15, 1], back: [0.15, 1], houses: [0.4, 1], mid: [0.55, 1], buildings: [0.72, 1], floor: [1.0, 1.0] },
      city_part2:       { red: [0.04, 1], sky: [0.04, 1], background: [0.18, 1], back: [0.18, 1], mid: [0.52, 1], buildings: [0.75, 1], floor: [1.0, 1.0] },
      slug_1:           { red: [0.04, 1], background: [0.12, 1], back: [0.12, 1], "back-2": [0.22, 1], "Tile Layer 3": [0.55, 1], middle: [0.5, 1], tree: [0.72, 1], floor: [1.0, 1.0] },
      dark_forest:      { back: [0.08, 0.1], "back-2": [0.18, 0.22], middle: [0.42, 0.55], tree: [0.65, 0.75], water: [0.95, 1.0], floor: [1.0, 1.0] },
      demonrealm_map:   { background: [0.1, 1], back: [0.1, 1], "Tile Layer 2": [1.0, 1.0], floor: [1.0, 1.0] },
      space_bridge:     { background: [0.05, 1], back: [0.05, 1], "Tile Layer 2": [1.0, 1.0], floor: [1.0, 1.0] },
      gunstar_spaceship:{ background: [0.07, 1], back: [0.07, 1], middle: [0.4, 1], near: [0.78, 1], floor: [1.0, 1.0] },
    };

    const levelParallax = PARALLAX_CONFIG[mapKey] || {};

    const getScrollFactor = (layerName) => {
      // Exact match first
      if (levelParallax[layerName]) return levelParallax[layerName];
      // Partial match
      for (const [fragment, factors] of Object.entries(levelParallax)) {
        if (layerName.toLowerCase().includes(fragment.toLowerCase())) return factors;
      }
      // Fallback heuristics
      const n = layerName.toLowerCase();
      if (n.includes("sky"))                    return [0.05, 0.06];
      if (n.includes("far") || n.includes("back-") || n === "back") return [0.12, 0.15];
      if (n.includes("background"))             return [0.22, 0.28];
      if (n.includes("mid") || n.includes("middle")) return [0.5, 0.65];
      if (n.includes("tree") || n.includes("houses") || n.includes("near")) return [0.72, 0.82];
      if (n.includes("water"))                  return [0.92, 1.0];
      return [1.0, 1.0]; // gameplay / collision / object layers
    };

    // Layers — only process tile layers (they carry a `data` array; object layers don't)
    // Phaser 3.90 LayerData no longer exposes `type`, so filter on `data` instead.
    const tileLayers = map.layers.filter(l => l.data);
    console.log(`🗺️ Creating ${tileLayers.length} layers for ${mapKey}`);
    tileLayers.forEach((layerData, index) => {
        const layer = map.createLayer(layerData.name, allTilesets, 0, 0);
        if (layer) {
            console.log(`%c 🏗️ Layer "${layerData.name}" created at depth ${-50 + index} `, "color: #ffaa00;");
            layer.setScale(lvlScale);
            const [sx, sy] = getScrollFactor(layerData.name);
            layer.setScrollFactor(sx, sy);
            
            // Fix Depth: Ensure tilemap is above backdrop but below sprites
            let depth = -50 + index;
            if (layerData.name.toLowerCase().includes("front") || 
                layerData.name.toLowerCase().includes("foreground")) {
                depth = 30; // Above player (20)
            }
            layer.setDepth(depth);
        } else {
            console.error(`❌ Failed to create layer: ${layerData.name}. Check if all required tilesets are mapped.`);
        }
    });

    const scaledWidth = map.widthInPixels * lvlScale;
    const scaledHeight = map.heightInPixels * lvlScale;
    this.physics.world.setBounds(0, 0, scaledWidth, scaledHeight);

    // ── Collisions ──
    this.platforms = this.physics.add.staticGroup();
    this.walls = []; // Fix: Initialize walls array to prevent crash
    
    // Support multiple naming conventions for collision layers
    const collisionObjects = (
      map.getObjectLayer("ground_collisions") || 
      map.getObjectLayer("Collisions") || 
      map.getObjectLayer("collisions")
    )?.objects || [];
    collisionObjects.forEach(obj => {
      const rx = obj.x * lvlScale;
      const ry = obj.y * lvlScale;
      const rw = obj.width * lvlScale;
      const rh = obj.height * lvlScale;

      const plat = this.add.rectangle(rx + rw / 2, ry + rh / 2, rw, rh);
      this.physics.add.existing(plat, true);
      // updateFromGameObject syncs the static body to the game object's position
      // (platforms.refresh() only works for bodies added via the group's own factory)
      plat.body.updateFromGameObject();
      this.platforms.add(plat);

      if (rh > 32) {
        this.walls.push(plat);
      }
    });

    // ── Ground lookup (from collision objects) ──
    // Real Invasion26 maps don't ship a player_spawn_point layer, so spawn and
    // procedural enemy placement are derived from the collision objects.
    const groundSegs = collisionObjects
      .filter(obj => obj.width > 0 && obj.height > 0)
      .map(obj => ({
        left: obj.x * lvlScale,
        right: (obj.x + obj.width) * lvlScale,
        top: obj.y * lvlScale,
        w: obj.width * lvlScale,
        h: obj.height * lvlScale,
      }));
    const floorTopAtX = (xScaled) => {
      let best = null;
      let bestD = Infinity;
      for (const seg of groundSegs) {
        if (xScaled >= seg.left && xScaled <= seg.right) return seg.top;
        const d = xScaled < seg.left ? seg.left - xScaled : xScaled - seg.right;
        if (d < bestD) { bestD = d; best = seg; }
      }
      return best ? best.top : null;
    };

    // ── Player & Camera ──
    const spawnObj = map.getObjectLayer("player_spawn_point")?.objects[0];
    let spawnX = spawnObj ? spawnObj.x * lvlScale : 180 * lvlScale;
    let spawnY = spawnObj ? spawnObj.y * lvlScale : 0;
    if (!spawnObj) {
      const floorTop = floorTopAtX(spawnX);
      spawnY = floorTop !== null ? floorTop - 200 : (map.height - 2) * map.tileHeight * lvlScale;
    }
    
    this.player = new LordSoul(this, spawnX, spawnY);
    this.physics.add.collider(this.player.sprite, this.platforms);

    // ── Enemies ──
    this.enemies = [];
    let enemySpawns = (
      map.getObjectLayer("enemies_spawn_points") || 
      map.getObjectLayer("air_enemies") || 
      map.getObjectLayer("ground_enemies") ||
      map.getObjectLayer("flying_enemy")
    )?.objects || [];

    // Procedural enemy wave generation if the map has no native spawn objects.
    // Enemies are placed above actual collision surfaces (not tile rows) so they
    // land on the real floor on every map.
    if (enemySpawns.length === 0 && (mapKey === "city_part2" || mapKey === "slug_1" || mapKey === "dark_forest" || mapKey === "demonrealm_map" || mapKey === "space_bridge" || mapKey === "gunstar_spaceship")) {
      console.log("Generating procedural enemy spawns for level:", mapKey);
      const enemyCount = mapKey === "gunstar_spaceship" ? 12 : (mapKey === "city_part2" ? 7 : 8);
      const minW = mapKey === "city_part2" ? 200 : 80;
      const segs = groundSegs
        .filter(seg => seg.w > minW && seg.h > 20 && seg.top > scaledHeight * 0.4)
        .sort((a, b) => a.left - b.left);
      const candidates = [];
      for (const seg of segs) {
        // Keep a safe zone to the right of the player spawn so enemies don't hit on frame 1
        const start = Math.max(seg.left + 120, spawnX + 750);
        const end = seg.right - 120;
        if (end <= start) continue;
        const cnt = Math.max(1, Math.floor((end - start) / 750));
        for (let j = 0; j < cnt; j++) {
          candidates.push({ x: start + ((j + 0.5) * (end - start)) / cnt, top: seg.top });
        }
      }
      candidates.sort((a, b) => a.x - b.x);
      if (candidates.length > 0) {
        for (let i = 0; i < enemyCount; i++) {
          const c = candidates[Math.floor((i * candidates.length) / enemyCount)];
          enemySpawns.push({ x: c.x / lvlScale, y: (c.top - 120) / lvlScale });
        }
      } else {
        const floorYUnscaled = (map.height - 2) * map.tileHeight;
        for (let i = 0; i < enemyCount; i++) {
          enemySpawns.push({ x: (600 + i * ((scaledWidth - 800) / enemyCount)) / lvlScale, y: floorYUnscaled });
        }
      }
    }

    enemySpawns.forEach((spawn, index) => {
      const ex = spawn.x * lvlScale;
      // Place every spawn 120px above the collision surface at its x (air_enemies etc.)
      const floorTop = floorTopAtX(ex);
      let ey = floorTop !== null ? floorTop - 120 : spawn.y * lvlScale;
      let enemy;
      
      if (mapKey === "city_underground") {
        const type = index % 3;
        if (type === 0) enemy = new Enemy(this, ex, ey); // Walker
        else if (type === 1) enemy = new CyborgEnemy(this, ex, ey);
        else enemy = new SpiderEnemy(this, ex, ey);
      } else if (mapKey === "dark_forest") {
        // Dark forest: mix of demons and cyborgs emerging from the shadows
        const type = index % 3;
        if (type === 0) enemy = new DemonEnemy(this, ex, ey, 2);
        else if (type === 1) enemy = new CyborgEnemy(this, ex, ey);
        else enemy = new Enemy(this, ex, ey);
      } else if (mapKey === "demonrealm_map") {
        const variant = (index % 3) + 1;
        enemy = new DemonEnemy(this, ex, ey, variant);
      } else if (mapKey === "space_bridge") {
        const type = index % 3;
        if (type === 0) enemy = new AlienEnemy(this, ex, ey, false);
        else if (type === 1) enemy = new AlienEnemy(this, ex, ey, true);
        else enemy = new CyborgEnemy(this, ex, ey);
      } else {
        // Spaceship final gauntlet - all enemies!
        const type = index % 5;
        if (type === 0) enemy = new CyborgEnemy(this, ex, ey);
        else if (type === 1) enemy = new DemonEnemy(this, ex, ey, 3);
        else if (type === 2) enemy = new AlienEnemy(this, ex, ey, true);
        else if (type === 3) enemy = new Enemy(this, ex, ey);
        else enemy = new SpiderEnemy(this, ex, ey);
      }
      
      this.physics.add.collider(enemy.sprite, this.platforms);
      // Ground enemies must have gravity — AlienEnemy disables it in its constructor
      if (!(enemy instanceof AlienEnemy)) {
        enemy.sprite.body.allowGravity = true;
      }
      this.enemies.push(enemy);
    });

    const enemySprites = this.enemies.map(e => e.sprite);
    // Prevent clustering
    this.physics.add.collider(enemySprites, enemySprites);

    // Physical collision between player and enemies
    this.physics.add.collider(this.player.sprite, enemySprites, null, (pSprite, eSprite) => {
      // Process Callback: Return false to ignore physical collision
      const animKey = pSprite.anims.currentAnim?.key;
      // Dodge and Flash Step ignore physical collision
      if (animKey === "dodge" || animKey === "flash_step") {
        return false;
      }
      return true;
    });

    // Player taking damage from enemies (using overlap so damage still triggers during dodge/pass-through if desired, or we can gate it)
    this.physics.add.overlap(this.player.sprite, enemySprites, (player, enemySprite) => {
      const enemy = this.enemies.find(e => e.sprite === enemySprite);
      if (enemy && !enemy.isDead) {
        const animKey = player.anims.currentAnim?.key;
        // Don't take damage if dodging or flash stepping
        if (animKey === "dodge" || animKey === "flash_step") return;

        if (enemy.isAttacking) {
          this.player.takeHit(10, enemy.sprite.x);
        } else {
          // Contact damage
          this.player.takeHit(5, enemy.sprite.x);
        }
      }
    });

    this.projectiles = this.add.group();
    this.physics.add.overlap(this.projectiles, this.enemies.map(e => e.sprite), (proj, enemySprite) => {
      const enemy = this.enemies.find(e => e.sprite === enemySprite);
      if (enemy) {
        const isFullCharge = Boolean(proj.fullCharge);
        this.triggerDamageFlash(enemy.sprite, isFullCharge ? "red" : "white");
        this.emitHitParticles(enemy.sprite.x, enemy.sprite.y - 80, isFullCharge ? "heavy" : "energy");
        this.triggerImpactShockwave(enemy.sprite.x, enemy.sprite.y - 80, isFullCharge ? 1.35 : 0.85);
        this.triggerHitStop(isFullCharge ? 180 : 80);
        enemy.takeHit(isFullCharge ? 3 : 1, proj.x);
      }
      proj.destroy();
    });

    // Melee Overlap with Juice
    this.physics.add.overlap(this.player.attackHitbox, this.enemies.map(e => e.sprite), (hBox, enemySprite) => {
      const enemy = this.enemies.find(e => e.sprite === enemySprite);
      if (enemy && !enemy.isDead) {
        // 2. Damage Flash (Red for finishers, White for jabs)
        const isFinisher = this.player.comboStep === 4;

        // 1. Hit Stop (Freeze game briefly)
        this.triggerHitStop(120, isFinisher ? 2.0 : 1.0);
        this.triggerDamageFlash(enemy.sprite, isFinisher ? "red" : "white");

        // 4. Take Damage & Knockback
        this.emitHitParticles(enemy.sprite.x, enemy.sprite.y - 80, isFinisher ? "heavy" : "melee");
        this.triggerImpactShockwave(enemy.sprite.x, enemy.sprite.y - 80, isFinisher ? 1.1 : 0.7);
        enemy.takeHit(1, this.player.sprite.x);

        // Prevent multi-hits
        this.player.attackHitbox.body.enable = false;
      }
    });

    // ── Level Goal ──
    const goalLayer = map.getObjectLayer("goal") || map.getObjectLayer("Goal");
    if (goalLayer) {
        goalLayer.objects.forEach(obj => {
            const gx = obj.x * lvlScale;
            const gy = obj.y * lvlScale;
            const gw = obj.width * lvlScale;
            const gh = obj.height * lvlScale;
            
            const goal = this.add.rectangle(gx + gw/2, gy + gh/2, gw, gh, 0x00ff00, 0);
            this.physics.add.existing(goal, true);
            this.physics.add.overlap(this.player.sprite, goal, () => {
                this.completeLevel();
            });
        });
    }
    // ── Lighting / Spotlight Effect REMOVED ──
    if (mapKey === "space_bridge") {
      this.physics.world.gravity.y = 800; // Low gravity for space
    } else {
      this.physics.world.gravity.y = 1600; // Normal gravity
    }

    // ── Demonrealm Lava Setup ──
    if (mapKey === "demonrealm_map") {
      this.lavaY = scaledHeight;
      this.lavaGraphics = this.add.graphics();
      this.lavaGraphics.setDepth(95);
    }

    // ── Gunstar Spaceship Lasers Setup ──
    if (mapKey === "gunstar_spaceship") {
      this.lasers = [];
      const laserXPositions = [1200, 2400, 3600];
      laserXPositions.forEach((lx) => {
        const laserLine = this.add.rectangle(lx, scaledHeight / 2, 24, scaledHeight, 0xff0033, 0.75);
        laserLine.setDepth(14);
        this.physics.add.existing(laserLine, true);
        this.lasers.push({
          rect: laserLine,
          baseX: lx,
          active: true,
          nextToggle: 0
        });
      });
    }

    this.createControls();
    this.createLevelShortcuts();
    this.createHud();
    this.createAmbient();
    this.createShaderGrade();

    this.cameras.main.startFollow(this.player.sprite, true, 0.1, 0.1, 0, -80);
    this.cameras.main.setBounds(0, 0, scaledWidth, scaledHeight);

    // ── Dynamic Level Music ──
    let levelMusicKey = "level1";
    if (mapKey === "dark_forest") levelMusicKey = "level2"; // Reuse moody level2 track for forest
    else if (mapKey === "demonrealm_map") levelMusicKey = "level3";
    else if (mapKey === "space_bridge") levelMusicKey = "level3";
    else if (mapKey === "gunstar_spaceship") levelMusicKey = "boss_music";

    this.levelMusic = this.sound.add(levelMusicKey, { loop: true, volume: 0.38 });
    this.levelMusic.play();
  }

  // ── Image-background arena levels (LEVEL 1 — London, three painted scenes) ──
  createImageLevel(mapKey, cfg) {
    console.log("Loading Level:", mapKey, "(image background)");
    this.imageLevelConfig = cfg;
    this.imageSceneIndex = 0;
    this.imageScene = null;
    this.isLevelTransitioning = false;
    this.waveIndex = -1;
    this.waveClearScheduled = false;
    this.totalWaves = 0;
    this.sceneBg = null;
    this.floorRect = null;
    this.currentMusicKey = null;
    this.levelMusic = null;

    // Scene world = 3 screens long; the painted backdrop tiles across it
    const worldW = GAME_WIDTH * IMAGE_LEVEL_BG_TILES;
    this.physics.world.setBounds(0, 0, worldW, GAME_HEIGHT);
    this.physics.world.gravity.y = 1600;

    // Road collider (invisible; the road is painted in the backdrop) — rebuilt per scene
    this.platforms = this.physics.add.staticGroup();
    this.walls = [];

    // Player — moved to the scene spawn in loadImageScene()
    this.player = new LordSoul(this, 150, 500);
    this.physics.add.collider(this.player.sprite, this.platforms);

    // Enemy waves + player projectile group
    this.enemies = [];
    this.projectiles = this.add.group();

    this.createControls();
    this.createLevelShortcuts();
    this.createHud();

    // Level title + wave counter + wave banner (texts updated per scene)
    this.sceneTitle = this.add.text(GAME_WIDTH / 2, 54, "", {
      fontFamily: "Georgia, serif", fontSize: "20px", color: "#ffcf8a",
      stroke: "#12030a", strokeThickness: 5,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);

    this.waveText = this.add.text(GAME_WIDTH - 24, 22, "", {
      fontFamily: "Georgia, serif", fontSize: "18px", color: "#ffe6bf",
      stroke: "#070209", strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);

    this.waveBanner = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 170, "", {
      fontFamily: "Georgia, serif", fontSize: "42px", color: "#ffd27a",
      stroke: "#1a0406", strokeThickness: 8, fontStyle: "bold",
    }).setOrigin(0.5).setAlpha(0).setScrollFactor(0).setDepth(110);

    this.cameras.main.setBounds(0, 0, worldW, GAME_HEIGHT);
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12, 0, 0);

    // Cutscene state
    this.cutsceneActive = false;
    this.cutsceneContainer = null;

    this.loadImageScene(0, true);
  }

  // Swap the current London scene: backdrop, road, title, music, waves + cutscenes.
  loadImageScene(index, first = false) {
    const cfg = this.imageLevelConfig;
    const scene = cfg.scenes[index];
    this.imageSceneIndex = index;
    this.imageScene = scene;

    // Painted backdrop, tiled across the 3-screen scene
    const worldW = GAME_WIDTH * IMAGE_LEVEL_BG_TILES;
    if (this.sceneBg) this.sceneBg.destroy();
    const bgTex = this.textures.get(scene.bgKey);
    if (bgTex && bgTex.setFilter) bgTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.sceneBg = this.add.tileSprite(0, 0, worldW, GAME_HEIGHT, scene.bgKey)
      .setOrigin(0, 0).setDepth(-100);
    const bgSrc = bgTex && bgTex.getSourceImage ? bgTex.getSourceImage() : null;
    if (bgSrc && bgSrc.width && bgSrc.height) {
      this.sceneBg.setTileScale(GAME_WIDTH / bgSrc.width, GAME_HEIGHT / bgSrc.height);
    }

    // Road collider at this scene's ground line
    if (this.floorRect) {
      this.platforms.remove(this.floorRect, true, true);
      this.floorRect = null;
    }
    const groundY = scene.groundY;
    const floorRect = this.add.rectangle(worldW / 2, groundY + 100, worldW + 400, 200, 0x000000, 0);
    this.physics.add.existing(floorRect, true);
    floorRect.body.updateFromGameObject();
    this.platforms.add(floorRect);
    this.floorRect = floorRect;

    // Title line
    this.sceneTitle.setText(scene.title);

    // Clear the previous scene's enemies and wave counters
    (this.enemies || []).forEach((enemy) => { if (enemy.sprite && enemy.sprite.active) enemy.sprite.destroy(); });
    this.enemies = [];
    this.waveIndex = -1;
    this.waveClearScheduled = false;
    this.totalWaves = (scene.waves || []).length;
    this.waveText.setText("");

    // Music (kept playing when the same track continues)
    const musicKey = scene.music || "level1";
    if (this.currentMusicKey !== musicKey || !this.levelMusic || !this.levelMusic.isPlaying) {
      if (this.levelMusic) this.levelMusic.stop();
      this.currentMusicKey = musicKey;
      this.levelMusic = this.sound.add(musicKey, { loop: true, volume: 0.38 });
      this.levelMusic.play();
    }

    // Put Lord Soul back on his feet at the scene spawn, facing right
    this.player.sprite.body.reset(scene.spawnX, groundY - 94);
    this.cameras.main.setScroll(0, 0);
    this.player.facing = 1;
    this.player.sprite.setFlipX(false);
    this.player.isHurt = false;
    this.player.isCharging = false;

    // Intro cutscene(s) first, then the first wave shortly after
    const startWaves = () => {
      this.time.delayedCall(700, () => {
        if (this.sys && this.sys.isActive() && !this.isLevelTransitioning && !this.cutsceneActive) this.spawnNextWave();
      });
    };
    if (scene.introCutscenes && scene.introCutscenes.length) {
      this.playCutscenes(scene.introCutscenes, startWaves);
    } else {
      startWaves();
    }
  }

  // Play a queue of story cutscenes over the paused level; calls onDone when finished.
  playCutscenes(list, onDone) {
    const queue = (list || []).filter(Boolean);
    if (!queue.length) {
      if (onDone) onDone();
      return;
    }
    this.cutsceneActive = true;
    this.physics.world.pause();

    const advance = () => {
      const cut = queue.shift();
      if (!cut) {
        this.cutsceneActive = false;
        this.cutsceneAdvance = null;
        if (this.cutsceneContainer) {
          this.cutsceneContainer.destroy(true);
          this.cutsceneContainer = null;
        }
        this.physics.world.resume();
        if (onDone) onDone();
        return;
      }
      this.showCutscene(cut, advance);
    };
    this.cutsceneAdvance = advance;
    advance();
  }

  showCutscene(cut, onNext) {
    if (this.cutsceneContainer) {
      this.cutsceneContainer.destroy(true);
      this.cutsceneContainer = null;
    }
    // Remove any listeners from a previous card before adding new ones
    if (this.cutsceneAdvance) {
      this.input.keyboard.off("keydown-ENTER", this.cutsceneAdvance);
      this.input.off("pointerdown", this.cutsceneAdvance);
    }

    const c = this.add.container(0, 0).setDepth(500).setScrollFactor(0);
    c.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x020103, 0.95));

    const artH = GAME_HEIGHT - 118;
    if (cut.key && this.textures.exists(cut.key)) {
      const src = this.textures.get(cut.key).getSourceImage();
      const iw = src.width || GAME_WIDTH;
      const ih = src.height || GAME_HEIGHT;
      const s = Math.min((GAME_WIDTH - 60) / iw, (artH - 40) / ih);
      const img = this.add.image(GAME_WIDTH / 2, artH / 2, cut.key).setScale(s);
      c.add(img);
      c.add(this.add.rectangle(GAME_WIDTH / 2, artH / 2, iw * s + 4, ih * s + 4)
        .setStrokeStyle(2, 0x8a5a2a, 0.9).setFillStyle());
    } else if (cut.title) {
      c.add(this.add.text(GAME_WIDTH / 2, artH / 2, cut.title, {
        fontFamily: "Georgia, serif", fontSize: "48px", color: "#ffd27a",
        stroke: "#140406", strokeThickness: 8, fontStyle: "bold",
      }).setOrigin(0.5));
    }

    // Caption band
    c.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 59, GAME_WIDTH, 118, 0x050103, 0.9));
    c.add(this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 118, GAME_WIDTH, 2, 0xc98a45, 0.6));
    c.add(this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 76, cut.caption || "", {
      fontFamily: "Georgia, serif", fontSize: "22px", color: "#f2e2c4",
      stroke: "#0a0204", strokeThickness: 4, align: "center",
      wordWrap: { width: GAME_WIDTH - 150 }, lineSpacing: 4,
    }).setOrigin(0.5));
    c.add(this.add.text(GAME_WIDTH - 24, GAME_HEIGHT - 14, "ENTER / CLICK — CONTINUE", {
      fontFamily: "Georgia, serif", fontSize: "14px", color: "#c9a570",
    }).setOrigin(1, 1));
    c.add(this.add.text(26, 16, "INTO THE DARKNESS", {
      fontFamily: "Georgia, serif", fontSize: "14px", color: "#9c7a54",
    }).setOrigin(0, 0));

    this.cutsceneContainer = c;
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 320 });

    let fired = false;
    const go = () => {
      if (fired) return;
      fired = true;
      this.input.keyboard.off("keydown-ENTER", go);
      this.input.off("pointerdown", go);
      onNext();
    };
    this.cutsceneAdvance = go;
    this.input.keyboard.on("keydown-ENTER", go);
    this.input.on("pointerdown", go);
  }

  showWaveBanner(text, color = "#ffd27a") {
    if (!this.waveBanner || !this.waveBanner.active) return;
    this.waveBanner.setText(text).setColor(color).setAlpha(1).setScale(0.85);
    this.tweens.add({ targets: this.waveBanner, alpha: 0, scale: 1.15, duration: 1500, ease: "Cubic.easeOut" });
  }

  spawnNextWave() {
    if (this.isLevelTransitioning || this.cutsceneActive || !this.imageLevelConfig) return;
    this.waveIndex += 1;
    if (this.waveIndex >= this.totalWaves) {
      this.completeLevel();
      return;
    }
    const scene = this.imageScene;
    const groundY = scene.groundY;
    const wave = scene.waves[this.waveIndex];
    const sideCount = { left: 0, right: 0 };
    // Each wave spawns one screen further along the 3-screen scene, so the
    // player runs across the tiled street to reach the next fight.
    const sectionX = Math.min(this.waveIndex, IMAGE_LEVEL_BG_TILES - 1) * GAME_WIDTH;

    wave.forEach((spec) => {
      const side = spec.side || "right";
      const offset = sideCount[side]++;
      // "left" spawns start right of the player spawn (which sits at x≈150) so no
      // enemy ever lands on top of the player on wave start.
      const x = side === "right" ? sectionX + GAME_WIDTH - 130 - offset * 70 : sectionX + 420 + offset * 70;
      const y = spec.kind === "alien" || spec.kind === "alien_large" ? groundY - 190 : groundY - 210;
      const enemy = this.createWaveEnemy(spec.kind, x, y, spec.variant || 1);
      this.attachEnemyCombat(enemy);
      this.enemies.push(enemy);
    });

    const partTag = scene.part ? `SCENE ${scene.part}/${this.imageLevelConfig.scenes.length} · ` : "";
    this.waveText.setText(`${partTag}WAVE ${this.waveIndex + 1} / ${this.totalWaves}`);
    this.showWaveBanner(`WAVE ${this.waveIndex + 1} / ${this.totalWaves}`);
  }

  // Wire a spawned enemy into the scene: floor collision, player contact, player
  // projectiles and melee hitbox. Shared by the London scenes and the sewers.
  attachEnemyCombat(enemy) {
    this.physics.add.collider(enemy.sprite, this.platforms);
    if (!(enemy instanceof AlienEnemy)) enemy.sprite.body.allowGravity = true;

    const otherSprites = this.enemies.filter(e => e.sprite && e.sprite.active && !e.isDead).map(e => e.sprite);
    if (otherSprites.length) this.physics.add.collider(enemy.sprite, otherSprites);

    this.physics.add.collider(this.player.sprite, enemy.sprite, null, (pSprite) => {
      const animKey = pSprite.anims.currentAnim?.key;
      return !(animKey === "dodge" || animKey === "flash_step");
    });

    this.physics.add.overlap(this.player.sprite, enemy.sprite, (playerSprite) => {
      if (enemy.isDead) return;
      const animKey = playerSprite.anims.currentAnim?.key;
      if (animKey === "dodge" || animKey === "flash_step") return;
      this.player.takeHit(enemy.isAttacking ? 10 : 5, enemy.sprite.x);
    });

    this.physics.add.overlap(this.projectiles, enemy.sprite, (proj) => {
      if (enemy.isDead) return;
      const isFullCharge = Boolean(proj.fullCharge);
      this.triggerDamageFlash(enemy.sprite, isFullCharge ? "red" : "white");
      this.emitHitParticles(enemy.sprite.x, enemy.sprite.y - 80, isFullCharge ? "heavy" : "energy");
      this.triggerImpactShockwave(enemy.sprite.x, enemy.sprite.y - 80, isFullCharge ? 1.35 : 0.85);
      this.triggerHitStop(isFullCharge ? 180 : 80);
      enemy.takeHit(isFullCharge ? 3 : 1, proj.x);
      proj.destroy();
    });

    this.physics.add.overlap(this.player.attackHitbox, enemy.sprite, () => {
      if (enemy.isDead) return;
      const isFinisher = this.player.comboStep === 4;
      this.triggerHitStop(120, isFinisher ? 2.0 : 1.0);
      this.triggerDamageFlash(enemy.sprite, isFinisher ? "red" : "white");
      this.emitHitParticles(enemy.sprite.x, enemy.sprite.y - 80, isFinisher ? "heavy" : "melee");
      this.triggerImpactShockwave(enemy.sprite.x, enemy.sprite.y - 80, isFinisher ? 1.1 : 0.7);
      enemy.takeHit(1, this.player.sprite.x);
      this.player.attackHitbox.body.enable = false;
    });
  }

  createWaveEnemy(kind, x, y, variant = 1) {
    switch (kind) {
      case "cyborg": return new CyborgEnemy(this, x, y);
      case "demon": return new DemonEnemy(this, x, y, variant);
      case "spider": return new SpiderEnemy(this, x, y);
      case "alien": return new AlienEnemy(this, x, y, false);
      case "alien_large": return new AlienEnemy(this, x, y, true);
      default: return new Enemy(this, x, y);
    }
  }

  updateImageLevel(time, delta) {
    if (this.cutsceneActive) return;

    this.player.update(time, delta, this.controls, this.walls);

    this.enemies = this.enemies.filter(e => e.sprite && e.sprite.active && !e.isDead);
    this.enemies.forEach((enemy) => enemy.update(time));

    if (this.isLevelTransitioning) return;
    if (this.waveIndex < 0 || this.waveIndex >= this.totalWaves || this.waveClearScheduled) return;
    if (this.enemies.length > 0) return;

    // Current wave just cleared
    this.waveClearScheduled = true;
    const scenes = (this.imageLevelConfig && this.imageLevelConfig.scenes) || [this.imageLevelConfig];
    const nextSceneIndex = this.imageSceneIndex + 1;
    const lastWaveOfScene = this.waveIndex + 1 >= this.totalWaves;
    if (!lastWaveOfScene) {
      // More waves in this painted scene — the next wave spawns one screen further
      this.time.delayedCall(1000, () => {
        this.waveClearScheduled = false;
        this.spawnNextWave();
      });
    } else if (nextSceneIndex < scenes.length) {
      // Scene cleared — move on to the next painted scene
      this.showWaveBanner("SCENE CLEARED", "#8dffb4");
      this.time.delayedCall(1100, () => {
        if (this.isLevelTransitioning || this.cutsceneActive) return;
        const goNext = () => {
          if (this.isLevelTransitioning || !this.sys || !this.sys.isActive()) return;
          this.cameras.main.fadeOut(320, 2, 2, 6);
          this.time.delayedCall(340, () => {
            if (!this.sys || !this.sys.isActive()) return;
            this.loadImageScene(nextSceneIndex);
            this.cameras.main.fadeIn(360, 2, 2, 6);
          });
        };
        const scene = this.imageScene;
        if (scene && scene.outroCutscenes && scene.outroCutscenes.length) {
          this.playCutscenes(scene.outroCutscenes, goNext);
        } else {
          goNext();
        }
      });
    } else {
      // Last scene of the level
      this.showWaveBanner("AREA CLEARED", "#8dffb4");
      this.time.delayedCall(1100, () => {
        if (this.isLevelTransitioning || this.cutsceneActive) return;
        const scene = this.imageScene;
        const finish = () => { if (!this.isLevelTransitioning) this.completeLevel(); };
        if (scene && scene.outroCutscenes && scene.outroCutscenes.length) {
          this.playCutscenes(scene.outroCutscenes, finish);
        } else {
          finish();
        }
      });
    }
  }

  // ── LEVEL 2 — THE SEWERS (underground tunnels → demons → mini boss → surface) ──
  createSewerLevel() {
    console.log("Loading Level: sewer (underground tunnels)");
    this.sewerActive = true;
    this.imageLevelConfig = null;
    this.isLevelTransitioning = false;
    this.cutsceneActive = false;
    this.cutsceneContainer = null;
    this.cameras.main.setBackgroundColor("#020604");

    const WORLD_W = 5200, WORLD_H = 720, FLOOR_Y = 590;
    this.sewerFLOOR_Y = FLOOR_Y;
    this.sewerGateX = 3462;
    this.sewerGateOpen = false;
    this.sewerGateBody = null;
    this.sewerGateVisual = null;
    this.sewerBossSpawned = false;
    this.sewerBossDead = false;
    this.sewerBoss = null;
    this.sewerBossBar = null;
    this.sewerBossFill = null;
    this.sewerReady = false;
    this.lastSewerWaterHit = 0;
    this.sewerZoneCache = "";
    this.sewerObjectiveCache = "";

    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.physics.world.gravity.y = 1600;
    this.cameras.main.setBounds(0, 0, WORLD_W, WORLD_H);

    // Slice the sewer tile sheet into 64px blocks + the far cave band into a frame
    const tilesTex = this.textures.get("sewer_tiles");
    if (tilesTex && !tilesTex.has("brick")) {
      tilesTex.add("brick", 0, 64, 0, 64, 64);
      tilesTex.add("water", 0, 0, 0, 64, 64);
    }
    const caveTex = this.textures.get("cave_parallax_layers");
    if (caveTex && !caveTex.has("sewerFar")) caveTex.add("sewerFar", 0, 0, 70, 2560, 347);

    // 1. Far cave parallax (fixed to the camera; scrolled in updateSewerLevel)
    this.sewerFar = this.add.tileSprite(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, "cave_parallax_layers", "sewerFar")
      .setScrollFactor(0).setDepth(-120).setTileScale(2.1).setAlpha(0.95);

    // 2. Green brick sewer tunnel (928x224 x3 = 2784x672) bottom-aligned with the floor
    this.add.tileSprite(0, WORLD_H, WORLD_W, 672, "sewer_mid").setOrigin(0, 1).setTileScale(3).setDepth(-90);
    this.add.rectangle(WORLD_W / 2, 26, WORLD_W, 64, 0x010302, 1).setDepth(-85);

    // 3. Collision + brick visuals
    this.platforms = this.physics.add.staticGroup();
    this.walls = [];
    const addBlock = (x, top, w, h) => {
      const rect = this.add.rectangle(x + w / 2, top + h / 2, w, h, 0x000000, 0);
      this.physics.add.existing(rect, true);
      rect.body.updateFromGameObject();
      this.platforms.add(rect);
      this.add.tileSprite(x, top, w, h, "sewer_tiles", "brick").setOrigin(0, 0).setTileScale(1.5).setDepth(-20);
      this.add.rectangle(x + w / 2, top + 2, w, 4, 0x05070a, 0.8).setDepth(-19);
      return rect;
    };
    // Ground with two toxic-water pits
    addBlock(0, FLOOR_Y, 1900, WORLD_H - FLOOR_Y);
    addBlock(2140, FLOOR_Y, 420, WORLD_H - FLOOR_Y);
    addBlock(2760, FLOOR_Y, WORLD_W - 2760, WORLD_H - FLOOR_Y);
    // Brick ledges (resting blocks + bridges over the pits)
    addBlock(1500, FLOOR_Y - 96, 200, 96);
    addBlock(1930, 486, 260, 64);
    addBlock(2340, FLOOR_Y - 96, 200, 96);
    addBlock(2600, 486, 240, 64);
    addBlock(3060, FLOOR_Y - 96, 200, 96);

    // Toxic green water in the pits
    [[1900, 240], [2560, 200]].forEach(([x, w]) => {
      this.add.rectangle(x + w / 2, 694, w, 60, 0x1c6a35, 0.88).setDepth(-10);
      const line = this.add.rectangle(x + w / 2, 664, w, 4, 0x86ffae, 0.8).setDepth(-9);
      this.tweens.add({ targets: line, alpha: 0.35, duration: 700, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });

    // Green mist
    this.add.particles(0, 0, "idle_frame_000", {
      x: { min: 0, max: WORLD_W }, y: { min: 300, max: 700 },
      lifespan: { min: 5000, max: 9000 }, speedX: { min: -8, max: 14 }, speedY: { min: -10, max: 4 },
      scale: { start: 0.16, end: 0.34 }, alpha: { start: 0.10, end: 0 },
      tint: [0x2f9e4f, 0x59d97a, 0x9dffbe], blendMode: "ADD", quantity: 1, frequency: 260,
    }).setDepth(8);

    // Iron gate that seals the Warden's lair until the tunnels are clear
    const gate = this.add.container(this.sewerGateX, 0).setDepth(25);
    gate.add(this.add.rectangle(0, FLOOR_Y / 2, 46, FLOOR_Y + 40, 0x141c17, 0.94));
    for (let bx = -18; bx <= 18; bx += 9) gate.add(this.add.rectangle(bx, FLOOR_Y / 2, 4, FLOOR_Y + 40, 0x3b4d40, 1));
    gate.add(this.add.rectangle(0, 150, 78, 26, 0x2c3a30, 1));
    gate.add(this.add.rectangle(0, FLOOR_Y - 60, 78, 26, 0x2c3a30, 1));
    gate.add(this.add.circle(0, 96, 10, 0x7dffa0, 0.95).setBlendMode(Phaser.BlendModes.ADD));
    this.sewerGateVisual = gate;
    this.sewerGateBody = this.add.rectangle(this.sewerGateX, FLOOR_Y / 2, 46, FLOOR_Y + 40, 0, 0);
    this.physics.add.existing(this.sewerGateBody, true);

    // Player + enemies + projectiles
    this.player = new LordSoul(this, 130, FLOOR_Y - 94);
    this.physics.add.collider(this.player.sprite, this.platforms);
    this.physics.add.collider(this.player.sprite, this.sewerGateBody);
    this.enemies = [];
    this.projectiles = this.add.group();
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12, 0, 0);

    this.createControls();
    this.createLevelShortcuts();
    this.createHud();

    // Title + zone, objective, banner
    this.sceneTitle = this.add.text(GAME_WIDTH / 2, 54, "LEVEL 2 — THE SEWERS", {
      fontFamily: "Georgia, serif", fontSize: "20px", color: "#ffcf8a",
      stroke: "#12030a", strokeThickness: 5,
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(100);
    this.waveText = this.add.text(GAME_WIDTH - 24, 22, "", {
      fontFamily: "Georgia, serif", fontSize: "18px", color: "#ffe6bf",
      stroke: "#070209", strokeThickness: 4,
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(100);
    this.waveBanner = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 110, "", {
      fontFamily: "Georgia, serif", fontSize: "42px", color: "#ffd27a",
      stroke: "#1a0406", strokeThickness: 8, fontStyle: "bold",
    }).setOrigin(0.5).setAlpha(0).setScrollFactor(0).setDepth(110);

    // Mini-boss health bar
    const bossBar = this.add.container(GAME_WIDTH / 2, 156).setScrollFactor(0).setDepth(112).setVisible(false);
    bossBar.add(this.add.rectangle(0, 0, 470, 24, 0x120404, 0.86).setStrokeStyle(2, 0x9a5a2a, 0.9));
    this.sewerBossFill = this.add.rectangle(-230, 0, 460, 14, 0xd23a22, 1).setOrigin(0, 0.5);
    bossBar.add(this.sewerBossFill);
    bossBar.add(this.add.text(0, -28, "THE SEWER WARDEN", {
      fontFamily: "Georgia, serif", fontSize: "18px", color: "#ffb28a",
      stroke: "#12030a", strokeThickness: 4,
    }).setOrigin(0.5));
    this.sewerBossBar = bossBar;

    // Tunnel music
    this.levelMusic = this.sound.add("level2", { loop: true, volume: 0.38 });
    this.levelMusic.play();

    // Intro cutscene, then the tunnel demons appear
    const spawnTunnelEnemies = () => {
      const list = [
        ["demon", 760, 1], ["spider", 1060, 1], ["demon", 1300, 2],
        ["demon", 1780, 3], ["alien", 2010, 1], ["demon", 2220, 1], ["alien", 2900, 1], ["demon", 2930, 2], ["spider", 3330, 1],
      ];
      list.forEach(([kind, x, variant]) => {
        const y = kind === "alien" ? FLOOR_Y - 330 : FLOOR_Y - 210;
        const enemy = this.createWaveEnemy(kind, x, y, variant);
        this.attachEnemyCombat(enemy);
        this.enemies.push(enemy);
      });
      this.sewerReady = true;
      this.showWaveBanner("THE SEWERS", "#8dffb4");
      this.updateSewerHud(true);
    };
    this.playCutscenes([CUTSCENE_LINES.sewerEntry], spawnTunnelEnemies);
  }

  openSewerGate() {
    if (this.sewerGateOpen) return;
    this.sewerGateOpen = true;
    if (this.sewerGateBody && this.sewerGateBody.body) this.sewerGateBody.body.enable = false;
    this.sound.play("doorSwitch", { volume: 0.7 });
    this.showWaveBanner("GATE OPEN", "#8dffb4");
    if (this.sewerGateVisual) {
      const gate = this.sewerGateVisual;
      this.tweens.add({
        targets: gate, y: -580, alpha: 0.3, duration: 800, ease: "Cubic.easeIn",
        onComplete: () => { gate.destroy(); if (this.sewerGateVisual === gate) this.sewerGateVisual = null; },
      });
    }
  }

  spawnSewerBoss() {
    if (this.sewerBossSpawned) return;
    this.sewerBossSpawned = true;
    const boss = new DemonWardenEnemy(this, 4640, this.sewerFLOOR_Y - 260);
    this.attachEnemyCombat(boss);
    this.enemies.push(boss);
    this.sewerBoss = boss;
    if (this.sewerBossBar) this.sewerBossBar.setVisible(true);
    this.showWaveBanner("THE SEWER WARDEN", "#ff9a7a");
    if (this.levelMusic) this.levelMusic.stop();
    this.levelMusic = this.sound.add("boss_music", { loop: true, volume: 0.42 });
    this.levelMusic.play();
    this.playCutscenes([CUTSCENE_LINES.warden], () => {});
  }

  onSewerBossDefeated() {
    if (this.sewerBossDead) return;
    this.sewerBossDead = true;
    if (this.sewerBossBar) this.sewerBossBar.setVisible(false);
    this.showWaveBanner("SEWER CLEARED", "#8dffb4");
    this.cameras.main.shake(350, 0.012);
    this.time.delayedCall(1500, () => {
      if (this.isLevelTransitioning || !this.sys || !this.sys.isActive()) return;
      const finish = () => {
        if (this.isLevelTransitioning) return;
        if (this.levelMusic) { this.levelMusic.stop(); this.levelMusic = null; }
        this.completeLevel();
      };
      this.playCutscenes([CUTSCENE_LINES.surface], finish);
    });
  }

  updateSewerHud(force = false) {
    if (!this.waveText || !this.sceneTitle) return;
    const px = this.player.sprite.x;
    let zone = "1 — SEWER ENTRANCE";
    if (px >= 1400 && px < 3440) zone = "2 — THE DEEP TUNNELS";
    if (px >= 3440) zone = "3 — THE WARDEN'S LAIR";
    if (force || zone !== this.sewerZoneCache) {
      this.sewerZoneCache = zone;
      this.sceneTitle.setText(`LEVEL 2 — THE SEWERS · ${zone}`);
    }
    let objective = "";
    if (this.sewerBossDead) objective = "SEWER CLEARED";
    else if (this.sewerBoss && !this.sewerBoss.isDead) objective = "DEFEAT THE SEWER WARDEN";
    else if (this.sewerGateOpen) objective = "ENTER THE WARDEN'S LAIR →";
    else if (this.sewerReady) objective = `ENEMIES LEFT: ${this.enemies.length}`;
    if (force || objective !== this.sewerObjectiveCache) {
      this.sewerObjectiveCache = objective;
      this.waveText.setText(objective);
    }
  }

  updateSewerLevel(time, delta) {
    if (this.cutsceneActive) return;

    this.player.update(time, delta, this.controls, this.walls);

    if (this.sewerFar) this.sewerFar.tilePositionX = this.cameras.main.scrollX * 0.42;

    this.enemies = this.enemies.filter(e => e.sprite && e.sprite.active && !e.isDead);
    this.enemies.forEach((enemy) => enemy.update(time));

    // Toxic water in the pits: burn + bounce the player back up
    const feet = this.player.sprite.body ? this.player.sprite.body.bottom : 0;
    if (feet > 640 && !this.player.isDead && (!this.lastSewerWaterHit || time > this.lastSewerWaterHit + 750)) {
      this.lastSewerWaterHit = time;
      this.player.takeHit(8, this.player.sprite.x);
      this.player.sprite.body.setVelocityY(-780);
      this.emitHitParticles(this.player.sprite.x, this.player.sprite.y + 50, "energy");
      this.cameras.main.shake(180, 0.006);
    }

    // Enemies that drop into the toxic water do not come back. Test the body
    // bottom against the world bottom: a wide enemy (demon) rests there with its
    // centre well above y=700, so a centre test left it alive in the pit forever.
    this.enemies.forEach((enemy) => {
      const body = enemy.sprite.body;
      if (!enemy.isDead && body && body.bottom >= this.physics.world.bounds.bottom - 1) enemy.takeHit(999, enemy.sprite.x);
    });

    if (this.isLevelTransitioning) return;

    // The gate opens when the last tunnel enemy is dead
    if (this.sewerReady && !this.sewerGateOpen && !this.sewerBossSpawned && this.enemies.length === 0) {
      this.openSewerGate();
    }

    // Entering the Warden's lair wakes the mini boss
    if (this.sewerGateOpen && !this.sewerBossSpawned && this.player.sprite.x > 3740) {
      this.spawnSewerBoss();
    }

    if (this.sewerBoss && !this.sewerBoss.isDead && this.sewerBossFill) {
      const ratio = Phaser.Math.Clamp(this.sewerBoss.health / (this.sewerBoss.maxHealth || 16), 0, 1);
      this.sewerBossFill.scaleX = Math.max(0.001, ratio);
    }

    this.updateSewerHud();
  }

  triggerHitStop(duration, intensity = 1) {
    // Scale hitstop duration with intensity for heavier hits
    const scaledDuration = Math.floor(duration * intensity);
    this.physics.world.pause();
    this.time.delayedCall(scaledDuration, () => {
      this.physics.world.resume();
    });

    const animatedSprites = [this.player.sprite, ...this.enemies.map((enemy) => enemy.sprite)].filter(
      (sprite) => sprite?.active && sprite.anims?.currentAnim,
    );
    animatedSprites.forEach((sprite) => sprite.anims.pause());

    this.time.delayedCall(scaledDuration, () => {
      animatedSprites.forEach((sprite) => {
        if (sprite.active && sprite.anims?.currentAnim) sprite.anims.resume();
      });
    });
  }

  triggerDamageFlash(sprite, color) {
    const tint = color === "red" ? 0xff0000 : 0xffffff;
    sprite.setTint(tint);
    this.time.delayedCall(80, () => {
      if (sprite.active) sprite.clearTint();
    });
  }

  emitHitParticles(x, y, type = "melee") {
    const heavy = type === "heavy";
    const energy = type === "energy";
    const emitter = this.add.particles(x, y, "idle_frame_000", {
      lifespan: heavy ? 600 : 400,
      speed: { min: heavy ? 300 : 200, max: heavy ? 800 : 500 },
      angle: { min: 0, max: 360 },
      gravityY: heavy ? 1200 : 800,
      scale: { start: heavy ? 0.18 : 0.1, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: energy ? [0x72f7ff, 0xffffff, 0x176bff] : [0xffffff, 0xff3719, 0xffc15a, 0xff0000],
      blendMode: "ADD",
      quantity: heavy ? 45 : 25,
      emitting: false,
    }).setDepth(35);
    
    // Add extra "sparks" for hits
    const sparks = this.add.particles(x, y, "idle_frame_000", {
        lifespan: 200,
        speed: 400,
        scale: { start: 0.05, end: 0 },
        tint: 0xffffff,
        blendMode: "ADD",
        emitting: false
    }).setDepth(36);
    sparks.explode(15, x, y);
    this.time.delayedCall(300, () => sparks.destroy());

    emitter.explode(heavy ? 34 : 20, x, y);
    this.time.delayedCall(520, () => emitter.destroy());
  }

  triggerImpactShockwave(x, y, strength = 1) {
    const ring = this.add.circle(x, y, 18, 0xffffff, 0);
    ring.setStrokeStyle(5 * strength, 0xbffcff, 0.8).setDepth(34).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: ring,
      radius: 120 * strength,
      alpha: 0,
      duration: 240,
      ease: "Quad.out",
      onComplete: () => ring.destroy(),
    });

    const emberRing = this.add.circle(x, y, 10, 0xffffff, 0);
    emberRing.setStrokeStyle(3 * strength, 0xff4d16, 0.72).setDepth(33).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: emberRing,
      radius: 70 * strength,
      alpha: 0,
      duration: 180,
      ease: "Cubic.out",
      onComplete: () => emberRing.destroy(),
    });

    this.cameras.main.shake(70 + 40 * strength, 0.0025 * strength);
  }

  updateFlightWarpFx(sprite, direction, speed, time) {
    const pct = Phaser.Math.Clamp(speed / FLY_MAX_SPEED, 0, 1);
    if (pct < 0.28 || time < (this.nextFlightWarpFxAt || 0)) return;

    const fast = speed >= FLY_FAST_THRESHOLD;
    this.nextFlightWarpFxAt = time + Phaser.Math.Linear(110, fast ? 24 : 46, pct);
    const x = sprite.x - direction * Math.max(54, sprite.displayWidth * 0.24);
    const y = sprite.y - sprite.displayHeight * 0.1;

    const lineLength = Phaser.Math.Linear(90, 260, pct);
    const lineHeight = fast ? 7 : 4;
    for (let i = 0; i < (fast ? 4 : 2); i += 1) {
      const offsetY = Phaser.Math.Between(-70, 70);
      const line = this.add.rectangle(
        x - direction * Phaser.Math.Between(10, 90),
        y + offsetY,
        lineLength * Phaser.Math.FloatBetween(0.65, 1.1),
        lineHeight,
        fast ? 0xe9ffff : 0x8ef8ff,
        fast ? 0.34 : 0.2,
      );
      line.setDepth(sprite.depth - 3).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: line,
        x: line.x - direction * Phaser.Math.Linear(140, 340, pct),
        alpha: 0,
        duration: fast ? 150 : 210,
        ease: "Cubic.out",
        onComplete: () => line.destroy(),
      });
    }

    if (fast) {
      const ring = this.add.ellipse(sprite.x, y, 130, 54, 0xffffff, 0);
      ring.setStrokeStyle(3, 0xaefcff, 0.34).setDepth(sprite.depth - 2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: ring,
        scaleX: 1.8,
        scaleY: 0.42,
        alpha: 0,
        duration: 190,
        ease: "Quad.out",
        onComplete: () => ring.destroy(),
      });
      this.flashGhost(sprite, 2);
      
      // HUE SHIFT EFFECT: Cycle through colors instead of white flash
      const hue = (time * 0.5) % 360; // Slow hue cycle
      const color = this.hsvToRgb(hue / 360, 0.3, 0.8);
      this.cameras.main.flash(150, color.r * 255, color.g * 255, color.b * 255, false);
    }
  }

  startEnergyChargeFx(sprite) {
    this.nextChargeFxAt = 0;
    this.lastChargeStateIndex = -1;
    const aura = this.add.circle(sprite.x, sprite.y - sprite.displayHeight * 0.16, 28, 0x73f7ff, 0.16);
    aura.setDepth(sprite.depth - 1).setBlendMode(Phaser.BlendModes.ADD);
    this.energyChargeAura = aura;
  }

  updateEnergyChargeFx(sprite, direction, pct, time) {
    const x = sprite.x + direction * Math.max(48, sprite.displayWidth * 0.18);
    const y = sprite.y - sprite.displayHeight * 0.18;
    const stateIndex = pct >= 1 ? 3 : Math.floor(pct * 3);
    const chargeState = CHARGE_STATES[stateIndex];
    if (this.energyChargeAura?.active) {
      this.energyChargeAura.setPosition(x, y);
      this.energyChargeAura.setRadius(28 + pct * 42);
      this.energyChargeAura.setFillStyle(chargeState.tint, chargeState.aura);
      this.energyChargeAura.setAlpha(0.12 + pct * 0.34);
    }

    const interval = Phaser.Math.Linear(150, 28, pct);
    if (time < this.nextChargeFxAt) return;
    this.nextChargeFxAt = time + interval;

    const emitter = this.add.particles(x, y, "idle_frame_000", {
      lifespan: Phaser.Math.Linear(500, 250, pct),
      speed: { min: Phaser.Math.Linear(120, 250, pct), max: Phaser.Math.Linear(200, 500, pct) },
      angle: { min: 0, max: 360 },
      scale: { start: Phaser.Math.Linear(0.045, 0.095, pct), end: 0 },
      alpha: { start: Phaser.Math.Linear(0.35, 0.9, pct), end: 0 },
      tint: chargeState.particleTint,
      blendMode: "ADD",
      emitting: false,
    }).setDepth(32);
    emitter.explode(Math.round(Phaser.Math.Linear(4, 18, pct)), x, y);
    this.time.delayedCall(420, () => emitter.destroy());

    if (stateIndex !== this.lastChargeStateIndex) {
      this.lastChargeStateIndex = stateIndex;
      const ring = this.add.circle(x, y, 34 + stateIndex * 16, 0xffffff, 0);
      ring.setStrokeStyle(4 + stateIndex, chargeState.tint, 0.8).setDepth(33).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: ring,
        radius: 80 + stateIndex * 34,
        alpha: 0,
        duration: 220,
        ease: "Cubic.out",
        onComplete: () => ring.destroy(),
      });
      sprite.setTint(chargeState.tint);
      this.time.delayedCall(120, () => {
        if (sprite.active && !this.player?.isCharging) sprite.clearTint();
      });
    }
  }

  releaseEnergyChargeFx(sprite, direction, isFullCharge) {
    const x = sprite.x + direction * Math.max(60, sprite.displayWidth * 0.22);
    const y = sprite.y - sprite.displayHeight * 0.18;
    if (this.energyChargeAura?.active) {
      this.tweens.add({
        targets: this.energyChargeAura,
        radius: isFullCharge ? 150 : 86,
        alpha: 0,
        duration: isFullCharge ? 220 : 140,
        ease: "Cubic.out",
        onComplete: () => this.energyChargeAura?.destroy(),
      });
    }
    this.energyChargeAura = null;
    this.lastChargeStateIndex = -1;
    if (sprite.active) sprite.clearTint();
    this.emitHitParticles(x, y, isFullCharge ? "heavy" : "energy");
    // Add extra blast muzzle flare
    const flare = this.add.circle(x, y, isFullCharge ? 100 : 50, 0xffffff, 0.8).setDepth(35).setBlendMode("ADD");
    this.tweens.add({ targets: flare, scale: 2, alpha: 0, duration: 200, onComplete: () => flare.destroy() });
    
    if (isFullCharge) this.triggerImpactShockwave(x, y, 1.2);
  }

  createAnimations() {
    // Enemy and projectile animations are shared by both characters.
    const sharedDefs = [
      ["energy_projectile", "energyProjectile", 16, -1],
      ["cyborg_idle", "cyborg_idle", 4, -1],
      ["cyborg_run", "cyborg_run", 10, -1],
      ["cyborg_attack", "cyborg_attack", 12, 0],
      ["cyborg_hurt", "cyborg_hurt", 8, 0],
      ["demon_walk", "demon_walk", 8, -1],
      ["demon_attack", "demon_attack", 10, 0],
      ["demon_barge", "demon_barge", 10, 0],
      ["spider_idle", "spider_idle", 2, -1],
      ["spider_shoot", "spider_shoot", 8, 0],
      ["spider_hurt", "spider_hurt", 10, 0],
      ["alien_fly", "alien_fly", 12, -1],
      ["demon_hammer", "demon_hammer", 12, 0],
    ];

    // Animations are global in Phaser, so a key is rebuilt when its frames no
    // longer match the selected character.
    const makeAnim = (key, frames, frameRate, repeat) => {
      if (!frames.length) return;
      if (this.anims.exists(key)) {
        const current = this.anims.get(key);
        const sameFrames = current.frames.length === frames.length &&
          current.frames.every((frame, i) => frame.textureKey === frames[i].key);
        if (sameFrames) return;
        this.anims.remove(key);
      }
      this.anims.create({ key, frames, frameRate, repeat });
    };

    sharedDefs.forEach(([key, group, frameRate, repeat]) => {
      makeAnim(key, SPRITES[group].map((frame) => ({ key: frame.key })), frameRate, repeat);
    });

    // Character moves: frames come from the selected character's sprite set only.
    const character = CHARACTERS[selectedCharacterId] || CHARACTERS.v2;
    Object.entries(CHARACTER_ANIMS[character.id]).forEach(([key, [group, frameRate, repeat, indices]]) => {
      const source = character.frames[group] || [];
      const picks = indices || source.map((_, i) => i);
      const frames = picks.filter((i) => source[i]).map((i) => ({ key: source[i].key }));
      makeAnim(key, frames, frameRate, repeat);
    });

    // Single-pose animations that need a character-specific texture.
    Object.entries(character.singleAnims).forEach(([key, keys]) => {
      const frames = keys.filter((k) => this.textures.exists(k)).map((k) => ({ key: k }));
      makeAnim(key, frames, key === "wall_jump" ? 14 : 1, key === "wall_jump" ? 0 : -1);
    });
  }

  showXpBonusText(x, y, textStr) {
    const txt = this.add.text(x, y, textStr, {
      fontFamily: "Georgia",
      fontSize: "24px",
      color: "#ff8800",
      stroke: "#000000",
      strokeThickness: 4,
      fontWeight: "bold"
    }).setOrigin(0.5).setDepth(100);
    
    this.tweens.add({
      targets: txt,
      y: y - 80,
      alpha: 0,
      duration: 1200,
      onComplete: () => txt.destroy()
    });
  }

  completeLevel() {
    if (this.isLevelTransitioning) return;
    this.isLevelTransitioning = true;
    
    if (this.levelMusic) this.levelMusic.stop();
    this.sound.play("select", { volume: 0.8 });
    this.cameras.main.fade(800, 0, 0, 0);
    
    this.time.delayedCall(1000, () => {
        currentLevelIndex = (currentLevelIndex + 1) % LEVEL_SEQUENCE.length;
        this.isLevelTransitioning = false;
        // Always resume physics before restart to prevent freeze
        this.physics.world.resume();
        this.scene.restart();
    });
  }

  createControls() {
    this.controls = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.LEFT,
      right: Phaser.Input.Keyboard.KeyCodes.RIGHT,
      up: Phaser.Input.Keyboard.KeyCodes.UP,
      down: Phaser.Input.Keyboard.KeyCodes.DOWN,
      w: Phaser.Input.Keyboard.KeyCodes.W,
      a: Phaser.Input.Keyboard.KeyCodes.A,
      d: Phaser.Input.Keyboard.KeyCodes.D,
      space: Phaser.Input.Keyboard.KeyCodes.SPACE,
      shift: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      b: Phaser.Input.Keyboard.KeyCodes.B,
      v: Phaser.Input.Keyboard.KeyCodes.V,
      x: Phaser.Input.Keyboard.KeyCodes.X,
      c: Phaser.Input.Keyboard.KeyCodes.C,
      g: Phaser.Input.Keyboard.KeyCodes.G,
      l: Phaser.Input.Keyboard.KeyCodes.L,
      hurt: Phaser.Input.Keyboard.KeyCodes.H,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      four: Phaser.Input.Keyboard.KeyCodes.FOUR,
      five: Phaser.Input.Keyboard.KeyCodes.FIVE,
      six: Phaser.Input.Keyboard.KeyCodes.SIX,
      seven: Phaser.Input.Keyboard.KeyCodes.SEVEN,
    });
  }

  selectLevel(targetLevelIndex) {
    if (targetLevelIndex < 0 || targetLevelIndex >= LEVEL_SEQUENCE.length) return;
    if (targetLevelIndex === currentLevelIndex || this.isLevelTransitioning) return;
    this.isLevelTransitioning = true;
    if (this.levelMusic) this.levelMusic.stop();
    currentLevelIndex = targetLevelIndex;
    this.cameras.main.fade(300, 0, 0, 0);
    this.time.delayedCall(400, () => {
      this.isLevelTransitioning = false;
      this.physics.world.resume(); // prevent freeze on restart
      this.scene.restart();
    });
  }

  createLevelShortcuts() {
    ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"].forEach((code, idx) => {
      this.input.keyboard.on(`keydown-${code}`, () => this.selectLevel(idx));
    });
    this.input.keyboard.on("keydown-L", () => {
      if (this.isLevelTransitioning) return;
      if (this.levelMusic) this.levelMusic.stop();
      this.completeLevel();
    });
  }

  createHud() {
    const text = "A/D move  W jump  Space dash  Shift fly  V attack  X dodge  B guard  G ice  C blast  [1-6] Level  [L] Skip";
    this.add
      .text(24, 22, text, {
        fontFamily: "Georgia, serif",
        fontSize: "17px",
        color: "#f1d0aa",
        stroke: "#070209",
        strokeThickness: 4,
      })
      .setScrollFactor(0)
      .setDepth(100);
  }

  createAmbient() {
    const mapKey = this.mapKey || LEVEL_SEQUENCE[currentLevelIndex];
    const w = this.physics.world.bounds.width;
    const h = this.physics.world.bounds.height;
    
    if (mapKey === "city_underground") {
      // Green sewer mist
      this.add.particles(0, 0, "idle_frame_000", {
        x: { min: 0, max: w },
        y: { min: 360, max: h },
        lifespan: { min: 6000, max: 12000 },
        speedX: { min: -10, max: 20 },
        speedY: { min: -5, max: 5 },
        scale: { start: 0.18, end: 0.35 },
        alpha: { start: 0.08, end: 0 },
        tint: [0x228b22, 0x32cd32, 0x00ff7f],
        blendMode: "ADD",
        quantity: 1,
        frequency: 220,
      }).setDepth(6);
    } else if (mapKey === "demonrealm_map") {
      // Fiery embers rising
      this.add.particles(0, 0, "idle_frame_000", {
        x: { min: 0, max: w },
        y: { min: h - 400, max: h },
        lifespan: { min: 1500, max: 3800 },
        speedY: { min: -120, max: -30 },
        speedX: { min: -25, max: 25 },
        scale: { start: 0.08, end: 0.01 },
        alpha: { start: 0.45, end: 0 },
        tint: [0xff4d16, 0xff0000, 0xffd700],
        blendMode: "ADD",
        quantity: 3,
        frequency: 90,
      }).setDepth(16);
    } else if (mapKey === "space_bridge") {
      // Twinkling purple cosmic space dust / stars
      this.add.particles(0, 0, "idle_frame_000", {
        x: { min: 0, max: w },
        y: { min: 0, max: h },
        lifespan: { min: 2500, max: 5500 },
        scale: { start: 0.02, end: 0.10 },
        alpha: { start: 0.15, end: 0.7 },
        tint: [0xffffff, 0x87cefa, 0xda70d6],
        frequency: 110,
        quantity: 2,
      }).setDepth(2);
    } else if (mapKey === "gunstar_spaceship") {
      // Electric sparks
      this.add.particles(0, 0, "idle_frame_000", {
        x: { min: 0, max: w },
        y: { min: 0, max: h },
        lifespan: { min: 600, max: 1600 },
        speed: { min: 60, max: 180 },
        scale: { start: 0.04, end: 0 },
        alpha: { start: 0.75, end: 0 },
        tint: [0x00ffff, 0x1e90ff, 0xffffff],
        blendMode: "ADD",
        quantity: 1,
        frequency: 160,
      }).setDepth(16);
    }
  }

  createShaderGrade() {
    const postFx = this.cameras.main.postFX;
    if (!postFx) return;
    const mapKey = this.mapKey || LEVEL_SEQUENCE[currentLevelIndex];
    
    if (mapKey === "city_underground") {
      if (postFx.addVignette) postFx.addVignette(0.5, 0.5, 0.82, 0.34);
      if (postFx.addBloom) postFx.addBloom(0x33ff66, 0.25, 0.25, 1.0, 0.55, 4);
    } else if (mapKey === "demonrealm_map") {
      if (postFx.addVignette) postFx.addVignette(0.5, 0.5, 0.75, 0.45);
      if (postFx.addBloom) postFx.addBloom(0xff3300, 0.45, 0.45, 1.4, 0.65, 4);
    } else if (mapKey === "space_bridge") {
      if (postFx.addVignette) postFx.addVignette(0.5, 0.5, 0.90, 0.25);
      if (postFx.addBloom) postFx.addBloom(0x9933ff, 0.35, 0.35, 1.1, 0.45, 4);
    } else if (mapKey === "gunstar_spaceship") {
      if (postFx.addVignette) postFx.addVignette(0.5, 0.5, 0.80, 0.30);
      if (postFx.addBloom) postFx.addBloom(0x00ccff, 0.40, 0.40, 1.3, 0.50, 4);
    }
  }

  /**
   * Convert HSV color to RGB object.
   * @param {number} h - Hue (0-1)
   * @param {number} s - Saturation (0-1)
   * @param {number} v - Value (0-1)
   * @returns {{r:number, g:number, b:number}} RGB color (0-1)
   */
  hsvToRgb(h, s, v) {
    let r, g, b;
    const i = Math.floor(h * 6);
    const f = h * 6 - i;
    const p = v * (1 - s);
    const q = v * (1 - f * s);
    const t = v * (1 - (1 - f) * s);
    switch (i % 6) {
      case 0: r = v, g = t, b = p; break;
      case 1: r = q, g = v, b = p; break;
      case 2: r = p, g = v, b = t; break;
      case 3: r = p, g = q, b = v; break;
      case 4: r = t, g = p, b = v; break;
      case 5: r = v, g = p, b = t; break;
    }
    return { r, g, b };
  }

  addPlatform(x, y, width, height, color, alpha) {
    const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, color, alpha);
    platform.setStrokeStyle(2, 0x5c221c, 0.75);
    this.physics.add.existing(platform, true);
    this.platforms.add(platform);
    return platform;
  }

  addWall(x, y, width, height) {
    const wall = this.add.rectangle(x + width / 2, y + height / 2, width, height, 0x1a111b, 1);
    wall.setStrokeStyle(2, 0x67302a, 0.85);
    this.physics.add.existing(wall, true);
    this.platforms.add(wall);
    this.walls.push(wall);
    return wall;
  }

  flashGhost(sprite, count = 4) {
    for (let i = 1; i <= count; i += 1) {
      const ghost = this.add.image(sprite.x - sprite.displayWidth * 0.14 * i * Math.sign(sprite.scaleX), sprite.y, sprite.texture.key);
      ghost.setScale(sprite.scaleX, sprite.scaleY).setAlpha(0.32 / i).setTint(0x9ef8ff).setDepth(sprite.depth - i);
      this.tweens.add({ targets: ghost, alpha: 0, duration: 170 + i * 35, onComplete: () => ghost.destroy() });
    }
    this.cameras.main.flash(70, 220, 255, 255, false);
  }

  spawnEnergyBeam(source, direction) {
    const originX = source.x + direction * Math.max(80, source.displayWidth * 0.28);
    const originY = source.y - source.displayHeight * 0.18;
    const beamLength = 1380;
    const beamHeight = 188;
    const centerX = originX + direction * beamLength * 0.5;

    const damageZone = this.add.rectangle(centerX, originY, beamLength, beamHeight, 0xffffff, 0);
    this.physics.add.existing(damageZone);
    damageZone.body.allowGravity = false;
    damageZone.body.setImmovable(true);

    const aura = this.add.rectangle(centerX, originY, beamLength * 1.04, beamHeight * 1.35, 0x142dff, 0.16)
      .setDepth(28)
      .setBlendMode(Phaser.BlendModes.ADD);
    const outer = this.add.rectangle(centerX, originY, beamLength, beamHeight, 0x176bff, 0.34)
      .setDepth(29)
      .setBlendMode(Phaser.BlendModes.ADD);
    const core = this.add.rectangle(centerX, originY, beamLength, beamHeight * 0.48, 0xffffff, 0.88)
      .setDepth(31)
      .setBlendMode(Phaser.BlendModes.ADD);
    const hot = this.add.rectangle(centerX, originY, beamLength * 0.98, beamHeight * 0.22, 0xfff0a8, 0.95)
      .setDepth(32)
      .setBlendMode(Phaser.BlendModes.ADD);

    const muzzle = this.add.circle(originX, originY, 96, 0xffffff, 0.82).setDepth(33).setBlendMode(Phaser.BlendModes.ADD);
    const beamParts = [aura, outer, core, hot, muzzle];
    beamParts.forEach((part) => part.setScale(0.05, 1));

    this.tweens.add({
      targets: [aura, outer, core, hot],
      scaleX: 1,
      duration: 110,
      ease: "Cubic.out",
    });
    this.tweens.add({
      targets: muzzle,
      scale: { from: 0.7, to: 2.35 },
      alpha: { from: 0.9, to: 0 },
      duration: 320,
      ease: "Cubic.out",
    });
    this.tweens.add({
      targets: [aura, outer, core, hot],
      alpha: 0,
      delay: 230,
      duration: 260,
      ease: "Quad.in",
      onComplete: () => beamParts.forEach((part) => part.destroy()),
    });

    const beamEmitter = this.add.particles(centerX, originY, "idle_frame_000", {
      x: { min: Math.min(originX, originX + direction * beamLength), max: Math.max(originX, originX + direction * beamLength) },
      y: { min: originY - beamHeight * 0.5, max: originY + beamHeight * 0.5 },
      lifespan: { min: 160, max: 430 },
      speedX: { min: -90, max: 90 },
      speedY: { min: -320, max: 320 },
      scale: { start: 0.12, end: 0 },
      alpha: { start: 0.85, end: 0 },
      tint: [0xffffff, 0x72f7ff, 0xfff0a8],
      blendMode: "ADD",
      quantity: 18,
      frequency: 12,
    }).setDepth(34);

    const enemiesHit = new Set();
    this.physics.add.overlap(damageZone, this.enemies.map((enemy) => enemy.sprite), (_zone, enemySprite) => {
      const enemy = this.enemies.find((candidate) => candidate.sprite === enemySprite);
      if (!enemy || enemy.isDead || enemiesHit.has(enemy)) return;
      enemiesHit.add(enemy);
      this.triggerDamageFlash(enemy.sprite, "red");
      this.emitHitParticles(enemy.sprite.x, enemy.sprite.y - 80, "heavy");
      this.triggerImpactShockwave(enemy.sprite.x, enemy.sprite.y - 80, 1.7);
      enemy.sprite.setVelocityX(direction * 860);
      enemy.sprite.setVelocityY(-180);
      enemy.takeHit(5);
    });

    this.cameras.main.flash(90, 180, 245, 255, false);
    this.cameras.main.shake(360, 0.01);
    this.triggerHitStop(140);
    this.time.delayedCall(520, () => {
      damageZone.destroy();
      beamEmitter.destroy();
    });
  }

  spawnEnergyProjectile(source, direction, isFullCharge = false, scaleOverride = null) {
    const x = source.x + direction * Math.max(90, source.displayWidth * 0.34);
    const y = source.y - source.displayHeight * 0.18;
    const projectile = this.physics.add.sprite(x, y, "special_blast_attack_projectile_01");
    projectile.setDepth(18);
    let scale = isFullCharge ? 2.05 : 1.2;
    if (scaleOverride) scale = scaleOverride;
    projectile.fullCharge = isFullCharge;
    projectile.setScale(scale * direction, scale);
    projectile.setVelocityX(direction * (isFullCharge ? 980 : 780));
    projectile.body.allowGravity = false;
    projectile.play("energy_projectile");
    this.projectiles.add(projectile);

    const glow = this.add.circle(x, y, isFullCharge ? 62 : 34, isFullCharge ? 0xfff0a8 : 0x7cf8ff, 0.28)
      .setDepth(17)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: glow,
      scale: { from: 0.6, to: isFullCharge ? 2.2 : 1.7 },
      alpha: { from: isFullCharge ? 0.52 : 0.34, to: 0 },
      duration: isFullCharge ? 360 : 260,
      onComplete: () => glow.destroy(),
    });

    projectile.body.setSize(projectile.width * (isFullCharge ? 0.9 : 0.7), projectile.height * (isFullCharge ? 0.75 : 0.55), true);
    this.time.delayedCall(isFullCharge ? 2200 : 1600, () => projectile.active && projectile.destroy());
  }

  update(time, delta) {
    if (this.sewerActive) {
      this.updateSewerLevel(time, delta);
      return;
    }
    if (this.imageLevelConfig) {
      this.updateImageLevel(time, delta);
      return;
    }
    this.player.update(time, delta, this.controls, this.walls);
    const mapKey = LEVEL_SEQUENCE[currentLevelIndex];
    
    // Debug output every second
    if (Math.floor(time / 1000) > Math.floor((time - delta) / 1000)) {
        console.log(`[DEBUG] Level: ${mapKey} | Player: (${Math.round(this.player.sprite.x)}, ${Math.round(this.player.sprite.y)}) | Cam: (${Math.round(this.cameras.main.scrollX)}, ${Math.round(this.cameras.main.scrollY)})`);
    }

    
    // --- SPOTLIGHT UPDATE REMOVED ---
    if (!this.controls.shift.isDown) this.player.sprite.body.allowGravity = true;

    // --- DYNAMIC CAMERA OFFSET ---
    // Using lower/centered offsets to prevent character cut-off and show floor
    if (mapKey.startsWith("city_") || mapKey === "slug_1") {
        const threshold = (mapKey === "city_roofs" || mapKey === "city_part2" || mapKey === "slug_1") ? 600 : 1900;
        if (this.player.sprite.y < threshold) {
            this.cameras.main.setFollowOffset(0, -120); // Pushes camera up slightly (character lower on screen)
        } else {
            this.cameras.main.setFollowOffset(0, -80); // Center character lower
        }
    } else if (mapKey === "gunstar_spaceship") {
        this.cameras.main.setFollowOffset(0, -80);
    } else {
        this.cameras.main.setFollowOffset(0, -80);
    }

    // Update Enemies
    this.enemies = this.enemies.filter(e => e.sprite && e.sprite.active && !e.isDead);
    this.enemies.forEach((enemy) => enemy.update(time));

    // ── Level Specific Logic in Update ──

    // 1. City Environments: Acid Puddles at bottom of map
    if (mapKey.startsWith("city_") || mapKey === "slug_1") {
      const bottomThreshold = this.physics.world.bounds.height - 120;
      if (this.player.sprite.y > bottomThreshold && (!this.lastAcidDamageTime || time > this.lastAcidDamageTime + 800)) {
        this.lastAcidDamageTime = time;
        this.player.takeHit(10, this.player.sprite.x);
        this.player.sprite.body.setVelocityY(-400); // Bounce upward
        this.emitHitParticles(this.player.sprite.x, this.player.sprite.y, "energy");
      }
    }

    // 1b. Dark Forest: Murky water death at bottom of map
    if (mapKey === "dark_forest") {
      const waterY = this.physics.world.bounds.height - 80;
      if (this.player.sprite.y > waterY && (!this.lastWaterDamageTime || time > this.lastWaterDamageTime + 500)) {
        this.lastWaterDamageTime = time;
        this.player.takeHit(20, this.player.sprite.x); // Murky water hits hard
        this.player.sprite.body.setVelocityY(-600);
        this.cameras.main.shake(180, 0.006);
        this.emitHitParticles(this.player.sprite.x, this.player.sprite.y, "energy");
      }
    }

    // 2. Demonrealm: Rising Lava
    if (mapKey === "demonrealm_map" && this.lavaY !== undefined) {
      // Lava rises slowly (approx 28px/sec)
      this.lavaY -= 0.028 * delta;
      
      this.lavaGraphics.clear();
      // Outer glow/lava body
      this.lavaGraphics.fillStyle(0xff3300, 0.82);
      this.lavaGraphics.fillRect(0, this.lavaY, this.physics.world.bounds.width, this.physics.world.bounds.height - this.lavaY);
      // Top crust line
      this.lavaGraphics.fillStyle(0xffaa00, 0.95);
      this.lavaGraphics.fillRect(0, this.lavaY, this.physics.world.bounds.width, 12);
      
      // Damage player
      if (this.player.sprite.y > this.lavaY && (!this.lastLavaDamageTime || time > this.lastLavaDamageTime + 600)) {
        this.lastLavaDamageTime = time;
        this.player.takeHit(15, this.player.sprite.x);
        this.player.sprite.body.setVelocityY(-750); // Massive launch up!
        this.cameras.main.shake(200, 0.008);
      }
      
      // Execute enemies that touch lava
      this.enemies.forEach((enemy) => {
        if (!enemy.isDead && enemy.sprite.y > this.lavaY) {
          enemy.takeHit(999, enemy.sprite.x);
          this.showXpBonusText(enemy.sprite.x, enemy.sprite.y, "+25 LAVA EXECUTION");
        }
      });
    }

    // 3. Gunstar Spaceship: Toggle lasers
    if (mapKey === "gunstar_spaceship" && this.lasers) {
      this.lasers.forEach((laser) => {
        if (time > laser.nextToggle) {
          laser.active = !laser.active;
          laser.nextToggle = time + (laser.active ? 2000 : 1600); // 2s on, 1.6s off
          laser.rect.setVisible(laser.active);
          if (laser.active) {
            this.sound.play("shoot", { volume: 0.12 });
          }
        }
        
        if (laser.active) {
          laser.rect.setAlpha(0.65 + Math.sin(time * 0.04) * 0.2);
          const px = this.player.sprite.x;
          const py = this.player.sprite.y;
          
          if (Math.abs(px - laser.baseX) < 40) {
            if (!this.lastLaserDamageTime || time > this.lastLaserDamageTime + 800) {
              this.lastLaserDamageTime = time;
              this.player.takeHit(12, this.player.sprite.x);
              this.cameras.main.shake(150, 0.006);
              this.emitHitParticles(px, py, "energy");
            }
          }
        }
      });
    }

    // (Level select shortcuts are handled by keydown events registered in
    // createLevelShortcuts() so they fire even during hit-lock/attack frames.)

    // --- FALLBACK GOAL (World Edge) ---
    // If player reaches the far right of any map, transition to next level
    const worldWidth = this.physics.world.bounds.width;
    if (this.player.sprite.x > worldWidth - 150) {
        if (this.levelMusic) this.levelMusic.stop();
        this.completeLevel();
    }
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "game",
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: "#030206",
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 1600 },
      debug: false,
    },
  },
  // Load images as plain <img> elements. Phaser's default XHR/blob loader loses
  // large PNGs (6 MB+) in Chrome/Brave (net::ERR_FAILED), e.g. level backdrops and cutscenes.
  loader: {
    imageLoadType: "HTMLImageElement",
  },
  scene: [BootScene, TitleScene, LevelOneScene],
};

window.addEventListener("load", () => {
  if (!window.Phaser) {
    document.getElementById("game").innerHTML =
      '<p style="color:#f4dcc0;font:20px Georgia;padding:32px">Phaser did not load. Start this through a local server with network access for the CDN script.</p>';
    return;
  }
  window.__game = new Phaser.Game(config);
});
