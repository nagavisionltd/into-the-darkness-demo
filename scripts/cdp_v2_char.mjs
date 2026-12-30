import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9577;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-v2-${Date.now()}`, "--window-size=1280,720", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
async function getTarget() { for (let i=0;i<60;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t=l.find(x=>x.type==="page"); if(t) return t; } catch{} await sleep(250);} throw new Error("no target"); }
let ws, id=0; const pend=new Map(); const logs=[]; const errors=[];
const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true}); return r.exceptionDetails? "ERR "+(r.exceptionDetails.exception?.description||r.exceptionDetails.text): r.result?.value;};
const kd=async(k,code,vk)=>send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,...(vk>=48&&vk<=57?{text:k,unmodifiedText:k}:{})});
const ku=async(k,code,vk)=>send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});
const tap=async(k,code,vk,hold=80)=>{await kd(k,code,vk); await sleep(hold); await ku(k,code,vk);};
const shot=async(name)=>{const {data}=await send("Page.captureScreenshot",{format:"png"});writeFileSync(`${OUT}/${name}.png`,Buffer.from(data,"base64"));};
const st=()=>ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); const p=s.player.sprite,b=p.body; return JSON.stringify({x:Math.round(p.x),y:Math.round(p.y),anim:p.anims.currentAnim?.key,dw:Math.round(p.displayWidth),dh:Math.round(p.displayHeight),bw:Math.round(b.width),bh:Math.round(b.height),down:b.blocked.down,hp:s.player.health,tex:p.texture.key});})()`);
try {
  const t=await getTarget(); ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  ws.onmessage=(m)=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id); d.error?p.rej(new Error(d.error.message)):p.res(d.result);return;} if(d.method==="Runtime.consoleAPICalled"){logs.push(d.params.args.map(a=>a.value??a.description??"").join(" "));} if(d.method==="Runtime.exceptionThrown") errors.push(JSON.stringify(d.params.exceptionDetails).slice(0,300));};
  await send("Runtime.enable");await send("Page.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:"http://localhost:8015/"}); await sleep(2500);
  const ready = async (expr, tries=80) => { for (let i=0;i<tries;i++){ if (await ev(expr) === true) return true; await sleep(300);} return false; };
  console.log("title ready:", await ready(`!!(window.__game && window.__game.scene.isActive('TitleScene'))`));
  // check all v2 textures loaded
  console.log("v2 textures:", await ev(`(()=>{const s=window.__game.scene.getScene('TitleScene'); const keys=Object.keys(s.textures.list).filter(k=>k.startsWith('ls2_')); return JSON.stringify({count:keys.length, missing: keys.filter(k=>!s.textures.get(k)?.source?.[0]?.image?.width)});})()`));
  await tap("Enter","Enter",13);
  console.log("level ready:", await ready(`!!(window.__game && window.__game.scene.isActive('LevelOneScene'))`));
  await sleep(700);
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.cutsceneAdvance&&s.cutsceneAdvance(); return 1;})()`); await sleep(350);
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.cutsceneAdvance&&s.cutsceneAdvance(); return 1;})()`); await sleep(1500);
  console.log("wave0 enemies:", await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); return JSON.stringify(s.enemies.map(e=>({c:e.constructor.name,x:Math.round(e.sprite.x),y:Math.round(e.sprite.y),dw:Math.round(e.sprite.displayWidth),dh:Math.round(e.sprite.displayHeight),bw:Math.round(e.sprite.body.width),bh:Math.round(e.sprite.body.height),hp:e.health})));})()`));
  // neutralize waves for clean animation shots
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.spawnNextWave=()=>{}; (s.enemies||[]).forEach(e=>{e.isDead=true; e.sprite.destroy();}); s.enemies=[]; s.waveClearScheduled=true; return 1;})()`);
  await sleep(300);
  console.log("idle:", await st()); await shot("v2_01_idle");
  await kd("d","KeyD",68); await sleep(420); console.log("run:", await st()); await shot("v2_02_run"); await ku("d","KeyD",68); await sleep(300);
  await kd("w","KeyW",87); await sleep(170); console.log("jump:", await st()); await shot("v2_03_jump"); await ku("w","KeyW",87); await sleep(900);
  await tap("v","KeyV",86,60); await sleep(60); console.log("combo1:", await st()); await shot("v2_04_combo1"); await sleep(420);
  await tap("v","KeyV",86,50); await sleep(60); console.log("combo2:", await st()); await shot("v2_04b_combo2"); await sleep(420);
  await tap("v","KeyV",86,50); await sleep(60); console.log("combo3:", await st()); await shot("v2_04c_combo3"); await sleep(450);
  await tap("v","KeyV",86,50); await sleep(120); console.log("combo4:", await st()); await shot("v2_05_combo4"); await sleep(900);
  await kd("b","KeyB",66); await sleep(350); console.log("guard:", await st()); await shot("v2_06_guard");
  await ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); s.player.takeHit(5, s.player.sprite.x+40); return s.player.health;})()`); await sleep(120); console.log("guard_break:", await st()); await shot("v2_07_guard_break"); await ku("b","KeyB",66); await sleep(1100);
  await kd("w","KeyW",87); await sleep(230); await tap("c","KeyC",67,60); await sleep(110); console.log("air_blast:", await st()); await shot("v2_08_air_blast"); await ku("w","KeyW",87); await sleep(1000);
  await kd("w","KeyW",87); await sleep(230); await tap("g","KeyG",71,60); await sleep(110); console.log("ice_blast:", await st()); await shot("v2_09_ice_blast"); await ku("w","KeyW",87); await sleep(1000);
  await kd("c","KeyC",67); await sleep(700); console.log("energy_charge:", await st()); await shot("v2_10_charge"); await ku("c","KeyC",67); await sleep(140); console.log("energy_fire:", await st()); await shot("v2_11_fire"); await sleep(900);
  await tap("g","KeyG",71,60); await sleep(70); console.log("ice_floor:", await st()); await shot("v2_12_ice_floor"); await sleep(600);
  await tap("x","KeyX",88,60); await sleep(90); console.log("dodge:", await st()); await shot("v2_13_dodge"); await sleep(700);
  console.log("EXCEPTIONS:", errors.length, errors.slice(0,4));
  console.log("LOGS:", JSON.stringify(logs.filter(l=>/No texture|Failed|❌|Cannot|ERROR/.test(l)).slice(0,8)));
} catch(e){ console.error("FAILED", e); } finally { try{ws?.close();}catch{} chrome.kill("SIGKILL"); }
