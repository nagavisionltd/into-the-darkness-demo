// Probe collider storage + collision state
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9564;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-probe4`,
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

  await ev(`(() => {
    window.__sepLog = [];
    const origSep = Phaser.Physics.Arcade.World.prototype.separate;
    Phaser.Physics.Arcade.World.prototype.separate = function(b1, b2, proc, ctx, overlapOnly) {
      const isP = (bb) => bb === (window.__game.scene.getScene('LevelOneScene')?.player?.sprite?.body);
      const r = origSep.call(this, b1, b2, proc, ctx, overlapOnly);
      if ((isP(b1) || isP(b2)) && window.__sepLog.length < 12) {
        window.__sepLog.push({ b1: isP(b1) ? 'player' : (b1.physicsType === 1 ? 'static' : 'dyn'), b2: isP(b2) ? 'player' : (b2.physicsType === 1 ? 'static' : 'dyn'), overlapOnly, proc: !!proc, r,
          b1y: Math.round(b1.y), b1bot: Math.round(b1.bottom), b1x: Math.round(b1.x), b1r: Math.round(b1.right), b2y: Math.round(b2.y), b2bot: Math.round(b2.bottom), b2x: Math.round(b2.x), b2r: Math.round(b2.right),
          bd: b1.blocked.down, bl: b1.blocked.left, br: b1.blocked.right, imm1: b1.immovable, imm2: b2.immovable, cs1: b1.customSeparateY, cs2: b2.customSeparateY });
      }
      return r;
    };
    return 'hooked';
  })()`);
  await sleep(100);
  console.log(await ev(`(() => {
    const s = window.__game.scene.getScene('LevelOneScene');
    const p = s.player.sprite, b = p.body, w = s.physics.world;
    return JSON.stringify({
      colliders: w.colliders._active.map(c => { try { return { overlapOnly: c.overlapOnly, active: c.active, o1: c.object1 === p ? 'player' : (c.object1 === s.platforms ? 'platforms' : (c.object1?.constructor?.name)), o2: c.object2 === s.platforms ? 'platforms' : (c.object2 === p ? 'player' : (Array.isArray(c.object2) ? 'arr' : (c.object2?.constructor?.name + '/' + (c.object2?.isParent ? 'group' : '')))), proc: !!c.processCallback }; } catch(e) { return 'err ' + e.message; } }),
      body: { immovable: b.immovable, customSeparateX: b.customSeparateX, customSeparateY: b.customSeparateY, pushable: b.pushable, embedded: b.embedded, isCircle: b.isCircle, moves: b.moves, allowGravity: b.allowGravity, gravity: b.gravity, fx: b.friction.x, mass: b.mass, bounce: b.bounce }
    });
  })()`));
  await ev(`(() => { const s = window.__game.scene.getScene('LevelOneScene'); s.scene.restart(); return 'restarted'; })()`);
  await sleep(700);
  console.log("SEPLOG", await ev(`JSON.stringify(window.__sepLog)`));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
