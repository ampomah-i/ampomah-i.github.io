import { chromium } from 'playwright-core';
const BASE='http://127.0.0.1:4333', OUT='/tmp/claude-1000/s/382581882344/scratchpad/qa2/extra/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox','--window-position=0,0'] });
const R={};
{ const ctx=await browser.newContext({viewport:{width:1440,height:900}}); const page=await ctx.newPage(); await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.waitForTimeout(500);
  const b=await page.locator('.s-ball').boundingBox(); const cx=b.x+b.width/2, cy=b.y+b.height*0.62;
  const sel=()=>page.evaluate(()=>({text:getSelection().toString().replace(/\n/g,' | ').slice(0,300), ranges:getSelection().rangeCount, collapsed:getSelection().isCollapsed, us:getComputedStyle(document.querySelector('.sphere')).userSelect, usLabel:getComputedStyle(document.querySelector('.s-label')).userSelect}));
  R.before=await sel();
  await page.mouse.move(cx-60,cy); await page.mouse.down(); for(let i=1;i<=30;i++){await page.mouse.move(cx-60+i*6,cy-i*2); await page.waitForTimeout(16);} R.during=await sel(); await page.screenshot({path:OUT+'select-during-drag-1440.png'}); await page.mouse.up(); await page.waitForTimeout(400);
  R.after=await sel(); await page.screenshot({path:OUT+'select-after-drag-1440.png'});
  // drag that starts on empty sphere area near the intro text and passes over it
  await page.evaluate(()=>getSelection().removeAllRanges()); await page.mouse.move(cx, b.y+30); await page.mouse.down(); for(let i=1;i<=30;i++){await page.mouse.move(cx-i*4, b.y+30-i*5); await page.waitForTimeout(16);} R.duringUp=await sel(); await page.screenshot({path:OUT+'select-drag-into-intro-1440.png'}); await page.mouse.up();
  R.afterUp=await sel();
  await ctx.close(); }
for (const [tw,th] of [[768,1024],[1024,768]]) { const ctx=await browser.newContext({viewport:{width:tw,height:th},hasTouch:true}); const page=await ctx.newPage(); await page.goto(BASE+'/',{waitUntil:'networkidle'}); await page.waitForTimeout(400);
  await page.evaluate(()=>{window.__ev=[]; for(const t of ['pointerdown','pointermove','pointerup','pointercancel','touchstart','touchmove','touchend','gotpointercapture','lostpointercapture']) window.addEventListener(t,e=>window.__ev.push(t+(e.pointerType?':'+e.pointerType:'')+' '+Math.round(e.clientX??e.touches?.[0]?.clientX??-1)+' tgt='+(e.target.className?.baseVal??e.target.tagName)),true);});
  const cdp=await ctx.newCDPSession(page); const b=await page.locator('.s-ball').boundingBox();
  for (const fy of [0.5,0.2]) { const x=b.x+b.width/2+40, y=b.y+b.height*fy;
   const g=()=>page.evaluate(()=>({yaw:+document.querySelector('.sphere').dataset.yaw, sy:scrollY}));
   const a=await g();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
   for(let i=1;i<=20;i++){ await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-i*8,y:y+ (i%2),id:1}]}); await page.waitForTimeout(20);} 
   const mid=await g();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}); await page.waitForTimeout(100);
   (R.touch||=[]).push({vp:tw, fy, pitch: await page.evaluate(()=>+document.querySelector('.sphere').dataset.pitch), selCollapsed: await page.evaluate(()=>getSelection().isCollapsed), url: page.url(), dyawDeg:+((mid.yaw-a.yaw)*180/Math.PI).toFixed(1), el: await page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y); return e.tagName+'.'+(e.className?.baseVal??e.className)},[x,y])}); }
  R.touchEvents=await page.evaluate(()=>{const c={}; for(const e of window.__ev){const k=e.split(' ')[0]; c[k]=(c[k]||0)+1;} return {counts:c, first:window.__ev.slice(0,8)};});
  // native playwright tap-drag is unavailable; record what element sits over the sphere on tablet
  await ctx.close(); }
{ const ctx=await browser.newContext({viewport:{width:1440,height:900}}); const page=await ctx.newPage(); await page.goto(BASE+'/research/',{waitUntil:'networkidle'});
  R.card3=await page.evaluate(()=>{const p=document.querySelectorAll('.project-grid .proj')[2]; return {html:p.outerHTML.slice(0,500), kids:[...p.children].map(c=>c.tagName+' '+Math.round(c.getBoundingClientRect().top)+'..'+Math.round(c.getBoundingClientRect().bottom)), imgCS:getComputedStyle(p.querySelector('img')).height, rows:getComputedStyle(p).gridTemplateRows, rows0:getComputedStyle(document.querySelectorAll('.project-grid .proj')[0]).gridTemplateRows, h:[...document.querySelectorAll('.project-grid .proj')].map(q=>Math.round(q.getBoundingClientRect().height))};});
  await ctx.close(); }
for (const [w,h] of [[360,740]]) { const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true}); const page=await ctx.newPage(); for (const u of ['/','/publications/','/research/specola/','/teaching/','/research/']) { await page.goto(BASE+u,{waitUntil:'networkidle'}); (R.w360||={})[u]=await page.evaluate(()=>({sw:document.documentElement.scrollWidth, iw:innerWidth, mon: document.querySelector('[data-monitor]') ? [document.querySelector('[data-monitor]').clientWidth, document.querySelector('[data-monitor]').scrollWidth] : null})); if(u==='/') await page.screenshot({path:OUT+'home-360x740.png'}); } await ctx.close(); }
await browser.close(); console.log(JSON.stringify(R,null,1));
