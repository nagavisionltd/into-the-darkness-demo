// Inspect live game/scene state in the user's tab (CDP 9333)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const t = list.find((x) => x.type === "page" && x.url.includes("8015")) || list.find((x) => x.type === "page" && x.url.includes("8012"));
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
await new Promise((r) => (ws.onopen = r));
await send("Runtime.enable");

console.log("url:", await ev("location.href"));
console.log("typeof game:", await ev("typeof game"));
console.log("game ctor:", await ev("typeof game !== 'undefined' ? (game && game.constructor && game.constructor.name) : 'n/a'"));
// Try to locate Phaser game instance via canvas/phaser internals
console.log("Phaser keys:", await ev("typeof Phaser !== 'undefined' ? Object.keys(Phaser).slice(0,8).join(',') : 'no Phaser'"));
console.log("try game.scene:", await ev("(typeof game !== 'undefined' && game && game.scene) ? JSON.stringify(game.scene.getScenes(true).map(s=>s.scene.key)) : 'no game.scene'"));

// search window for objects with .scene / .physics that look like Phaser.Game
console.log("window game-ish globals:", await ev(`Object.keys(window).filter(k => /game|phaser/i.test(k)).slice(0,20).join(',')`));
ws.close();
