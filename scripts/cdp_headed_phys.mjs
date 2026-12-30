// Headed Chrome: inspect player/platform physics right after level start
import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9556;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-headed-phys`,
  "--window-size=1280,800", "--window-position=40,40", "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required", "http://localhost:8015/",
], { stdio: "ignore" });

async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const t = list.find((x) => x.type === "page" && x.url.includes("localhost:8015"));
      if (t) return t;
    } catch {}
    await sleep(250);
  }
  throw new Error("target not found");
}

let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); return r.exceptionDetails ? "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : r.result?.value; };

try {
  const t = await getTarget();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
  await send("Runtime.enable");
  await send("Page.enable");
  await sleep(3500);

  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(50); }

  // Sample right after scene starts for ~3 seconds
  for (let i = 0; i < 16; i++) {
    await sleep(200);
    const info = await ev(`(() => {
      const s = window.__game?.scene?.getScene('LevelOneScene');
      if (!s || !s.player) return 'no scene/player yet';
      const p = s.player.sprite;
      const b = p.body;
      if (!b) return 'no body';
      return JSON.stringify({
        level: s.mapKey, y: Math.round(p.y), vy: Math.round(b.velocity.y),
        bodyH: b.height, bodyW: b.width, halfH: Math.round(b.halfHeight),
        bottom: Math.round(b.bottom), blockedDown: b.blocked.down, touchingDown: b.touching.down,
        plats: s.platforms?.getLength?.(), firstPlat: s.platforms?.getChildren?.()[0] ? { x: Math.round(s.platforms.getChildren()[0].x), y: Math.round(s.platforms.getChildren()[0].y), w: Math.round(s.platforms.getChildren()[0].width), h: Math.round(s.platforms.getChildren()[0].height), hasBody: !!s.platforms.getChildren()[0].body, static: s.platforms.getChildren()[0].body?.isStatic, enable: s.platforms.getChildren()[0].body?.enable } : null,
        worldGravity: s.physics?.world?.gravity?.y, fixedStep: s.physics?.world?.fixedStep, fps: s.physics?.world?.fps, delta: s.physics?.world?.delta
      });
    })()`);
    console.log(i, info);
  }
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
