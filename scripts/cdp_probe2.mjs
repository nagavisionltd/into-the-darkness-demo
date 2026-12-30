// Probe collider storage + collision state
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9562;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-probe2`,
  "--window-size=1280,800", "--window-position=40,40", "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required", "http://localhost:8015/",
], { stdio: "ignore" });

async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t = list.find((x) => x.type === "page" && x.url.includes("localhost:8015")); if (t) return t; } catch {}
    await sleep(250);
  }
  throw new Error("target not found");
}

let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };

try {
  const t = await getTarget();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
  await send("Runtime.enable"); await send("Page.enable");
  await sleep(3500);
  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(40); }
  await sleep(300);

  console.log(await ev(`(() => {
    const s = window.__game.scene.getScene('LevelOneScene');
    const w = s.physics.world;
    const out = {};
    out.worldKeys = Object.keys(w).filter(k => /coll|step|update|pause|scene/i.test(k));
    out.collidersType = Object.prototype.toString.call(w.colliders);
    out.collidersCtor = w.colliders?.constructor?.name;
    out.collidersKeys = w.colliders && typeof w.colliders === 'object' ? Object.keys(w.colliders) : String(w.colliders);
    try { out.colliderCount = w.colliders.length ?? w.colliders.size ?? w.colliders._active?.length ?? null; } catch(e) { out.colliderCount = 'err ' + e.message; }
    try { out.cqActive = w.colliders._active ? w.colliders._active.length : null; out.cqPending = w.colliders._pending ? w.colliders._pending.length : null; } catch(e) {}
    out.physicsKeys = Object.keys(s.physics);
    out.physicsColliders = s.physics.colliders ? (s.physics.colliders.length ?? s.physics.colliders._active?.length) : 'none';
    out.worldName = w.constructor.name;
    out.worldScene = w.scene?.scene?.key;
    out.pluginWorld = s.physics.world === w;
    return JSON.stringify(out, null, 1);
  })()`));

  console.log("scene systems events listeners:", await ev(`(() => {
    const s = window.__game.scene.getScene('LevelOneScene');
    const ev = s.sys.events;
    return JSON.stringify({ UPDATE: ev.listenerCount('update'), POST_UPDATE: ev.listenerCount('postupdate'), PRE_UPDATE: ev.listenerCount('preupdate'), SHUTDOWN: ev.listenerCount('shutdown') });
  })()`));

  // Hook world.collide to log
  await ev(`(() => {
    const s = window.__game.scene.getScene('LevelOneScene');
    const w = s.physics.world;
    window.__colLog = [];
    if (!w.__hooked) {
      const orig = w.collideObjects.bind(w);
      w.collideObjects = function(o1, o2, cb, proc, ctx) { const r = orig(o1, o2, cb, proc, ctx); if (window.__colLog.length < 5) window.__colLog.push({ o1: o1 === s.player.sprite ? 'player' : (o1?.constructor?.name + ':' + (o1?.length ?? '')), o2: o2 === s.platforms ? 'platforms' : (o2?.constructor?.name + ':' + (o2?.length ?? '')), r: !!r }); return r; };
      w.__hooked = true;
    }
    return 'hooked';
  })()`);
  await sleep(1200);
  console.log("collide calls:", await ev(`JSON.stringify({ log: window.__colLog, playerY: (() => { const s = window.__game.scene.getScene('LevelOneScene'); return [Math.round(s.player.sprite.y), Math.round(s.player.sprite.body.y), s.player.sprite.body.blocked.down, s.physics.world.isPaused]; })() })`));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
