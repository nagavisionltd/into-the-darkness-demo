const GAME_WIDTH = 1280;
const GAME_HEIGHT = 720;
const WORLD_SCALE = 3; 
const WORLD_WIDTH = 3840 * WORLD_SCALE; 
const LORD_SOUL_HEIGHT = 280; // Temporarily larger so player fits city underground tunnels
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

const A = "assets/";

const LEVEL_SEQUENCE = ["city_roofs", "city_part2", "slug_1", "dark_forest", "demonrealm_map", "space_bridge", "gunstar_spaceship"];
let currentLevelIndex = 0;


const SPRITES = {
  idle: ["frame_000", "frame_001", "frame_002", "frame_003", "frame_004"].map((name) => ({
    key: `idle_${name}`,
    path: `${A}sprites/L-soul/Idle/${name}.png`,
  })),
  run: [
    "frame_01_standing",
    "frame_02_liftoff",
    "frame_03_intheair",
    "frame_04_moving",
    "frame_05_fall",
    "frame_06_land",
  ].map((name) => ({ key: `run_${name}`, path: `${A}sprites/L-soul/move_forward/${name}.png` })),
  jumpNeutral: ["jump_up_01", "jump_up_02", "jump_up_03", "jump_up_04"].map((name) => ({
    key: `jump_${name}`,
    path: `${A}sprites/L-soul/jump/jump up/${name}.png`,
  })),
  jumpMove: ["jump_up_01", "jump_up_02", "jump_up_04", "jump_up_05", "jump_up_06"].map((name) => ({
    key: `jump_move_${name}`,
    path: `${A}sprites/L-soul/jump/jump+movement/${name}.png`,
  })),
  fall: ["jump_fall_01", "jump_fall_02", "jump_fall_03"].map((name) => ({
    key: `fall_${name}`,
    path: `${A}sprites/L-soul/jump/jump_fall/${name}.png`,
  })),
  somersault: ["somersault_1", "somersault_2"].map((name) => ({
    key: `somersault_${name}`,
    path: `${A}sprites/L-soul/jump/somersault/${name}.png`,
  })),
  dash: ["dash_000", "dash_001", "dash_002", "dash_003"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/dash/${name}.png`,
  })),
  flash: ["frame_0", "frame_01", "frame_02", "frame_03", "frame_04", "frame_05"].map((name) => ({
    key: `flash_${name}`,
    path: `${A}sprites/L-soul/flash_step/${name}.png`,
  })),
  flyIdle: ["fly_idle_01", "fly_idle_02"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/fly_idle/${name}.png`,
  })),
  flyFast: ["fly_fast_01", "fly_fast_02", "fly_fast_03", "fly_fast_04", "fly_fast_05"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/${name}.png`,
  })),
  flyDirectional: ["fly_forward", "fly_up", "fly_down", "fly_air_hurt"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/fly/${name}.png`,
  })),
  wall: ["wall_grab_01", "wall_jump_01", "wall_jump_02_jump", "wall_slide_01"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/wall_jump/${name}.png`,
  })),
  guard: ["guard_01", "guard_break_01", "guard_break_02", "guard_break_03", "guard_break_04", "guard_break_05_recovery"].map(
    (name) => ({ key: name, path: `${A}sprites/L-soul/guard/${name}.png` }),
  ),
  hurt: ["hurt1", "hurt2", "hurt3_recover"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/hurt/${name}.png`,
  })),
  combo1: ["hit1_jab1", "hit1_jab2", "hit1_jab3", "hit1_jab4"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png`,
  })),
  combo2: ["hit2_1", "hit2_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png`,
  })),
  combo3: ["hit3_1", "hit3_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png`,
  })),
  combo4: ["hit4_melee7_01", "hit4_melee7_02", "hit4_melee7_03", "hit4_melee7_04"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/attack_combo/${name}.png`,
  })),
  airCombo1: ["air_punch_hit1_1", "air_punch_hit1_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/air_attacks/punch_air/${name}.png`,
  })),
  airCombo2: ["air_punch_hit2_1", "air_punch_hit2_2"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/air_attacks/punch_air/${name}.png`,
  })),
  airBlast: ["b01", "b02", "b03_fire", "b04_blast_projectile"].map((name) => ({
    key: `air_${name}`,
    path: `${A}sprites/L-soul/attack/air_attacks/energy_blast_air/${name}.png`,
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
  ].map((name) => ({ key: name, path: `${A}sprites/L-soul/attack/ice_blast/${name}.png` })),
  iceFloor: ["ice_slide_01", "ice_slide_02", "ice_slide_03", "ice_slide_04"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/ice_floor_attack/${name}.png`,
  })),
  energyCharge: ["special_blast_attack_01", "special_blast_attack_02", "special_blast_attack_03"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/1.charge/${name}.png`,
  })),
  energyFire: ["special_blast_attack_04", "special_blast_attack_05", "special_blast_attack_06"].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/2.fire/${name}.png`,
  })),
  energyOneHand: ["1hb_01", "1hb_02", "1hb_03", "1hb_04", "1hb_05"].map((name) => ({
    key: `1hb_${name}`,
    path: `${A}sprites/L-soul/attack/energy_blast_one_hand/${name}.png`,
  })),
  energyProjectile: [
    "special_blast_attack_projectile_01",
    "special_blast_attack_projectile_02",
    "special_blast_attack_projectile_03",
    "special_blast_attack_projectile_04",
  ].map((name) => ({
    key: name,
    path: `${A}sprites/L-soul/attack/energy_blast/special_blast_projectile_animation/${name}.png`,
  })),
  dodge: ["frame_001", "frame_002"].map((name) => ({
    key: `dodge_${name}`,
    path: `${A}sprites/L-soul/dodge/${name}.png`,
  })),

  cyborg_idle: ["sprite_001", "sprite_002"].map(n => ({ key: `cyborg_idle_${n}`, path: `${A}sprites/Enemies/cyborg/idle/${n}.png` })),
  cyborg_run: ["sprite_004", "sprite_005", "sprite_006", "sprite_007", "sprite_008"].map(n => ({ key: `cyborg_run_${n}`, path: `${A}sprites/Enemies/cyborg/run/${n}.png` })),
  cyborg_attack: ["melee_01_left_punch", "melee_02_right_punch", "melee_03_uppercut", "melee_04_kick"].map(n => ({ key: `cyborg_attack_${n}`, path: `${A}sprites/Enemies/cyborg/attack/${n}.png` })),
  cyborg_hurt: ["hurt1", "hurt2", "death"].map(n => ({ key: `cyborg_hurt_${n}`, path: `${A}sprites/Enemies/cyborg/hurt/${n}.png` })),
  
  demon_walk: ["walk_01", "walk_02", "walk_03", "walk_04", "walk_05"].map(n => ({ key: `demon_walk_${n}`, path: `${A}sprites/Enemies/demon_grunt/walk/${n}.png` })),
  demon_attack: ["melee_01", "melee_02", "melee_03"].map(n => ({ key: `demon_attack_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/melee_attack/${n}.png` })),
  demon_barge: ["barge_01", "barge_02", "barge_03", "barge_04", "barge_05"].map(n => ({ key: `demon_barge_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/barge_attack/${n}.png` })),
  
  spider_idle: ["idle", "idle_02"].map(n => ({ key: `spider_idle_${n}`, path: `${A}sprites/Enemies/robot_spider/${n}.png` })),
  spider_shoot: ["shoot_01", "shoot_02", "shoot_03", "shoot_04"].map(n => ({ key: `spider_shoot_${n}`, path: `${A}sprites/Enemies/robot_spider/shoot/${n}.png` })),
  spider_hurt: ["hurt_01", "hurt_02", "hurt_03"].map(n => ({ key: `spider_hurt_${n}`, path: `${A}sprites/Enemies/robot_spider/hurt/${n}.png` })),
  
  alien_fly: ["1", "2", "3", "4", "5", "6", "7", "8"].map(n => ({ key: `alien_fly_${n}`, path: `${A}sprites/Enemies/alien-flying-enemy/sprites/alien-enemy-flying${n}.png` })),
  demon_hammer: ["hammer_hit_01", "hammer_hit_02", "hammer_hit_03", "hammer_hit_04"].map(n => ({ key: `demon_hammer_${n}`, path: `${A}sprites/Enemies/demon_grunt/attack/hammer_attack/${n}.png` })),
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


function flattenSprites() {
  return Object.values(SPRITES).flat();
}

function animFrames(scene, group) {
  return SPRITES[group].map((frame) => ({ key: frame.key }));
}

class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload() {
    this.load.image("cover", `${A}into_darkness_cover_plain.png`);
    this.load.image("title_bg", `${A}into_the_darkness_background.png`);
    this.load.image("title_logo", `${A}into_the_darkness_logo_transparent.png`);
    this.load.image("level-bg", `${A}background.png`);
    
    // Level 1 - City Underground tilesets
    this.load.image("tiles_back", `${A}tilesets/sewer/sewer_back.png`);
    this.load.image("tiles_front", `${A}tilesets/sewer/sewer_front.png`);
    this.load.image("tiles_mid", `${A}tilesets/sewer/sewer_mid.png`);
    this.load.image("tiles_main", `${A}tilesets/sewer/sewer_tiles.png`);
    this.load.image("bg_level_bg", `${A}background.png`);
    this.load.image("caverns_back_walls", `${A}tilesets/caverns-files-web/layers/back-walls.png`);
    this.load.image("caverns_background", `${A}tilesets/caverns-files-web/layers/background.png`);
    this.load.image("caverns_tiles", `${A}tilesets/caverns-files-web/layers/tiles.png`);

    // Level 1 - City Roofs tilesets
    this.load.image("roofs_cave_parallax", `${A}tilesets/level3/cave_parallax_layers.png`);
    this.load.image("roofs_parallax_bg", `${A}tilesets/level3/parallax_background_layers.png`);
    this.load.image("roofs_cave_tiles", `${A}tilesets/level3/underground_cave_tileset.png`);
    this.load.image("roofs_urban_tiles", `${A}tilesets/level3/urban_gothic_tileset.png`);
    this.load.image("roofs_gemini_bg", `${A}tilesets/Gemini_Generated_Image_sunmzisunmzisunm.png`);
    this.load.image("mslug_underground", `${A}tilesets/MSlug3_UndegroundM1.png`);
    this.load.image("mslug_mission1", `${A}tilesets/Neo Geo _ NGCD - Metal Slug 2 _ Metal Slug X - Stages - Mission 1 (X).png`);

    // Shared / Cross-level tilesets
    this.load.image("frame_000", `${A}tilesets/level2/frame_000.png`);
    this.load.image("frame_053", `${A}tilesets/level2/frame_053.png`);
    this.load.image("sheey", `${A}tilesets/level2/sheey.png`);
    this.load.image("demonrealm_img", `${A}tilesets/demonrealm.png`);
    this.load.image("gemini_bg_img", `${A}tilesets/gemini_bg.png`);
    this.load.image("horror_tiles", `${A}tilesets/Pixel_art_tilemap_horror_platformer_202606012356.jpeg`);

    // Level 4 - Gunstar Spaceship tilesets
    this.load.image("gunstar_heroes_tiles", `${A}tilesets/GUNSTAR-HEROES.png`);
    this.load.image("mars_back", `${A}tilesets/mars_back.png`);
    this.load.image("gs_assets_053", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_053.png`);
    this.load.image("gs_assets_054", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_054.png`);
    this.load.image("gs_assets_050", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_050.png`);
    this.load.image("gs_assets_028", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_028.png`);
    this.load.image("gs_assets_030", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_030.png`);
    this.load.image("gs_assets_004", `${A}tilesets/gunstar-heroes/gunstar-heroes-assets_004.png`);
    this.load.image("warped_77187", `${A}tilesets/warped/77187.png`);
    this.load.image("warped_77201", `${A}tilesets/warped/77201.png`);
    this.load.image("warped_77217", `${A}tilesets/warped/77217.png`);
    this.load.image("warped_bg", `${A}tilesets/warped/background.png`);
    this.load.image("warped_mid_no_fungus", `${A}tilesets/warped/middleground-no-fungus.png`);
    this.load.image("warped_mid", `${A}tilesets/warped/middleground.png`);
    this.load.image("warped_props", `${A}tilesets/warped/props.png`);
    this.load.image("warped_tiles", `${A}tilesets/warped/tilesets.png`);
    this.load.image("warped_walls", `${A}tilesets/warped/walls.png`);
    this.load.image("rocky_back", `${A}tilesets/rocky_pass/back.png`);

    // Level 7 - Dark Forest tilesets
    const H = `${A}tilesets/HauntedForest/Layers/`;
    this.load.image("forest_back_tileset", `${H}back-tileset.png`);
    this.load.image("forest_back", `${H}back.png`);
    this.load.image("forest_middle", `${H}middle.png`);
    this.load.image("forest_props", `${H}props.png`);
    this.load.image("forest_tileset_old", `${H}tileset-old.png`);
    this.load.image("forest_tree_2", `${H}tree-2.png`);
    this.load.image("forest_water_tileset", `${H}water-tileset.png`);
    this.load.image("forest_tileset", `${H}tileset.png`);

    // Tilemaps
    this.load.tilemapTiledJSON("city_roofs", `${A}tilemaps/level_1_city_roofs.tmj`);
    this.load.tilemapTiledJSON("city_part2", `${A}tilemaps/level_1_part_2.tmj`);
    this.load.tilemapTiledJSON("slug_1", `${A}tilemaps/slug_1.tmj`);
    this.load.tilemapTiledJSON("dark_forest", `${A}tilemaps/dark_forest.tmj`);
    this.load.tilemapTiledJSON("city_underground", `${A}tilemaps/level_1_city_underground.tmj`);
    this.load.tilemapTiledJSON("demonrealm_map", `${A}tilemaps/demonrealm.tmj`);
    this.load.tilemapTiledJSON("space_bridge", `${A}tilemaps/space-bridge.tmj`);
    this.load.tilemapTiledJSON("gunstar_spaceship", `${A}tilemaps/v10_gunstar_heroes_spaceship.tmj`);

    this.load.image("boss1", `${A}sprites/Enemies/boss1.png`);
    this.load.image("demon_idle", `${A}sprites/Enemies/demon_grunt/idle.png`);
    
    // Enemy Sprites
    this.load.image("enemy_walker", `${A}sprites/Enemies/alien-walking-enemy/PNG/idle/sprite_001.png`);

    flattenSprites().forEach((sprite) => this.load.image(sprite.key, sprite.path));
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

    this.titleMusic = this.sound.add("title", { loop: true, volume: 0.45 });
    this.titleMusic.play();
    const start = () => {
      if (this.titleMusic) this.titleMusic.stop();
      this.sound.play("jump", { volume: 0.5 });
      currentLevelIndex = 0; 
      this.scene.start("LevelOneScene");
    };
    this.input.keyboard.once("keydown-ENTER", start);
    this.input.once("pointerdown", start);
  }
}

class LordSoul {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(x, y, "idle_frame_000");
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

    // Melee Hitbox
    this.attackHitbox = scene.add.rectangle(0, 0, 120, 100, 0xff0000, 0);
    scene.physics.add.existing(this.attackHitbox);
    this.attackHitbox.body.allowGravity = false;
    this.attackHitbox.body.enable = false;
    this.attackHitboxOffCall = null;

    this.sprite.on(Phaser.Animations.Events.ANIMATION_UPDATE, () => this.normalizeFrame());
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
    const textureKey = this.sprite.texture?.key || "";
    const animKey = this.sprite.anims.currentAnim?.key || "";
    const isFlyFast = animKey === "fly_fast" || textureKey.startsWith("fly_fast_");
    const frameHeight = frame?.realHeight || this.sprite.height || LORD_SOUL_HEIGHT;
    const frameWidth = frame?.realWidth || this.sprite.width || LORD_SOUL_FLY_FAST_WIDTH;
    let scale = isFlyFast ? LORD_SOUL_FLY_FAST_WIDTH / frameWidth : LORD_SOUL_HEIGHT / frameHeight;
    if (animKey === "dodge") scale *= 0.85; // Scale down dodge frames a tiny bit
    this.sprite.setScale(scale * this.facing, scale);
    this.sprite.body.setSize(Math.max(42, 70 / Math.abs(scale)), Math.max(90, 230 / Math.abs(scale)), true);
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

    // Update Hitbox Position
    this.attackHitbox.x = this.sprite.x + (this.facing * 100);
    this.attackHitbox.y = this.sprite.y - 120;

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
        const duration = flow.duration;
        
        this.lock(time, flow.lock);
        this.play(anim, false);
        
        // Lunge
        body.setVelocityX(this.facing * flow.lunge);
        
        // Sound & Hitbox
        this.scene.sound.play("shoot", { volume: 0.4, detune: flow.detune });
        this.enableAttackHitbox(flow.hitbox);
        
        this.comboTimer = time + COMBO_WINDOW;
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
      this.lock(time, 380);
      this.play("ice_floor", false);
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
          this.play("energy_charge");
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
      this.play(isSomersault ? "somersault" : moving ? "jump_move" : "jump_neutral", false);
      if (isSomersault) {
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

    if (Math.abs(body.velocity.x) > 35) {
      if (horizontal !== 0) {
        this.play("run", true);
        if (this.sprite.anims.currentFrame && this.sprite.anims.currentFrame.index === 4) {
          this.sprite.anims.pause();
        } else if (!this.sprite.anims.isPlaying) {
          this.sprite.anims.resume();
        }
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

    if (vertical < 0) {
      this.sprite.anims.stop();
      this.sprite.setTexture("fly_up");
    } else if (vertical > 0) {
      this.sprite.anims.stop();
      this.sprite.setTexture("fly_down");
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
    
    if (["dash", "flash_step", "combo1", "combo2", "combo3", "combo4", "air_combo1", "air_combo2", "air_blast", "ice_floor", "energy_fire", "hurt", "wall_jump", "somersault", "dodge"].includes(anim.key)) {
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
        this.sprite.setScale(8);
        this.sprite.body.setSize(30, 28);
        this.sprite.body.setOffset(2, 2);
    }
    this.sprite.body.setCollideWorldBounds(true);

    this.health = 5;
    this.speed = 120;
    this.chaseSpeed = 190;
    this.senseRadius = 720;
    this.loseRadius = 980;
    this.aggroUntil = 0;
    this.facing = -1;
    this.isDead = false;
    this.stunnedUntil = 0;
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
    this.health = 12;
    this.speed = 180;
    this.chaseSpeed = 320;
    
    // Size: Same as demon grunt (0.95)
    this.sprite.setScale(0.95);
    this.sprite.body.setSize(220, 380);
    this.sprite.body.setOffset(20, 10);
    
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
    this.health = 25;
    this.speed = 120;
    this.chaseSpeed = 180;
    this.sprite.setScale(0.95);
    this.sprite.body.setSize(200, 320);
    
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

class SpiderEnemy extends Enemy {
  constructor(scene, x, y) {
    super(scene, x, y);
    this.sprite.setTexture("spider_idle_idle");
    this.sprite.play("spider_idle");
    this.health = 10;
    this.speed = 80;
    this.nextShootAt = 0;
    
    // Size: Larger as requested
    this.sprite.setScale(0.65);
    this.sprite.body.setSize(480, 360);
    this.sprite.body.setOffset(15, 20);
    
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
    this.health = isLarge ? 12 : 5;
    this.sprite.body.allowGravity = false;
    this.speed = isLarge ? 160 : 280;
    this.floatY = y;
    
    // Scaling
    const baseScale = isLarge ? 3.0 : 1.4;
    this.sprite.setScale(baseScale);
    this.sprite.body.setSize(isLarge ? 120 : 60, isLarge ? 80 : 40);
    
    this.sprite.setTint(isLarge ? 0xff0055 : 0x00ffff);
    this.nextAttackAt = 0;
    this.isDashing = false;
  }
  
  update(time) {
    if (this.isDead) return;
    if (!this.isDashing) {
      super.update(time);
      this.sprite.y = this.floatY + Math.sin(time / 200) * 40;
    }
    
    const player = this.scene.player?.sprite;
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
    console.log("Loading Level:", mapKey);

    // ── Level Specific Scaling ──
    let lvlScale = 3.0;
    if (mapKey === "city_roofs")       lvlScale = 3.2; // Level 1 roofs
    if (mapKey === "city_part2")       lvlScale = 3.4; // Level 1 Part 2
    if (mapKey === "city_underground") lvlScale = 3.8; // Underground tunnels — player needs to fit
    if (mapKey === "slug_1")           lvlScale = 4.5; // Metal Slug level — raw height only 224px, must scale up
    if (mapKey === "dark_forest")      lvlScale = 4.5; // Dark Forest — 7 tiles tall × 16px = 112px raw, must scale up
    if (mapKey === "demonrealm_map")   lvlScale = 3.0; // Large epic demonrealm
    if (mapKey === "space_bridge")     lvlScale = 3.2; // Large epic space bridge
    if (mapKey === "gunstar_spaceship") lvlScale = 4.2; // Gunstar spaceship — scaled up

    // ── Tilemap Integration ──
    const map = this.make.tilemap({ key: mapKey });
    
    // Universal tileset loader helper
    const tryAdd = (mapName, key, tileW = 32, tileH = 32) => {
      if (!map.tilesets.some(ts => ts.name === mapName)) return null;
      return map.addTilesetImage(mapName, key, tileW, tileH);
    };

    // Attempt to map ALL known tilesets to the current map.
    // Ambiguous short names (back, middle, props, walls, tileset) are gated
    // per-level so the wrong image is never bound to a tileset name.
    const allTilesets = [
      // Sewer / Underground
      tryAdd("sewer_back",   "tiles_back"),
      tryAdd("sewer_front",  "tiles_front"),
      tryAdd("sewer_mid",    "tiles_mid"),
      tryAdd("sewer_tiles",  "tiles_main"),
      tryAdd("background",   "caverns_background"),
      tryAdd("back-walls",   "caverns_back_walls"),
      tryAdd("tiles",        "caverns_tiles"),

      // Roofs / city_part2 / slug_1 shared
      tryAdd("cave_parallax_layers",       "roofs_cave_parallax"),
      tryAdd("parallax_background_layers", "roofs_parallax_bg"),
      tryAdd("underground_cave_tileset",   "roofs_cave_tiles"),
      tryAdd("urban_gothic_tileset",       "roofs_urban_tiles"),
      tryAdd("Gemini_Generated_Image_sunmzisunmzisunm", "roofs_gemini_bg"),
      tryAdd("Pixel_art_tilemap_horror_platformer_202606012356", "horror_tiles"),
      tryAdd("MSlug3_UndegroundM1", "mslug_underground"),
      tryAdd("Neo Geo _ NGCD - Metal Slug 2 _ Metal Slug X - Stages - Mission 1 (X)", "mslug_mission1"),

      // Demonrealm / Space Bridge shared
      tryAdd("demonrealm",   "demonrealm_img"),
      tryAdd("Gemini_Generated_Image_3c1die3c1die3c1d", "gemini_bg_img"),
      tryAdd("frame_000",    "frame_000"),
      tryAdd("frame_053",    "frame_053"),
      tryAdd("sheey",        "sheey"),

      // Gunstar / Space Bridge shared
      tryAdd("GUNSTAR-HEROES", "gunstar_heroes_tiles"),
      tryAdd("mars_back",      "mars_back"),
      tryAdd("gunstar-heroes-assets_053", "gs_assets_053"),
      tryAdd("gunstar-heroes-assets_054", "gs_assets_054"),
      tryAdd("gunstar-heroes-assets_050", "gs_assets_050"),
      tryAdd("gunstar-heroes-assets_028", "gs_assets_028"),
      tryAdd("gunstar-heroes-assets_030", "gs_assets_030"),
      tryAdd("gunstar-heroes-assets_004", "gs_assets_004"),
      tryAdd("77187",          "warped_77187"),
      tryAdd("77201",          "warped_77201"),
      tryAdd("77217",          "warped_77217"),
      tryAdd("middleground-no-fungus", "warped_mid_no_fungus"),

      // Warped ambiguous names — only for non-forest levels
      ...(mapKey !== "dark_forest" ? [
        tryAdd("middleground", "warped_mid"),
        tryAdd("props",        "warped_props"),
        tryAdd("tilesets",     "warped_tiles"),
        tryAdd("walls",        "warped_walls"),
        tryAdd("back",         "rocky_back"),
      ] : []),

      // Dark Forest — only loaded for dark_forest
      ...(mapKey === "dark_forest" ? [
        tryAdd("back-tileset",  "forest_back_tileset"),
        tryAdd("back",          "forest_back"),
        tryAdd("middle",        "forest_middle"),
        tryAdd("props",         "forest_props"),
        tryAdd("tileset-old",   "forest_tileset_old"),
        tryAdd("tree-2",        "forest_tree_2"),
        tryAdd("water-tileset", "forest_water_tileset"),
        tryAdd("tileset",       "forest_tileset"),
      ] : []),
    ].filter(Boolean);

    // ── Parallax Layer Configuration ──
    // Per-level scroll factor tables: layer name fragment -> [scrollX, scrollY]
    const PARALLAX_CONFIG = {
      city_roofs:       { sky: [0.04, 0.05], background: [0.15, 0.2], back: [0.15, 0.2], houses: [0.4, 0.6], mid: [0.55, 0.7], buildings: [0.72, 0.85], floor: [1.0, 1.0] },
      city_part2:       { red: [0.04, 0.05], sky: [0.04, 0.05], background: [0.18, 0.25], back: [0.18, 0.25], mid: [0.52, 0.7], buildings: [0.75, 0.88], floor: [1.0, 1.0] },
      slug_1:           { red: [0.04, 0.05], background: [0.12, 0.15], back: [0.12, 0.15], "back-2": [0.22, 0.25], "Tile Layer 3": [0.55, 0.65], middle: [0.5, 0.65], tree: [0.72, 0.8], floor: [1.0, 1.0] },
      dark_forest:      { back: [0.08, 0.1], "back-2": [0.18, 0.22], middle: [0.42, 0.55], tree: [0.65, 0.75], water: [0.95, 1.0], floor: [1.0, 1.0] },
      demonrealm_map:   { background: [0.1, 0.12], back: [0.1, 0.12], "Tile Layer 2": [0.35, 0.5], floor: [1.0, 1.0] },
      space_bridge:     { background: [0.05, 0.08], back: [0.05, 0.08], "Tile Layer 2": [0.3, 0.45], floor: [1.0, 1.0] },
      gunstar_spaceship:{ background: [0.07, 0.1], back: [0.07, 0.1], middle: [0.4, 0.55], near: [0.78, 0.88], floor: [1.0, 1.0] },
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

    // Layers — only process tile layers; skip objectgroups (Collisions, Goal etc)
    map.layers.forEach((layerData) => {
        if (layerData.type !== 'tilelayer') return;
        const layer = map.createLayer(layerData.name, allTilesets, 0, 0);
        if (layer) {
            layer.setScale(lvlScale);
            const [sx, sy] = getScrollFactor(layerData.name);
            layer.setScrollFactor(sx, sy);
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

    // ── Player & Camera ──
    let fallbackX = 180;
    let fallbackY = 470;
    if (mapKey === "slug_1" || mapKey === "gunstar_spaceship" || mapKey === "dark_forest") {
      fallbackY = 60; // Safe height above ground for short height maps
    }
    const spawnObj = map.getObjectLayer("player_spawn_point")?.objects[0] || { x: fallbackX, y: fallbackY, width: 0, height: 0 };
    const spawnX = spawnObj.x * lvlScale;
    const spawnY = spawnObj.y * lvlScale;
    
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

    // Procedural enemy spawn generation if level map has no native spawn points.
    // Spawn Y is in UNSCALED tile coords — lvlScale is applied in the forEach below.
    // Target 2 tiles above the bottom row so enemies land on the floor.
    if (enemySpawns.length === 0 && (mapKey === "slug_1" || mapKey === "dark_forest" || mapKey === "demonrealm_map" || mapKey === "space_bridge" || mapKey === "gunstar_spaceship")) {
      console.log("Generating procedural enemy spawns for level:", mapKey);
      const levelW = scaledWidth;
      const enemyCount = mapKey === "gunstar_spaceship" ? 12 : 8;
      const spacing = (levelW - 800) / enemyCount;
      // Floor row in unscaled px: (mapHeight - 2) * tileHeight
      const floorYUnscaled = (map.height - 2) * map.tileHeight;
      const tallMapFloorY = (scaledHeight - 350) / lvlScale;
      for (let i = 0; i < enemyCount; i++) {
        const ex = 600 + i * spacing;
        const isShortMap = mapKey === "slug_1" || mapKey === "gunstar_spaceship" || mapKey === "dark_forest";
        enemySpawns.push({ x: ex / lvlScale, y: isShortMap ? floorYUnscaled : tallMapFloorY });
      }
    }
    
    enemySpawns.forEach((spawn, index) => {
      const ex = spawn.x * lvlScale;
      const ey = spawn.y * lvlScale;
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
    const defs = [
      ["idle", "idle", 8, -1],
      ["run", "run", 12, 0],
      ["dodge", "dodge", 10, 0],
      ["jump_neutral", "jumpNeutral", 12, 0],
      ["jump_move", "jumpMove", 12, 0],
      ["fall", "fall", 10, -1],
      ["somersault", "somersault", 28, 0],
      ["dash", "dash", 18, 0],
      ["flash_step", "flash", 20, 0],
      ["fly_idle", "flyIdle", 4, -1],
      ["fly_fast", "flyFast", 14, -1],
      ["guard_break", "guard", 10, 0],
      ["hurt", "hurt", 10, 0],
      ["combo1", "combo1", 18, 0],
      ["combo2", "combo2", 16, 0],
      ["combo3", "combo3", 13, 0],
      ["combo4", "combo4", 8, 0],
      ["air_combo1", "airCombo1", 10, 0],
      ["air_combo2", "airCombo2", 9, 0],
      ["air_blast", "airBlast", 12, 0],
      ["ice_blast", "iceBlast", 14, 0],
      ["ice_floor", "iceFloor", 12, 0],
      ["energy_charge", "energyCharge", 8, -1],
      ["energy_fire", "energyFire", 14, 0],
      ["energy_projectile", "energyProjectile", 16, -1],
      ["energy_one_hand", "energyOneHand", 18, 0],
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

    defs.forEach(([key, group, frameRate, repeat]) => {
      if (!this.anims.exists(key)) this.anims.create({ key, frames: animFrames(this, group), frameRate, repeat });
    });

    if (!this.anims.exists("fly_forward")) {
      this.anims.create({ key: "fly_forward", frames: [{ key: "fly_forward" }], frameRate: 1, repeat: -1 });
    }
    if (!this.anims.exists("wall_slide")) {
      this.anims.create({ key: "wall_slide", frames: [{ key: "wall_slide_01" }], frameRate: 1, repeat: -1 });
    }
    if (!this.anims.exists("wall_grab")) {
      this.anims.create({ key: "wall_grab", frames: [{ key: "wall_grab_01" }], frameRate: 1, repeat: -1 });
    }
    if (!this.anims.exists("wall_jump")) {
      this.anims.create({ key: "wall_jump", frames: [{ key: "wall_jump_01" }, { key: "wall_jump_02_jump" }], frameRate: 14 });
    }
    if (!this.anims.exists("guard")) {
      this.anims.create({ key: "guard", frames: [{ key: "guard_01" }], frameRate: 1, repeat: -1 });
    }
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

  createHud() {
    const text = "Arrows/A-D move  W/Up jump  Space dash/fly boost  B guard/flash  V attack  Shift fly  [1-6] Level Select  [L] Skip Level";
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
    const mapKey = LEVEL_SEQUENCE[currentLevelIndex];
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
    const mapKey = LEVEL_SEQUENCE[currentLevelIndex];
    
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
    this.player.update(time, delta, this.controls, this.walls);
    const mapKey = LEVEL_SEQUENCE[currentLevelIndex];
    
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

    // --- LEVEL SELECT SHORTCUTS ---
    let targetLevelIndex = -1;
    if (Phaser.Input.Keyboard.JustDown(this.controls.one))   targetLevelIndex = 0;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.two))   targetLevelIndex = 1;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.three)) targetLevelIndex = 2;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.four))  targetLevelIndex = 3;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.five))  targetLevelIndex = 4;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.six))   targetLevelIndex = 5;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.seven)) targetLevelIndex = 6;
    else if (Phaser.Input.Keyboard.JustDown(this.controls.l)) {
        if (this.levelMusic) this.levelMusic.stop();
        this.completeLevel();
        return;
    }

    if (targetLevelIndex !== -1 && targetLevelIndex < LEVEL_SEQUENCE.length && targetLevelIndex !== currentLevelIndex && !this.isLevelTransitioning) {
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
  scene: [BootScene, TitleScene, LevelOneScene],
};

window.addEventListener("load", () => {
  if (!window.Phaser) {
    document.getElementById("game").innerHTML =
      '<p style="color:#f4dcc0;font:20px Georgia;padding:32px">Phaser did not load. Start this through a local server with network access for the CDN script.</p>';
    return;
  }
  new Phaser.Game(config);
});
