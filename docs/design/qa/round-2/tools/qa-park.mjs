import { chromium } from 'playwright-core';
const BASE='http://127.0.0.1:4333';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox','--window-position=0,0'] });
const R={};
for (const [w,h] of [[1440,900],[1024,768]]) { const ctx=await browser.newContext({viewport:{width:w,height:h}}); const page=await ctx.newPage(); await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.waitForTimeout(800);
  const probe = (x,y,ms) => page.evaluate(([x,y,ms]) => new Promise(done => { const sp=document.querySelector('.sphere'); const t0=performance.now(); let under=0, lit=0, n=0, stall=0, last=null, ids=new Set(); (function f(now){ n++; const e=document.elementFromPoint(x,y); const g=e?.closest?.('.s-node, a'); if (g && sp.contains(g)) { under++; ids.add(g.dataset?.id || g.querySelector?.('.s-node')?.dataset.id || g.getAttribute('href')); } if (document.querySelector('.s-node.is-lit')) lit++; const yaw=+sp.dataset.yaw; if (last!==null && yaw===last) stall++; last=yaw; if (now-t0<ms) requestAnimationFrame(f); else done({frames:n, framesNodeUnderPointer:under, nodes:[...ids], framesLit:lit, stalledFrames:stall}); })(performance.now()); }), [x,y,ms]);
  const b=await page.locator('.s-ball').boundingBox(); const out=[];
  // a) empty spot check then park: three heights across the disc
  for (const fy of [0.35,0.5,0.62,0.75]) { const x=b.x+b.width/2+3, y=b.y+b.height*fy;
    await page.mouse.move(5,5); await page.waitForTimeout(400);
    // wait until nothing is under the target point, then move there in one step
    for (let i=0;i<200;i++){ const free=await page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y); return !e?.closest?.('.s-node, .sphere a');},[x,y]); if(free) break; await page.waitForTimeout(50);} 
    await page.mouse.move(x,y); const r=await probe(x,y,20000); out.push({fy, ...r}); }
  // b) move directly onto a node: legit hover holds
  await page.mouse.move(5,5); await page.waitForTimeout(500);
  const n=await page.evaluate(()=>{const g=[...document.querySelectorAll('.s-node')].filter(n=>+n.dataset.depth>0.6)[0]; const r=g.getBoundingClientRect(); return {id:g.dataset.id,x:r.x+r.width/2,y:r.y+r.height/2};});
  await page.mouse.move(n.x,n.y); const hov=await probe(n.x,n.y,2000);
  R[`${w}x${h}`]={park:out, directHover:{node:n.id, ...hov}}; await ctx.close(); }
await browser.close(); console.log(JSON.stringify(R,null,1));
