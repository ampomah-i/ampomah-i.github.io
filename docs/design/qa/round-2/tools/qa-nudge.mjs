import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: false, args: ['--no-sandbox','--window-position=0,0'] });
const ctx=await browser.newContext({viewport:{width:1440,height:900}}); const page=await ctx.newPage(); await page.goto('http://127.0.0.1:4333/',{waitUntil:'networkidle'}); await page.waitForTimeout(800);
const b=await page.locator('.s-ball').boundingBox(); const x=b.x+b.width/2+3, y=b.y+b.height*0.5;
const under=()=>page.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y); const g=e?.closest?.('.sphere a, .s-node'); return g ? (g.dataset?.id || g.querySelector?.('.s-node')?.dataset.id || 'node') : null;},[x,y]);
for (let i=0;i<400 && await under();i++) await page.waitForTimeout(50);
await page.mouse.move(x,y); let id=null; for (let i=0;i<800;i++){ id=await under(); if(id) break; await page.waitForTimeout(25);} 
await page.waitForTimeout(120);
const lit0=await page.evaluate(()=>document.querySelectorAll('.s-node.is-lit').length); const still=await under();
await page.mouse.move(x+1,y); await page.waitForTimeout(300);
const lit1=await page.evaluate(()=>[...document.querySelectorAll('.s-node.is-lit')].map(n=>n.dataset.id)); const cur=await page.evaluate(([x,y])=>getComputedStyle(document.elementFromPoint(x,y)).cursor,[x+1,y]);
await page.mouse.down(); await page.mouse.up(); await page.waitForTimeout(800);
console.log(JSON.stringify({arrived:id, stillUnder:still, litBeforeNudge:lit0, litAfterNudge:lit1, cursor:cur, urlAfterClick:page.url()}));
await browser.close();
