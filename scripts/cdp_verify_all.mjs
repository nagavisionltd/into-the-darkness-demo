// Headed Chrome end-to-end verify: collision, 7 level skips, movement/jump, screenshots
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9571;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const profile = `${OUT}/chrome-verify-${Date.now()}`;
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1280,800", "--window-position=40,40", "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required", "about:blank",
], { stdio: "ignore" });

async function getTarget() {
  for (let i = 0; i < 60; i++) {
    try { const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t = list.find((x) => x.type === "page"); if (t) return t; } catch {}
    await sleep(250);
  }
  throw new Error("target not found");
}

let ws, id = 0; const pend = new Map(); const logs = []; const errors = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
const shot = async (name) => { const { data } = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64")); };
const key = async (k, code, vk, hold = 60) => {
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(vk >= 48 && vk <= 57 ? { text: k, unmodifiedText: k } : {}) });
  await sleep(hold);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
};
const state = () => ev(`(() => {
  const s = window.__game?.scene?.getScene('LevelOneScene');
  if (!s || !s.player) return 'no scene';
  const p = s.player.sprite, b = p.body;
  const plats = s.platforms.getChildren().map(g => ({ x: g.x - g.width/2, y: g.y - g.height/2, r: g.x + g.width/2, b: g.y + g.height/2 }));
  // nearest platform top under player's feet
  const centre = p.x;
  const tops = plats.filter(q => centre >= q.x && centre <= q.r).map(q => Math.round(q.y));
  return JSON.stringify({ level: s.mapKey, x: Math.round(p.x), y: Math.round(p.y), bodyY: Math.round(b.y), bh: Math.round(b.height), bw: Math.round(b.width), bottom: Math.round(b.bottom), vy: Math.round(b.velocity.y), blockedDown: b.blocked.down, touchingDown: b.touching.down, anim: p.anims.currentAnim?.key, platformTopsAbove: tops.filter(t => t <= b.bottom + 60).sort((a,c)=>c-a).slice(0,3), scale: +p.scaleY.toFixed(2), health: s.player.health });
})()`);

try {
  const t = await getTarget();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return; }
    if (d.method === "Runtime.consoleAPICalled") { const txt = d.params.args.map((a) => a.value ?? a.description ?? "").join(" "); logs.push(txt); }
    if (d.method === "Runtime.exceptionThrown") errors.push(JSON.stringify(d.params.exceptionDetails).slice(0, 400));
  };
  await send("Runtime.enable"); await send("Page.enable"); await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Page.navigate", { url: "http://localhost:8015/" });
  await sleep(4500);
  console.log("scripts:", await ev(`[...document.scripts].map(s=>s.src).join(' | ')`));
  await key("Enter", "Enter", 13);
  await sleep(3200);
  console.log("L1 start:", await state());
  await shot("verify_L1_start");

  // Let it sit 2s to prove the player stays on the floor
  await sleep(2000);
  console.log("L1 after 2s idle:", await state());
  await shot("verify_L1_idle");

  // Movement + jump test
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
  await sleep(900);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "ArrowRight", code: "ArrowRight", windowsVirtualKeyCode: 39, nativeVirtualKeyCode: 39 });
  console.log("after ArrowRight 0.9s:", await state());
  await shot("verify_L1_moved");
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "w", code: "KeyW", windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87, text: "w", unmodifiedText: "w" });
  await sleep(120);
  const midJump = await state();
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "w", code: "KeyW", windowsVirtualKeyCode: 87, nativeVirtualKeyCode: 87 });
  console.log("mid jump:", midJump);
  await sleep(1600);
  console.log("after jump landed:", await state());

  // Level skips 2..7 then back to 1
  const keys = [["2", 50, "city_part2"], ["3", 51, "slug_1"], ["4", 52, "dark_forest"], ["5", 53, "demonrealm_map"], ["6", 54, "space_bridge"], ["7", 55, "gunstar_spaceship"], ["1", 49, "city_roofs"]];
  for (const [k, vk, expected] of keys) {
    await key(k, "Digit" + k, vk, 80);
    await sleep(2200);
    const st = await state();
    let ok = false; try { ok = JSON.parse(st).level === expected; } catch {}
    console.log(`key ${k} -> ${ok ? "OK" : "MISMATCH (expected " + expected + ")"}:`, st);
    await shot(`verify_skip_${k}_${expected}`);
  }
  const loadLogs = logs.filter((l) => l.includes("Loading Level"));
  console.log("LOAD LOGS:", JSON.stringify(loadLogs));
  console.log("EXCEPTIONS:", errors.length, errors.slice(0, 3));
  const errLogs = logs.filter((l) => /Failed to create layer|No texture|Error|error/i.test(l));
  console.log("ERROR-LIKE LOGS:", JSON.stringify(errLogs.slice(0, 6)));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
