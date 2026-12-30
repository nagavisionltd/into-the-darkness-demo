import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9452, URL = "http://localhost:8015/";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-itd-9452`, "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", URL], { stdio: "ignore" });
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
    window.__uid = 0; window.__created = []; window.__ev = [];
    const KP = Phaser.Input.Keyboard.KeyboardPlugin.prototype;
    const ak = KP.addKey;
    KP.addKey = function(key, ...rest) {
      const existingBefore = (typeof key === 'number') ? !!this.keys[key] : undefined;
      const k = ak.call(this, key, ...rest);
      if (!k.__uid) { k.__uid = ++window.__uid; window.__created.push({uid:k.__uid, code:k.keyCode, pluginRec: this.constructor.name, existed: existingBefore}); }
      return k;
    };
    const aks = KP.addKeys;
    KP.addKeys = function(...a) { const r = aks.apply(this, a); window.__controls = r; window.__ctrlPlugin = this; return r; };

    const K = Phaser.Input.Keyboard.Key.prototype;
    const od = K.onDown;
    K.onDown = function(e) { od.call(this, e); window.__ev.push({t:'down', uid:this.__uid, code:this.keyCode, jd:this._justDown}); };


    window.__resets = [];
    const kr = K.reset;
    K.reset = function() { if (this.keyCode===50 && window.__resets.length < 5) window.__resets.push(new Error('reset').stack.split(String.fromCharCode(10)).slice(1,6).join(' | ')); return kr.call(this); };

    const ojd = Phaser.Input.Keyboard.JustDown;
    window.__jd = [];
    Phaser.Input.Keyboard.JustDown = function(k){ const r = ojd.call(this,k); if (k && k.keyCode===50) window.__jd.push({uid:k.__uid, down:k.isDown, jd:k._justDown, r}); return r; };
    'patched';
  `));

  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(60); }
  await sleep(3000);
  console.log("created keys:", JSON.stringify(await ev(`window.__created`)));
  console.log("controls.two is ctrlPlugin.keys[50]:", await ev(`window.__controls ? (window.__controls.two === window.__ctrlPlugin.keys[50]) : 'no controls captured'`));
  console.log("plugin keys[50] uid:", await ev(`window.__ctrlPlugin?.keys?.[50]?.__uid`), "controls.two uid:", await ev(`window.__controls?.two?.__uid`));

  console.log('neutralise:', await ev(`window.onblur = function(){}; window.__resets = []; 'done'`));
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50, text: "2" });
  await sleep(500);
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "2", code: "Digit2", windowsVirtualKeyCode: 50, nativeVirtualKeyCode: 50 });
  await sleep(1500);
  console.log("events:", JSON.stringify(await ev(`window.__ev`)));
  console.log("jd sample:", JSON.stringify(await ev(`window.__jd.slice(0,3)`)));
  console.log("resets:", JSON.stringify(await ev(`window.__resets`), null, 1));
  console.log("loading:", logs.filter((l) => l.includes("Loading Level")));
} catch (e) { console.error("DBG FAILED", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
