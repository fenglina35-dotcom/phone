import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../小手机.html', import.meta.url), 'utf8');

function functionSource(name) {
  const asyncStart = app.indexOf(`async function ${name}`);
  const start = asyncStart >= 0 ? asyncStart : app.indexOf(`function ${name}`);
  assert.ok(start >= 0, `missing ${name}`);
  const brace = app.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < app.length; i++) {
    const ch = app[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return app.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}

test('startup hydrates only the image set appropriate to web or the private app', () => {
  assert.match(app, /function imageRefKeys\(root\)/);
  assert.match(app, /function imgMany\(keys\)/);
  assert.match(app, /function imgManyChunk\(keys\)/);
  assert.match(functionSource('imgMany'), /i\+=48/);
  assert.match(functionSource('imgMany'), /j\+=12/);
  const boot = functionSource('bootImages');
  assert.match(boot, /keys=lazy\?privateBootImageKeys\(\):imageRefKeys\(S\)/);
  assert.match(boot, /_imgCache=await imgMany\(keys\)/);
  assert.match(boot, /if\(!lazy\)_rehydrate\(S\)/);
  assert.doesNotMatch(boot, /await imgAll\(\)/);
});

test('stored avatar references render safely and refresh incoming call UI', () => {
  assert.match(functionSource('isImg'), /blob:/);
  assert.match(functionSource('av'), /isStoredImgRef\(v\)/);
  assert.match(functionSource('av'), /_imgCache\[key\]/);
  assert.match(functionSource('av'), /data-idb-avatar/);
  assert.match(functionSource('refreshHydratedUI'), /showCallBanner\(c\)/);
  assert.match(app, /else refreshHydratedUI\(\)/);
});

test('keyboard events can never resize or clip the global phone shell', () => {
  assert.doesNotMatch(html, /--north-app-height/);
  assert.match(html, /\.phone\{width:100%;height:100%;max-height:none/);
  assert.match(html, /html,body\{width:100%;height:100%;min-height:0;overflow:hidden\}/);
  assert.doesNotMatch(html, /@media \(pointer:coarse\)\{\.cin-watch,\.cin-stage\{height:100dvh/);
  assert.match(html, /\.livemap\{flex:1;min-height:0;height:auto\}/);
  assert.doesNotMatch(app, /function syncAppViewport/);
  assert.doesNotMatch(app, /function appVisibleViewportHeight/);
  assert.doesNotMatch(app, /document\.documentElement\.style\.setProperty\(['"]--north-app-height/);
  const ordinaryApp=app.replace(/function northViewportDiagnosticStart\([^\n]*\n/,'');
  assert.doesNotMatch(ordinaryApp, /visualViewport\.addEventListener\(['"](?:resize|scroll)['"]/, 'only the explicit read-only diagnostic panel may observe visualViewport');
});

test('mobile pages keep independent scrolling and home supports both swipe axes', () => {
  assert.match(app, /window\.addEventListener\('pageshow',e=>\{/);
  assert.match(html, /scroll-snap-stop:always/);
  assert.match(html, /\.scroll\{flex:1;min-height:0;[^}]*touch-action:pan-y/);
  assert.match(html, /\.home\{[^}]*overflow:hidden/);
  assert.match(html, /\.home-scroll\{[^}]*overflow-y:auto;[^}]*touch-action:pan-y/);
  assert.match(html, /\.appswipe\{[^}]*flex-shrink:0;[^}]*touch-action:pan-x pan-y/);
  assert.match(functionSource('homeSnapPage'), /p\*w/);
  assert.match(functionSource('homeRestorePage'), /_homePage\*\(el\.clientWidth\|\|1\)/);
});

test('cinema offers a user-triggered Android system fullscreen fallback', () => {
  assert.match(app, /data-cin-action="fullscreen"/);
  assert.match(functionSource('cinemaControlTap'), /a==='fullscreen'\)cinemaToggleFullscreen\(\)/);
  assert.match(functionSource('cinemaToggleFullscreen'), /requestFullscreen/);
  assert.match(functionSource('cinemaToggleFullscreen'), /orientation\.lock\('landscape'\)/);
  assert.match(app, /document\.addEventListener\('fullscreenchange',cinemaFullscreenChanged\)/);
});

test('new couple defaults are enabled without replacing an active bound role', () => {
  const defaults = functionSource('coupleDefaultState');
  assert.match(defaults, /walletAuth:true/);
  assert.match(defaults, /jailAuth:true/);
  assert.match(defaults, /wxLoginAuth:true/);
  assert.match(defaults, /remoteControlAuth:true/);
  assert.match(defaults, /remoteControlAutoApprove:true/);
  assert.match(defaults, /escalate:true/);
  assert.match(functionSource('coupleHasActiveRole'), /!c\.deleted/);
});

test('雪地猫爪等壁纸解码再交出首屏，异常时保留修复入口', async () => {
 const {createRequire}=await import('node:module');
 const {chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true});
 try {
  for(const file of ['小手机.html', ]){
   const page=await browser.newPage({viewport:{width:320,height:690},serviceWorkers:'block'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const origin='https://localhost';
   await page.route('**/*',route=>{
    const u=new URL(route.request().url());
    const path=decodeURIComponent(u.pathname).slice(1);
    if(u.origin!==origin||path.includes('..'))return route.abort();
    const target=new URL('../'+path,import.meta.url);
    try{return route.fulfill({body:readFileSync(target),contentType:path.endsWith('.js')?'text/javascript':path.endsWith('.html')?'text/html; charset=utf-8':'text/css'})}catch{return route.abort()}
   });
   await page.addInitScript(()=>{
    const wall='data:image/svg+xml;base64,'+btoa('<svg xmlns="http://www.w3.org/2000/svg" width="17" height="19"><rect width="17" height="19" fill="red"/></svg>');
    window.testWall=wall;
    new MutationObserver((_,observer)=>{
     const c=document.getElementById('northSnowBoot');
     if(!c)return;
     observer.disconnect();
     window.bootAt=performance.now();
     new MutationObserver(()=>{
      if(c.getAttribute('aria-valuenow')==='100'&&!window.lastPaw)window.lastPaw=performance.now();
      if(c.style.opacity==='0'&&!window.fadeAt)window.fadeAt=performance.now();
     }).observe(c,{attributes:true});
    }).observe(document,{subtree:true,childList:true});
    if(!location.search)localStorage.setItem('yibei_phone_v2',JSON.stringify({settings:{},me:{homeBg:'idb:snow-wall',lockBg:'idb:snow-wall'}}));
    const decode=Image.prototype.decode;
    Image.prototype.decode=function(){
     if(this.src!==wall)return decode.call(this);
     return new Promise(resolve=>{window.releaseWall=()=>resolve(decode.call(this))});
    };
   });
   const url=origin+'/'+file+'?northPreview=black-home';
   await page.goto(url);
   await page.waitForFunction(()=>window.__northBootReady);
   await page.waitForFunction(()=>!document.getElementById('northSnowBoot'));
   await page.evaluate(()=>imgPutIDB('snow-wall',window.testWall));
   await page.goto(origin+'/'+file);
   await page.waitForFunction(()=>window.__northBootReady);
   assert.equal(await page.locator('#northSnowBoot').count(),1,file);
   await page.waitForFunction(()=>window.releaseWall,null,{timeout:4500});
   assert.ok(await page.locator('#northSnowBoot').evaluate(el=>Number(el.getAttribute('aria-valuenow'))<100&&el.clientWidth>0));
   await page.evaluate(()=>{
    const canvas=document.getElementById('northSnowBoot');
    new MutationObserver(()=>{if(canvas.getAttribute('aria-valuenow')==='100')window.sawSnowDone=true}).observe(canvas,{attributes:true});
    window.releaseWall();
   });
   await page.waitForFunction(()=>!document.getElementById('northSnowBoot'),null,{timeout:12000});
   assert.ok(await page.evaluate(()=>document.querySelector('#lockScreen .lockbg')?.style.backgroundImage.includes('data:image')));
   assert.equal(await page.evaluate(()=>window.sawSnowDone),true);
   const timing=await page.evaluate(()=>[lastPaw-bootAt,fadeAt-bootAt,fadeAt-lastPaw]);
   assert.ok(timing[0]>=6950&&timing[1]>=7950&&timing[2]>=650,file+' '+timing);
   assert.deepEqual(errors,[]);
   // 仅模拟主脚本缺失，后续依赖它的脚本也不执行。
   let broken=false;
   await page.route('**/*.js*',r=>{
    if(new URL(r.request().url()).pathname.endsWith('/app.js')){broken=true;return r.abort()}
    return broken?r.fulfill({contentType:'text/javascript',body:''}):r.fallback();
   });
   await page.reload();
   assert.equal(await page.locator('#northSnowBoot').count(),0);
   assert.ok(await page.locator('.bootbtn').count());
   assert.equal(await page.getByText('继续下载完整版本',{exact:true}).getAttribute('href'),'./index.html?update=1');
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close()}
});
