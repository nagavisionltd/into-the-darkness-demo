// Probe collider storage + collision state
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9563;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-probe3`,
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
    if (!window.__sepHooked) {
      Phaser.Physics.Arcade.World.prototype.separate = function(b1, b2, proc, ctx, overlapOnly) {
        const before = { y1: Math.round(b1.y), bot1: Math.round(b1.bottom), vy1: Math.round(b1.velocity.y), y2: Math.round(b2.y), top2: Math.round(b2.top), h2: Math.round(b2.height), w2: Math.round(b2.width), x2: Math.round(b2.x), st2: b2.physicsType };
        const r = origSep.call(this, b1, b2, proc, ctx, overlapOnly);
        if (window.__sepLog.length < 25) window.__sepLog.push({ before, r, after: { y1: Math.round(b1.y), bot1: Math.round(b1.bottom), vy1: Math.round(b1.velocity.y), blockedDown: b1.blocked.down, touchingDown: b1.touching.down, embedded: b1.embedded } });
        return r;
      };
      window.__sepHooked = true;
    }
    return 'sep hooked';
  })()`);
  // restart level to capture separation from the start
  await ev(`(() => { const s = window.__game.scene.getScene('LevelOneScene'); s.scene.restart(); return 'restarted'; })()`);
  await sleep(900);
  console.log(await ev(`JSON.stringify({ log: window.__sepLog, now: (() => { const s = window.__game.scene.getScene('LevelOneScene'); const p = s.player.sprite, b = p.body; return { y: Math.round(p.y), fy: Math.round(b.y), fbot: Math.round(b.bottom), vy: Math.round(b.velocity.y), blockedDown: b.blocked.down, scaledH: Math.round(b.height), plats: s.platforms.getLength() }; })() }, null, 1)`));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
