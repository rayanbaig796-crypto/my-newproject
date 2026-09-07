import { chromium } from "playwright-core";
const B="http://localhost:3000";
const b=await chromium.launch({executablePath:"/tmp/chrome/chromium",args:["--no-sandbox","--disable-gpu","--disable-dev-shm-usage"]});
const ctx=await b.newContext({viewport:{width:1440,height:1000}});
const p=await ctx.newPage();
// seed a completed assessment
await p.goto(`${B}/assessment`,{waitUntil:"networkidle"});
for(let s=0;s<12;s++){
  const h=await p.locator("main h1").first().textContent();
  const o=p.locator('main button[aria-pressed], main button[role="radio"]');
  const n=await o.count(); if(!n)break;
  const picks=/interested in/i.test(h||"")?4:2;
  for(let i=0;i<Math.min(picks,n);i++){await o.nth(i).click();await p.waitForTimeout(50);}
  await p.locator("footer button",{hasText:/Continue|Build my plan|Skip/}).last().click();
  await p.waitForTimeout(300);
  if(p.url().includes("/results"))break;
}
await p.waitForURL("**/results",{timeout:25000});
await p.waitForTimeout(2200);
await p.screenshot({path:"tests/screenshots/results.png"});
await p.goto(`${B}/app`,{waitUntil:"networkidle"});await p.waitForTimeout(900);
await p.screenshot({path:"tests/screenshots/dashboard.png"});
await p.goto(`${B}/app/reset`,{waitUntil:"networkidle"});await p.waitForTimeout(700);
await p.getByRole("button",{name:/^20/}).click();await p.waitForTimeout(400);
await p.getByRole("button",{name:/Learn something/}).click();
await p.waitForSelector("text=Your 20-minute alternative",{timeout:20000});await p.waitForTimeout(900);
await p.screenshot({path:"tests/screenshots/reset.png"});
await p.goto(`${B}/app/learn`,{waitUntil:"networkidle"});await p.waitForTimeout(700);
await p.screenshot({path:"tests/screenshots/learn.png"});
// mobile
const m=await b.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,storageState:await ctx.storageState()});
const mp=await m.newPage();
await mp.goto(`${B}/app`,{waitUntil:"networkidle"});await mp.waitForTimeout(1200);
await mp.screenshot({path:"tests/screenshots/mobile-dashboard.png"});
await b.close();
console.log("done");
