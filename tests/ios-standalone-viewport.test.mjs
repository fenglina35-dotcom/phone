import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../小手机.html',import.meta.url),'utf8');
const app=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const nativeRoot=fs.readFileSync(new URL('../native/private-small-phone/XcodeProject/PhoneCompanionTest/SmallPhonePrivateRootView.swift',import.meta.url),'utf8');

function functionSource(name){
  const start=app.indexOf('function '+name+'(');
  assert.ok(start>=0,'missing '+name);
  const next=app.indexOf('\nfunction ',start+10);
  return app.slice(start,next<0?app.length:next).trim();
}

function compatEnvironment(navigator,standaloneMedia=false,privateApp=false){
  const context=vm.createContext({navigator,matchMedia:()=>({matches:standaloneMedia}),window:{__SMALL_PHONE_PRIVATE__:privateApp}});
  vm.runInContext(functionSource('appleHomeCompatNative')+';'+functionSource('appleHomeCompatBrowserEnvironment')+';'+functionSource('appleHomeCompatEnvironment')+';globalThis.result=appleHomeCompatEnvironment();',context);
  return context.result;
}

test('full-screen shell is capped to the current available viewport',()=>{
  assert.doesNotMatch(html,/viewport-fit=cover/);
  assert.match(html,/apple-mobile-web-app-status-bar-style" content="default"/);
  assert.match(html,/html,body,.phone,.screen\{height:100%;min-height:0;max-height:100%;overflow:hidden\}/);
  assert.match(html,/#app\{flex:1;position:relative;overflow:hidden;display:flex;flex-direction:column;min-height:0;\}/);
  assert.match(html,/\.page\{position:absolute;inset:0;display:flex;flex-direction:column;overflow:hidden;\}/);
});

test('Apple standalone status paint never covers the unlocked app viewport',()=>{
  assert.match(html,/html\.north-ios-standalone-status\{background-color:var\(--north-shell-status-color,#000\)\}/);
  assert.doesNotMatch(html,/north-ios-standalone-status::before/,'the status color must not be a fixed layer above every unlocked page');
  assert.doesNotMatch(html,/north-ios-standalone-status[^}]*position:fixed/,'WebKit already reserves the status bar when viewport-fit=cover is absent');
});

test('chat content scrolls inside the shell while the composer keeps its row',()=>{
  assert.match(html,/\.chatbg\{flex:1;overflow-y:auto;/);
  assert.match(html,/\.inputbar\{flex:0 0 auto;/);
  assert.match(html,/\.inputbar textarea\{[^}]*height:36px;[^}]*overflow-x:hidden;overflow-y:hidden;/,'the iOS caret starts inside an explicit clipped textarea box');
});

test('no script may substitute physical screen height for the app viewport',()=>{
  assert.doesNotMatch(html,/--north-shell-height|north-standalone-shell|__northStandaloneShellSync/);
  assert.doesNotMatch(html,/screen\.height/);
  assert.doesNotMatch(html,/min-height:-webkit-fill-available/);
  assert.doesNotMatch(app,/function syncAppViewport|--north-app-height/,'do not restore the keyboard-sensitive global viewport script');
});

test('Apple home-screen environment detection stays isolated from Android and the private App',()=>{
  assert.equal(compatEnvironment({userAgent:'Mozilla/5.0 (iPhone)',platform:'iPhone',maxTouchPoints:5,standalone:true}),true);
  assert.equal(compatEnvironment({userAgent:'Mozilla/5.0 (iPhone)',platform:'iPhone',maxTouchPoints:5,standalone:false}),false,'ordinary iPhone Safari must keep its existing layout');
  assert.equal(compatEnvironment({userAgent:'Mozilla/5.0 (Linux; Android 15)',platform:'Linux armv8l',maxTouchPoints:5,standalone:false},true),false,'Android standalone must never receive the Apple workaround');
  assert.equal(compatEnvironment({userAgent:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',maxTouchPoints:5,standalone:true}),true,'iPad desktop user agent is still supported');
  assert.equal(compatEnvironment({userAgent:'Private WKWebView',platform:'iPhone',maxTouchPoints:5,standalone:false},false,true),false,'the private iOS App must not apply the web compatibility switch');
});

test('restored v950 shell keeps automatic Apple safe-area offsets disabled',()=>{
  assert.doesNotMatch(functionSource('renderSettings'),/苹果兼容适配|appleHomeCompatToggle|appleHomeCompatOn/);
  assert.doesNotMatch(app,/function appleHomeCompat(?:On|Toggle)\(/);
  assert.doesNotMatch(functionSource('applyAppleHomeCompat'),/north-ios-pwa-shell/);
  assert.match(functionSource('applyAppleHomeCompat'),/classList\.remove\('north-ios-home-safe'\)/);
  assert.match(functionSource('applyAppleHomeCompat'),/classList\.remove\('north-apple-remote-safe'\)/);
  assert.match(functionSource('applyAppleHomeCompat'),/north-ios-standalone-status/);
  assert.match(functionSource('applyAppleHomeCompat'),/return on/);
  assert.doesNotMatch(html,/html\.north-ios-pwa-shell \.phone/);
  assert.match(html,/html\.north-ios-home-safe\{--north-ios-home-safe-top:max\(env\(safe-area-inset-top,0px\),47px\);--north-ios-home-safe-bottom:0px\}/);
  assert.doesNotMatch(html,/html\.north-ios-home-safe[^}]*height:100dvh/,'the opt-in must not replace the stable 100% shell with a second viewport model');
  assert.match(html,/\.north-ios-home-safe \.home-premium-head\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.inputbar\{[^}]*var\(--north-ios-home-safe-bottom\)/);
  assert.match(html,/\.north-ios-home-safe \.tabbar\{[^}]*min-height:calc\(54px \+ var\(--north-ios-home-safe-bottom\)\);[^}]*padding-bottom:var\(--north-ios-home-safe-bottom\)/);
  assert.match(html,/\.north-ios-home-safe \.wx-premium>\.tabbar\{[^}]*height:calc\(58px \+ var\(--north-ios-home-safe-bottom\)\)/);
  assert.match(html,/\.north-ios-home-safe \.xnav\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.music-topbar\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.smshead\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.dytab\{[^}]*var\(--north-ios-home-safe-bottom\)/);
  assert.match(html,/\.north-ios-home-safe \.msgbanner\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.spybanner\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/html\.north-apple-remote-safe \.remote-control-top\{transform:translateY\(var\(--north-apple-remote-offset\)\)\}/,'the remote-control top banner moves only under the explicit Apple class');
  assert.match(html,/html\.north-native-app\.north-apple-remote-safe\{--north-apple-remote-offset:14px\}/,'the private app uses a small opt-in offset without receiving the browser-wide safe-area layout');
  assert.match(html,/\.north-ios-home-safe \.callscreen\.mini\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.nav\.cohab-wx-nav\{[^}]*height:calc\(56px \+ var\(--north-ios-home-safe-top\)\)!important/,'the co-living WeChat header must not compress its safe area');
  assert.match(html,/\.north-ios-home-safe \.callscreen\.mini \.cav\{margin:0!important\}/,'the mini-call avatar must override the full-screen call inset');
  assert.match(html,/\.north-ios-home-safe \.cin-nav,html\.north-ios-home-safe \.cin-watch-nav,html\.north-ios-home-safe \.cin-reader-nav,html\.north-ios-home-safe \.dg-nav\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(app,/class="nav shop-nav"/);
  assert.match(app,/class="nav food-nav"/);
  assert.match(html,/\.north-ios-home-safe \.shop-nav,html\.north-ios-home-safe \.food-nav\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/\.north-ios-home-safe \.commerce-top\{[^}]*var\(--north-ios-home-safe-top\)/,'the runtime commerce override must receive the safe-area rule');
  assert.match(html,/\.north-ios-home-safe \.music-app-head\{[^}]*var\(--north-ios-home-safe-top\)/,'the music home header is independent from music-topbar');
  assert.match(html,/\.north-ios-home-safe \.dy-topbar\{[^}]*var\(--north-ios-home-safe-top\)/,'the runtime Douyin override must receive the safe-area rule');
  assert.match(html,/\.north-ios-home-safe \.dynav\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(app,/class="dynav dy-safe-nav"/);
  /* 首页信息流重做之后，顶栏是 .dyfd-top（朋友页是 .dyfr-top），两者都挂 dy-safe-nav2 拿刘海偏移。 */
  assert.match(app,/class="dyfd-top dy-safe-nav2"/);
  assert.match(app,/class="dyfr-top dy-safe-nav2"/);
  assert.match(html,/html\.north-ios-home-safe \.dy-safe-nav2\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.doesNotMatch(html,/\.dyfd-top\{[^}]*[^n-]height:56px/,'顶栏高度不能写死，否则刘海屏的 padding 会把内容挤扁');
  assert.match(html,/\.north-ios-home-safe \.dy-safe-nav\{[^}]*var\(--north-ios-home-safe-top\)/);

  assert.match(app,/class="travel-app"/);
  assert.match(app,/class="travel-head"/);
  assert.match(html,/\.north-ios-home-safe \.travel-head\{[^}]*var\(--north-ios-home-safe-top\)/);
  assert.match(html,/html\.north-native-app \.phone\{position:fixed;inset:0/);
  assert.doesNotMatch(html,/\.north-native-app\.north-ios-home-safe/,'native pages keep the proven browser layout instead of browser-wide offsets');
  assert.match(nativeRoot,/\.ignoresSafeArea\(\.container, edges: \.bottom\)/,'the private native container keeps the web surface behind the home indicator');
  assert.match(nativeRoot,/statusBarTheme\.color[\s\S]*?\.ignoresSafeArea\(\.container, edges: \.top\)/,'the private app paints only the reserved status-bar lane with the selected theme');
  assert.match(nativeRoot,/case \.black:[\s\S]*?return \.black/,'pure black remains the safe fallback theme');
  const webViewMount=nativeRoot.slice(nativeRoot.indexOf('LocalPhoneWebView('),nativeRoot.indexOf('.id(webViewGeneration)')+'.id(webViewGeneration)'.length);
  assert.doesNotMatch(webViewMount,/\.ignoresSafeArea\(\)/,'the web view itself must never extend under the iPhone status bar');
});


// ANDROID_HOME_FULLSCREEN_V1: execute the real inline manifest builder, not a source regex.
for(const [name,navigator,display] of [
 ['Android Chrome',{userAgent:'Mozilla/5.0 (Linux; Android 15) Chrome/130.0 Mobile',platform:'Linux armv8l'},'fullscreen'],
 ['Android Edge',{userAgent:'Mozilla/5.0 (Linux; Android 14) EdgA/130.0 Mobile',platform:'Linux armv8l'},'fullscreen'],
 ['iPhone',{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)',platform:'iPhone'},'standalone'],
 ['iPad desktop UA',{userAgent:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',maxTouchPoints:5},'standalone'],
 ['desktop',{userAgent:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',maxTouchPoints:0},'standalone']
])test(name+' keeps its intended installed display mode and existing identity',async()=>{
 const {read}=await import('./_helpers.mjs'),page=read('小手机.html'),script=page.match(/<script>\s*\/\* PWA：[\s\S]*?<\/script>/)[0].replace(/^<script>|<\/script>$/g,'');
 let manifest;const nodes={pwaAppleIcon:{},pwaManifest:{}};
 vm.runInNewContext(script,{navigator,location:{href:'https://example.test/phone/小手机.html?source=launcher'},document:{getElementById:id=>nodes[id]},Blob:class{constructor(parts){manifest=JSON.parse(parts.join(''));}},URL:{createObjectURL:()=> 'blob:fixture'}});
 assert(manifest);assert.equal(manifest.display,display);assert.equal(manifest.name,'North');assert.equal(manifest.start_url,'https://example.test/phone/小手机.html');assert.equal(manifest.scope,'https://example.test/phone/');assert.equal(manifest.background_color,'#111111');assert.equal(manifest.theme_color,'#ff8fab');assert.equal(manifest.orientation,'portrait');assert.equal(manifest.icons.length,2);
});
test('Android fullscreen is recognized by web health only when it is not an element fullscreen session',async()=>{
 const {read}=await import('./_helpers.mjs'),src=read('app.js'),method=src.match(/  async pwa\(\)\{[^\n]+/)[0];
 for(const [ua,standalone,fullscreen,element,expected] of [
 ['Android Chrome',false,true,null,'ok'],['Android Chrome',false,false,null,'warn'],['Android Chrome',false,true,{},'warn'],['iPhone Safari',true,false,null,'ok'],['iPhone Safari',false,true,null,'warn'],['Macintosh Safari',false,true,null,'warn']
 ]){
  const result=await vm.runInNewContext('({'+method+'}).pwa()',{navigator:{userAgent:ua,standalone:false},window:{matchMedia:q=>({matches:q==='(display-mode: standalone)'?standalone:fullscreen})},document:{fullscreenElement:element}});
  assert.equal(result.state,expected,JSON.stringify({ua,standalone,fullscreen,element}));
 }
});


// WEB_IOS_STATUS_EDGE_V1: verify page isolation, no painted cover and unchanged geometry.
// Chromium checks DOM/paint only; these are not evidence that iOS 27's system blur disappeared.
test('iPhone installed web shell supplies a nonpainting top edge without changing the page',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const {ROOT,read}=await import('./_helpers.mjs'),path=(await import('node:path')).default;
 const browser=await chromium.launch({headless:true});
 const modes=[
  {name:'iPhone home',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X)',platform:'iPhone',home:true,edge:true},
  {name:'iPhone desktop UA home',ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/27.2 Safari/605.1.15',platform:'MacIntel',touch:5,home:true,screen:{width:393,height:852},viewport:{width:393,height:793},edge:true},
  {name:'desktop UA ordinary Safari',ua:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',touch:5,home:false,screen:{width:393,height:852},edge:false},
  {name:'desktop without touch',ua:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',touch:0,home:true,edge:false},
  {name:'touch desktop large screen',ua:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',touch:5,home:true,screen:{width:1440,height:900},edge:false},
  {name:'iPhone Safari',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X)',platform:'iPhone',home:false,edge:false},
  {name:'Android home',ua:'Mozilla/5.0 (Linux; Android 15)',platform:'Linux armv8l',home:true,edge:false},
  {name:'iPad home narrow viewport',ua:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',touch:5,home:true,screen:{width:820,height:1180},edge:false},
  {name:'explicit iPad UA small screen',ua:'Mozilla/5.0 (iPad)',platform:'MacIntel',touch:5,home:true,edge:false},
  {name:'missing physical screen',ua:'Mozilla/5.0 (Macintosh)',platform:'MacIntel',touch:5,home:true,screen:{width:0,height:0},edge:false},
  {name:'private native flag',ua:'Mozilla/5.0 (iPhone)',platform:'iPhone',home:true,native:true,edge:false},
  {name:'no clipping support',ua:'Mozilla/5.0 (iPhone)',platform:'iPhone',home:true,noClip:true,edge:false}
 ];
 try{for(const mode of modes){
  const page=await browser.newPage({viewport:mode.viewport||{width:390,height:844},screen:mode.screen||{width:390,height:844},hasTouch:true,isMobile:true,userAgent:mode.ua}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(mode=>{
   Object.defineProperty(navigator,'standalone',{configurable:true,get:()=>mode.home});
   Object.defineProperty(navigator,'platform',{configurable:true,get:()=>mode.platform});
   Object.defineProperty(navigator,'maxTouchPoints',{configurable:true,get:()=>mode.touch??5});
   if(mode.screen)for(const key of ['width','height'])Object.defineProperty(screen,key,{configurable:true,get:()=>mode.screen[key]});
   if(mode.noClip){const prior=CSS.supports.bind(CSS);CSS.supports=(...args)=>args.some(a=>String(a).includes('background-clip'))?false:prior(...args);}
  },mode);
  await page.route('**/*',route=>{
   const u=new URL(route.request().url());if(u.origin!=='http://status-edge.test')return route.abort();
   const relative=decodeURIComponent(u.pathname).replace(/^\/+/,''),file=path.resolve(ROOT,relative);
   if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
   return route.fulfill({contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'application/octet-stream',body:/\.(?:html|js)$/.test(file)?read(relative):fs.readFileSync(file)});
  });
  await page.goto('http://status-edge.test/'+encodeURI('小手机.html')+'?northPreview=black-home');
  await page.waitForFunction(()=>window.__northBootReady);
  if(mode.native)await page.evaluate(()=>{window.__SMALL_PHONE_PRIVATE__=true;applyAppleHomeCompat();});
  const bridge=page.locator('#north-ios-status-edge');
  assert.equal(await bridge.count(),mode.edge?1:0,mode.name);
  if(mode.edge){
   for(const viewport of [{width:390,height:844},{width:430,height:932}]){
    await page.setViewportSize(viewport);
    const before=await page.evaluate(()=>{
     document.getElementById('north-ios-status-edge').remove();
     const rects=()=>['.phone','.screen','#app'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x,r.y,r.width,r.height];});
     window.edgeBefore=rects();const probe=document.createElement('div');probe.id='edge-paint-probe';probe.style.cssText='position:fixed;top:0;left:0;width:100%;height:32px;z-index:2000000000;background:repeating-linear-gradient(90deg,#e13 0 8px,#15c 8px 16px);';probe.addEventListener('click',()=>window.edgeProbeClicks=(window.edgeProbeClicks||0)+1);document.body.appendChild(probe);return window.edgeBefore;
    });
    const without=await page.screenshot({clip:{x:0,y:0,width:viewport.width,height:32}});
    await page.evaluate(()=>{appleHomeStatusEdgeSync(true);appleHomeStatusEdgeSync(true);});
    const withEdge=await page.screenshot({clip:{x:0,y:0,width:viewport.width,height:32}});
    assert(without.equals(withEdge),'the edge must paint zero pixels over the page');
    const state=await bridge.evaluate(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{position:s.position,pointer:s.pointerEvents,clip:s.backgroundClip,height:r.height,width:r.width,aria:e.getAttribute('aria-hidden')};});
    assert.equal(state.position,'fixed');assert.equal(state.pointer,'none');assert.equal(state.clip,'text');assert.equal(state.height,11);assert.equal(state.width,viewport.width);assert.equal(state.aria,'true');assert.equal(await bridge.count(),1);
    await page.mouse.click(viewport.width/2,4);assert(await page.evaluate(()=>edgeProbeClicks>0),'top hit targets remain clickable');
    const after=await page.evaluate(()=>['.phone','.screen','#app'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.x,r.y,r.width,r.height];}));assert.deepEqual(after,before);
    await page.evaluate(()=>document.getElementById('edge-paint-probe').remove());
   }
   await bridge.evaluate(e=>window.edgeLifecycleNode=e);
   for(let visit=0;visit<3;visit++){
    await page.evaluate(()=>go('settings'));assert.equal(await page.evaluate(()=>cur().p),'settings');
    assert.equal(await bridge.count(),1,'settings retains the top edge');
    await page.evaluate(()=>back());assert.equal(await page.evaluate(()=>cur().p),'home');
    assert.equal(await bridge.count(),1,'returning home retains the top edge');
    assert.equal(await bridge.evaluate(e=>e===window.edgeLifecycleNode),true,'render keeps the same live edge');
   }
   await page.evaluate(()=>document.documentElement.style.setProperty('--north-shell-status-color','#143d63'));
   assert.equal(await bridge.evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(20, 61, 99)','existing status colour remains authoritative');
   await page.evaluate(()=>appleHomeStatusEdgeSync(false));assert.equal(await bridge.count(),0);await page.evaluate(()=>applyAppleHomeCompat());assert.equal(await bridge.count(),1);
  }
  assert.deepEqual(errors,[],mode.name);await page.close();
 }}finally{await browser.close();}
 assert(!read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js').includes('WEB_IOS_STATUS_EDGE_V1'),'private bundle must not receive the web-only workaround');
});
