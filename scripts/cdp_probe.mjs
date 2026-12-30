// Detailed physics probe in headed Chrome
import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9561;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-probe`,
  "--window-size=1280,800", "--window-position=40,40", "--no-first-run", "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required", "http://localhost:8015/",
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

let ws, id = 0; const pend = new Map();
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true }); if (r.exceptionDetails) return "ERR: " + (r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result?.value; };

try {
  const t = await getTarget();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { const p = pend.get(d.id); pend.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); } };
  await send("Runtime.enable");
  await send("Page.enable");
  await sleep(3500);

  for (const type of ["rawKeyDown", "keyUp"]) { await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 }); await sleep(40); }
  await sleep(350);

  const probe = `(() => {
    const s = window.__game?.scene?.getScene('LevelOneScene');
    if (!s || !s.player) return 'no scene yet';
    const p = s.player.sprite, b = p.body, w = s.physics.world;
    const plats = s.platforms.getChildren();
    return JSON.stringify({
      level: s.mapKey,
      world: { bounds: [w.bounds.x, w.bounds.y, w.bounds.width, w.bounds.height], paused: w.isPaused, gravityY: w.gravity.y, fps: w.fps, fixedStep: w.fixedStep },
      player: { x: p.x, y: p.y, scaleX: p.scaleX, scaleY: p.scaleY, dispW: p.displayWidth, dispH: p.displayHeight, frame: p.frame?.name, frameW: p.frame?.realWidth, frameH: p.frame?.realHeight,
        bx: b.x, by: b.y, bw: b.width, bh: b.height, btop: b.top, bbottom: b.bottom, bleft: b.left, bright: b.right,
        vy: b.velocity.y, enable: b.enable, moves: b.moves, allowGravity: b.allowGravity, gravityY: b.gravity.y,
        collideWorldBounds: b.collideWorldBounds, onFloor: b.onFloor?.(), blocked: JSON.stringify(b.blocked), touch: JSON.stringify(b.touching),
        checkCollision: JSON.stringify(b.checkCollision), physicsType: b.physicsType, bodyType: b.constructor?.name,
        prev: [b.prev?.x, b.prev?.y], delta: [b.deltaX?.(), b.deltaY?.()] },
      colliders: Array.from(w.colliders.entries ? w.colliders.entries() : w.colliders).map(e => Array.isArray(e) ? e[1] : e).filter(Boolean).map(c => ({ active: c.active, enable: (()=>{try{return c.enable}catch(e){return 'err'}})(), o1: c.object1 === p ? 'player' : (c.object1?.constructor?.name + (c.object1?.type ? ':' + c.object1.type : '')), o2: c.object2 === s.platforms ? 'platforms' : (c.object2 === p ? 'player' : (Array.isArray(c.object2) ? 'array[' + c.object2.length + ']' : (c.object2?.constructor?.name + ':' + c.object2?.length))), overlapOnly: c.overlapOnly })),
      platCount: plats.length,
      plats: plats.slice(0, 6).map(g => ({ x: g.x, y: g.y, w: g.width, h: g.height, ox: g.originX, oy: g.originY, dx: g.displayOriginX, dy: g.displayOriginY, active: g.active, visible: g.visible, hasBody: !!g.body, btype: g.body?.physicsType, bctor: g.body?.constructor?.name, bx: g.body?.x, by: g.body?.y, bw: g.body?.width, bh: g.body?.height, btop: g.body?.top, bleft: g.body?.left, bright: g.body?.right, enable: g.body?.enable, isStatic: g.body?.isStatic, inTree: !!(g.body && w.staticTree && w.staticTree.search ? w.staticTree.search({ minX: g.body.x, minY: g.body.y, maxX: g.body.x + g.body.width, maxY: g.body.y + g.body.height }).includes(g.body) : 'n/a') })),
      staticTreeCount: w.staticTree?.all?.().length,
    });
  })()`;

  const t0 = Date.now();
  for (let i = 0; i < 10; i++) {
    const out = await ev(probe);
    console.log(`t+${Date.now() - t0}ms`, out);
    if (i === 0) { const { data } = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}/probe_start.png`, Buffer.from(data, "base64")); }
    await sleep(120);
  }
  // Try manual separation while paused
  console.log("manual collide:", await ev(`(() => {
    const s = window.__game.scene.getScene('LevelOneScene');
    const w = s.physics.world;
    const before = s.player.sprite.body.y;
    w.pause();
    s.player.sprite.body.updateFromGameObject();
    const r = w.collide(s.player.sprite, s.platforms);
    return JSON.stringify({ collideReturned: r, beforeY: before, afterY: s.player.sprite.body.y, blockedDown: s.player.sprite.body.blocked.down, overlap: w.overlap(s.player.sprite, s.platforms) });
  })()`));
  const { data } = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${OUT}/probe_end.png`, Buffer.from(data, "base64"));
} catch (e) { console.error("FAILED:", e); }
finally { try { ws?.close(); } catch {} chrome.kill("SIGKILL"); }
