import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9578;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-pj-${Date.now()}`, "--window-size=1280,720", "--no-first-run", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
async function getTarget() { for (let i=0;i<60;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t=l.find(x=>x.type==="page"); if(t) return t; } catch{} await sleep(250);} throw new Error("no target"); }
let ws, id=0; const pend=new Map();
const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true}); return r.exceptionDetails? "ERR "+(r.exceptionDetails.exception?.description||r.exceptionDetails.text): r.result?.value;};
const kd=async(k,code,vk)=>send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
const ku=async(k,code,vk)=>send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
try {
  const t=await getTarget(); ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  ws.onmessage=(m)=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id); d.error?p.rej(new Error(d.error.message)):p.res(d.result);}};
  await send("Runtime.enable");await send("Page.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:"http://localhost:8015/"}); await sleep(2500);
  const ready = async (expr, tries=80) => { for (let i=0;i<tries;i++){ if (await ev(expr) === true) return true; await sleep(300);} return false; };
  await ready(`!!(window.__game && window.__game.scene.isActive('TitleScene'))`);
  await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,nativeVirtualKeyCode:13}); await sleep(80); await send("Input.dispatchKeyEvent",{type:"keyUp",key:"Enter",code:"Enter",windowsVirtualKeyCode:13,nativeVirtualKeyCode:13});
  await ready(`!!(window.__game && window.__game.scene.isActive('LevelOneScene'))`);
  await sleep(700);
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.cutsceneAdvance&&s.cutsceneAdvance(); return 1;})()`); await sleep(300);
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.cutsceneAdvance&&s.cutsceneAdvance(); return 1;})()`); await sleep(1300);
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.spawnNextWave=()=>{}; (s.enemies||[]).forEach(e=>{e.isDead=true; e.sprite.destroy();}); s.enemies=[]; s.waveClearScheduled=true; return 1;})()`);
  console.log("anim cfg:", await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); const a=s.anims.get('jump_neutral'); return JSON.stringify({frames:a.frames.length, rate:a.frameRate, keys:a.frames.map(f=>f.textureKey)});})()`));
  await kd("w","KeyW",87);
  for (let i=0;i<10;i++){ await sleep(35); console.log(i, await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); const p=s.player.sprite; return p.anims.currentAnim?.key+' frame'+p.anims.currentFrame?.index+' y'+Math.round(p.y)+' vy'+Math.round(p.body.velocity.y)+' isPlaying:'+p.anims.isPlaying;})()`)); }
  await ku("w","KeyW",87);
  await sleep(900);
  console.log("after land:", await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); const p=s.player.sprite; return p.anims.currentAnim?.key+' y'+Math.round(p.y);})()`));
  // walk left/right test
  await kd("d","KeyD",68); await sleep(400); console.log("run:", await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); const p=s.player.sprite; return p.anims.currentAnim?.key+' frame'+p.anims.currentFrame?.index+' x'+Math.round(p.x);})()`)); await ku("d","KeyD",68);
} catch(e){ console.error("FAILED", e); } finally { try{ws?.close();}catch{} chrome.kill("SIGKILL"); }
