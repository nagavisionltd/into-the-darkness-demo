// Verify all 7 levels load via skip keys (DOM KeyboardEvent dispatch) and capture screenshots
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9445;
const URL = "http://localhost:8015/";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const PROFILE = `${OUT}/chrome-itd-profile-9445`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${PROFILE}`,
  "--window-size=1280,720", "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required", "--use-gl=angle", "--enable-unsafe-swiftshader", URL,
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
  throw new Error("Chrome target not found");
}

let ws, msgId = 0;
const pending = new Map(), logs = [], errors = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function evalJs(expression) {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true });
  return r.result?.value;
}
async function pressKey(k) {
  const code = k.charCodeAt(0);
  await evalJs(`(() => {
    const ev = new KeyboardEvent('keydown', { key: ${JSON.stringify(k)}, code: 'Digit' + ${JSON.stringify(k)}, bubbles: true });
    Object.defineProperty(ev, 'keyCode', { get: () => ${code} });
    Object.defineProperty(ev, 'which', { get: () => ${code} });
    window.dispatchEvent(ev);
  })()`);
  await pump(6); // hold across several update frames (pump forces frames in headless)
  await evalJs(`(() => {
    const ev = new KeyboardEvent('keyup', { key: ${JSON.stringify(k)}, code: 'Digit' + ${JSON.stringify(k)}, bubbles: true });
    Object.defineProperty(ev, 'keyCode', { get: () => ${code} });
    Object.defineProperty(ev, 'which', { get: () => ${code} });
    window.dispatchEvent(ev);
  })()`);
}

async function pump(n = 4, gap = 80) {
  for (let i = 0; i < n; i++) {
    try { await send("Page.captureScreenshot", { format: "png" }); } catch {}
    await sleep(gap);
  }
}
async function shot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, "base64"));
}

try {
  const target = await getTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    } else if (m.method === "Runtime.consoleAPICalled") {
      const text = m.params.args.map((a) => a.value ?? a.description ?? "").join(" ");
      logs.push(text);
    } else if (m.method === "Runtime.exceptionThrown") {
      const d = m.params.exceptionDetails;
      errors.push(`${d.text} ${d.exception?.description || ""}`);
    }
  };
  await send("Runtime.enable");
  await send("Page.enable");
  await sleep(2500);

  // Start game via ENTER (CDP worked for this)
  for (const type of ["rawKeyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    await sleep(60);
  }
  await sleep(3000);
  console.log("L1 city_roofs screenshot");
  await shot("itd_L1_city_roofs");

  // Headless Chrome fires window blur, which makes Phaser reset all keys before
  // JustDown() can see them. Neutralise the blur handler for this test.
  await evalJs(`window.onblur = function(){}; 'blur-neutralised'`);

  const order = [
    ["2", "city_part2", "itd_L2_city_part2"],
    ["3", "slug_1", "itd_L3_slug_1"],
    ["4", "dark_forest", "itd_L4_dark_forest"],
    ["5", "demonrealm_map", "itd_L5_demonrealm_map"],
    ["6", "space_bridge", "itd_L6_space_bridge"],
    ["7", "gunstar_spaceship", "itd_L7_gunstar_spaceship"],
  ];
  for (const [k, name, file] of order) {
    await pressKey(k);
    await pump(10, 100); // let fade + delayed restart + level build advance
    await shot(file);
    console.log(`pressed ${k} -> expected ${name}`);
  }

  // Report which levels loaded from logs
  const loaded = logs.filter((l) => l.startsWith("Loading Level:")).map((l) => l.split(": ")[1]);
  console.log("LOADED LEVELS IN ORDER:", loaded.join(", "));
  console.log("LAYER FAILURES:", logs.filter((l) => l.includes("Failed to create layer")).length);
  console.log("EXCEPTIONS:", errors.length);
  if (errors.length) console.log(errors.join("\n").slice(0, 2000));
} catch (e) {
  console.error("SMOKE FAILED:", e);
} finally {
  try { ws?.close(); } catch {}
  chrome.kill("SIGKILL");
}
