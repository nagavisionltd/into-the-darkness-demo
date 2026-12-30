import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9448, URL = "http://localhost:8015/";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-itd-9448`, "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", URL], { stdio: "ignore" });
let ws, id = 0; const pend = new Map(), logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true, awaitPromise: false }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
try {
  let t;
  for (let i = 0; i < 40 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page" && x.url.includes("8015")); } catch {} if (!t) await sleep(250); }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else if (d.method === "Runtime.consoleAPICalled") { logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" ")); } };
  await send("Runtime.enable"); await sleep(2500);
  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(60); }
  await sleep(3000);
  console.log("game typeof:", await ev(`typeof game`));
  console.log("scenes:", await ev(`JSON.stringify(game.scene.getScenes(true).map(s=>s.scene.key))`));
  console.log("keyboard enabled:", await ev(`game.scene.getScene('LevelOneScene')?.input?.keyboard?.enabled`));
  console.log("two key info:", await ev(`(() => { const sc=game.scene.getScene('LevelOneScene'); const k=sc?.controls?.two; return k ? JSON.stringify({keyCode:k.keyCode, enabled:k.enabled, isDown:k.isDown, _justDown:k._justDown, same: sc.input.keyboard.keys[50]===k}) : 'no key'; })()`));

  // Dispatch keydown via CDP Input with type keyDown + text
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50, text: "2" });
  await sleep(300);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50 });
  await sleep(1200);
  console.log("after CDP keyDown text, loading:", logs.filter((l) => l.includes("Loading Level")));
  console.log("info now:", await ev(`(() => { const sc=game.scene.getScene('LevelOneScene'); const k=sc?.controls?.two; return k ? JSON.stringify({enabled:k.enabled, isDown:k.isDown, _justDown:k._justDown}) : 'no key (scene restarted?)'; })()`));
  console.log("active scenes:", await ev(`JSON.stringify(game.scene.getScenes(true).map(s=>s.scene.key))`));
} catch (e) { console.error("DBG FAILED", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
