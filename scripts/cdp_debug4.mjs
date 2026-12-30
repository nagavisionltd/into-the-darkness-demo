import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9449, URL = "http://localhost:8015/";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-itd-9449`, "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", URL], { stdio: "ignore" });
let ws, id = 0; const pend = new Map(), logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => { const r = await send("Runtime.evaluate", { expression: e, returnByValue: true }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
try {
  let t;
  for (let i = 0; i < 40 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === "page" && x.url.includes("8015")); } catch {} if (!t) await sleep(250); }
  ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } else if (d.method === "Runtime.consoleAPICalled") { logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" ")); } };
  await send("Runtime.enable"); await sleep(2500);

  console.log(await ev(`
    window.__ev = [];
    const K = Phaser.Input.Keyboard.Key.prototype;
    const od = K.onDown;
    K.onDown = function(e) {
      const before = {enabled: this.enabled, isDown: this.isDown, jd: this._justDown};
      od.call(this, e);
      if (this.keyCode >= 49 && this.keyCode <= 55) window.__ev.push({t:'onDown', code:this.keyCode, before, after:{isDown:this.isDown, jd:this._justDown}});
      else if (this.keyCode === 13) window.__ev.push({t:'onDown', code:13});
    };
    const ojd = Phaser.Input.Keyboard.JustDown;
    window.__jdSeen = [];
    Phaser.Input.Keyboard.JustDown = function(k){ const r = ojd.call(this,k); if (k && k.keyCode===50) window.__jdSeen.push({down:k.isDown, jd:k._justDown, en:k.enabled, r}); return r; };
    'patched';
  `));

  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(60); }
  await sleep(3000);

  // click canvas to focus, then send CDP keyDown for '2'
  const canvasPos = await ev(`(() => { const c=document.querySelector('canvas'); const r=c.getBoundingClientRect(); return JSON.stringify({x:r.left+r.width/2, y:r.top+r.height/2}); })()`);
  const {x,y} = JSON.parse(canvasPos);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
  await sleep(200);
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50, text: "2" });
  await sleep(600);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50 });
  await sleep(1500);

  console.log("events:", JSON.stringify(await ev(`window.__ev`)));
  console.log("jdSeen sample:", JSON.stringify(await ev(`window.__jdSeen.slice(0,4)`)));
  console.log("loading:", logs.filter((l) => l.includes("Loading Level")));
} catch (e) { console.error("DBG FAILED", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
