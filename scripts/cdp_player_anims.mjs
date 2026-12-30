import { spawn } from "node:child_process";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9576;
const OUT = "/private/var/folders/9v/vtg632v51lj0yjl3vk83jhd00000gn/T/opencode";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}/chrome-pa-${Date.now()}`, "--window-size=1280,720", "--no-first-run", "--no-default-browser-check", "--autoplay-policy=no-user-gesture-required", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
async function getTarget() { for (let i=0;i<60;i++){ try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json(); const t=l.find(x=>x.type==="page"); if(t) return t; } catch{} await sleep(250);} throw new Error("no target"); }
let ws, id=0; const pend=new Map();
const send=(method,params={})=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method,params}));});
const ev=async(expression)=>{const r=await send("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true}); return r.exceptionDetails? "ERR "+(r.exceptionDetails.exception?.description||r.exceptionDetails.text): r.result?.value;};
const key=async(k,code,vk,hold=90)=>{await send("Input.dispatchKeyEvent",{type:"rawKeyDown",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});await sleep(hold);await send("Input.dispatchKeyEvent",{type:"keyUp",key:k,code,windowsVirtualKeyCode:vk,nativeVirtualKeyCode:vk});};
try {
  const t=await getTarget(); ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  ws.onmessage=(m)=>{const d=JSON.parse(m.data); if(d.id&&pend.has(d.id)){const p=pend.get(d.id);pend.delete(d.id); d.error?p.rej(new Error(d.error.message)):p.res(d.result);}};
  await send("Runtime.enable");await send("Page.enable");await send("Network.enable");await send("Network.setCacheDisabled",{cacheDisabled:true});
  await send("Page.navigate",{url:"http://localhost:8015/"}); await sleep(3000);
  const ready = async (expr, tries=60) => { for (let i=0;i<tries;i++){ if (await ev(expr) === true) return true; await sleep(400);} return false; };
  await ready(`!!(window.__game && window.__game.scene.isActive('TitleScene'))`);
  await key("Enter","Enter",13);
  await ready(`!!(window.__game && window.__game.scene.isActive('LevelOneScene'))`);
  await sleep(800);
  const res = await ev(`(()=>{
    const s = window.__game.scene.getScene('LevelOneScene');
    // skip cutscenes
    let guard=0; while (s.cutsceneActive && guard++<5 && s.cutsceneAdvance) s.cutsceneAdvance();
    const cv = document.createElement('canvas'); const ctx = cv.getContext('2d', {willReadFrequently:true});
    const trim = {};
    const trimOf = (texKey) => {
      if (texKey in trim) return trim[texKey];
      try {
        const tex = s.textures.get(texKey); const src = tex.getSourceImage();
        cv.width = src.width; cv.height = src.height; ctx.clearRect(0,0,cv.width,cv.height); ctx.drawImage(src,0,0);
        const d = ctx.getImageData(0,0,cv.width,cv.height).data;
        let top=-1,bot=-1,left=-1,right=-1;
        for (let y=0;y<cv.height;y++){ let row=false; for(let x=0;x<cv.width;x++){ if(d[(y*cv.width+x)*4+3]>24){ row=true; if(left<0||x<left)left=x; if(x>right)right=x; } } if(row){ if(top<0)top=y; bot=y; } }
        trim[texKey] = {w: src.width, h: src.height, tw: left<0?0:right-left+1, th: top<0?0:bot-top+1, top};
      } catch(e){ trim[texKey] = {err:String(e)}; }
      return trim[texKey];
    };
    const H = 136;
    const targetFor = (k) => {
      if (k==='fly_fast') return H*(300/280);
      if (k==='guard') return H*(420/280);
      if (k==='hurt') return H*(400/280);
      if (k.startsWith('combo')||k.startsWith('air_combo')||['air_blast','energy_fire','ice_floor','energy_one_hand'].includes(k)) return H*(320/280);
      if (k==='somersault') return H*(300/280);
      if (k==='dash'||k==='flash_step') return H*(300/280);
      return H;
    };
    const out = {};
    for (const k of ['idle','run','jump_neutral','jump_move','fall','somersault','dash','flash_step','dodge','fly_idle','fly_fast','guard','guard_break','hurt','combo1','combo2','combo3','combo4','air_combo1','air_combo2','air_blast','ice_blast','ice_floor','energy_charge','energy_fire','energy_one_hand']) {
      const anim = s.anims.get(k); if (!anim) { out[k] = 'NO ANIM'; continue; }
      const rows = anim.frames.map(f => { const key = f.textureKey || f.texture; const tr = trimOf(key); const th = tr.th||tr.h||1; return {key, w:tr.w, h:tr.h, tw:tr.tw, th:tr.th, contentDisp: +(targetFor(k)*(tr.th/tr.h)).toFixed(1), widthDisp: +(targetFor(k)*(tr.tw/tr.h)).toFixed(1), scale: +(targetFor(k)/tr.h).toFixed(3)}; });
      out[k] = rows;
    }
    return JSON.stringify(out);
  })()`);
  const data = JSON.parse(res);
  for (const [k, rows] of Object.entries(data)) {
    if (typeof rows === 'string') { console.log(k, rows); continue; }
    const ch = rows.map(r=>r.contentDisp), cw = rows.map(r=>r.widthDisp);
    console.log(k.padEnd(18), "n="+rows.length, "contentH", Math.min(...ch)+"–"+Math.max(...ch), "contentW", Math.min(...cw)+"–"+Math.max(...cw), "frames", rows.map(r=>`${r.key}:${r.tw}x${r.th}of${r.w}x${r.h}`).join(" | ").slice(0,220));
  }
} catch(e){ console.error("FAILED", e); } finally { try{ws?.close();}catch{} chrome.kill("SIGKILL"); }
