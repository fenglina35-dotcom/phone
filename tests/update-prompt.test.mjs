import assert from "node:assert/strict";
import fs from "node:fs";
import { REL, vre } from './_helpers.mjs';

const app = fs.readFileSync(new URL("../app.js", import.meta.url), "utf8");
const html = fs.readFileSync(new URL("../小手机.html", import.meta.url), "utf8");
const sw = fs.readFileSync(new URL("../sw.js", import.meta.url), "utf8");

assert.match(app, vre(String.raw`APP_VER='v{WEB} · {WEBLABEL}'`));
assert.match(app, /function northUpdateAvailable\(build\)/);
assert.doesNotMatch(app,/function northUpdatePrompt\(/);
assert.match(html,/正在更新新版本 v/);
assert.match(app, /function northUpdateReload\(\).*location\.replace\(next\.href\)/s);
assert.match(app, /setInterval\(\(\)=>reg\.update\(\)\.catch\(\(\)=>\{\}\),15\*60\*1000\)/);
assert.match(app, /postMessage\(\{type:'north-version-query'\}\)/);
assert.match(sw, /client\.postMessage\(\{type:'north-update-ready',build:BUILD\}\)/);
assert.match(sw, /event\.data\.type!==['"]north-version-query['"]/);
assert.match(html, vre(String.raw`window\.__NORTH_SHELL_BUILD__='{WEB}'`));
assert.match(html, vre(String.raw`sw\.js\?v={WEB}&r=v{WEB}-owner-todo-report-1`));
assert.match(html, vre(String.raw`web-hotfix\.js\?v={WEB}&r=v{WEB}-owner-todo-report-1`));

console.log("update prompt tests passed");

const {default:vm}=await import('node:vm');
const northUpdateCheckLine=app.split('\n').find(line=>line.startsWith('function northUpdateCheck('));
let queried=0,checked=0;const updateContext={Promise,navigator:{serviceWorker:{controller:{postMessage(){queried++;}}}}};vm.createContext(updateContext);vm.runInContext(northUpdateCheckLine,updateContext);
await updateContext.northUpdateCheck({update:async()=>{checked++;}});assert.equal(queried,1);assert.equal(checked,1);
await updateContext.northUpdateCheck({active:{postMessage(){queried++;}},update:async()=>{throw new Error('offline');}});assert.equal(queried,2);
assert.match(app,/addEventListener\('controllerchange',ask\)/);assert.match(app,/worker.state==='activated'/);

const {read:updateRead,fnSource:updateFn}=await import('./_helpers.mjs');
const updateApp=updateRead('app.js');
let updateReloaded=false;const installFixture={Promise,document:{getElementById:()=>null},saveNowAsync:async()=>false,northUpdateManualStatus(){},northUpdateReload(){updateReloaded=true;}};vm.createContext(installFixture);vm.runInContext("let _northUpdateManualBusy=false,_northUpdatePending='next';"+updateFn(updateApp,'northUpdateInstallNow'),installFixture);await installFixture.northUpdateInstallNow();assert.equal(updateReloaded,false,'unconfirmed save must block updating');installFixture.saveNowAsync=async()=>true;await installFixture.northUpdateInstallNow();assert.equal(updateReloaded,true);

for(const mode of ['current','new','offline','invalid']){
 let message='',ready=false,updated=0;
 const target=REL.web+1,ctx={Promise,URL,AbortController,Date,APP_VER:'v'+REL.web,window:{__NORTH_SHELL_BUILD__:String(REL.web)},location:{href:'https://fixture.invalid/小手机.html'},navigator:{serviceWorker:{}},document:{getElementById:()=>null},privateNativeAppOn:()=>false,esc:String,openModal(){},setTimeout:()=>1,clearTimeout(){},fetch:async()=>{if(mode==='offline')throw Error('offline');return{ok:true,text:async()=>mode==='invalid'?'not a worker':"const BUILD='"+(mode==='new'?target:REL.web)+"';"};},northUpdateManualStatus:(text,canInstall)=>{message=text;ready=canInstall;},registerSW:async()=>({update:async()=>{updated++;},active:{postMessage(){vm.runInContext("_northUpdatePending='"+target+"'",ctx);}}})};
 vm.createContext(ctx);vm.runInContext("let _northUpdateManualBusy=false,_northUpdatePending='';"+updateFn(updateApp,'northBuildNumber')+updateFn(updateApp,'northUpdateManualCheck'),ctx);await ctx.northUpdateManualCheck();
 assert.equal(ready,mode==='new',mode);if(mode==='new')assert.equal(updated,1);if(mode==='current')assert.match(message,/最新版本/);if(mode==='offline'||mode==='invalid')assert.match(message,/未完成/);
}

// WEB_BOOT_UPDATE_V1 — 真的安装两个版本的 Service Worker，隔离用户库和外网。
const {default:test}=await import('node:test');
for(const mode of ['跨百版续传','自动更新','文件不完整','开屏前文件不完整','保存失败','进入桌面后收到更新'])test('网页开屏更新 · '+mode,async()=>{
 const {createServer}=await import('node:http'),{createRequire}=await import('node:module');
 const {chromium}=createRequire(import.meta.url)('playwright');
 const path=(await import('node:path')).default,root=process.cwd(),next=String(REL.web+(mode==='跨百版续传'?100:1));
 let upgrade=false,broken=true,appDownloads=0;
 const server=createServer((req,res)=>{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1);
  if(name==='start'){res.setHeader('Content-Type','text/html');res.end('start');return;}
  const f=path.resolve(root,name);
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return}
  const ext=path.extname(f);
  res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html;charset=utf-8','.css':'text/css'})[ext]||'application/octet-stream');
  res.setHeader('Cache-Control','no-store');
  let bytes=fs.readFileSync(f);
  if(upgrade&&['index.html','sw.js','小手机.html','app.js','web-hotfix.js'].includes(name))bytes=bytes.toString().replaceAll(String(REL.web),next);
  if(upgrade&&mode==='跨百版续传'){
   if(name==='app.js')appDownloads++;
   if(name==='web-hotfix.js'&&broken){res.writeHead(503);res.end();return;}
   res.end(bytes);return;
  }
  if(upgrade&&name==='web-hotfix.js')setTimeout(()=>res.end(mode.endsWith('文件不完整')?'incomplete':bytes),2700);
  else res.end(bytes);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage({viewport:{width:375,height:812}});
  await page.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  await page.goto(base+'/start');
  await page.evaluate(async()=>{
   localStorage.setItem('snow-preserve','ok');
   await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;
  });
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  let nav=0;page.on('framenavigated',f=>{if(f===page.mainFrame())nav++});
  upgrade=mode!=='进入桌面后收到更新'&&mode!=='文件不完整';
  if(mode==='跨百版续传'){
   await page.goto(base+'/index.html?update=1');
   await page.waitForFunction(()=>document.querySelector('#open')?.textContent==='重新尝试更新');
   assert.equal(appDownloads,1);
   broken=false;
   await page.click('#open');
   await page.waitForURL('**/*north_update='+next);
   await page.waitForFunction(n=>window.__NORTH_SHELL_BUILD__===n&&window.__northBootReady,next);
   assert.equal(appDownloads,1);
   assert.equal(await page.evaluate(()=>localStorage.getItem('snow-preserve')),'ok');
   return;
  }
  await page.goto(base+'/'+encodeURI('小手机.html'),{waitUntil:'commit'});
  // 极快的失败可能早于画布挂载。单独覆盖开屏中断，确保能观察到进度。
  if(mode==='文件不完整'){
   await page.waitForFunction(()=>document.querySelector('#northSnowBoot'));
   upgrade=true;
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();void r.update()});
  }
  if(!upgrade){
   await page.waitForFunction(()=>window.__northBootReady&&!window.__northSnowBoot);
   upgrade=true;
   await page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();await r.update()});
   await page.waitForFunction(n=>_northUpdatePending===n,next);
   assert.equal(await page.locator('#modal.show').count(),0);assert.equal(nav,1);return;
  }
  if(mode==='保存失败'){
   await page.waitForFunction(()=>window.__northBootReady);
   await page.evaluate(()=>{window.saveNowAsync=async()=>{window.failedSave=true;return false}});
  }
  if(mode!=='开屏前文件不完整')await page.waitForFunction(n=>document.querySelector('#northSnowBoot')?.getAttribute('aria-valuetext')?.includes('正在更新新版本 v'+n),next,{timeout:12000});
  assert.equal(await page.locator('#modal.show').count(),0);
  if(mode!=='自动更新'){
   await page.waitForFunction(()=>/暂缓|未完成/.test(document.getElementById('northSnowBoot')?.getAttribute('aria-valuetext')));
   await page.waitForFunction(()=>!window.__northSnowBoot);
   assert.equal(nav,1);
   if(mode==='保存失败')assert.ok(await page.evaluate(()=>window.failedSave));
   assert.equal(await page.evaluate(()=>localStorage.getItem('snow-preserve')),'ok');
   assert.equal(await page.locator('#modal.show').count(),0);return;
  }
  await page.waitForFunction(n=>window.__NORTH_SHELL_BUILD__===n&&window.__northBootReady&&!window.__northSnowBoot,next,{timeout:30000});
  assert.equal(nav,2);
  assert.equal(await page.evaluate(()=>localStorage.getItem('snow-preserve')),'ok');
  assert.equal(await page.evaluate(()=>!!JSON.parse(localStorage.getItem('yibei_phone_v2'))._persistedAt),true);
  await page.evaluate(n=>northUpdateAvailable(n),String(+next+1));
  assert.equal(await page.locator('#modal.show').count(),0);
  assert.equal(nav,2);
 }finally{await browser.close();server.closeAllConnections();server.close()}
});
