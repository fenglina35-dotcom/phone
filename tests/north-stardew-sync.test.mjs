import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {ROOT, read, PRIV_DIR} from './_helpers.mjs';

const require=createRequire(import.meta.url);
const removed=['north-stardew.js','north-stardew.css','stardew-sync-data.js','assets/stardew-cozy-cover.jpg'];
test('public home removal clears obsolete desktop icons without deleting saved conversations',{timeout:45000},async()=>{
 const {chromium}=require('playwright'),server=createServer((req,res)=>{
  try{
   const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1),file=path.resolve(ROOT,name);
   if(!file.startsWith(ROOT+path.sep))throw Error('invalid fixture path');
   res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg'})[path.extname(name)]||'application/octet-stream');
   res.end(process.env.FIX_TEST_OLD&&/\.(html|js|css)$/.test(name)?read(name):readFileSync(file));
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--mute-audio']});
  const page=await browser.newPage({viewport:{width:430,height:900},hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[],sync=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
   const url=new URL(route.request().url());if(url.pathname.includes('/rpc/phone_stardew_'))sync.push(url.pathname);
   return url.origin===origin?route.continue():route.fulfill({status:204});
  });
  await page.goto(origin+'/小手机.html?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady);
  const result=await page.evaluate(()=>{
   const c=S.contacts[0],d=cohabData(c.id);S.couple={cid:c.id};S.me.locked=false;S.jail=null;document.getElementById('gate')?.remove();
   c.memory=['KEEP_MEMORY'];d.msgs=[{id:'stardew:previous',source:'stardew-diary',who:'旁白',text:'KEEP_OLD_GAME_DIARY'}];
   d.summaries=[{text:'KEEP_SUMMARY'}];const before=JSON.stringify({memory:c.memory,home:d});
   S.me.homeLayout=[['wechat','stardewhome','calendar'],['cozyhome'],[]];S.me.appDock=['stardewhome','wechat'];
   homeLayoutInit();go('home');
   return {registered:!!APPDEFS.stardewhome||!!APPDEFS.cozyhome,run:!!APPRUN.stardewhome||!!APPRUN.cozyhome,runtime:typeof NorthStardewApp,
    layout:S.me.homeLayout.flat(),dock:S.me.appDock,preserved:before===JSON.stringify({memory:c.memory,home:d})};
  });
  assert.equal(result.registered,false);assert.equal(result.run,false);assert.equal(result.runtime,'undefined');
  assert(!result.layout.some(id=>['stardewhome','cozyhome'].includes(id)));assert(!result.dock.includes('stardewhome'));assert(result.preserved);
  for(const width of [320,390,430]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>render());
   assert.equal(await page.getByText('温馨小家',{exact:true}).count(),0);
   assert.equal(await page.getByText('3D 小家',{exact:true}).count(),0);
   assert(await page.evaluate(()=>!!APPDEFS.wechat&&!!APPRUN.wechat&&!!APPDEFS.pixelhome),'existing WeChat and pixel home remain');
  }
  for(const oldRoute of ['stardewhome','cozyhome']){
   await page.evaluate(route=>go(route),oldRoute);
   assert.equal(await page.evaluate(()=>cur().p),'home','stale home route safely returns to desktop');
   assert((await page.locator('#app').innerText()).trim().length>0);
  }
  for(const file of removed)assert.equal((await page.request.get(origin+'/'+file)).status(),404,file+' is no longer publicly served');
  assert.deepEqual(sync,[]);assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});

test('public shell, health recovery and offline cache cannot reload the private home',()=>{
 for(const file of ['小手机.html','sw.js','app.js']){
  const text=read(file);assert(!/north-stardew\.(?:js|css)|stardew-sync-data\.js|stardew-cozy-cover|cozy-home-island-private/.test(text),file);
 }
 assert(read(PRIV_DIR+'小手机.html').includes('cozy-home.js'));
 assert(read(PRIV_DIR+'cozy-home.js').includes('APPDEFS.cozyhome'));
});
