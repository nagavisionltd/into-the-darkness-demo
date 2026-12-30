// Real combat playtest: an autoplayer drives real key events through CDP to clear
// the 3 London image levels (city_roofs → city_part2 → slug_1 → dark_forest).
// Verifies: enemy sizes, hit registration, player damage, wave progression, cutscenes.
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9584;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-cb-${Date.now()}`, "--window-size=1280,720", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });

const KEYS = {
  a: ["a", "KeyA", 65], d: ["d", "KeyD", 68], w: ["w", "KeyW", 87], v: ["v", "KeyV", 86],
  b: ["b", "KeyB", 66], x: ["x", "KeyX", 88], g: ["g", "KeyG", 71], c: ["c", "KeyC", 67],
  enter: ["Enter", "Enter", 13],
};

async function getTarget() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t = l.find((x) => x.type === "page"); if (t) return t; } catch {} await sleep(250); } throw new Error("no target"); }

let ws, id = 0; const pend = new Map(); const errors = []; const logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); return r.exceptionDetails ? "ERR " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : r.result?.value; };
const shot = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64")); };

const down = new Set();
const keyDown = async (name) => { if (down.has(name)) return; down.add(name); const [k, c, v] = KEYS[name]; await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code: c, windowsVirtualKeyCode: v, nativeVirtualKeyCode: v }); };
const keyUp = async (name) => { if (!down.has(name)) return; down.delete(name); const [k, c, v] = KEYS[name]; await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: c, windowsVirtualKeyCode: v, nativeVirtualKeyCode: v }); };
const releaseAll = async () => { for (const n of [...down]) await keyUp(n); };

const STATE = `(()=>{
  const g = window.__game; if(!g) return JSON.stringify({boot:false});
  const s = g.scene.getScene('LevelOneScene');
  if(!s || !s.sys.isActive()) return JSON.stringify({scene:null, names: g.scene.getScenes(true).map(x=>x.scene.key)});
  const p = s.player, ps = p && p.sprite;
  if(!p || !ps) return JSON.stringify({scene:'LevelOneScene', loading:true, level: s.imageLevelConfig ? s.imageLevelConfig.title : 'tilemap'});
  const enemies = (s.enemies||[]).filter(e=>!e.isDead && e.sprite && e.sprite.active).map(e=>({cls:e.constructor.name, x:Math.round(e.sprite.x), y:Math.round(e.sprite.y), hp:e.health, dw:Math.round(e.sprite.displayWidth), dh:Math.round(e.sprite.displayHeight), atk:!!e.isAttacking, big:!!e.isLarge, vy:Math.round(e.sprite.body?.velocity?.y||0)}));
  return JSON.stringify({scene:'LevelOneScene', level: s.imageLevelConfig ? s.imageLevelConfig.title : 'tilemap', x:Math.round(ps.x), y:Math.round(ps.y), facing:p.facing, hp:p.health, anim:ps.anims.currentAnim?.key, down:!!ps.body.blocked.down, cut:!!s.cutsceneActive, wave:s.waveIndex, totalWaves:s.totalWaves, enemies, trans:!!s.isLevelTransitioning, locked:p.isLocked(s.time.now), isCharging:!!p.isCharging, lock: console.__lockFlag===true});
})()`;

const startedAt = Date.now();
const fmt = () => ((Date.now() - startedAt) / 1000).toFixed(1).padStart(6) + "s";
const log = (...a) => console.log(`[${fmt()}]`, ...a);

try {
  const t = await getTarget(); ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return; }
    if (d.method === "Runtime.consoleAPICalled") logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
    if (d.method === "Runtime.exceptionThrown") errors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 300));
  };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable"); await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Page.navigate", { url: "http://localhost:8015/" });
  const ready = async (expr, tries = 80) => { for (let i = 0; i < tries; i++) { if (await ev(expr) === true) return true; await sleep(300); } return false; };
  await sleep(2200);
  log("title ready:", await ready(`!!(window.__game && window.__game.scene.isActive('TitleScene'))`));
  await keyDown("enter"); await sleep(70); await keyUp("enter");
  log("level ready:", await ready(`!!(window.__game && window.__game.scene.isActive('LevelOneScene'))`));
  await sleep(900);

  const deadline = Date.now() + Number(process.env.BUDGET || 330000);
  let moveKey = null;
  let vReleaseAt = 0, lastVTap = 0, lastEnter = 0;
  let cHeld = false, cStartedAt = 0, cReleaseAt = 0, nextCAt = 0;
  let lastLevel = null, lastWaveKey = null, lastHp = null, lastEnemyCount = null, lastKillsAt = 0;
  let shotsTaken = new Set();
  let idles = 0;
  let done = false;
  let lastDbg = 0;

  while (Date.now() < deadline && !done) {
    const now = Date.now();
    if (vReleaseAt && now >= vReleaseAt) { await keyUp("v"); vReleaseAt = 0; }

    const raw = await ev(STATE);
    if (raw === "ERR" || !raw) { if (Date.now() - lastDbg > 1500) { lastDbg = Date.now(); log("STATE ERR:", String(raw).slice(0, 200)); } await sleep(120); continue; }
    let st; try { st = JSON.parse(raw); } catch { await sleep(120); continue; }
    if (st.boot === false || st.scene === null) { await sleep(250); continue; }
    if (process.env.DBG && Date.now() - lastDbg > 1000) { lastDbg = Date.now(); log("dbg", JSON.stringify({x: st.x, y: st.y, anim: st.anim, hp: st.hp, lock: st.locked, down: st.down, wave: st.wave, cut: st.cut, en: (st.enemies||[]).map(e=>[e.cls.slice(0,6), e.x, e.y]), moveKey, keys: [...down]})); }

    // level identity
    if (st.level !== lastLevel) {
      await releaseAll(); moveKey = null; cHeld = false;
      lastLevel = st.level; lastWaveKey = null; lastHp = null; lastEnemyCount = null; lastKillsAt = Date.now();
      log(`LEVEL → ${st.level}  names=${JSON.stringify(st.names || [])}`);
      await sleep(1100);
      continue;
    }
    if (st.level === "tilemap") {
      log("reached tilemap level (dark_forest). image levels complete.");
      await shot("cb_done_darkforest");
      done = true; continue;
    }
    if (st.loading) { await sleep(200); continue; }

    // cutscene → advance with Enter
    if (st.cut) {
      await releaseAll(); moveKey = null; cHeld = false;
      if (now - lastEnter > 500) { await keyDown("enter"); await sleep(60); await keyUp("enter"); lastEnter = now; }
      await sleep(80); continue;
    }
    if (st.trans) { await releaseAll(); moveKey = null; await sleep(150); continue; }

    // hp change log
    if (lastHp !== null && st.hp !== lastHp) log(`  player hp ${lastHp} → ${st.hp}`);
    lastHp = st.hp;
    if (st.hp <= 0) { log("PLAYER DIED — stopping playtest"); await shot("cb_player_died"); break; }

    // wave change log
    const wkey = `${st.level}#${st.wave}`;
    if (wkey !== lastWaveKey) {
      lastWaveKey = wkey; lastEnemyCount = null;
      log(`  wave ${st.wave + 1}/${st.totalWaves}  enemies:`, st.enemies.map((e) => `${e.cls}${e.big ? "(L)" : ""}@${e.x} ${e.dw}x${e.dh}`).join(", ") || "(pending spawn)");
    }

    // enemy count changes (kills)
    if (lastEnemyCount !== null && st.enemies.length < lastEnemyCount) log(`  enemy down: ${lastEnemyCount} → ${st.enemies.length} alive (wave ${st.wave + 1})`);
    lastEnemyCount = st.enemies.length;

    // wave-start screenshot when enemies present
    const shotKey = `${st.level}-w${st.wave}`;
    if (st.enemies.length && !shotsTaken.has(shotKey)) {
      shotsTaken.add(shotKey);
      await sleep(350);
      await shot(`cb_${st.level.split(" ")[1] || "L"}_w${st.wave + 1}_${st.enemies.map((e) => e.cls).join("-")}`);
    }

    if (!st.enemies.length) {
      await releaseAll(); moveKey = null; cHeld = false;
      await sleep(100); continue;
    }

    // pick nearest enemy (use its center y for big ones)
    const tgt = st.enemies.reduce((a, b) => (Math.abs(b.x - st.x) < Math.abs(a.x - st.x) ? b : a));
    const dx = tgt.x - st.x, adx = Math.abs(dx);
    const dir = dx >= 0 ? "d" : "a";
    const other = dir === "d" ? "a" : "d";

    // movement: hold toward enemy until in range
    let wantMove = null;
    if (st.isCharging) wantMove = dir;                    // keep facing while charging
    else if (adx > (tgt.cls === "AlienEnemy" ? 300 : 88)) wantMove = dir;
    if (wantMove !== moveKey) {
      if (moveKey) await keyUp(moveKey);
      moveKey = wantMove;
      if (moveKey) await keyDown(moveKey);
    }

    if (st.isCharging || cHeld) {
      // charging C — release after full charge
      if (!cHeld && st.isCharging) { cHeld = true; cStartedAt = now; }
      if (cHeld && now - cStartedAt >= 1350) { await keyUp("c"); cHeld = false; nextCAt = now + 650; }
    } else if (tgt.cls === "AlienEnemy" && adx <= 720 && adx > 60 && now >= nextCAt && st.down && !st.locked) {
      await keyUp("a"); await keyUp("d");
      if (moveKey) { await keyUp(moveKey); moveKey = null; }
      cHeld = true; cStartedAt = now; await keyDown("c");
    } else if (adx <= (tgt.cls === "AlienEnemy" ? 130 : 128) && now - lastVTap > 185 && !st.locked && !vReleaseAt) {
      // melee tap V
      await keyDown("v"); vReleaseAt = now + 40; lastVTap = now;
    }
    await sleep(38);
  }

  log("EXCEPTIONS:", errors.length, errors.slice(0, 4));
  const bad = logs.filter((l) => /No texture|Failed|❌|Cannot|ERROR|undefined/.test(l));
  log("BAD LOGS:", JSON.stringify(bad.slice(0, 8)));
} catch (e) { console.error("FAILED", e); } finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
