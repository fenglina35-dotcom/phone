import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {read,fnSource,BUNDLES} from './_helpers.mjs';

// CHAT_FILE_FRESH_V1（2026-11-03）：她发给角色的文件，角色以前每轮只看到前 4000 字。
// 现在刚发、角色还没回过的那个文件给他看前 2 万字；之后的聊天里旧文件仍只带 4000 字；存进消息的上限 5 万字。
for(const [label,file] of BUNDLES)test(label+': the file she just sent is read much further than older files',()=>{
 const src=read(file),ctx=vm.createContext({S:{messages:{}}});
 const consts=src.slice(src.indexOf('const CHAT_FILE_MAX='),src.indexOf('function chatFileExt('));
 vm.runInContext(consts.replace(/const /g,'var ')+(src.includes('function chatFileFresh(')?fnSource(src,'chatFileFresh'):'')+fnSource(src,'chatFileContextBody'),ctx);
 assert.equal(ctx.CHAT_FILE_MAX,50000,'stored limit');
 const text='甲'.repeat(30000),m={role:'user',type:'file',name:'a.txt',text};ctx.S.messages['role|main']=[{role:'assistant',type:'text',content:'嗯'},m];
 const fresh=ctx.chatFileContextBody(m);assert(fresh.includes('甲'.repeat(20000))&&!fresh.includes('甲'.repeat(20001)),'fresh file shows 20000 chars');
 ctx.S.messages['role|main'].push({role:'assistant',type:'text',content:'看完了'});
 const old=ctx.chatFileContextBody(m);assert(old.includes('甲'.repeat(4000))&&!old.includes('甲'.repeat(4001)),'answered file back to 4000 chars');
 assert(old.includes('太长了，后面没给你'));
 const short={role:'user',type:'file',name:'b.txt',text:'短文件'};assert(ctx.chatFileContextBody(short).includes('短文件'));
});


for(const [label,file] of BUNDLES){
 test(label+': code files keep full body out of ordinary context',()=>{
  const src=read(file),ctx=vm.createContext({CHAT_FILE_CTX:4000});
  for(const name of ['codeTaskHistory','chatFileContextBody','roleFileHistoryText'])if(src.includes('function '+name+'('))vm.runInContext(fnSource(src,name),ctx);
  const m={id:'code-one',name:'game.html',role:'assistant',type:'file',text:'SECRET_CODE'.repeat(9000),codeTask:{status:'complete',summary:'打地鼠游戏'}};
  for(const t of [ctx.chatFileContextBody(m),ctx.roleFileHistoryText(m)]){assert(!t.includes('SECRET_CODE'));assert(t.includes('code-one'));assert(t.includes('打地鼠'));}
 });
 test(label+': code workflow generates complete long files, preserves old version and stops on foreign account',async()=>{
  const src=read(file),list=[],owner={settings:{}},contact={id:'role'},requests=[];let id=0,account='main',saved=0;
  const ctx=vm.createContext({S:owner,Map,TextEncoder,CHAT_FILE_TEXT_EXT:['html','js'],actId:()=>account,getC:()=>contact,msgs:()=>list,save(){},refreshChatMessages(){},toast(){},uid:()=>String(++id),fmtSize:n=>String(n),persistWechatMessagesNow:async()=>{saved++;return true;},codeModelConfig:()=>({base:'https://code.invalid',key:'fixture',model:'coder',maxTokens:16384})});
  vm.runInContext('const _codeJobs=new Map();',ctx);
  for(const n of ['chatFileExt','chatFileFind','chatFileSize','codeFileName','codeFileHash','codeFileEditable','codeTaskPart','codeFileComplete','codeTaskValid','codeTaskPersist','codeTaskStart','codeTaskRun'])vm.runInContext(fnSource(src,n),ctx);
  const whole='<!DOCTYPE html><html><head></head><body>'+('a'.repeat(62000))+'</body></html>';
  ctx.codeModelRequest=async messages=>{const q=JSON.parse(messages[1].content);requests.push(q);const chunk=whole.slice(q.offset,q.offset+11000);return JSON.stringify({part:q.part,offset:q.offset,chunk,done:q.offset+chunk.length===whole.length,summary:'游戏'});};
  const m=await ctx.codeTaskStart('role',{name:'game.html',request:'做游戏',baseId:'新建'},'user1');
  for(let n=0;n<100&&m.codeTask.status==='running';n++)await new Promise(r=>setImmediate(r));
  assert.equal(m.text,whole);assert.equal(m.codeTask.status,'complete');assert.equal(m.codeTask.draft,'');assert(saved>=7);assert.equal(requests[1].existingCode,whole.slice(0,11000));assert.equal(list.length,1);
  await ctx.codeTaskStart('role',{name:'game.html',request:'做游戏',baseId:'新建'},'user1');assert.equal(list.length,1,'same reply cannot duplicate paid work');
  requests.length=0;const next=await ctx.codeTaskStart('role',{name:'game.html',request:'修改颜色',baseId:m.id},'user2');
  for(let n=0;n<100&&next.codeTask.status==='running';n++)await new Promise(r=>setImmediate(r));
  assert.equal(requests[0].original,whole);assert.equal(m.text,whole);assert.equal(list.length,2);
  let unblock;ctx.codeModelRequest=()=>new Promise(r=>{unblock=r;});const interrupted=await ctx.codeTaskStart('role',{name:'next.html',request:'另一个游戏',baseId:'新建'},'user3');
  await new Promise(r=>setImmediate(r));account='other';unblock(JSON.stringify({part:1,offset:0,chunk:'<html></html>',done:true}));await new Promise(r=>setImmediate(r));assert.equal(interrupted.text,'');assert.equal(interrupted.codeTask.status,'error');
 });
 test(label+': interrupted chunk can resume and invalid chunks never become finished files',async()=>{
  const src=read(file),list=[],ctx=vm.createContext({S:{},Map,TextEncoder,CHAT_FILE_TEXT_EXT:['html'],actId:()=> 'main',getC:()=>({}),msgs:()=>list,save(){},refreshChatMessages(){},toast(){},fmtSize:n=>String(n),persistWechatMessagesNow:async()=>true,codeModelConfig:()=>({key:'fixture',maxTokens:16384})});
  vm.runInContext('const _codeJobs=new Map();',ctx);for(const n of ['chatFileExt','chatFileFind','chatFileSize','codeFileHash','codeFileEditable','codeTaskPart','codeFileComplete','codeTaskValid','codeTaskPersist','codeTaskRun'])vm.runInContext(fnSource(src,n),ctx);
  const m={id:'j',name:'x.html',type:'file',text:'',codeTask:{status:'pending',parts:0,draft:'',request:'做网页'}};list.push(m);
  let count=0;ctx.codeModelRequest=async()=>{if(count++===0)return JSON.stringify({part:1,offset:0,chunk:'<html><body>',done:false});throw Error('网络中断');};
  await ctx.codeTaskRun('role','j');assert.equal(m.text,'');assert.equal(m.codeTask.draft,'<html><body>');assert.equal(m.codeTask.parts,1);
  ctx.codeModelRequest=async messages=>{const q=JSON.parse(messages[1].content);assert.equal(q.offset,12);return JSON.stringify({part:2,offset:q.offset,chunk:'完成</body></html>',done:true});};
  await ctx.codeTaskRun('role','j');assert.equal(m.text,'<html><body>完成</body></html>');
  assert.throws(()=>ctx.codeTaskPart('{"part":1}',1,0),/不完整/);assert.throws(()=>ctx.codeTaskPart(JSON.stringify({part:2,offset:0,chunk:'x',done:true}),1,0),/序号/);
  assert.throws(()=>ctx.codeFileComplete('x.html','<html><body>半截'),/缺少/);
 });
}

for(const [label,file] of BUNDLES)test(label+': disabling code assistant during a request pauses without saving late code or calling again',async()=>{
 const src=read(file),list=[],config={base:'https://code.invalid',key:'fixture',model:'coder',maxTokens:16384,enabled:true};let unblock,calls=0;
 const ctx=vm.createContext({S:{},Map,TextEncoder,CHAT_FILE_TEXT_EXT:['html'],actId:()=> 'main',getC:()=>({id:'role'}),msgs:()=>list,save(){},refreshChatMessages(){},toast(){},uid:()=> 'one',fmtSize:n=>String(n),persistWechatMessagesNow:async()=>true,codeModelConfig:()=>({...config}),codeModelRequest:()=>{calls++;return new Promise(resolve=>{unblock=resolve;});}});
 vm.runInContext('const _codeJobs=new Map();',ctx);for(const n of ['chatFileExt','chatFileFind','chatFileSize','codeFileName','codeFileHash','codeFileEditable','codeTaskPart','codeFileComplete','codeTaskValid','codeTaskPersist','codeTaskStart','codeTaskRun'])vm.runInContext(fnSource(src,n),ctx);
 const m=await ctx.codeTaskStart('role',{name:'new.html',request:'做游戏',baseId:'新建'},'source');await new Promise(r=>setImmediate(r));config.enabled=false;unblock(JSON.stringify({part:1,offset:0,chunk:'<html></html>',done:true}));await new Promise(r=>setImmediate(r));
 assert.equal(m.text,'');assert.equal(m.codeTask.draft,'');assert.equal(m.codeTask.status,'error');assert.match(m.codeTask.error,/设置已改变/);assert.equal(calls,1);await ctx.codeTaskRun('role',m.id);assert.equal(calls,1);
});


// CHAT_CODE_DRAWING_V1 / CHAT_HAND_DRAWING_V1: exercise the real reply and image paths.
test('both real chat pages deliver role code art and a user-authored painting',async()=>{
 const fs=(await import('node:fs')).default,path=(await import('node:path')).default,{createRequire}=await import('node:module');
 const {ROOT,PRIV_DIR}=await import('./_helpers.mjs'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true});
 try{for(const [label] of BUNDLES){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!=='http://drawing.test')return r.abort();const rel=decodeURIComponent(u.pathname).replace(/^\/+/,''),file=path.resolve(ROOT,rel);if(!file.startsWith(ROOT+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.fulfill({status:404,body:''});return r.fulfill({body:/\.(?:html|js)$/.test(file)?read(rel):fs.readFileSync(file),contentType:file.endsWith('.html')?'text/html':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'application/octet-stream'});});
  await page.goto('http://drawing.test/'+(label==='private'?PRIV_DIR+'index.html':encodeURI('小手机.html'))+'?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady);
  const normalized=await page.evaluate(async()=>{
   const raw='<?xml version="1.0" encoding="UTF-8"?><!-- local drawing --><svg viewBox="0 0 10 10"><desc>完整画</desc><rect width="10" height="10" fill="red"/></svg><!-- end -->';
   const clean=drawingSanitizeSVG(raw,10,10);return{svg:clean.svg,png:await drawingSVGToPNG(clean.svg,10,10)};
  });
  assert(normalized.svg.includes('xmlns="http://www.w3.org/2000/svg"'));assert(normalized.png.startsWith('data:image/png;base64,'));
  const rejected=await page.evaluate(()=>{
   const invalid=['<svg><path/></sv','<!DOCTYPE svg [<!ENTITY a "x">]><svg/>','<?xml-stylesheet href="https://bad.invalid/x"?><svg/>'];
   return invalid.map(raw=>{try{drawingSanitizeSVG(raw,10,10);return false;}catch(_){return true;}});
  });assert.deepEqual(rejected,[true,true,true]);
  const stripped=await page.evaluate(()=>drawingSanitizeSVG('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><foreignObject/><image href="https://bad.invalid/a"/><rect width="10" height="10" onclick="alert(1)" fill="url(https://bad.invalid/a)"/></svg>',10,10).svg);
  assert(!/script|foreignObject|onclick|bad.invalid/.test(stripped));
  await page.evaluate(()=>{
   S.me.locked=false;S.me.active='main';S.me._stepRptDate=new Date().toDateString();const c=S.contacts[0];window.drawTestId=c.id;c.proactive={enabled:false};S.couple={cid:c.id};S.settings.replyDelay=0;
   S.settings.chat={base:'https://drawing-chat.invalid/v1',key:'fixture',model:'chat-fixture',maxTokens:256,temp:.7};S.settings.chatRoutes=[{...S.settings.chat}];c.chatRouteIndex=0;
   S.settings.codeModel={base:'https://drawing-code.invalid/v1',key:'fixture',model:'code-fixture',maxTokens:8192,protocol:'openai',streaming:false,enabled:false};
   aiCoreOn=()=>false;window.drawRequests=[];window.drawHoldCode=true;window.drawReply='画好了，你看看喜不喜欢。\n[画画|星光|960×640|蓝色夜空里一弯月亮，右下角写晚安]';
   window.drawSvg='<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><desc>深蓝夜空里一弯黄色月亮，右下角有晚安文字。</desc><rect width="960" height="640" fill="#101b42"/><path d="M580 80a170 170 0 1 0 150 240a150 150 0 0 1-150-240" fill="#f6d58b"/><text x="720" y="580" fill="white">晚安</text></svg>';
   fetchT=async(url,opt)=>{const body=JSON.parse(opt.body||'{}');drawRequests.push({url,body});const vision=(body.messages||[]).some(m=>Array.isArray(m.content)&&m.content.some(v=>v.type==='image_url'));
    const art=(body.messages||[]).some(m=>typeof m.content==='string'&&m.content.startsWith('你正在完成自己决定的静态绘画'));if(art&&drawHoldCode)await new Promise(r=>window.drawCodeRelease=r);
    const text=art?drawSvg:vision?'这是一幅手绘画：白色画纸上有红色曲线和蓝色笔迹。':drawReply;
    return {ok:true,status:200,headers:new Headers({'content-type':'application/json'}),json:async()=>({choices:[{message:{content:text},finish_reason:'stop'}]}),text:async()=>JSON.stringify({choices:[{message:{content:text},finish_reason:'stop'}]})};};
   go('chat',{id:c.id});pushMsg(c.id,{role:'user',type:'text',content:'给我画一幅你想画的画',id:uid()});
  });
  await page.evaluate(()=>{window.drawReplyPromise=aiReply(drawTestId);});
  await page.waitForFunction(()=>typeof window.drawCodeRelease==='function');
  await page.waitForTimeout(4500); // Keep the code request pending beyond ordinary bubble delivery delays.
  assert.equal((await page.locator('.chatbg').innerText()).includes('画好了'),false,'completion words wait for actual pixels');
  await page.evaluate(()=>{drawHoldCode=false;drawCodeRelease();return drawReplyPromise;});
  assert(await page.evaluate(()=>msgs(drawTestId).some(m=>m.role==='assistant'&&m.type==='image'&&m.drawing?.kind==='code')),label+': a role drawing action must become an image rather than visible tag text');
  await page.waitForFunction(()=>msgs(drawTestId).some(m=>m.drawing?.kind==='code'&&m.src&&!m.pending));
  const geometry=await page.locator('.imgmsg img').first().evaluate(img=>({w:img.getBoundingClientRect().width,h:img.getBoundingClientRect().height,pw:img.parentElement.clientWidth,ph:img.parentElement.clientHeight,nw:img.naturalWidth,nh:img.naturalHeight}));
  assert(geometry.pw>=geometry.w-.5&&geometry.ph>=geometry.h-.5,'the chat image container must never crop the drawing: '+JSON.stringify(geometry));
  assert(Math.abs(geometry.w/geometry.h-geometry.nw/geometry.nh)<.01,'the entire drawing retains its proportions');
  assert.equal(await page.evaluate(()=>drawRequests.filter(r=>(r.body.messages||[]).some(m=>typeof m.content==='string'&&m.content.startsWith('你正在完成自己决定的静态绘画'))).length),1);
  assert.equal(await page.evaluate(()=>drawRequests.some(r=>r.body.model==='code-fixture')),false,'independent code model must never draw');
  assert(await page.evaluate(()=>msgToText(msgs(drawTestId).find(m=>m.drawing?.kind==='code')).includes('画')));
  await page.evaluate(()=>cDraw(drawTestId));await page.locator('#chat_draw_canvas').waitFor();
  await page.locator('#chat_draw_ink').fill('#e13850');await page.locator('#chat_draw_ink').dispatchEvent('input');
  const box=await page.locator('#chat_draw_canvas').boundingBox();await page.mouse.move(box.x+box.width*.2,box.y+box.height*.3);await page.mouse.down();await page.mouse.move(box.x+box.width*.8,box.y+box.height*.7,{steps:12});await page.mouse.up();
  assert.equal(await page.evaluate(()=>chatDrawingCurrent().strokes.length),1);
  assert.equal(await page.evaluate(()=>chatDrawingCurrent().strokes[0].ink),'#e13850','arbitrary color outside the preset swatches');
  await page.getByRole('button',{name:'撤销',exact:true}).click();assert.equal(await page.evaluate(()=>chatDrawingCurrent().strokes.length),0);
  await page.getByRole('button',{name:'重做',exact:true}).click();assert.equal(await page.evaluate(()=>chatDrawingCurrent().strokes.length),1);
  await page.getByRole('button',{name:'关闭画板',exact:true}).click();await page.evaluate(()=>cDraw(drawTestId));assert.equal(await page.evaluate(()=>chatDrawingCurrent().strokes.length),1,'closing preserves the unsent drawing');
  await page.evaluate(()=>{drawReply='[内心|看到了这幅画]\n这幅是你亲手画给我的，我看见红色的笔迹了。';});
  await page.getByRole('button',{name:'发送画作',exact:true}).click();
  await page.waitForFunction(()=>msgs(drawTestId).some(m=>m.role==='user'&&m.drawing?.kind==='hand'&&m.visionState==='success'));
  assert(await page.evaluate(()=>{const m=msgs(drawTestId).find(m=>m.drawing?.kind==='hand');return /^data:image\/png;base64,|^idb:/.test(m.src)&&msgToText(m).includes('亲手画')&&m.desc.includes('红色');}));
  // The preview preserves manual reply mode: seeing a painting must not bypass that choice.
  await page.evaluate(()=>aiReply(drawTestId));
  await page.waitForFunction(()=>drawRequests.some(r=>r.body.model==='chat-fixture'&&(r.body.messages||[]).some(m=>typeof m.content==='string'&&m.content.includes('亲手画'))));
  assert.equal(await page.evaluate(()=>replyGenerationBusy(drawTestId)),false);
  // A failed draw must not leak its completion claim or leave chat permanently busy.
  await page.evaluate(async()=>{drawSvg='<svg broken';drawReply='这次也画好了。\n[画画|失败画作|1024×1024|自由创作]';pushMsg(drawTestId,{role:'user',type:'text',content:'再画一幅',id:uid()});await aiReply(drawTestId);});
  assert.equal(await page.evaluate(()=>msgs(drawTestId).some(m=>m.type==='text'&&String(m.content).includes('这次也画好了'))),false);
  assert.equal(await page.evaluate(()=>msgs(drawTestId).filter(m=>m.drawing?.kind==='code').at(-1).drawing.status),'error');
  assert.equal(await page.evaluate(()=>msgs(drawTestId).filter(m=>m.drawing?.kind==='code').at(-1).drawing.rawSVG),'<svg broken','failed paid output is retained as inert text for diagnosis');
  assert.equal(await page.evaluate(()=>replyGenerationBusy(drawTestId)),false);
  // Both authors: full picture fits even a small phone, with no scrolling inside the image.
  await page.setViewportSize({width:320,height:568});
  for(const role of ['user','assistant'])for(const [w,h] of [[600,600],[600,1200],[1200,600]]){
   await page.evaluate(({role,w,h})=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const g=canvas.getContext('2d');g.fillStyle='#53afc7';g.fillRect(0,0,w,h);msgs(drawTestId).push({id:uid(),role,type:'image',src:canvas.toDataURL('image/png'),drawing:{kind:role==='user'?'hand':'code',status:'complete',title:'尺寸检查',width:w,height:h}});refreshChatMessages(drawTestId);},{role,w,h});
   const img=page.locator('.chat-drawing-image img').last();await img.evaluate(el=>el.decode());
   const box=await img.evaluate(el=>{const r=el.getBoundingClientRect();return{w:r.width,h:r.height,pw:el.parentElement.clientWidth,ph:el.parentElement.clientHeight};});
   assert(box.h<=388.5&&box.w<=212.5&&box.pw>=box.w-.5&&box.ph>=box.h-.5,JSON.stringify({role,w,h,box}));
   assert(Math.abs(box.w/box.h-w/h)<.01,'no stretch or hidden edge');
  }
  assert.deepEqual(errors,[],label);await page.close();
 }}finally{await browser.close();}
});


// DRAWING_COMPACT_DELIVERY_V1: real behavior, without a paid model call.
for(const [label,file] of BUNDLES){
 test(label+': drawing paper stays within phone proportions and the image precedes every completion claim',()=>{
  const src=read(file),ctx=vm.createContext({});
  for(const n of ['drawingRasterSize','roleDrawingExtract'])vm.runInContext(fnSource(src,n),ctx);
  if(src.includes('function drawingPaperSize('))vm.runInContext(fnSource(src,'drawingPaperSize'),ctx);else ctx.drawingPaperSize=ctx.drawingRasterSize;
  assert.equal(ctx.drawingRasterSize(1024,1024).width,1024);
  assert.equal(ctx.drawingRasterSize(900,1800).height,1800);
  assert.throws(()=>ctx.drawingPaperSize(100,10000),/比例/);
  assert.throws(()=>ctx.drawingPaperSize(10000,100),/比例/);
  const plan=ctx.roleDrawingExtract('画好了。\n[画画|花|1024×1024|自由创作一朵花]\n送给你。');
  assert(plan.text.indexOf('[绘画@0]')<plan.text.indexOf('画好了'),'even a model that puts completion words first cannot release them before the image');
 });
 test(label+': drawing requests disable only their own thinking and share one response deadline',async()=>{
  const src=read(file);let now=1000,last,readMs;
  const cfg={enabled:true,base:'https://api.deepseek.com',key:'fixture',model:'deepseek-v4-pro',protocol:'openai',maxTokens:8192,reasoningEnabled:true,reasoningEffort:'high'};
  const ctx=vm.createContext({URL,setTimeout,clearTimeout,Date:{now:()=>now},chatRequestDiagnostic(){},
   fetchT:async(url,opt,ms)=>{last={body:JSON.parse(opt.body),ms};now+=10000;return{ok:true,status:200};},
   chatReadDiagnosticResponse:async(res,row,stream,ms)=>{readMs=ms;return{choices:[{message:{content:'<svg></svg>'},finish_reason:'stop'}]};}
  });
  for(const n of ['chatCompletionBody','codeModelProtocol','codeModelEndpoint','codeModelPlan','codeModelRequest'])vm.runInContext(fnSource(src,n),ctx);
  await ctx.codeModelRequest([],cfg,'role_drawing');
  assert.equal(last.body.thinking?.type,'disabled');assert.equal(last.body.reasoning_effort,undefined);
  assert.equal(last.ms,60000);assert.equal(readMs,50000,'headers and body share a single 60-second budget');
  assert.equal(cfg.reasoningEnabled,true,'saved code settings are preserved');
  const normalRead=ctx.chatReadDiagnosticResponse;
  for(const finish of ['length','content_filter','']){
   ctx.chatReadDiagnosticResponse=async()=>({choices:[{message:{content:'<svg>partial'},finish_reason:finish}]});
   await assert.rejects(ctx.codeModelRequest([],cfg,'role_drawing'),e=>e.drawingRawSVG==='<svg>partial'&&e.drawingFinishReason===finish);
  }
  ctx.chatReadDiagnosticResponse=normalRead;
  await ctx.codeModelRequest([],cfg);
  assert.equal(last.ms,190000);assert.equal(last.body.thinking?.type,'enabled','ordinary code keeps the configured thinking');
  let expire,late;
  ctx.setTimeout=(fn,ms)=>{expire=fn;assert.equal(ms,50000);return 1;};ctx.clearTimeout=()=>{};
  ctx.chatReadDiagnosticResponse=()=>new Promise(resolve=>{late=resolve;});
  const pending=ctx.codeModelRequest([],cfg,'role_drawing');await new Promise(resolve=>setImmediate(resolve));
  expire();await assert.rejects(pending,/超过一分钟/);
  late({choices:[{message:{content:'late SVG'},finish_reason:'stop'}]});

 });
}


for(const [label,file] of BUNDLES)test(label+': drawing uses its own main route and an independent art output budget',async()=>{
 const source=read(file),role={id:'role',chatRouteIndex:1,model:'aux'},list=[{id:'art',role:'assistant',type:'image',drawing:{kind:'code',status:'pending',width:1024,height:1024,brief:'自由画一幅',title:'画'}}],state={settings:{chatRouteActive:0,chat:{base:'https://global.invalid',key:'global',model:'global'},chatRoutes:[{base:'https://global.invalid',key:'global',model:'global'},{base:'https://role.invalid',key:'role-key',model:'role-main',maxTokens:256,aux:{base:'https://aux.invalid',key:'aux',model:'role-aux'}}]}};
 let requested;
 const ctx=vm.createContext({S:state,Map,CHAT_ROUTE_NAMES:['一','二','三','四','五'],actId:()=> 'main',getC:()=>role,msgs:()=>list,chatDrawingPersist:async()=>true,primeImageForSave:async()=>{},refreshChatMessages(){},notifyIncoming(){},codeModelConfig:()=>({base:'https://code.invalid',key:'code',model:'independent-code',enabled:false}),codeModelRequest:async(rows,config)=>{requested=config;return '<svg></svg>';},drawingSanitizeSVG:()=>({svg:'safe',description:'画'}),drawingSVGToPNG:async()=> 'data:image/png;base64,fixture'});
 for(const n of ['chatMainCopy','chatAuxCopy','chatRouteCopy','chatRoutesInit','roleChatRouteOwnIndex','roleChatRouteIndex','chatRequestRoute','roleDrawingValid'])vm.runInContext(fnSource(source,n),ctx);
 if(source.includes('function roleDrawingModelConfig('))vm.runInContext(fnSource(source,'roleDrawingModelConfig'),ctx);
 vm.runInContext('const _roleDrawingJobs=new Map();',ctx);vm.runInContext(fnSource(source,'roleDrawingGenerate'),ctx);
 ctx.chatRoutesInit();const before=JSON.stringify(state.settings);
 await ctx.roleDrawingGenerate('role','art');
 assert.equal(requested.model,'role-main');assert.equal(requested.key,'role-key');assert(requested.maxTokens>=16384);
 assert.equal(list[0].drawing.status,'complete');assert.equal(JSON.stringify(state.settings),before,'ordinary chat, aux and code settings remain unchanged');
 // An already returned valid document is rendered locally, with no second billed request.
 list[0].drawing={kind:'code',status:'error',rawSVG:'<svg/>',rawFinish:'stop',width:10,height:10};requested=null;
 await ctx.roleDrawingGenerate('role','art');assert.equal(requested,null);assert.equal(list[0].drawing.status,'complete');
 // An account switch during persistence must stop before even making a request.
 list[0].drawing={kind:'code',status:'pending',width:10,height:10};requested=null;
 ctx.chatDrawingPersist=async()=>{ctx.actId=()=> 'other';return true;};
 await ctx.roleDrawingGenerate('role','art');assert.equal(requested,null);

});
