// Reload the user's open game tab (127.0.0.1:8012) with cache bypass and verify the new build loads
import { writeFileSync } from "node:fs";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const t = list.find((x) => x.type === "page" && x.url.includes("8012"));
if (!t) { console.log("target not found"); process.exit(0); }

const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pend = new Map(); const logs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;

ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return; }
  if (d.method === "Runtime.consoleAPICalled") logs.push(d.params.args.map((a) => a.value ?? a.description ?? "").join(" "));
  if (d.method === "Runtime.exceptionThrown") console.log("[EXCEPTION]", JSON.stringify(d.params.exceptionDetails).slice(0, 400));
};
await new Promise((r) => (ws.onopen = r));
await send("Runtime.enable");
await send("Page.enable");

console.log("reloading with cache bypass...");
await send("Page.navigate", { url: "http://localhost:8015/" });
await sleep(4000);

console.log("current URL:", await ev("location.href"));
console.log("HUD/version script:", await ev(`[...document.scripts].map(s=>s.src).join(' , ')`));
console.log("canvas:", await ev(`(() => { const c=document.querySelector('canvas'); return c ? c.width+'x'+c.height : 'NO CANVAS'; })()`));

// Press Enter to start (real browser has focus on the page after navigate, use DOM event with keyCode)
await ev(`(() => { const e = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }); Object.defineProperty(e, 'keyCode', { get: () => 13 }); window.dispatchEvent(e); })()`);
await sleep(3500);
console.log("after ENTER logs:", logs.filter((l) => /Loading Level|Auto-mapped|Creating .* layers|Failed to create/.test(l)).slice(-8));
const { data } = await send("Page.captureScreenshot", { format: "png" });
writeFileSync(`${OUT}/user_tab_after_reload.png`, Buffer.from(data, "base64"));
console.log("screenshot saved");
ws.close();
