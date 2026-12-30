// Headed (real-window) Chrome test: does pressing 2 actually change level?
import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9555;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${OUT}/chrome-headed-test`,
  "--window-size=1280,800", "--window-position=40,40",
  "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required",
  "http://localhost:8015/",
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

let ws, id = 0; const pend = new Map(), logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); return r.exceptionDetails ? "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) : r.result?.value; };

try {
  const t = await getTarget();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return; }
    if (d.method === "Runtime.consoleAPICalled") logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
    if (d.method === "Runtime.exceptionThrown") console.log("[EXCEPTION]", JSON.stringify(d.params.exceptionDetails).slice(0, 400));
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await sleep(3500);

  console.log("version:", await ev("[...document.scripts].map(s=>s.src).join(' | ')"));
  console.log("readyState:", await ev("document.readyState"), "| __game:", await ev("typeof window.__game"));

  // trusted ENTER
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
  await sleep(3000);

  console.log("scene after ENTER:", await ev("window.__game ? window.__game.scene.getScenes(true).map(s=>s.scene.key).join(',') : 'no __game'"));
  console.log("level now:", await ev("(() => { const s = window.__game && window.__game.scene.getScene('LevelOneScene'); return s ? (s.mapKey + ' playerY=' + Math.round(s.player.sprite.y)) : 'no scene'; })()"));

  // trusted '2' key press with human-like timing
  await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50, text: "2", unmodifiedText: "2" });
  await sleep(120);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50 });
  await sleep(2500);

  console.log("Loading logs:", logs.filter((l) => l.includes("Loading Level")));
  console.log("scene after 2:", await ev("window.__game ? window.__game.scene.getScenes(true).map(s=>s.scene.key).join(',') : 'no __game'"));
  console.log("level now:", await ev("(() => { const s = window.__game && window.__game.scene.getScene('LevelOneScene'); return s ? (s.mapKey + ' playerY=' + Math.round(s.player.sprite.y) + ' platforms=' + s.platforms.getLength() + ' colliders=' + s.physics.world.colliders.length) : 'no scene'; })()"));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
