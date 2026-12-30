import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9572;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-skip-${Date.now()}`, "--window-size=1280,800", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
async function getTarget() { for (let i=0;i<60;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t=l.find(x=>x.type==="page"); if(t) return t; } catch{} await sleep(250);} throw new Error("no target"); }
let ws, id=0; const pend=new Map(); const logs=[]; const errors=[];
const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true}); return r.exceptionDetails? "ERR "+(r.exceptionDetails.exception?.description||r.exceptionDetails.text): r.result?.value;};
const key=async(k,code,vk,hold=90)=>{await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk,...(vk>=48&&vk<=57?{text:k,unmodifiedText:k}:{})});await sleep(hold);await send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});};
const state=()=>ev(`(()=>{const s=window.__game?.scene?.getScene('LevelOneScene'); if(!s||!s.player) return 'no scene'; const p=s.player.sprite,b=p.body; return JSON.stringify({idx: currentLevelIndex, key: s.mapKey, x: Math.round(p.x), y: Math.round(p.y), anim: p.anims.currentAnim?.key, trans: !!s.isLevelTransitioning, hp: s.player.health, paused: s.physics.world.isPaused}); })()`);
try {
  const t=await getTarget(); ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  ws.onmessage=(m)=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id); d.error?p.rej(new Error(d.error.message)):p.res(d.result);return;} if(d.method==="Runtime.consoleAPICalled"){logs.push(d.params.args.map(a=>a.value??a.description??"").join(" "));} if(d.method==="Runtime.exceptionThrown") errors.push(JSON.stringify(d.params.exceptionDetails).slice(0,300));};
  await send("Runtime.enable");await send("Page.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:"http://localhost:8015/"}); await sleep(4500);
  await key("Enter","Enter",13); await sleep(3000);
  console.log("start", await state());
  for (const [k,vk] of [["2",50],["3",51],["4",52],["5",53],["6",54],["7",55],["1",49],["2",50]]) {
    await key(k,"Digit"+k,vk,90);
    await sleep(1500);
    console.log("after key",k,"->", await state());
  }
  console.log("LOAD LOGS:", JSON.stringify(logs.filter(l=>l.includes("Loading Level"))));
  console.log("EXCEPTIONS:", errors.length, errors.slice(0,3));
} catch(e){ console.error("FAILED", e); } finally { try{ws?.close();}catch{} chrome.kill("SIGKILL"); }
