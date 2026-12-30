// Headless Chrome CDP smoke test for Into The Darkness levels
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";

const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9444;
const URL = "http://localhost:8015/";
const OUT = process.argv[2] || "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const PROFILE = `${OUT}/chrome-itd-profile-9444`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${PROFILE}`,
  "--window-size=1280,720",
  "--no-first-run",
  "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required",
  "--use-gl=angle",
  "--enable-unsafe-swiftshader",
  URL,
], { stdio: "ignore" });

async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const t = list.find((x) => x.type === "page" && x.url.includes("localhost:8015"));
      if (t) return t;
    } catch {}
    await sleep(250);
  }
  throw new Error("Chrome target not found");
}

let ws;
let msgId = 0;
const pending = new Map();
const logs = [];
const errors = [];

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function key(keyName, code, vk) {
  for (const type of ["rawKeyDown", "keyUp"]) {
    await send("Input.dispatchKeyEvent", {
      type,
      key: keyName,
      code,
      windowsVirtualKeyCode: vk,
      nativeVirtualKeyCode: vk,
      text: type === "rawKeyDown" && keyName.length === 1 ? keyName : undefined,
    });
    await sleep(60);
  }
}

async function shot(name) {
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  const p = `${OUT}/${name}.png`;
  writeFileSync(p, Buffer.from(data, "base64"));
  console.log("📸 saved", p);
}

try {
  const target = await getTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    } else if (m.method === "Runtime.consoleAPICalled") {
      const text = m.params.args.map((a) => a.value ?? a.description ?? "").join(" ");
      logs.push(text);
      console.log("[console]", text.slice(0, 300));
    } else if (m.method === "Runtime.exceptionThrown") {
      const d = m.params.exceptionDetails;
      const e = `${d.text} ${d.exception?.description || ""}`;
      errors.push(e);
      console.log("[EXCEPTION]", e.slice(0, 500));
    }
  };

  await send("Runtime.enable");
  await send("Page.enable");
  await sleep(2500); // let phaser boot + bootscene load assets

  // Start game (TitleScene -> ENTER)
  await key("Enter", "Enter", 13);
  await sleep(3500);
  await shot("itd_level1_city_roofs");

  // Skip to level 2
  await key("2", "Digit2", 50);
  await sleep(2500);
  await shot("itd_level2_city_part2");

  // Skip to level 4 dark_forest
  await key("4", "Digit4", 52);
  await sleep(2500);
  await shot("itd_level4_dark_forest");

  console.log("LEVEL LOGS:", logs.filter((l) => /Loading Level|Auto-mapped|Creating .* layers|Failed to create/.test(l)).join(" | "));
  console.log("ERROR COUNT:", errors.length);
} catch (e) {
  console.error("SMOKE FAILED:", e);
} finally {
  try { ws?.close(); } catch {}
  chrome.kill("SIGKILL");
}
