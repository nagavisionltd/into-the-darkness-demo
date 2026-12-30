import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9446, URL = "http://localhost:8015/";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-itd-9446`, "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", URL], { stdio: "ignore" });

let ws, id = 0; const pend = new Map(), logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send("Runtime.evaluate", { expression: e, returnByValue: true })).result?.value;

try {
  let t;
  for (let i = 0; i < 40 && !t; i++) {
    try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page" && x.url.includes("8015")); } catch {}
    if (!t) await sleep(250);
  }
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else if (d.method === "Runtime.consoleAPICalled") { logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" ")); } };
  await send("Runtime.enable");
  await sleep(2500);

  // Hook key events + JustDown
  await ev(`window.__kd=[]; window.addEventListener('keydown', e => window.__kd.push(e.keyCode), true);
    if (window.Phaser) { const o = Phaser.Input.Keyboard.JustDown; Phaser.Input.Keyboard.JustDown = function(k){ const r = o.call(this,k); if (r) window.__kd.push('JD:'+k.keyCode); return r; }; window.__hod = true; }`);
  console.log("phaser patched:", await ev(`window.__hod`));

  // Start via ENTER
  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(60); }
  await sleep(3000);
  console.log("after enter, scene log:", logs.filter((l) => l.includes("Loading Level")));

  // press 2 via DOM defineProperty
  await ev(`(() => { const code = 50; for (const type of ['keydown','keyup']) { const e = new KeyboardEvent(type, { key: '2', code: 'Digit2', bubbles: true }); Object.defineProperty(e, 'keyCode', { get: () => code }); Object.defineProperty(e, 'which', { get: () => code }); window.dispatchEvent(e); } })()`);
  await sleep(2000);
  console.log("window.__kd:", await ev(`window.__kd`));
  console.log("logs Loading Level:", logs.filter((l) => l.includes("Loading Level")));
} catch (e) { console.error("DBG FAILED", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
