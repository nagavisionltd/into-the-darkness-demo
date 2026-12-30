import { spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9575;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-cs-${Date.now()}`, "--window-size=1280,720", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
async function getTarget() { for (let i=0;i<60;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t=l.find(x=>x.type==="page"); if(t) return t; } catch{} await sleep(250);} throw new Error("no target"); }
let ws, id=0; const pend=new Map(); const logs=[]; const errors=[];
const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true}); return r.exceptionDetails? "ERR "+(r.exceptionDetails.exception?.description||r.exceptionDetails.text): r.result?.value;};
const key=async(k,code,vk,hold=90)=>{await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,...(vk>=48&&vk<=57?{text:k,unmodifiedText:k}:{v:undefined})});await sleep(hold);await send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});};
const shot=async(name)=>{const {data}=await send("Page.captureScreenshot",{format:"png"});writeFileSync(`${OUT}/${name}.png`,Buffer.from(data,"base64"));};
const state=()=>ev(`(()=>{const s=window.__game?.scene?.getScene('LevelOneScene'); if(!s||!s.player) return 'no scene'; const p=s.player.sprite,b=p.body; return JSON.stringify({key:s.mapKey,cs:!!s.cutsceneActive,wave:s.waveIndex,enemies:(s.enemies||[]).length,x:Math.round(p.x),y:Math.round(p.y),bottom:Math.round(b.bottom),down:b.blocked.down,anim:p.anims.currentAnim?.key,hp:s.player.health,paused:s.physics.world.isPaused});})()`);
const killWave=()=>ev(`(()=>{const s=window.__game.scene.getScene('LevelOneScene'); (s.enemies||[]).forEach(e=>e.takeHit(999,0)); return (s.enemies||[]).length;})()`);
try {
  const t=await getTarget(); ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  ws.onmessage=(m)=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id); d.error?p.rej(new Error(d.error.message)):p.res(d.result);return;} if(d.method==="Runtime.consoleAPICalled"){logs.push(d.params.args.map(a=>a.value??a.description??"").join(" "));} if(d.method==="Runtime.exceptionThrown") errors.push(JSON.stringify(d.params.exceptionDetails).slice(0,400));};
  await send("Runtime.enable");await send("Page.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:"http://localhost:8015/"}); await sleep(2500);
  const ready = async (expr, tries=60) => { for (let i=0;i<tries;i++){ if (await ev(expr) === true) return true; await sleep(400);} return false; };
  console.log("title ready:", await ready(`!!(window.__game && window.__game.scene.isActive('TitleScene'))`));
  await key("Enter","Enter",13);
  console.log("level ready:", await ready(`!!(window.__game && window.__game.scene.isActive('LevelOneScene'))`));
  await sleep(900);
  console.log("L1 cutscene card A:", await state()); await shot("cs_L1_a");
  await key("Enter","Enter",13); await sleep(800);
  console.log("L1 cutscene card B:", await state()); await shot("cs_L1_b");
  await key("Enter","Enter",13); await sleep(1600);
  console.log("L1 after cutscenes:", await state()); await shot("cs_L1_play");
  for (let w=0; w<3; w++) { await killWave(); await sleep(w<2 ? 2300 : 3200); }
  console.log("L2 cutscene:", await state()); await shot("cs_L2");
  await key("Enter","Enter",13); await sleep(1600);
  console.log("L2 play:", await state());
  for (let w=0; w<3; w++) { await killWave(); await sleep(w<2 ? 2300 : 3200); }
  console.log("L3 cutscene:", await state()); await shot("cs_L3");
  await key("Enter","Enter",13); await sleep(1600);
  console.log("L3 play:", await state());
  for (let w=0; w<3; w++) { await killWave(); await sleep(w<2 ? 2300 : 3600); }
  console.log("L3 outro:", await state()); await shot("cs_L3_outro");
  await key("Enter","Enter",13); await sleep(3000);
  console.log("next level:", await state()); await shot("cs_next");
  console.log("EXCEPTIONS:", errors.length, errors.slice(0,3));
  console.log("LOGS:", JSON.stringify(logs.filter(l=>/Loading Level|No texture|Failed|❌/.test(l)).slice(-8)));
} catch(e){ console.error("FAILED", e); } finally { try{ws?.close();}catch{} chrome.kill("SIGKILL"); }
