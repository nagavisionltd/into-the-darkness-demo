// Inspect the existing Chrome tab at 127.0.0.1:8012 via CDP port 9333
import { writeFileSync } from "node:fs";
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const t = list.find((x) => x.type === "page" && x.url.includes("8012"));
if (!t) { console.log("target not found"); process.exit(0); }
console.log("TARGET:", t.url, "|", t.title);

const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;

ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); return; }
  if (d.method === "Runtime.consoleAPICalled") console.log("[console]", d.params.type, d.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 300));
  if (d.method === "Runtime.exceptionThrown") console.log("[EXCEPTION]", JSON.stringify(d.params.exceptionDetails).slice(0, 500));
  if (d.method === "Log.entryAdded") console.log("[log]", d.params.entry.level, d.params.entry.text.slice(0, 300), d.params.entry.url || "");
};
await new Promise((r) => (ws.onopen = r));
console.log("URL:", await ev("location.href"));
console.log("title:", await ev("document.title"));
console.log("canvas:", await ev(`(() => { const c=document.querySelector('canvas'); if(!c) return 'NO CANVAS'; const r=c.getBoundingClientRect(); const ctx = c.getContext('webgl2')||c.getContext('webgl'); const gl = ctx ? {lost: ctx.isContextLost?.()} : 'no gl'; return JSON.stringify({w:c.width,h:c.height,rect:[r.x,r.y,r.width,r.height],gl, style:c.getAttribute('style')}); })()`));
console.log("body children:", await ev(`[...document.body.children].map(e=>e.tagName+(e.id?'#'+e.id:''))`));
await send("Log.enable");
await send("Runtime.enable");
await sleep(1200);
const { data } = await send("Page.captureScreenshot", { format: "png" });
writeFileSync(`${OUT}/user_tab_8012.png`, Buffer.from(data, "base64"));
console.log("screenshot saved");
ws.close();
