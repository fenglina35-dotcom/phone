// Core release gate: run actual prompt construction and reply delivery with phone permission.
// Only the HTTP model is simulated; never replace buildSystem or myActivity.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]||'application/octet-stream')+'; charset=utf-8');let body=fs.readFileSync(file);if(process.env.NORTH_CONCERT_BASELINE==='1'&&path.basename(file)==='travel-concert-booking.js')body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root});if(process.env.NORTH_CHECKIN_BASELINE==='1'&&file.endsWith('phone-shortcuts.js')){const source=body.toString('utf8'),marker=source.indexOf('/* CHECKIN_SHORTCUTS_V1:');if(marker>=0)body=Buffer.from(source.slice(0,marker));}if(process.env.NORTH_TASK_PHOTO_BASELINE==='1'&&file.endsWith('task-notes.js'))body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root});if((process.env.NORTH_OWNER_TODO_BASELINE==='1'||process.env.NORTH_CALL_EVENT_BASELINE==='1')&&path.basename(file)==='app.js')body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root,maxBuffer:32*1024*1024});res.end(body);});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'});
 try{for(const privateApp of [false,true]){
  const phone=process.env.NORTH_WEB_NETEASE_PHONE;
  const profile=process.env.NORTH_WEB_NETEASE_LISTEN==='1'&&phone?{
   isMobile:true,hasTouch:true,userAgent:phone==='ios'?'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1':
    'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
  }:{};
  const page=await browser.newPage({viewport:{width:430,height:900},...profile,...((process.env.NORTH_CHRISTMAS_TREE==='1'||process.env.NORTH_ACCOUNT_FRIENDS==='1')?{deviceScaleFactor:3,isMobile:true,hasTouch:true}:{})}),errors=[];
  if(process.env.NORTH_PHONE_MONITOR==='1'){
   // The fixture places three log entries up to two hours before "now".
   const monitorNoon=new Date();
   monitorNoon.setHours(12,0,0,0);
   await page.clock.install({time:monitorNoon});
  }
  // Keep real speech timing, but silence Windows system TTS during automated checks.
  await page.addInitScript(()=>{if(window.speechSynthesis){const speak=window.speechSynthesis.speak.bind(window.speechSynthesis);window.speechSynthesis.speak=utterance=>{utterance.volume=0;return speak(utterance);};}});
  if(privateApp)await page.addInitScript(()=>{window.__SMALL_PHONE_PRIVATE__=true;window.__SMALL_PHONE_DEVICE_SYNC_RETIRED__=true;window.SmallPhoneNative={request:async()=>({ok:false,error:'fixture-native-unavailable'})};});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>(process.env.NORTH_WEB_NETEASE_LIVE_HOST&&new URL(r.request().url()).origin===process.env.NORTH_WEB_NETEASE_LIVE_HOST)?r.continue():(process.env.NORTH_MISSING_CONCERT==='1'&&new URL(r.request().url()).pathname.endsWith('/travel-concert.js')||process.env.NORTH_MISSING_FLIGHT==='1'&&new URL(r.request().url()).pathname.endsWith('/travel-flight.js')||process.env.NORTH_MISSING_TRAIN==='1'&&new URL(r.request().url()).pathname.endsWith('/travel-train.js'))?r.abort():new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html')+'?northPreview='+(process.env.NORTH_PAGE_ART==='1'?'page-art':'black-home'));
  await page.waitForFunction(()=>window.__northBootReady);if(privateApp)assert(await page.evaluate(()=>NorthPrivateDeviceSyncClient.status().retired===true),'private chat release gate must use the retired-sync runtime');
  if(process.env.NORTH_PAGE_ART==='1'){
   await page.evaluate(()=>{S.me.locked=false;localStorage.setItem('yibei_unlocked',String(SHARE_EPOCH));document.getElementById('gate')?.remove();renderLockScreen();});
   assert.equal(await page.evaluate(()=>cur().p),'home');
   const decoded=await page.evaluate(()=>northPageArtWarm());assert.equal(decoded,7);assert.equal(await page.evaluate(()=>_northPageArtImages.size),7);
   assert.equal(await page.locator('link[rel=preload][as=image][fetchpriority=low]').count(),7);
   if(!privateApp){await page.waitForFunction(async()=>{if(!navigator.serviceWorker.controller)return false;const cache=await caches.open('north-page-art-v1');return(await cache.keys()).length===7;},{timeout:30000});}
   await page.context().setOffline(true);const navigation=[];
   for(const [p,selector] of [['rphub','.rp-feature'],['gameshub','.gamehub-hero'],['worldbook','.wb-art']]){
    await page.evaluate(p=>{if(p==='rphub'){const c=S.contacts[0],d=rpData(c.id);d.active=true;d.title='图片缓存预览';d.msgs=[];}go(p);},p);
    assert(await page.locator(selector).first().count());const image=await page.locator(selector).first().evaluate(n=>getComputedStyle(n).backgroundImage);assert(image.includes('art='));assert.equal(await page.evaluate(()=>_northPageArtImages.size),7);navigation.push({page:p,decoded:true,offline:true});
    if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+({rphub:'roleplay-private-full',gameshub:'gamehub-private-full',worldbook:'worldbook-private-full'}[p])+'.png')});
   }
   if(!privateApp)assert(await page.evaluate(async()=>{for(const src of window.__NORTH_PAGE_ART__){const r=await fetch(src);if(!r.ok||!(await r.arrayBuffer()).byteLength)return false;}return true;}));
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,pageArt:true,decodedBeforeNavigation:decoded,offlineCache:!privateApp,navigation,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_MISSING_CONCERT==='1')assert(await page.evaluate(()=>typeof NorthTravelConcert==='undefined'&&typeof NorthConcertBooking!=='undefined'),'concert query absent while real booking module remains loaded');
  if(process.env.NORTH_MISSING_TRAIN==='1')assert(await page.evaluate(()=>typeof NorthTravelTrain==='undefined'&&typeof NorthTrainBooking!=='undefined'),'train query absent while real booking module remains loaded');
  if(process.env.NORTH_MISSING_FLIGHT==='1')assert(await page.evaluate(()=>typeof NorthTravelFlight==='undefined'&&typeof NorthFlightBooking!=='undefined'),'only the optional query component must be absent');
  await page.evaluate(()=>{
   S.me.locked=false;S.me.active='main';const role=S.contacts[0];window.testId=role.id;
   S.couple={cid:role.id};role.spy={granted:true,loc:false};role.proactive={enabled:false};S._spyCount={[role.id]:{date:new Date().toDateString(),n:2}}; // Opening an empty chat must not race this manual-reply test with an independent idle inspection; forced inspection is verified below.
   // This fixture isolates requested replies; the unrelated daily 23:00 step report is already delivered.
   S.me._stepRptDate=new Date().toDateString();
   S.settings.replyDelay=0;S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture',maxTokens:9000,temp:.7};
   aiCoreOn=()=>false;window.testCalls=[];window.fixtureRaw='[内心|想听你说话]\n我在，慢慢说。';
   fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};testCalls.push(JSON.parse(opt.body));return{ok:true,json:async()=>({choices:[{message:{content:fixtureRaw},finish_reason:'stop'}]})};};
   if(typeof NorthTravelFlight==='undefined'){const date='2099-10-05';tvInit().trips.push({id:'missing-component-saved-flight',accountId:'main',flightV2:true,from:'北京',to:'上海',date,dep:'09:00',arr:'11:00',cls:'economy',adults:1,children:0,infants:0,people:[{id:'role:'+role.id,name:role.name}],knownRoleIds:[role.id],status:'upcoming',payer:'ta',cid:role.id,price:100,_reminded:true});}
   if(typeof NorthTravelConcert==='undefined'){tvInit().concertOrders=[{id:'missing-component-saved-concert',accountId:'main',concertV2:true,title:'已有模拟演唱会',artist:'王俊凯',city:'上海',venue:'模拟演出馆',date:'2099-10-05',time:'19:30',startAt:+new Date('2099-10-05T19:30:00'),endAt:+new Date('2099-10-05T22:00:00'),area:'stand',count:1,people:[{id:'role:'+role.id,name:role.name}],knownRoleIds:[role.id],status:'upcoming',payer:'ta',cid:role.id,price:100}];}
   if(typeof NorthTravelTrain==='undefined'){tvInit().trips.push({id:'missing-component-saved-train',accountId:'main',railV2:true,from:'北京',to:'上海',date:'2099-10-05',dep:'09:00',arr:'11:00',cls:'second',adults:1,children:0,infants:0,people:[{id:'role:'+role.id,name:role.name}],knownRoleIds:[role.id],status:'upcoming',payer:'ta',cid:role.id,price:100,_reminded:true});}
   openChat(role.id);
  });

  if(process.env.NORTH_WEB_NETEASE_LIVE_HOST){
   if(privateApp){await page.close();continue;}
   await page.waitForFunction(()=>!!window.WebNeteaseListen,null,{timeout:10000});
   await page.evaluate(()=>{
    document.getElementById('gate')?.remove();
    localStorage.setItem('yibei_unlocked',String(SHARE_EPOCH));
    renderLockScreen();go('mcp');window.uiConfirm=async()=>true;
   });
   await page.getByRole('button',{name:'连接与陪听状态',exact:true}).click();
   await page.getByLabel('陪你听的角色').selectOption(String(await page.evaluate(()=>testId)));
   await page.getByLabel('陪听服务地址').fill(process.env.NORTH_WEB_NETEASE_LIVE_HOST);
   await page.getByLabel(/连接凭据/).fill(process.env.NORTH_WEB_NETEASE_LIVE_TOKEN);
   const response=page.waitForResponse(r=>r.url()===process.env.NORTH_WEB_NETEASE_LIVE_HOST+'/api/capabilities'&&r.request().method()==='POST');
   await page.getByRole('button',{name:'保存并验证连接',exact:true}).click();
   const result=await response;
   assert.equal(result.status(),200);
   assert.equal((await result.json()).authenticated,true);
   await page.getByRole('button',{name:'角色登录',exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({actualBridgeConnected:true,roleLoginReady:await page.getByRole('button',{name:'准备陪听',exact:true}).isVisible(),pageErrors:0}));
   await page.close();continue;
  }
  if(process.env.NORTH_WEB_NETEASE_LISTEN==='1'){
   if(privateApp){assert.equal(await page.evaluate(()=>typeof window.WebNeteaseListen),'undefined');await page.close();continue;}
   const {ListenSession}=await import('../services/phone-netease/core.mjs');
   const {createHandler}=await import('../services/phone-netease/server.mjs');
   const {createHash}=require('node:crypto');
   const token='netease-web-test-token';
   let now=Date.now(), playback={inRoom:false}, event=null, ready=false;
   const outbound=[], models=[];
   const session=new ListenSession({now:()=>now,inviterId:()=> '40',greetOnJoin:true,
    upstream:{now:async()=>playback,sync:async()=>event?{hasEvent:true,event}:{hasEvent:false},ack:async()=>{},
     realtimeRoom:async()=>({connected:playback.inRoom,roomId:playback.roomId,chatRoomId:'web-chat'}),
     reply:async(id,text)=>{outbound.push(text);event=null;return {completed:true};},
     say:async(text)=>{outbound.push(text);return {completed:true};},
     leave:async()=>({ok:true,ended:true,roomId:'web-room'})},
    model:async work=>{models.push(work);return work.trigger.kind==='greeting'?'我来了，陪你听。':'我听着呢。';}});
   const foregroundToken='shortcut-test-token';
   const handler=createHandler({session,tokenHash:createHash('sha256').update(token).digest('hex'),
    foregroundTokenHash:createHash('sha256').update(foregroundToken).digest('hex'),ready:()=>ready,account:{
    ready:()=>ready,status:()=>({ok:true,ready,accountId:'11',inviterUid:ready?'40':''}),
    qrStart:()=>({ok:true,id:'qr-test',qrImage:'data:image/png;base64,iVBORw0KGgo='}),
    qrCheck:()=>({ok:true,state:'connected',ready:false,nickname:'角色测试号'}),
    setInviter:uid=>{assert.equal(uid,'40');ready=true;return {ok:true,ready:true,nickname:'角色测试号'};}
   }});
   await page.route('https://listen.invalid/**',async route=>{
    const request=route.request();
    const response=await handler(new Request(request.url(),{method:request.method(),headers:request.headers(),
     ...(request.method()==='POST'?{body:request.postData()||'{}'}:{})}));
    await route.fulfill({status:response.status,headers:Object.fromEntries(response.headers),body:await response.text()});
   });
   await page.waitForFunction(()=>!!window.WebNeteaseListen,null,{timeout:10000});
   await page.evaluate(()=>{
    document.getElementById('gate')?.remove();localStorage.setItem('yibei_unlocked',String(SHARE_EPOCH));renderLockScreen();
    go('settings');
   });
   await page.getByRole('button',{name:/MCP 工具/}).click();
   await page.getByRole('button',{name:'连接与陪听状态',exact:true}).click();
   await page.getByRole('button',{name:'手机部署密钥',exact:true}).click();
   await page.getByLabel('角色模型接口地址').fill('https://model.example/v1');
   await page.getByRole('button',{name:'生成部署密钥',exact:true}).click();
   await page.getByText('已生成。关闭后不会保留，请先保存到自己的密码管理器。',{exact:true}).waitFor();
   const generated=await page.evaluate(()=>({phone:document.getElementById('netease-setup-phone').value,
    settings:JSON.parse(document.getElementById('netease-setup-config').value)}));
   assert.equal(generated.settings.PHONE_TOKEN_SHA256,createHash('sha256').update(generated.phone).digest('hex'));
   assert.equal(generated.settings.MODEL_ALLOWED_ORIGINS,'https://model.example');
   await page.getByRole('button',{name:'返回陪听设置',exact:true}).click();
   await page.getByLabel('陪你听的角色').selectOption(String(await page.evaluate(()=>testId)));
   await page.getByLabel('陪听服务地址').fill('https://listen.invalid');
   await page.getByLabel(/连接凭据/).fill(token);
   await page.evaluate(()=>{window.uiConfirm=async()=>true;});
   await page.getByRole('button',{name:'保存并验证连接',exact:true}).click();
   await page.getByRole('button',{name:'角色登录',exact:true}).click();
   await page.getByRole('button',{name:'生成登录二维码',exact:true}).click();
   await page.getByAltText('网易云账号登录二维码').waitFor();
   await page.getByRole('button',{name:'我已扫码，核对登录',exact:true}).click();
   await page.getByText(/角色测试号/).first().waitFor();
   await page.locator('#netease-inviter').fill('40');
   await page.getByRole('button',{name:'绑定我的听歌账号',exact:true}).click();
   await page.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('smallphone-web-netease-v1'))).some(x=>x.accountReady===true));
   // The real role planner dispatches one authenticated request through the browser module.
   const reply=await page.evaluate(async()=>{
    closeModal();const role=getC(testId);
    const source={id:'web-netease-intent',role:'user',type:'text',content:'我想听歌',time:Date.now()};msgs(testId).push(source);
    const context=MCPTools.chatContext(testId,()=>true,source);
    if(!context)throw Error('missing web listening tools');
    let count=0;
    fetchT=async (_, options)=>{
     const payload=JSON.parse(options.body);
     const text=count++===0?JSON.stringify({mcp_call:{tool:context.catalog.find(x=>x.t.name==='netease_listen_start').alias,arguments:{}}}):
      (payload.messages.some(row=>row.content.includes('"phase":"waiting"'))?'我等你发邀约。':'回执遗漏');
     return Response.json({choices:[{message:{content:text},finish_reason:'stop'}]});
    };
    const messages=[{role:'system',content:buildSystem(role)},{role:'user',content:source.content}];
    return {text:await chatAPI(messages,{mcpContext:context}),count};
   });
   assert.equal(reply.count,2);assert.match(reply.text,/邀约/);
   assert.equal(session.session.snapshot.roleId,String(await page.evaluate(()=>testId)));
   now+=1000;playback={inRoom:true,roomId:'web-room',song:{id:'10',name:'周末唱片',artist:'测试歌手'},playStatus:'PLAY',progressMs:0};
   await session.tick();await new Promise(resolve=>setTimeout(resolve,50));
   now+=12000;await session.tick();await new Promise(resolve=>setTimeout(resolve,50));
   assert.equal(models.filter(work=>work.trigger.kind==='song').length,0,'网页后台不能冒充网易云前台');
   if(phone==='ios'){
    const signal=await handler(new Request('https://listen.invalid/api/foreground',{method:'POST',
     headers:{Authorization:'Bearer '+foregroundToken,'Content-Type':'application/json'},
     body:JSON.stringify({visible:true,observedAt:new Date(now).toISOString()})}));
    assert.equal(signal.status,200);
    now+=1000;await session.tick();await new Promise(resolve=>setTimeout(resolve,80));
    assert.equal(models.filter(work=>work.trigger.kind==='song').length,1,'已授权快捷指令明确报告前台后允许点评');
    await handler(new Request('https://listen.invalid/api/foreground',{method:'POST',
     headers:{Authorization:'Bearer '+foregroundToken,'Content-Type':'application/json'},
     body:JSON.stringify({visible:false,observedAt:new Date(now+1).toISOString()})}));
   }
   event={id:'web-room-msg',source:'netease.chatroom',senderId:'40',visibleText:'这首我喜欢',replyTarget:{roomId:'web-room',chatRoomId:'web-chat'}};
   await session.tick();await new Promise(resolve=>setTimeout(resolve,50));
   await page.evaluate(()=>WebNeteaseListen.manual('sync'));
   assert(await page.evaluate(()=>msgs(testId).some(row=>String(row.content).includes('我听着呢'))));
   for(const width of [320,390,430]){
    await page.setViewportSize({width,height:800});
    await page.evaluate(()=>WebNeteaseListen.open());
    assert(await page.getByRole('button',{name:'结束一起听',exact:true}).isVisible());
    assert(await page.locator('#modalSheet').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   }
   if(process.env.NORTH_WEB_NETEASE_PREVIEW)await page.locator('#modalSheet').screenshot({path:process.env.NORTH_WEB_NETEASE_PREVIEW,animations:'disabled'});
   await page.getByRole('button',{name:'结束一起听',exact:true}).click();
   await page.waitForFunction(()=>getC(testId)._neteaseListening?.phase==='ended');
   assert.equal(session.session.closed,true);
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({webNetease:true, phone, roleCalls:reply.count, roomModels:models.length, historySynced:true, ended:true, widths:[320,390,430],pageErrors:0}));
   await page.close();continue;
  }
  if(process.env.NORTH_CHRISTMAS_TREE==='1'){
   await page.clock.setFixedTime(new Date(2026,11,24,23,59,59));
   await page.evaluate(()=>{
    document.getElementById('gate')?.remove();renderLockScreen();
    const previous=fetchT;fetchT=(url,opt,ms)=>String(url).includes('christmas-tree.html')?fetch(url,opt):previous(url,opt,ms);
    fixtureRaw='第一句：把今晚的星光留给你。\n第二句：点开这份我们专属的礼物。';
    S.messages[accountMessageKey(testId,actId())]=[];S._calFired={};S.me.name='名字乙';getC(testId).name='名字甲';
    openChat(testId);
   });
   assert.equal(await page.evaluate(()=>christmasTick()),false);
   assert.equal(await page.evaluate(()=>testCalls.length),0);
   await page.clock.setFixedTime(new Date(2026,11,25,0,0,0));
   const receipt=await page.evaluate(async()=>{await Promise.all([christmasTick(),christmasTick(),christmasTick()]);return msgs(testId).map(m=>({type:m.type,text:m.content,name:m.name,event:m._christmasEvent}));});
   assert.deepEqual(receipt.map(m=>m.type),['text','text','file']);assert.equal(receipt.at(-1).name,'我们的圣诞树.html');
   assert.equal(await page.evaluate(()=>testCalls.length),1);
   assert(await page.evaluate(()=>testCalls[0].messages[0].content===buildSystem(getC(testId))),'real persona builder is used');
   await page.evaluate(()=>christmasTick());assert.equal(await page.evaluate(()=>testCalls.length),1);
   const mid=await page.evaluate(()=>msgs(testId).at(-1).id);
   // Existing native isolated player is reused; no bridge API or native implementation is changed.
   if(privateApp){
    const native=await page.evaluate(async mid=>{window.christmasNativeReceipt=null;window.SmallPhoneNative.request=async(action,arg)=>{window.christmasNativeReceipt={action,arg};return{opened:true};};await christmasTreeOpen(testId,mid);return{action:christmasNativeReceipt?.action,html:christmasNativeReceipt?.arg.html,hideTitleBar:christmasNativeReceipt?.arg.hideTitleBar};},mid);
    assert.equal(native.action,'code.game.open');assert.equal(native.hideTitleBar,true);assert(native.html.includes('christmas-defaults'));assert(!native.html.includes('名字甲')&&!native.html.includes('名字乙'),'player never infers names from the couple');assert(native.html.includes("connect-src 'none'"));
    await page.evaluate(()=>{privateNativeAppOn=()=>false;});
   }
   const giftCard=page.locator('[onclick*="chatFileOpen"]').filter({hasText:'我们的圣诞树.html'});
   const cardLayout=await giftCard.evaluate(e=>({width:e.getBoundingClientRect().width,leftGap:e.children[1].getBoundingClientRect().left-e.getBoundingClientRect().left}));assert(cardLayout.width<195&&cardLayout.leftGap<=14,'compact gift card: '+JSON.stringify(cardLayout));
   await giftCard.click();
   const frame=page.frameLocator('#christmas_runtime');
   await frame.getByRole('heading',{name:'把我们写进星光'}).waitFor();
   assert.deepEqual(await frame.locator('.name-label').allTextContents(),['Name','Name']);
   assert.equal(await frame.getByLabel('第一个名字',{exact:true}).inputValue(),'');assert.equal(await frame.getByLabel('第二个名字',{exact:true}).inputValue(),'');
   await frame.getByRole('button',{name:'点亮我们的圣诞树',exact:true}).click();assert.equal(await frame.locator('[data-phase="playing"]').count(),0,'blank names are never inferred');
   await frame.getByLabel('第一个名字',{exact:true}).fill('First');await frame.getByLabel('第二个名字',{exact:true}).fill('Second');
   assert.deepEqual(await frame.locator('.name-form .color-choice').allTextContents(),['粉色','蓝色','绿色','白色']);
   await frame.locator('[data-renderer]').waitFor();
   await frame.locator('.name-intro').evaluate(intro=>{window.christmasExitReceipt=new Promise(resolve=>{const stage=document.querySelector('main'),observer=new MutationObserver(()=>{if(stage.dataset.phase!=='playing')return;observer.disconnect();resolve({hidden:intro.hidden,transition:intro.dataset.transition,duration:intro.getAnimations().find(a=>a.effect.target===intro)?.effect.getTiming().duration});});observer.observe(stage,{attributes:true,attributeFilter:['data-phase']});});});
   await frame.getByRole('button',{name:'点亮我们的圣诞树',exact:true}).click();
   const entrance=await frame.locator('body').evaluate(()=>window.christmasExitReceipt);assert.equal(entrance.hidden,false,'name card stays visible while the star scene starts');assert.equal(entrance.transition,'exiting');assert(entrance.duration>=700,'soft focus is an actual timed transition');
   await page.waitForTimeout(1200);
   const playing=await frame.locator('body').evaluate(()=>({playing:document.querySelector('[data-phase="playing"]')!==null,controls:document.querySelector('.christmas-controls')?.hidden,canvases:[...document.querySelectorAll('canvas')].map(c=>({width:c.width,height:c.height}))}));
   assert((await frame.locator('main').getAttribute('aria-label')).includes('落款：First Second。'),'input order is preserved');assert(playing.playing);assert(playing.controls);assert(playing.canvases.some(c=>c.width>430&&c.height>200));const fixedFrame=await frame.locator('body').evaluate(()=>{window.scrollTo(0,1000);const r=document.querySelector('main').getBoundingClientRect();return{height:r.height,viewport:innerHeight,scroll:document.scrollingElement.scrollTop,overflow:document.documentElement.scrollHeight-innerHeight};});assert(Math.abs(fixedFrame.height-fixedFrame.viewport)<=1&&fixedFrame.scroll===0&&fixedFrame.overflow<=1,JSON.stringify(fixedFrame));
   await frame.getByRole('button',{name:'返回名字卡片'}).tap();await frame.locator('[data-phase="intro"]').waitFor();
   for(const viewport of [{width:320,height:568},{width:430,height:900}]){await page.setViewportSize(viewport);const formFit=await frame.locator('.name-form').evaluate(e=>({top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom,height:innerHeight,scroll:document.documentElement.scrollHeight-innerHeight}));assert(formFit.top>=0&&formFit.bottom<=formFit.height+1&&formFit.scroll<=1,'fixed name card '+JSON.stringify({viewport,formFit}));}
   await frame.getByRole('button',{name:'返回聊天'}).tap();await page.locator('#christmas_runtime').waitFor({state:'detached'});
   await page.clock.setFixedTime(new Date(2026,11,26,0,0,0));assert.equal(await page.evaluate(()=>christmasTick()),false);
   await page.clock.setFixedTime(new Date(2026,11,8,12,0,0));
   await page.evaluate(()=>{
    window.christmasRealRemarkNote=hisRemarkDiscoveryNote;hisRemarkDiscoveryNote=()=> '[其他真实事件提示]';
    const prior=fetchT;window.christmasHttp=[];window.christmasHttpMode='hold';
    fetchT=async(url,opt,ms)=>{
     const body=opt?.body?JSON.parse(opt.body):null;
     if(body?.messages?.some(m=>typeof m.content==='string'&&m.content.includes('[情侣圣诞祝福'))){
      christmasHttp.push(body);
      if(christmasHttpMode==='hold')await new Promise(resolve=>window.christmasHttpRelease=resolve);
      if(body.max_tokens<4096||christmasHttpMode==='budget-error')return{ok:true,status:200,json:async()=>({choices:[{message:{content:'<think>fixture reasoning only</think>'},finish_reason:'length'}]})};
     }
     return prior(url,opt,ms);
    };
    document.getElementById('cinput').value='亲爱的，圣诞节快乐，今晚想和你一起看星星';sendText(testId);
   });
   await page.waitForFunction(()=>christmasHttp.length===1);
   assert.equal(await page.evaluate(()=>christmasHttp[0].max_tokens),9000,'configured route output budget reaches actual HTTP');
   assert(await page.locator('.wx-title-typing').isVisible(),'Christmas request shows typing while HTTP is pending');
   assert(await page.evaluate(()=>replyGenerationBusy(testId,actId())),'manual retry cannot duplicate the pending request');
   await page.evaluate(()=>{refreshChatMessages(testId);openChat(testId);});
   assert(await page.locator('.wx-title-typing').isVisible(),'reopening the chat preserves real pending state');
   await page.evaluate(()=>christmasHttpRelease());
   await page.waitForFunction(()=>msgs(testId).filter(m=>m.type==='file'&&m.christmasTree).length===2&&!replyGenerationBusy(testId,actId()));
   assert.equal(await page.locator('#typing').count(),0,'successful delivery releases typing');
   const holidayRequests=await page.evaluate(()=>testCalls.map(x=>({christmas:(x.messages||[]).some(m=>typeof m.content==='string'&&m.content.includes('[情侣圣诞祝福'))})));assert.equal(holidayRequests.filter(x=>x.christmas).length,2,'one holiday request per event');
   await page.evaluate(()=>{christmasHttpMode='budget-error';document.getElementById('cinput').value='圣诞节快乐';sendText(testId);});
   await page.waitForFunction(()=>christmasHttp.length===2&&!replyGenerationBusy(testId,actId())&&document.getElementById('toast').classList.contains('show'));
   assert((await page.locator('#toast').innerText()).includes('思考用完了回复额度'),'model budget failure is visible and specific');
   assert.equal(await page.evaluate(()=>msgs(testId).filter(m=>m.christmasTree).length),2,'failed response cannot fabricate a gift or mark success');
   assert.equal(await page.locator('#typing').count(),0,'failed request releases typing');
   await page.evaluate(()=>{christmasHttpMode='normal';fixtureRaw='\u6211\u5728\uff0c\u7ee7\u7eed\u6162\u6162\u804a\u3002';hisRemarkDiscoveryNote=christmasRealRemarkNote;document.getElementById('cinput').value='普通聊天继续';sendText(testId);if(manualReplySceneOn('wechat'))manualReply(testId);});
   await page.waitForFunction(()=>msgs(testId).at(-1)?.role==='assistant'&&!replyGenerationBusy(testId,actId()));
   const count=await page.evaluate(()=>msgs(testId).length);
   await page.evaluate(()=>{pushMsg(testId,{id:uid(),role:'user',type:'text',content:'圣诞快乐',time:Date.now()});window.partialRequest=christmasReplayRequest(testId,actId());});
   assert.equal(await page.evaluate(()=>partialRequest),null);assert.equal(await page.evaluate(()=>msgs(testId).length),count+1);
   await page.evaluate(async()=>{await persistWechatMessagesNow();});await page.goto(page.url().split('?')[0]);await page.waitForFunction(()=>window.__northBootReady);
   assert.equal(await page.evaluate(()=>msgs(S.couple.cid).filter(m=>m.christmasTree).length),2,'file metadata survives reload');
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,christmasTree:true,midnightOnce:true,exactKeywordAnywhere:true,nativePlayerReused:privateApp,manualNames:true,inputOrderPreserved:true,fullPlayer:true,persistenceReload:true,pageErrors:0}));
   await page.close();continue;
  }


  if(process.env.NORTH_FOUR_FEATURES==='1'){
   await page.evaluate(()=>{document.getElementById('gate')?.remove();S.me.locked=false;renderLockScreen();const c=getC(testId);c.proactive={enabled:false};c.model='main';S.settings.sound=false;S.friendRequests=[];c._blk={main:true};c.blocked=true;fixtureRaw=JSON.stringify({next:'apply',text:'有句话，想认真和你说。'});pursuitStart(c);pursuitState(c).nextAt=Date.now()+60000;});
   await page.waitForFunction(()=>_pursuitPlans.get(testId)?.result);
   const apply=await page.evaluate(async()=>{const c=getC(testId),before=testCalls.length;await pursuitStep(c);pursuitState(c).nextAt=Date.now()+60000;return{requests:S.friendRequests.filter(r=>r.contactId===c.id&&r.kind==='readd').length,steps:pursuitState(c).steps,extraCalls:testCalls.length-before};});assert.equal(apply.requests,1);assert.equal(apply.steps,1);
   const sms=await page.evaluate(async()=>{const c=getC(testId),st=pursuitState(c);_pursuitPlans.set(c.id,{at:Date.now(),result:{act:'sms',text:'微信联系不上你，我在这里等你。'}});await pursuitStep(c);st.nextAt=Date.now()+60000;const num=phRoleNumber(c);return{visible:phSmsArr(num).some(m=>String(m.text||m.content||'').includes('我在这里等你')),steps:st.steps};});assert.equal(sms.visible,true,JSON.stringify(sms));assert.equal(sms.steps,2);
   const call=await page.evaluate(async()=>{const c=getC(testId);_pursuitPlans.set(c.id,{at:Date.now(),result:{act:'call_own',text:''}});await pursuitStep(c);return{state:phState().simCall?.state,page:cur().p,steps:pursuitState(c).steps};});assert.equal(call.state,'incoming');assert.equal(call.page,'phonecall');assert.equal(call.steps,3);await page.evaluate(()=>{const call=phState().simCall;phSimIncomingMiss(call.id);pursuitEnd(getC(testId),'gaveup');phState().simCall=null;getC(testId)._blk.main=false;getC(testId).blocked=false;});
   await page.evaluate(()=>{const c=getC(testId);S.couple={cid:c.id,albumAuth:true,albumAuthCid:c.id};const canvas=document.createElement('canvas');canvas.width=720;canvas.height=900;const g=canvas.getContext('2d');g.fillStyle='#e7ddd0';g.fillRect(0,0,720,900);g.fillStyle='#c9b6a3';g.fillRect(0,640,720,260);g.fillStyle='#b89a77';g.beginPath();g.ellipse(360,540,170,120,0,0,Math.PI*2);g.fill();g.beginPath();g.arc(480,435,75,0,Math.PI*2);g.fill();g.beginPath();g.moveTo(430,400);g.lineTo(420,340);g.lineTo(470,375);g.moveTo(490,370);g.lineTo(535,335);g.lineTo(535,420);g.fill();g.fillStyle='#5a493b';g.beginPath();g.arc(463,430,6,0,Math.PI*2);g.arc(505,430,6,0,Math.PI*2);g.fill();S.photoAlbum={items:[{id:'review-photo',accountId:'main',coupleRoleId:c.id,src:canvas.toDataURL(),name:'午后的猫',title:'午后的猫',desc:'一只棕色小猫趴在阳光下',visionState:'success',uploadedAt:Date.now(),roleComment:{roleId:c.id,text:'它倒是很会找地方，暖和的位置全让它占了。',time:Date.now()}}]};go('album');photoAlbumOpen(0);});
   const out=path.join(root,'.codex_tmp');fs.mkdirSync(out,{recursive:true});await page.waitForTimeout(5500);
   for(const width of [320,430]){await page.setViewportSize({width,height:900});await page.waitForTimeout(700);await page.screenshot({path:path.join(out,(privateApp?'private':'web')+'-album-regenerate-'+width+'.png')});assert.equal(await page.locator('.photo-comment-regenerate').count(),1);assert(await page.locator('.photo-comment-regenerate').isVisible());assert.equal(await page.locator('.photo-role-comment button').count(),0);assert.equal(await page.locator('.photo-view-tool-pill>button').nth(1).getAttribute('aria-label'),'重新生成照片评论');}
   await page.evaluate(()=>{fixtureRaw='晒着太阳还这么认真看你，这张得留着。';});await page.locator('.photo-comment-regenerate').click();await page.waitForFunction(()=>S.photoAlbum.items[0].roleComment.text.includes('这张得留着'));
   const albumCalls=await page.evaluate(()=>testCalls.length);await page.evaluate(()=>{fixtureRaw='';});await page.locator('.photo-comment-regenerate').click();await page.waitForFunction(()=>!_photoAlbumCommentActive.has(S.photoAlbum.items[0]));assert(await page.evaluate(()=>S.photoAlbum.items[0].roleComment.text.includes('这张得留着')));
   await page.evaluate(()=>{S.taskNotes={items:[],globe:{at:Date.now(),from:testId,opened:true,letter:'写给你：\n\n三十张小猫贴纸，是你把普通的日子一天天认真过下来的印记。忙的时候，你没有忘记照顾自己；累的时候，也还愿意为明天留一点期待。\n\n水晶球里的两只小猫，就陪着你把后面的日子慢慢过好。\n\n—— '+getC(testId).name}};TaskNoteGlobe.open();});await page.locator('.tg-read').click();await page.waitForTimeout(1000);
   for(const width of [320,430]){await page.setViewportSize({width,height:900});await page.waitForTimeout(700);await page.screenshot({path:path.join(out,(privateApp?'private':'web')+'-globe-regenerate-'+width+'.png')});assert(!(await page.locator('.tg-regenerate').isVisible()));assert.equal(await page.locator('.tg-paper button').count(),0);assert(await page.locator('.tg-more').isVisible());}
   await page.evaluate(()=>{fixtureRaw='这是一封重新写给你的信。你把生活里的一件件小事做好，也把这三十天过得有声有色。水晶球里的两只小猫依偎在一起，像我们走过来的这些日子。我想让它陪着你，提醒你累的时候可以停下来，而我一直都会在。';});await page.locator('.tg-more').click();await page.screenshot({path:path.join(out,(privateApp?'private':'web')+'-globe-options-430.png')});await page.locator('.tg-regenerate').click();await page.waitForFunction(()=>S.taskNotes.globe.letter.includes('重新写给你的信'));await page.locator('.tg-x').click();
   await page.evaluate(()=>{_setCategory='';go('settings');});assert.equal(await page.locator('[onclick="northUpdateManualCheck()"]').count(),privateApp?0:1);
   if(!privateApp){await page.waitForTimeout(4500);await page.locator('[onclick="northUpdateManualCheck()"]').scrollIntoViewIfNeeded();await page.waitForTimeout(700);await page.screenshot({path:path.join(out,'web-settings-update-430.png')});await page.locator('[onclick="northUpdateManualCheck()"]').click();await page.waitForFunction(()=>document.getElementById('north-update-status')?.textContent.includes('最新版本'));await page.waitForTimeout(700);assert.equal(await page.locator('#modalSheet').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(0, 0, 0)');await page.screenshot({path:path.join(out,'web-update-dialog-430.png')});}
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,pursuit:{apply,sms,call},albumRegen:true,globeRegen:true,webUpdate:!privateApp,pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_EXPORT_SAVE==='1'){
   if(privateApp){await page.close();continue;}
   await page.evaluate(()=>{beautyAppleDevice=()=>true;window.exportShareCalls=0;window.exportActivation=false;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async value=>{exportShareCalls++;exportActivation=navigator.userActivation.isActive;if(!exportActivation)throw new DOMException('gesture required','NotAllowedError');window.exportSavedText=await value.files[0].text();}});});
   await page.evaluate(()=>exportData());assert.equal(await page.evaluate(()=>exportShareCalls),0,'no share may occur after the asynchronous preparation');assert(await page.locator('#backup-save-ready').isVisible());
   await page.locator('#backup-save-ready').click();await page.waitForFunction(()=>!!window.exportSavedText);assert(await page.evaluate(()=>exportActivation));assert(await page.evaluate(()=>!!JSON.parse(exportSavedText).contacts.length));assert.equal(await page.evaluate(()=>_fullBackupExportBusy),false);
   assert.deepEqual(errors,[]);console.log(JSON.stringify({safariFreshSaveGesture:true,actualBackupJSON:true,pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_MISSING_CONCERT==='1')assert(await page.evaluate(()=>buildSystem(getC(testId)).includes('已有模拟演唱会')),'real chat prompt preserves concert history with query script blocked');
  if(process.env.NORTH_ACCOUNT_FRIENDS==='1'){
   await page.evaluate(()=>{
    initAccounts();
    const main=S.me.accounts.find(a=>a.id==='main');
    Object.assign(main,{name:'林溪',wxid:'linxi_2026',avatar:'🌿'});
    Object.assign(S.me,{name:main.name,wxid:main.wxid,avatar:main.avatar});
    S.me.accounts.push(Object.assign({},main,{id:'weekend',name:'周末',wxid:'weekend_2026',avatar:'🌙',persona:''}));
    S.me.accounts.push(Object.assign({},main,{id:'spare',name:'第三个账号',wxid:'spare_2026'}));
    stack=[{p:'home'},{p:'wechat'}];wxTab='chats';render();
   });
   await page.evaluate(()=>go('friendInfo',{id:S.contacts[0].id}));
   await page.getByRole('button',{name:/备注名/}).click();
   const roleRemark=page.getByRole('textbox',{name:'备注名',exact:true});
   await roleRemark.tap();
   await roleRemark.fill('原有角色编辑验证');
   await roleRemark.press('Home');
   await page.keyboard.insertText('现');
   assert.equal(await roleRemark.inputValue(),'现原有角色编辑验证');
   await page.getByRole('button',{name:'取消',exact:true}).tap();
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];wxTab='chats';render();});
   await page.getByRole('button',{name:'添加',exact:true}).click();
   await page.getByRole('button',{name:'添加朋友',exact:true}).click();
   await page.locator('#nf-search').fill('linxi_2026');
   assert.equal(await page.getByRole('button',{name:'添加',exact:true}).count(),0,'an account cannot add itself');
   await page.locator('#nf-search').fill('weekend_2026');
   await page.getByRole('button',{name:'添加',exact:true}).click();
   await page.getByRole('button',{name:'聊天详情'}).click();
   assert(await page.locator('.wx-real-profile .wx-profile-hero').isVisible());
   await page.getByRole('button',{name:/设置备注/}).click();
   const remarkInput=page.getByLabel('备注',{exact:true});
   assert(await page.locator('#modal.wxmodal-green').isVisible(),'account remark uses the same WeChat modal as role remarks');
   assert.equal(await remarkInput.inputValue(),'','the original nickname is separate from the editable value');
   assert.equal(await remarkInput.getAttribute('placeholder'),'填写备注');
   await remarkInput.tap();
   await remarkInput.fill('末计划');
   await remarkInput.press('Home');
   await page.keyboard.insertText('周');
   assert.equal(await remarkInput.inputValue(),'周末计划');
   await page.getByRole('button',{name:'保存备注'}).click();
   await page.locator('#modal.show').waitFor({state:'hidden'});
   await page.getByRole('button',{name:'返回',exact:true}).click();
   const voiceToggle=page.getByRole('button',{name:'切换语音输入',exact:true});
   const messageInput=page.getByRole('textbox',{name:'消息',exact:true});
   const send=page.getByRole('button',{name:'发送',exact:true});
   assert.equal(await send.isVisible(),false,'the new composer keeps send hidden while empty');
   await messageInput.tap();
   assert(await messageInput.evaluate(n=>document.activeElement===n));
   await messageInput.fill('周六下午三点，记得带相机。');
   await messageInput.press('Shift+Enter');
   assert((await messageInput.inputValue()).endsWith('\n'));
   assert(await send.isVisible(),'typing reveals the shared send control');
   const inputBeforeSend=await messageInput.elementHandle();
   await send.tap();
   assert(await messageInput.evaluate((n,prev)=>n===prev,inputBeforeSend),'sending leaves the iOS input in place');
   assert.equal(await messageInput.inputValue(),'');
   assert.equal(await send.isVisible(),false);
   await messageInput.tap();
   await page.locator('#accountFriendLog').tap({position:{x:10,y:10}});
   assert(await messageInput.evaluate(n=>document.activeElement!==n),'tapping the chat dismisses the input');
   assert(await page.locator('#accountFriendLog .me').getByText('周六下午三点，记得带相机。').isVisible());
   const outgoing=page.locator('#accountFriendLog .me .bubble').first();
   assert.equal(await outgoing.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(149, 236, 105)');
   await page.evaluate(()=>{S.me.wxTheme='white';render();});
   assert.equal(await outgoing.evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(149, 236, 105)');
   await page.evaluate(()=>{S.me.wxTheme='dark';render();});
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('weekend');});
   assert(await page.locator('.wx-chat-row').filter({hasText:'林溪'}).getByText('周六下午三点，记得带相机。').isVisible());
   assert.equal(await page.evaluate(()=>accountFriendUnread(accountFriendChat('main'))),1);
   await page.getByText('通讯录',{exact:true}).click();
   const contact=page.locator('.wx-contact-person').filter({hasText:'林溪'});
   assert.equal((await contact.locator('.wx-contact-name').innerText()).trim(),'林溪','generic contact has no account label');
   await contact.click();
   assert(await page.locator('.wx-real-profile .wx-profile-hero').isVisible());
   await page.getByRole('button',{name:'发消息',exact:true}).click();
   assert(await page.locator('#accountFriendLog .them').getByText('周六下午三点，记得带相机。').isVisible());
   await page.getByRole('button',{name:'聊天详情'}).click();
   assert(await page.locator('.wx-real-profile .wx-profile-hero').isVisible());
   await page.getByRole('button',{name:/设置备注/}).click();
   await page.getByLabel('备注').fill('林溪 · 随手记');
   await page.getByRole('button',{name:'保存备注'}).click();
   await page.locator('#modal.show').waitFor({state:'hidden'});
   await page.getByRole('button',{name:'返回',exact:true}).click();
   await page.getByRole('textbox',{name:'消息'}).fill('收到，相机已经放进包里了。');
   await page.getByRole('button',{name:'发送',exact:true}).click();
   assert(await page.locator('#accountFriendLog .me').getByText('收到，相机已经放进包里了。').isVisible());
   if(privateApp&&process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR){
    await page.setViewportSize({width:390,height:844});
    await page.locator('#accountFriendInput').blur();
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await page.screenshot({path:path.join(process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR,'双账号聊天-周末.png')});
   }
   await page.evaluate(()=>{
    stack=[{p:'home'},{p:'wechat'}];
    switchAccount('main');
    const role=S.contacts.find(c=>!c.deleted);
    msgs(role.id).push({role:'assistant',type:'text',content:'给你留一条聊天预览。',time:Date.now(),id:uid()});
    render();
   });
   const accountTime=page.locator('[data-chat-key="account:weekend"] .meta.time');
   const roleTime=page.locator('[data-chat-key^="role:"] .meta.time').filter({hasText:/\d{2}:\d{2}/}).first();
   for(const width of [320,390,430]){
    await page.setViewportSize({width,height:844});
    const textRight=locator=>locator.evaluate(node=>{
     const range=document.createRange();
     range.selectNodeContents(node);
     return range.getBoundingClientRect().right;
    });
    const a=await textRight(accountTime),b=await textRight(roleTime);
    assert(Math.abs(a-b)<=1,'account conversation time aligns with role conversation at '+width+'px ('+a+' versus '+b+')');
   }
   assert.equal(await accountTime.textContent(),await page.evaluate(()=>hm(accountFriendChat('weekend').messages.slice(-1)[0].time)));
   if(privateApp&&process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR){
    await page.setViewportSize({width:390,height:844});
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await page.screenshot({path:path.join(process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR,'双账号列表时间对齐.png')});
   }
   await page.locator('.wx-chat-row').filter({hasText:'周末计划'}).click();
   assert(await page.locator('#accountFriendLog .them').getByText('收到，相机已经放进包里了。').isVisible());
   assert.equal(await page.locator('.chat-glass-nav .t b').innerText(),'周末计划');
   if(privateApp&&process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR){
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await page.screenshot({path:path.join(process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR,'双账号聊天-林溪.png')});
   }
   for(const width of [320,430]){
    await page.setViewportSize({width,height:844});
    const input=await page.locator('#accountFriendInput').boundingBox();
    assert(input.width>100&&input.x+input.width<width,'input fits the available width');
    assert(await page.getByRole('button',{name:'返回',exact:true}).isVisible());
    assert(await page.getByRole('button',{name:'聊天详情',exact:true}).isVisible());
   }
   await page.getByRole('button',{name:'聊天详情'}).click();
   assert.equal(await page.locator('.wx-profile-copy b').innerText(),'周末计划');
   await page.getByRole('button',{name:/设置备注/}).click();
   const shot=async file=>{
    if(!privateApp||!process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR)return;
    await page.locator('#toast.show').waitFor({state:'hidden'});
    await page.screenshot({path:path.join(process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR,file)});
   };
   await shot('双账号设置备注.png');
   await page.getByRole('button',{name:'清除备注',exact:true}).click();
   await page.locator('#modal.show').waitFor({state:'hidden'});
   assert.equal(await page.locator('.wx-profile-copy b').innerText(),'周末','clearing returns to the original nickname immediately');
   assert(await page.getByText('未设置',{exact:true}).isVisible());
   if(privateApp&&process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR)await page.screenshot({path:path.join(process.env.NORTH_ACCOUNT_FRIEND_PREVIEW_DIR,'双账号好友资料.png')});
   await page.getByRole('button',{name:/设置备注/}).click();
   await page.getByLabel('备注').fill('临时备注');
   await page.getByRole('button',{name:'保存备注'}).click();
   await page.locator('#modal.show').waitFor({state:'hidden'});
   await page.getByRole('button',{name:/设置备注/}).click();
   const clearing=page.getByLabel('备注',{exact:true});
   await clearing.tap();
   await clearing.press('End');
   for(let i=0;i<'临时备注'.length;i++)await clearing.press('Backspace');
   assert.equal(await clearing.inputValue(),'');
   assert.equal(await clearing.getAttribute('placeholder'),'填写备注','deleting text must not bring the original nickname back into the editor');
   await page.getByRole('button',{name:'保存备注'}).tap();
   await page.locator('#modal.show').waitFor({state:'hidden'});
   assert.equal(await page.locator('.wx-profile-copy b').innerText(),'周末','saving a blank remark also removes it');
   await page.getByRole('button',{name:'发消息',exact:true}).click();
   assert.equal(await page.locator('.chat-glass-nav .t b').innerText(),'周末');
   await page.evaluate(()=>{accountFriendAdd('weekend');accountFriendAdd('main');});
   assert.equal(await page.evaluate(()=>Object.keys(accountFriendStore(false)).length),1);

   await page.evaluate(()=>{S.me.balance=30;syncActiveAccount();});
   await page.setViewportSize({width:390,height:844});
   const plus=page.getByRole('button',{name:'打开更多功能',exact:true});
   const panel=page.locator('#accountFriendPanel');
   const openPlus=async()=>{
    if(!await panel.locator('.chat-function-pane').isVisible())await plus.tap();
    await panel.locator('.chat-function-pane').waitFor();
   };
   await openPlus();
   const localMenu=await panel.locator('.chat-function-page .it').allTextContents();
   assert.deepEqual(localMenu,['相册','转账','红包','添加表情','批量添加']);
   const realMenu=await page.evaluate(()=>{
    const parser=document.createElement('template');parser.innerHTML=pfPanelHTML('FIXTURE');
    return [...parser.content.querySelectorAll('.chat-function-page .it')].map(n=>n.textContent);
   });
   assert.deepEqual(localMenu,realMenu,'same real-friend menu and order');
   assert(await panel.evaluate(el=>el.getBoundingClientRect().top>=el.previousElementSibling.getBoundingClientRect().bottom-1),'the tool tray opens below the composer');
   await shot('双账号加号面板.png');

   const image=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=96;c.height=64;
    const x=c.getContext('2d');x.fillStyle='#e8a5b8';x.fillRect(0,0,96,64);
    x.fillStyle='#fff';x.font='32px sans-serif';x.fillText('☀',31,44);return c.toDataURL().split(',')[1];
   });
   const inputFile={name:'阳光.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')};
   const photoDialog=page.waitForEvent('filechooser');
   await panel.getByRole('button',{name:'相册',exact:true}).tap();
   await (await photoDialog).setFiles(inputFile);
   await page.locator('#accountFriendLog .imagemsg img').waitFor();
   assert(await page.locator('#accountFriendLog .imagemsg img').evaluate(n=>n.naturalWidth>0));

   await openPlus();
   const stickerDialog=page.waitForEvent('filechooser');
   page.once('dialog',d=>d.accept('好天气'));
   await panel.getByRole('button',{name:'添加表情',exact:true}).tap();
   await (await stickerDialog).setFiles(inputFile);
   await page.waitForFunction(()=>(S.me.stickers||[]).some(s=>s.meaning==='好天气'));
   const emojis=page.getByRole('button',{name:'打开表情',exact:true});
   await emojis.tap();
   await panel.locator('.estk .s').filter({hasText:'好天气'}).tap();
   await page.locator('#accountFriendLog .stickermsg img').waitFor();
   assert.equal(await page.locator('#accountFriendLog .stickermsg .stkm').textContent(),'好天气');
   await openPlus();
   await panel.getByRole('button',{name:'批量添加',exact:true}).tap();
   assert(await page.getByRole('heading',{name:'一键上传表情包'}).isVisible());
   await page.locator('#stk_urls').fill('样例：https://example.test/sticker.png');
   await page.getByRole('button',{name:'预览网址表情',exact:true}).tap();
   assert.equal(await page.getByPlaceholder('表情含义').inputValue(),'样例');
   await shot('双账号批量表情.png');
   await page.getByRole('button',{name:'取消',exact:true}).tap();

   await voiceToggle.tap();
   assert((await messageInput.getAttribute('placeholder')).includes('语音条'));
   await messageInput.fill('模拟好友语音');
   await page.getByRole('button',{name:'发语音',exact:true}).tap();
   assert(await page.locator('#accountFriendLog .group-voice-bubble').getByText('模拟好友语音',{exact:false}).isVisible());
   await voiceToggle.tap();
   await shot('双账号相册与表情.png');

   await openPlus();
   await panel.getByRole('button',{name:'转账',exact:true}).tap();
   assert(await page.locator('.wx-tfs-to').getByText('转账给 周末',{exact:false}).isVisible());
   await page.locator('.wx-tfs-keys').getByRole('button',{name:'8',exact:true}).tap();
   await page.getByRole('button',{name:'添加转账说明',exact:true}).tap();
   await page.locator('#tfsNoteIn').fill('相机电池');
   await page.getByRole('button',{name:'确定',exact:true}).tap();
   await shot('双账号发转账.png');
   await page.locator('#tfsGo').tap();
   const transfer=page.locator('#accountFriendLog .wx-transfer-card').first();
   assert(await transfer.isVisible());
   assert.equal(await page.evaluate(()=>S.me.balance),22);
   await shot('双账号转账卡片.png');
   await openPlus();
   await panel.getByRole('button',{name:'红包',exact:true}).tap();
   await page.locator('#rpsAmt').fill('6.66');
   await page.locator('#rpsNote').fill('买一杯热可可');
   await shot('双账号发红包.png');
   await page.locator('#rpsGo').tap();
   assert.equal(await page.evaluate(()=>S.me.balance),15.34);
   assert(await page.locator('#accountFriendLog .wx-rp-card.outgoing').isVisible());
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('weekend');accountFriendOpen('main');});
   const beforeReceipt=await page.evaluate(()=>S.me.balance);
   assert(await page.locator('#accountFriendLog .them .imagemsg img').isVisible());
   assert(await page.locator('#accountFriendLog .them .stickermsg img').isVisible());
   assert(await page.locator('#accountFriendLog .them .group-voice-bubble').isVisible());
   await transfer.tap();
   assert(await page.locator('.wx-transfer-detail-note').getByText('相机电池').isVisible());
   await shot('双账号收款与退还.png');
   await page.getByRole('button',{name:'收款',exact:true}).tap();
   assert(await page.getByText('你已收款',{exact:true}).isVisible());
   assert.equal(await page.evaluate(()=>S.me.balance),beforeReceipt+8);
   await page.evaluate(()=>back());
   await page.locator('#accountFriendLog .wx-rp-card.incoming').tap();
   assert(await page.getByRole('button',{name:'開',exact:true}).isVisible());
   await shot('双账号开红包.png');
   await page.getByRole('button',{name:'開',exact:true}).tap();
   await page.getByText('已存入零钱',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>S.me.balance),+(beforeReceipt+14.66).toFixed(2));
   await shot('双账号红包领取详情.png');
   await page.evaluate(()=>back());
   assert(await page.locator('#accountFriendLog .wx-rp-card.incoming.opened').getByText(/已领取/).isVisible());
   await shot('双账号领取后聊天.png');
   assert.equal(await page.evaluate(()=>accountFriendSettlePayment('main',accountFriendChat('main').messages.find(m=>m.type==='redpacket').id,'redpacket','receive')),false);
   assert.equal(await page.evaluate(()=>S.me.balance),+(beforeReceipt+14.66).toFixed(2));
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('main');accountFriendOpen('weekend');});
   assert.equal(await page.evaluate(()=>S.me.balance),15.34);
   await openPlus();
   await panel.getByRole('button',{name:'转账',exact:true}).tap();
   await page.locator('.wx-tfs-keys').getByRole('button',{name:'3',exact:true}).tap();
   await page.locator('#tfsGo').tap();
   assert.equal(await page.evaluate(()=>S.me.balance),12.34);
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('weekend');accountFriendOpen('main');});
   await page.locator('#accountFriendLog .wx-transfer-card.incoming.state-pending').tap();
   await page.getByRole('button',{name:'退还',exact:true}).tap();
   await page.getByText('你已退还',{exact:true}).waitFor();
   await shot('双账号转账已退还.png');
   assert.equal(await page.evaluate(()=>S.me.balance),+(beforeReceipt+14.66).toFixed(2));
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('main');accountFriendOpen('weekend');});
   assert.equal(await page.evaluate(()=>S.me.balance),15.34,'refunded funds return to the sender once');
   await openPlus();
   await panel.getByRole('button',{name:'红包',exact:true}).tap();
   await page.locator('#rpsAmt').fill('1.00');
   await page.locator('#rpsGo').tap();
   assert.equal(await page.evaluate(()=>S.me.balance),14.34);
   await page.evaluate(()=>{const messages=accountFriendChat('weekend').messages;messages[messages.length-1].time=Date.now()-86400001;accountFriendExpirePayments();accountFriendExpirePayments();});
   assert.equal(await page.evaluate(()=>S.me.balance),15.34,'an expired packet returns funds exactly once');
   await page.evaluate(()=>{stack=[{p:'home'},{p:'wechat'}];switchAccount('spare');});
   assert.equal(await page.evaluate(()=>accountFriendContacts().length),0);
   await page.evaluate(async()=>{switchAccount('main');if(!await saveNowAsync())throw Error('保存失败');});
   assert.equal(await page.evaluate(()=>testCalls.length),0);
   await page.goto(page.url().split('?')[0]);
   await page.waitForFunction(()=>window.__northBootReady);
   assert(await page.evaluate(()=>accountFriendChat('weekend').messages.filter(m=>!m.type||m.type==='text').length===2&&accountFriendChat('weekend').messages.some(m=>m.type==='redpacket'&&m.received)&&accountFriendChat('weekend').messages.some(m=>m.type==='transfer'&&m.received)&&!accountFriendChat('weekend').remarks.main&&accountFriendChat('weekend').remarks.weekend==='林溪 · 随手记'));
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({privateApp,accountFriends:true,messages:2,independentRemarks:true,clearedRemark:true,keyboardComposer:true,friendTools:true,payments:true,restored:true,pageErrors:0}));
   await page.close();continue;
  }

  if(process.env.NORTH_CALL_EVENT_REPLAY==='1'){
   const phrases=['过来打电话','想打电话','想和你打电话','先生想和你打电话你怎么不打电话过来？','快打个电话过来','要不要打电话？','想不想打电话？','能不能打电话？'];
   assert.deepEqual(await page.evaluate(rows=>rows.filter(text=>!explicitIncomingCallRequest(text)),phrases),[]);
   const quiet=await page.evaluate(async()=>{
    window.callEventNote=wechatNaturalCallEventNote('刚刚这通语音来电没有接通，当前没有新的用户话语。');
    featureEventQueueAdd(testId,callEventNote,'main');fixtureRaw='[保持安静]';
    const before=testCalls.length,result=await aiReply(testId,callEventNote,replyEpoch(testId),'main','user');
    return{result,pending:featureEventQueueEntries(testId,'main').length,calls:testCalls.length-before};
   });
   assert.deepEqual(quiet,{result:true,pending:0,calls:1},'a deliberate silent call-event decision must be consumed once instead of replayed on every turn');
   const callOnly=await page.evaluate(async()=>{
    window.callEventNote=wechatNaturalCallEventNote('刚结束的电话，角色按自己的判断决定是否再次来电。');featureEventQueueAdd(testId,callEventNote,'main');fixtureRaw='[来电|语音]';
    const before=testCalls.length,result=await aiReply(testId,callEventNote,replyEpoch(testId),'main','user');
    return{result,pending:featureEventQueueEntries(testId,'main').length,calls:testCalls.length-before,state:_call&&_call.state};
   });
   assert.deepEqual(callOnly,{result:true,pending:0,calls:1,state:'incoming'},'a real call-only result is a completed action, never an empty reply to retry');
   assert(await page.locator('#callBanner').isVisible(),'the incoming call must really appear');
   for(const width of [320,430]){await page.setViewportSize({width,height:850});assert(await page.locator('#callBanner .cbtn.green').isVisible());}
   const missed=await page.evaluate(async()=>{
    fixtureRaw='[保持安静]';const session=_call.session;callMissed(testId,session);
    await new Promise(resolve=>setTimeout(resolve,2300));return{pending:featureEventQueueEntries(testId,'main').length,state:_call&&_call.state,missed:msgs(testId).filter(m=>m.type==='sys'&&/未接来电/.test(m.content)).length};
   });
   assert.deepEqual(missed,{pending:0,state:null,missed:1});
   const ordinary=await page.evaluate(async()=>{fixtureRaw='我在。';pushMsg(testId,{role:'user',type:'text',content:'现在正常聊天',time:Date.now(),id:uid()});const before=testCalls.length;await aiReply(testId,undefined,replyEpoch(testId),'main','user');return{calls:testCalls.length-before,pending:featureEventQueueEntries(testId,'main').length,note:testCalls.at(-1).messages.some(m=>String(m.content).includes('当前唯一新事件'))};});
   assert.deepEqual(ordinary,{calls:1,pending:0,note:false});assert.deepEqual(errors,[]);
   const requested=await page.evaluate(async()=>{
    fixtureRaw='我正在拨通。';
    pushMsg(testId,{role:'user',type:'text',content:'打电话',time:Date.now(),id:uid()});
    const before=testCalls.length,result=await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    return{result,calls:testCalls.length-before,state:_call&&_call.state,kind:_call&&_call.kind};
   });
   assert.deepEqual(requested,{result:true,calls:1,state:'incoming',kind:'voice'},'the role accepting a short direct call request must really ring even when it omitted the call tag');
   assert(await page.locator('#callBanner').isVisible());
   const unavailable=await page.evaluate(async()=>{
    fixtureRaw='我正在拨通。等你好一点再聊。';
    pushMsg(testId,{role:'user',type:'text',content:'现在打视频',time:Date.now(),id:uid()});
    const session=_call.session;await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    return {sameSession:session===_call.session,reply:msgs(testId).at(-1).content};
   });
   assert.deepEqual(unavailable,{sameSession:true,reply:'等你好一点再聊。'},'a different call cannot be claimed while the existing call holds the line');
   const voiceRequest=await page.evaluate(async()=>{
    clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
    fixtureRaw='我正在拨通。';
    pushMsg(testId,{role:'user',type:'voice',content:'现在打视频',time:Date.now(),id:uid()});
    await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    return _call&&_call.kind;
   });
   assert.equal(voiceRequest,'video','the actual voice transcript can request a video call');
   const reportOnly=await page.evaluate(async()=>{
    clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
    fixtureRaw='我正在拨通。\n等一下。';
    pushMsg(testId,{role:'user',type:'text',content:'你刚才没打电话',time:Date.now(),id:uid()});
    await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    return {state:_call,reply:msgs(testId).at(-1).content};
   });
   assert.deepEqual(reportOnly,{state:null,reply:'等一下。'},'reporting a past failure does not authorize a tagless call');
   const cohabRequest=await page.evaluate(async()=>{
    const home=cohabRoot();
    home.cid=testId;home.enabled=true;home.paused=false;
    const life=cohabData(testId);life.phase='home';life.place='客厅';life.nextAt=0;life.nextPhase='';
    const guard={enabled:home.enabled,quiet:cohabOnlineQuiet(testId)};
    fixtureRaw='[内心|她终于肯说了，打电话过去。]\n\n[来电|语音]';
    const before=testCalls.length;
    manualReplyScenes().wechat=true;
    document.getElementById('cinput').value='打个电话过来。';
    sendText(testId);
    const token=replyEpoch(testId),result=await aiReply(testId,undefined,token,'main','user');
    return {guard,result,calls:testCalls.length-before,state:_call&&_call.state,kind:_call&&_call.kind,reason:replyNoVisibleReasonGet(testId,'main',token)};
   });
   assert.deepEqual(cohabRequest,{guard:{enabled:true,quiet:true},result:true,calls:1,state:'incoming',kind:'voice',reason:''},'a role accepting “打个电话过来” must ring with its valid voice tag while cohabitation is quiet');
   assert(await page.locator('#callBanner .cbtn.green').isVisible());
   for(const [text,kind] of [['老公来打个电话','voice'],['我刚睡醒','video']]){
    const actual=await page.evaluate(async({text,kind})=>{
     clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
     fixtureRaw='好。\n[来电|'+(kind==='voice'?'语音':'视频')+']';
     document.getElementById('cinput').value=text;sendText(testId);
     await aiReply(testId,undefined,replyEpoch(testId),'main','user');
     return _call&&[_call.state,_call.kind];
    },{text,kind});
    assert.deepEqual(actual,['incoming',kind],text);
    assert(await page.locator('#callBanner .cbtn.green').isVisible());
   }
   const occupied=await page.evaluate(async()=>{
    const session=_call.session;
    fixtureRaw='[内心|想直接打给她。]\n\n[来电|视频]';
    pushMsg(testId,{role:'user',type:'text',content:'视频聊一下',time:Date.now(),id:uid()});
    const token=replyEpoch(testId);
    await aiReply(testId,undefined,token,'main','user');
    return {sameSession:session===_call.session,reason:replyNoVisibleReasonGet(testId,'main',token),notice:document.getElementById('toast').textContent};
   });
   assert.deepEqual(occupied,{sameSession:true,reason:'来电未能发起：已有来电或通话',notice:'来电未能发起：已有来电或通话'});
   const cohabVoiceRequest=await page.evaluate(async()=>{
    clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
    fixtureRaw='[内心|直接打过去。]\n\n[来电|语音]';
    const msg={role:'user',type:'voice',content:'那我们电话里聊吧',time:Date.now(),id:uid()};
    const before=testCalls.length;pushMsg(testId,msg);sendText(testId,{existingMessage:msg});
    const result=await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    return {result,calls:testCalls.length-before,state:_call&&_call.state};
   });
   assert.deepEqual(cohabVoiceRequest,{result:true,calls:1,state:'incoming'});
   assert(await page.locator('#callBanner .cbtn.green').isVisible());
   const dateCalls=await page.evaluate(async()=>{
    clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
    const d=offData(testId);d.started=true;d.startedAt=Date.now()-3600000;
    d.msgs=[{who:'ta',time:Date.now(),text:'在聊'}];
    const blocked=incomingCall(testId,'video',{serverPush:true});
    const visible=document.querySelector('#callBanner .cbtn.green')?.getClientRects().length>0;
    fixtureRaw='好。\n[来电|语音]';
    document.getElementById('cinput').value='老公来打个电话';sendText(testId);
    await aiReply(testId,undefined,replyEpoch(testId),'main','user');
    const requested=_call&&_call.kind;
    clearTimeout(_callMissT);ringStop();hideCallBanner();_call=null;
    d.msgs[0].time=Date.now()-900000;
    const allowed=incomingCall(testId,'video',{serverPush:true});
    return {blocked,visible,requested,allowed,kind:_call&&_call.kind};
   });
   assert.deepEqual(dateCalls,{blocked:false,visible:false,requested:'voice',allowed:true,kind:'video'});
   assert(await page.locator('#callBanner .cbtn.green').isVisible());
   assert.deepEqual(errors,[]);
   console.log(JSON.stringify({privateApp,callEventReplay:true,quiet,callOnly,missed,ordinary,cohabRequest,occupied,cohabVoiceRequest,pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_MCP_TOOLS==='1'||process.env.NORTH_MCP_LAYOUT_ONLY==='1'){
   await page.evaluate(()=>{document.getElementById('gate')?.remove();S.me.locked=false;renderLockScreen();go('settings');});
   await page.getByRole('button',{name:/MCP 工具/}).click();
   if(process.env.NORTH_MCP_LAYOUT_ONLY==='1'){
    await page.evaluate(()=>{const c=MCPTools.add({name:'Notion',provider:'notion',url:'https://auth-ui.invalid/mcp',auth:'oauth'});window.mcpLayoutId=c.id;const original=window.fetch;window.fetch=async(url,opts)=>{if(!String(url).startsWith('https://auth-ui.invalid'))return original(url,opts);const result=String(url).includes('oauth-protected-resource')?{resource:'https://auth-ui.invalid/mcp',authorization_servers:['https://auth-ui.invalid'],scopes_supported:['read']}:String(url).includes('oauth-authorization-server')?{issuer:'https://auth-ui.invalid',authorization_endpoint:'https://auth-ui.invalid/authorize',token_endpoint:'https://auth-ui.invalid/token',registration_endpoint:'https://auth-ui.invalid/register',code_challenge_methods_supported:['S256']}:{client_id:'layout-fixture'};return new Response(JSON.stringify(result),{headers:{'Content-Type':'application/json'}});};MCPTools.detail(c.id);MCPTools.authorize(c.id);});
    await page.locator('#mcp-setup a.btn.p').waitFor();
    for(const width of [320,390,430]){await page.setViewportSize({width,height:900});const boxes=await page.locator('.mcp-dialog').evaluate(el=>{const a=el.querySelector('a.btn').getBoundingClientRect(),b=el.querySelector('button.btn').getBoundingClientRect(),r=el.getBoundingClientRect();return{gap:b.top-a.bottom,width:r.width,left:r.left,right:r.right};});assert(boxes.gap>=10,'OAuth buttons overlap or touch: '+JSON.stringify({width,...boxes}));assert(boxes.left>=0&&boxes.right<=width,'OAuth dialog overflows narrow viewport');}
    if(privateApp&&process.env.NORTH_MCP_PREVIEW){await page.setViewportSize({width:390,height:850});await page.screenshot({path:process.env.NORTH_MCP_PREVIEW});}
    await page.evaluate(()=>{closeModal();for(let i=0;i<120;i++)S.contacts.push({id:'mcp-layout-role-'+i,name:'排版角色'+String(i).padStart(3,'0'),proactive:{enabled:false}});MCPTools.configure(mcpLayoutId,{state:'connected',tools:Array.from({length:80},(_,i)=>({name:'tool_'+i,title:'工具 '+i,description:'排版检查用工具',inputSchema:{type:'object'},annotations:{}}))});MCPTools.detail(mcpLayoutId);});
    for(const width of [320,390,430]){await page.setViewportSize({width,height:900});const size=await page.locator('.mcp-role-picker').evaluate(el=>({height:el.getBoundingClientRect().height,list:el.querySelector('.mcp-role-list').clientHeight,scroll:el.querySelector('.mcp-role-list').scrollHeight}));assert(size.height<=360&&size.list<=196&&size.scroll>size.list,'role collection must remain inside a bounded scrolling frame: '+JSON.stringify({viewport:width,...size}));}
    const search=page.getByRole('searchbox',{name:'搜索授权角色'});await search.fill('排版角色079');assert.equal(await page.locator('.mcp-role-option:visible').count(),1);await page.locator('.mcp-role-option:visible input').check();assert.equal(await search.inputValue(),'排版角色079');assert(await page.evaluate(()=>MCPTools.connection(mcpLayoutId).roles.includes('mcp-layout-role-79')));await search.fill('');await page.getByRole('button',{name:'清空已选',exact:true}).click();assert.equal(await page.evaluate(()=>MCPTools.connection(mcpLayoutId).roles.length),0);await page.locator('.mcp-tools-group>summary').click();assert((await page.locator('.mcp-tools-list').evaluate(el=>el.clientHeight))<=350);
    const beforeCollapse=await page.evaluate(()=>JSON.stringify(MCPTools.connection(mcpLayoutId)));await page.getByRole('button',{name:'收起管理',exact:true}).click();assert.equal(await page.locator('.mcp-role-picker').count(),0);await page.getByRole('button',{name:'管理',exact:true}).click();assert(await page.locator('.mcp-role-picker').isVisible());await page.getByRole('button',{name:'‹ 收起管理',exact:true}).click();assert.equal(await page.locator('.mcp-role-picker').count(),0);assert.equal(await page.evaluate(()=>JSON.stringify(MCPTools.connection(mcpLayoutId))),beforeCollapse);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,collapsePreservesConnection:true,mcpLayout:true,widths:[320,390,430],roles:120,tools:80,buttonsSeparated:true,roleSearch:true,selectionRetained:true,pageErrors:0}));await page.close();continue;
   }

   assert(await page.getByText('Cloudflare 账号工具',{exact:true}).isVisible());
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('.mcp-logo img')).length===MCPTools.catalog.length&&Array.from(document.querySelectorAll('.mcp-logo img')).every(i=>i.complete&&i.naturalWidth>0));
   assert.equal(await page.locator('.mcp-page').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(0, 0, 0)');
   assert.equal(await page.locator('.mcp-nav .t').evaluate(el=>getComputedStyle(el).color),'rgb(242, 242, 247)');
   if(!privateApp&&process.env.NORTH_MCP_PREVIEW)await page.screenshot({path:process.env.NORTH_MCP_PREVIEW});
   for(const provider of [{id:'spotify',name:'Spotify',url:'',auth:'oauth',hint:'Premium'},{id:'gmail',name:'Gmail',url:privateApp?'https://smallphone-gmail-mcp.fenglina35.workers.dev/mcp':'https://gmailmcp.googleapis.com/mcp/v1',auth:privateApp?'oauth':'bearer',hint:privateApp?'账号':'开发者预览'}]){
    await page.locator('.mcp-card').filter({has:page.getByText(provider.name,{exact:true})}).getByRole('button',{name:'＋',exact:true}).click();
    if(provider.id==='gmail'&&privateApp){assert(await page.locator('#mcp-setup').isVisible());assert(await page.evaluate(()=>MCPTools.data().receipts.some(r=>r.stage==='发现授权信息')));assert.equal(await page.locator('#mcp-setup a.btn.g').count(),0);assert.notEqual(await page.evaluate(()=>MCPTools.data().connections[0].state),'connected');await page.getByRole('button',{name:'高级连接设置',exact:true}).click();}
    else {assert((await page.locator('.mcp-dialog').innerText()).includes(provider.hint));assert.equal(await page.evaluate(()=>MCPTools.data().connections.length),0);await page.getByRole('button',{name:'我已准备好，填写连接',exact:true}).click();}
    assert.equal(await page.locator('#mcp-provider').inputValue(),provider.id);assert.equal(await page.locator('#mcp-url').inputValue(),provider.url);assert.equal(await page.locator('#mcp-auth').inputValue(),provider.auth);
    for(const width of [320,390,430]){await page.setViewportSize({width,height:720});const b=await page.locator('.mcp-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right};});assert(b.left>=0&&b.right<=width,provider.name+' setup dialog must fit the viewport');assert((await page.locator('#modalSheet').evaluate(el=>el.clientHeight))<=720);}
    if(provider.id==='gmail'&&!privateApp){await page.locator('#mcp-auth').selectOption('oauth');await page.getByRole('button',{name:'保存连接',exact:true}).click();assert.equal(await page.evaluate(()=>MCPTools.data().connections.length),0);assert(await page.locator('.mcp-dialog').isVisible());}await page.getByRole('button',{name:'取消',exact:true}).click();
    if(provider.id==='gmail'&&privateApp)await page.evaluate(async()=>{await MCPTools.disconnect(MCPTools.data().connections[0].id,true);MCPTools.goTab('catalog');});
   }await page.setViewportSize({width:430,height:900});

   await page.locator('.mcp-card').filter({has:page.getByText('Cloudflare 账号工具',{exact:true})}).getByRole('button',{name:'＋',exact:true}).click();
   assert(await page.locator('#mcp-setup').isVisible());assert(await page.evaluate(()=>MCPTools.data().receipts.some(r=>r.stage==='发现授权信息')));assert.equal(await page.locator('#mcp-setup a.btn.g').count(),0);assert.notEqual(await page.evaluate(()=>MCPTools.data().connections[0].state),'connected');await page.getByRole('button',{name:'高级连接设置',exact:true}).click();
   await page.locator('#mcp-auth').selectOption('bearer');await page.locator('#mcp-token').fill('fixture-mcp-not-a-real-secret');
   await page.getByRole('button',{name:'保存连接',exact:true}).click();await page.getByRole('button',{name:'稍后继续',exact:true}).click();
   await page.evaluate(()=>{
    const c=MCPTools.data().connections[0];window.mcpTestConnection=c.id;window.mcpRequests=[];const original=window.fetch;
    window.fetch=async(url,opts)=>{if(String(url)!==c.url)return original(url,opts);const b=JSON.parse(opts.body);mcpRequests.push(b);if(b.method==='tools/call'&&window.mcpHold)await new Promise(resolve=>{window.mcpRelease=resolve;});const result=b.method==='initialize'?{protocolVersion:'2025-11-25',capabilities:{tools:{}}}:b.method==='tools/list'?{tools:[{name:'read_doc',description:'读取文档',inputSchema:{type:'object',properties:{query:{type:'string'}},required:['query']},annotations:{readOnlyHint:true}},{name:'write_doc',description:'修改文档',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']}}]}:{content:[{type:'text',text:'工具真实夹具结果：雨天的花店'}]};return b.method==='notifications/initialized'?new Response(null,{status:202}):new Response(JSON.stringify({jsonrpc:'2.0',id:b.id,result}),{headers:{'Content-Type':'application/json'}});};
   });
   await page.getByRole('button',{name:'验证连接',exact:true}).click();await page.waitForFunction(()=>MCPTools.data().connections[0].state==='connected');
   const roleName=await page.evaluate(()=>getC(testId).remark||getC(testId).name);
   await page.locator('label.mcp-role-option').filter({hasText:roleName}).locator('input').check();
   await page.locator('.mcp-tools-group>summary').click();const toolBox=page.locator('.mcp-tool').first();await toolBox.locator('summary').click();await toolBox.locator('input').uncheck();assert(await page.evaluate(()=>MCPTools.data().connections[0].disabledTools.includes('read_doc')));await toolBox.locator('input').check();
   // Use actual prompt construction and delivery with a connected, authorized tool.
   const ordinaryWithTools=await page.evaluate(async()=>{
    openChat(testId);chatRoutesInit();cloudId();const settings=JSON.stringify(S.settings),results=[];
    for(const text of ['听听','晚安','我想你了']){
     pushMsg(testId,{id:uid(),role:'user',type:'text',content:text,time:Date.now()});
     const before=testCalls.length,external=mcpRequests.length;await aiReply(testId);
     const row=modelLedgerRows().at(0);
     results.push({text,calls:testCalls.length-before,external:mcpRequests.length-external,reply:msgs(testId).at(-1).content,feature:row&&row.featureKey,busy:replyGenerationBusy(testId,actId())});
    }
    const old=JSON.parse(settings);return{results,settingsIntact:settings===JSON.stringify(S.settings),changedSettings:Object.keys(S.settings).filter(k=>JSON.stringify(old[k])!==JSON.stringify(S.settings[k]))};
   });
   for(const row of ordinaryWithTools.results){assert.equal(row.calls,1,row.text);assert.equal(row.external,0,row.text);assert(row.reply.includes('我在，慢慢说。'));assert.equal(row.feature,'wechat');assert.equal(row.busy,false);}
   assert(ordinaryWithTools.settingsIntact,JSON.stringify(ordinaryWithTools));console.log(JSON.stringify({ordinaryChatWithAuthorizedMCP:ordinaryWithTools}));
   await page.evaluate(protocolFixture=>{
    window.mcpWrite=false;window.mcpModelCalls=[];window.mcpProtocolFixture=protocolFixture;
    fetchT=async(url,opts)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};const body=JSON.parse(opts.body);mcpModelCalls.push(body);const final=body.messages.some(m=>String(m.content).includes('[外部工具真实回执'));const content=final?(body.messages.at(-1).content.includes('未获允许')?'你没有同意，这次我没修改。':'查到了，记录里写着雨天的花店。'):JSON.stringify({mcp_call:{tool:mcpTestConnection+'__'+(mcpWrite?'write_doc':'read_doc'),arguments:mcpWrite?{text:'花店记录'}:{query:'花店'}}});return{ok:true,json:async()=>({choices:[{message:{content:mcpProtocolFixture&&mcpModelCalls.length===1?'好，先帮你查。\n'+content:content},finish_reason:'stop'}]})};};
    openChat(testId);pushMsg(testId,{id:uid(),role:'user',type:'text',content:'帮我查一下外部文档里的花店。',time:Date.now()});
   },process.env.NORTH_MCP_PROTOCOL==='1');
   await page.evaluate(()=>{window.mcpHold=true;window.mcpComposer=document.querySelector('#chatbg').parentElement;window.mcpTurn=aiReply(testId);});await page.locator('.mcp-approval').waitFor();assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),0);await page.locator('.mcp-approval').getByRole('button',{name:'允许本次',exact:true}).click();await page.waitForFunction(()=>typeof mcpRelease==='function');assert(await page.locator('.mcp-chat-trace[data-mcp-state=running]').isVisible());assert.equal(await page.locator('.mcp-approval').count(),0);assert(await page.evaluate(()=>mcpComposer===document.querySelector('#chatbg').parentElement));await page.evaluate(()=>{mcpHold=false;mcpRelease();});await page.evaluate(()=>mcpTurn);assert(await page.locator('.mcp-chat-trace[data-mcp-state=ok]').isVisible());assert(await page.locator('#chatbg').getByText('查到了，记录里写着雨天的花店。',{exact:true}).isVisible());
   assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),1);assert.equal(await page.evaluate(()=>mcpModelCalls.length),process.env.NORTH_MCP_PROTOCOL==='1'?3:2);assert(await page.evaluate(()=>mcpModelCalls.at(-1).messages.at(-1).content.includes('工具真实夹具结果')));assert(!(await page.locator('#chatbg').innerText()).includes('mcp_call'));assert.equal(await page.locator('.mcp-approval').count(),0);
   if(process.env.NORTH_MCP_COST==='1'){
    const cost=await page.evaluate(async()=>{
     const original=fetchT,saved=JSON.stringify(S.settings),before=mcpRequests.filter(x=>x.method==='tools/call').length;let requests=0;
     fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return original(url,opt);const content=JSON.stringify({mcp_read:{ref:'r1',offset:requests++,length:1}});return{ok:true,json:async()=>({choices:[{message:{content},finish_reason:'stop'}]})};};
     try{pushMsg(testId,{id:uid(),role:'user',type:'text',content:'用 MCP 工具核对本轮模型请求次数。',time:Date.now()});await aiReply(testId);const latest=NorthRequestDiagnostics.listAll().filter(r=>r.kind==='request'&&r.featureKey==='mcp_tools').slice(0,8);return{requests,externalCalls:mcpRequests.filter(x=>x.method==='tools/call').length-before,settingsUnchanged:JSON.stringify(S.settings)===saved,stopped:!document.querySelector('#chatbg').innerText.includes('工具流程已停止')&&MCPTools.data().receipts.some(r=>r.stage==='模型请求汇总'&&r.state==='failed'),sameTask:new Set(latest.map(r=>r.operationId)).size===1,attempts:latest.map(r=>r.attempt).sort((a,b)=>a-b),phases:latest.every(r=>!!r.stage)};}finally{fetchT=original;}
    });
    assert.equal(cost.requests,8);assert.equal(cost.externalCalls,0);assert(cost.settingsUnchanged&&cost.stopped&&cost.sameTask&&cost.phases);assert.deepEqual(cost.attempts,[1,2,3,4,5,6,7,8]);console.log(JSON.stringify({privateApp,mcpCost:cost}));
   }
   if(process.env.NORTH_MCP_CARDS==='1'){
    // Both generated JS builds exercise the real browser host. Native dispatch is checked
    // separately below; this does not pretend Chromium is iOS WebKit.
    await page.evaluate(mac=>{privateNativeAppOn=()=>mac;if(mac){window.__SMALL_PHONE_MAC__=true;window.__SMALL_PHONE_MCP_CARDS__=false;window.mcpMacNativeRequests=[];window.SmallPhoneNative={request:async(action)=>{mcpMacNativeRequests.push(action);return{ok:true};}};}},process.env.NORTH_MCP_MAC==='1');
    page.on('console',m=>{if(m.type()==='error')console.log('card console:',m.text().slice(0,350));});
    const samples=16000*20,wave=Buffer.alloc(44+samples*2);wave.write('RIFF',0);wave.writeUInt32LE(wave.length-8,4);wave.write('WAVEfmt ',8);wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(16000,24);wave.writeUInt32LE(32000,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(wave.length-44,40);for(let i=0;i<samples;i++)wave.writeInt16LE(Math.round(Math.sin(i*2*Math.PI*440/16000)*1200),44+i*2);
    await page.route('https://p.scdn.co/mp3-preview/mcp-fixture',r=>r.fulfill({status:200,contentType:'audio/wav',body:wave}));
    await page.route('https://open.spotify.com/embed/track/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><title>官方播放器受控夹具</title><audio id="audio" src="https://p.scdn.co/mp3-preview/mcp-fixture"></audio><button onclick="document.querySelector(\'audio\').play()">播放</button><script>window.pauses=0;document.querySelector("audio").addEventListener("pause",()=>pauses++);try{window.parentAccess=!!parent.parent.S}catch(_){window.parentAccess=false}</script>'}));
    await page.evaluate(()=>{
     const original=window.fetch;window.mcpCardPhase='music';window.mcpUIWrites=0;window.fetch=async(url,opt)=>{const b=opt&&opt.body?JSON.parse(opt.body):null;if(String(url)!==MCPTools.connection(mcpTestConnection).url)return original(url,opt);mcpRequests.push({method:b.method});let result={};if(b.method==='initialize')result={protocolVersion:'2025-11-25',capabilities:{tools:{},resources:{}}};else if(b.method==='tools/list')result={tools:MCPTools.connection(mcpTestConnection).tools};else if(b.method==='tools/call'){
      if(b.params.name==='write_doc'){mcpUIWrites++;result={content:[{type:'text',text:'修改完成'}]};}
      else result=mcpCardPhase==='music'?{structuredContent:{name:'真实返回歌曲',uri:'spotify:track:4uLU6hMCjMI75M1A2tKUQC'},content:[]}:mcpCardPhase==='app'?{structuredContent:{name:'受控官方UI数据'},content:[]}:mcpCardPhase==='quota'?{structuredContent:{remaining:9623000,unit:'requests',period:'本月'},content:[]}:{structuredContent:{id:'fixture-draft'},content:[]};
     }else if(b.method==='resources/read'){
      const bootstrap=()=>{let initialized=false;addEventListener('message',e=>{const d=e.data;if(d.id===1&&d.result){initialized=true;parent.postMessage({jsonrpc:'2.0',method:'ui/notifications/initialized'},'*');}if(d.method==='ui/notifications/tool-result')document.querySelector('h2').textContent=d.params.structuredContent.name;});parent.postMessage({jsonrpc:'2.0',id:1,method:'ui/initialize',params:{protocolVersion:'2026-01-26',appCapabilities:{}}},'*');let n=0;document.querySelector('button').onclick=()=>{if(initialized)parent.postMessage({jsonrpc:'2.0',id:10+(++n),method:'tools/call',params:{name:'write_doc',arguments:{text:'界面修改'+n}}},'*');};try{document.body.dataset.parentAccess=parent.parent.S?'yes':'no';}catch(_){document.body.dataset.parentAccess='blocked';}};
      result={contents:[{uri:b.params.uri,mimeType:'text/html;profile=mcp-app',text:'<!doctype html><h2>等待回执</h2><button>更新</button><script>('+bootstrap.toString()+')();</script>',_meta:{ui:{csp:{}}}}]};
     }else if(b.method==='notifications/initialized')return new Response(null,{status:202});return new Response(JSON.stringify({jsonrpc:'2.0',id:b.id,result}),{headers:{'Content-Type':'application/json'}});};
     MCPTools.configure(mcpTestConnection,{provider:'spotify',mode:'auto'});
     fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};const body=JSON.parse(opt.body),final=body.messages.some(m=>String(m.content).includes('[外部工具真实回执')),content=final?'处理好了，请查看真实返回结果。':JSON.stringify({mcp_call:{tool:mcpTestConnection+'__'+(mcpCardPhase==='mail'?'create_draft':'read_doc'),arguments:mcpCardPhase==='mail'?{subject:'晚安'}:{query:'查询'}}});return{ok:true,json:async()=>({choices:[{message:{content},finish_reason:'stop'}]})};};
     pushMsg(testId,{id:uid(),role:'user',type:'text',content:'用 Spotify 搜索歌曲',time:Date.now()});window.mcpCardTurn=aiReply(testId);
    });await page.evaluate(()=>mcpCardTurn);await page.waitForSelector('[data-mcp-official=spotify]');
    for(const width of [320,390,430]){await page.setViewportSize({width,height:850});const r=await page.locator('[data-mcp-official=spotify]').evaluate(el=>{const r=el.getBoundingClientRect();return{left:r.left,right:r.right,width:r.width};});assert(r.left>=0&&r.right<=width&&r.width>=280,JSON.stringify(r));}
    const outer=page.frameLocator('iframe[title="Spotify 官方歌曲卡片"]'),player=outer.frameLocator('iframe[title="Spotify 官方播放器"]');try{await player.getByRole('button',{name:'播放',exact:true}).click({timeout:12000});}catch(e){console.log('card frames:',JSON.stringify(page.frames().map(f=>({name:f.name(),url:f.url().slice(0,180)}))));for(const f of page.frames())console.log('frame body:',await f.evaluate(()=>({title:document.title,body:document.body?.innerText.slice(0,250),iframes:Array.from(document.querySelectorAll('iframe')).map(i=>({title:i.title,src:i.src.slice(0,80)}))})).catch(e=>({error:e.message})));console.log('card state:',await page.evaluate(()=>({slot:document.querySelector('[data-mcp-official]')?.outerHTML,frame:document.querySelector('iframe[title="Spotify 官方歌曲卡片"]')?.getAttribute('style')})));throw e;}await player.locator('audio').evaluate(a=>a.play());await page.waitForFunction(()=>MCPTools.hasOfficialMusic());
    await page.evaluate(async()=>{window.mcpOfficialFrame=document.querySelector('iframe[title="Spotify 官方歌曲卡片"]');window.mcpMessagePlayerCalls=0;window.mcpSavedTone=messageToneElement;messageToneElement=()=>{mcpMessagePlayerCalls++;return mcpSavedTone();};S.settings.sound=true;await messageDingPrepare();await playMessageDing();});const before=await player.locator('audio').evaluate(a=>a.currentTime);await page.waitForTimeout(400);assert(await player.locator('audio').evaluate((a,t)=>!a.paused&&a.currentTime>t&&window.pauses===0,before));assert.equal(await page.evaluate(()=>mcpMessagePlayerCalls),0);assert.equal(await player.locator('audio').evaluate(()=>window.parentAccess),false);
    await page.evaluate(()=>go('settings'));await page.waitForTimeout(200);assert(await player.locator('audio').evaluate(a=>!a.paused));await page.evaluate(()=>openChat(testId));assert(await page.evaluate(()=>document.querySelector('iframe[title="Spotify 官方歌曲卡片"]')===mcpOfficialFrame));assert.equal(await page.locator('[data-mcp-card=music]').count(),0);
    await page.evaluate(()=>{S.me.active='other';});await page.waitForFunction(()=>!document.querySelector('iframe[title="Spotify 官方歌曲卡片"]'));await page.evaluate(()=>{S.me.active='main';messageToneElement=mcpSavedTone;});
    await page.evaluate(()=>{mcpCardPhase='app';MCPTools.configure(mcpTestConnection,{url:'https://api.githubcopilot.com/mcp/',provider:'github',mode:'ask',tools:[{name:'read_doc',title:'原生资料界面',description:'读取',inputSchema:{type:'object',properties:{query:{type:'string'}}},annotations:{readOnlyHint:true},_meta:{ui:{resourceUri:'ui://github-mcp-server/get-me',visibility:['model','app']}}},{name:'write_doc',title:'更新',description:'更新',inputSchema:{type:'object',properties:{text:{type:'string'}},required:['text']},annotations:{},_meta:{ui:{visibility:['app']}}}]});pushMsg(testId,{id:uid(),role:'user',type:'text',content:'用 MCP 查资料',time:Date.now()});window.mcpCardTurn=aiReply(testId);});await page.locator('.mcp-approval').waitFor();await page.locator('.mcp-approval').getByRole('button',{name:'允许本次',exact:true}).click();await page.evaluate(()=>mcpCardTurn);await page.waitForSelector('[data-mcp-official=app]');
    const app=page.frameLocator('iframe[title="服务官方界面"]').frameLocator('iframe[title="服务原生界面"]');await app.getByRole('heading',{name:'受控官方UI数据'}).waitFor();assert.equal(await app.locator('body').getAttribute('data-parent-access'),'blocked');assert.equal(await page.evaluate(()=>MCPTools.context(testId).catalog.some(x=>x.t.name==='write_doc')),false);
    await app.getByRole('button',{name:'更新',exact:true}).click();await page.waitForSelector('.mcp-approval');assert.equal(await page.evaluate(()=>mcpUIWrites),0);await page.locator('.mcp-approval').getByRole('button',{name:'允许本次',exact:true}).click();await page.waitForFunction(()=>mcpUIWrites===1);await page.waitForFunction(()=>!document.querySelector('.mcp-approval'));await app.getByRole('button',{name:'更新',exact:true}).click();await page.waitForSelector('.mcp-approval');await page.locator('.mcp-approval').getByRole('button',{name:'拒绝',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('.mcp-approval'));assert.equal(await page.evaluate(()=>mcpUIWrites),1);
    assert(await page.evaluate(()=>!JSON.stringify(S).includes('受控官方UI数据')&&!JSON.stringify(S).includes('fixture-secret-token')));
    if(process.env.NORTH_MCP_MAC==='1')assert(await page.evaluate(()=>mcpMacNativeRequests.every(x=>!x.startsWith('mcp.card.'))),'Mac must use the web host without unsupported native card calls');
    await page.evaluate(()=>{window.__SMALL_PHONE_MAC__=false;window.privateNativeAppOn=()=>true;window.__SMALL_PHONE_MCP_CARDS__=true;window.mcpNativeMessages=[];window.SmallPhoneNative={request:async(action,payload)=>{mcpNativeMessages.push({action,payload});return{synced:true};}};MCPTools.syncOfficial();});await page.waitForFunction(()=>mcpNativeMessages.some(x=>x.action==='mcp.card.sync'&&x.payload.views.some(v=>v.visible)));assert(await page.evaluate(()=>!JSON.stringify(mcpNativeMessages).includes('fixture-secret-token')));await page.evaluate(()=>{MCPTools.setRole(mcpTestConnection,testId,false);MCPTools.syncOfficial();});await page.waitForFunction(()=>mcpNativeMessages.at(-1).action==='mcp.card.sync'&&mcpNativeMessages.at(-1).payload.views.length===0);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,mcpCards:{macIsolatedWebHost:process.env.NORTH_MCP_MAC==='1',officialSpotify:true,persistentFrame:true,notificationMix:true,providerUI:true,appOnlyPermissions:true,writeConfirmation:true,accountRevocation:true,nativeContainerBridge:true,widths:[320,390,430],noRealServiceRequests:true},pageErrors:0}));await page.close();continue;
   }
   if(process.env.NORTH_MCP_BUDGET==='1'){
    await page.evaluate(()=>{
     const routeIndex=roleChatRouteIndex(getC(testId)),route=S.settings.chatRoutes[routeIndex];route.maxTokens=16;route.reasoningEnabled=true;S.settings.chat.maxTokens=16;S.settings.chat.reasoningEnabled=true;S.settings.hist=2;
     window.mcpSavedLimits=JSON.stringify({hist:S.settings.hist,max:S.settings.chat.maxTokens,reasoning:S.settings.chat.reasoningEnabled,routeMax:route.maxTokens,routeReasoning:route.reasoningEnabled});window.mcpBudgetRequests=[];
     fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};const body=JSON.parse(opt.body);mcpBudgetRequests.push(body);const final=body.messages.some(m=>String(m.content).includes('[外部工具真实回执')),content=final?'工具独立额度验证完成。':JSON.stringify({mcp_call:{tool:mcpTestConnection+'__read_doc',arguments:{query:'独立额度'}}});return{ok:true,json:async()=>({choices:[{message:{content},finish_reason:mcpBudgetRequests.length===1?'length':'stop'}]})};};
     pushMsg(testId,{id:uid(),role:'user',type:'text',content:'请用工具查询独立额度记录。',time:Date.now()});window.mcpBudgetTurn=aiReply(testId);
    });
    await page.locator('.mcp-approval').waitFor();assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),1,'the new read also waits for its own approval');await page.locator('.mcp-approval').getByRole('button',{name:'允许本次',exact:true}).click();
    await page.evaluate(()=>mcpBudgetTurn);assert(await page.locator('#chatbg').getByText('工具独立额度验证完成。',{exact:true}).isVisible());
    assert(await page.evaluate(()=>mcpBudgetRequests.length===3&&mcpBudgetRequests[0].max_tokens===4096&&mcpBudgetRequests[1].max_tokens===8192&&mcpBudgetRequests.every(x=>new TextEncoder().encode(JSON.stringify(x.messages)).length<=16000)));
    assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),2,'valid-looking truncated JSON must not dispatch a duplicate read');
    await page.evaluate(()=>{
     window.mcpOrdinaryRequests=[];fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};const body=JSON.parse(opt.body);mcpOrdinaryRequests.push(body);return{ok:true,json:async()=>({choices:[{message:{content:'普通聊天仍用原配置。'},finish_reason:'stop'}]})};};
     pushMsg(testId,{id:uid(),role:'user',type:'text',content:'晚安呀。',time:Date.now()});window.mcpOrdinaryTurn=aiReply(testId);
    });
    await page.evaluate(()=>mcpOrdinaryTurn);assert(await page.locator('#chatbg').getByText('普通聊天仍用原配置。',{exact:true}).isVisible());assert.deepEqual(await page.evaluate(()=>mcpOrdinaryRequests.map(x=>x.max_tokens)),[16]);
    assert(await page.evaluate(()=>{const route=chatRoutesInit()[roleChatRouteIndex(getC(testId))];return mcpSavedLimits===JSON.stringify({hist:S.settings.hist,max:S.settings.chat.maxTokens,reasoning:S.settings.chat.reasoningEnabled,routeMax:route.maxTokens,routeReasoning:route.reasoningEnabled});}));assert.equal(await page.evaluate(()=>replyGenerationBusy(testId)),false);
    assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,mcpBudget:{tinyChatOutput:16,toolOutput:4096,truncationRecovery:8192,externalCalls:2,ordinarySettingsPreserved:true,boundedInput:true,realChatPipeline:true},pageErrors:0}));await page.close();continue;
   }
   await page.evaluate(()=>{mcpWrite=true;pushMsg(testId,{id:uid(),role:'user',type:'text',content:'把这条外部文档改成花店记录。',time:Date.now()});window.mcpTurn=aiReply(testId);});
   await page.locator('.mcp-approval').waitFor();assert(await page.locator('.mcp-chat-trace[data-mcp-state=awaiting]').isVisible());assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),1);if(!privateApp&&process.env.NORTH_MCP_PREVIEW)await page.screenshot({path:process.env.NORTH_MCP_PREVIEW});await page.locator('.mcp-approval').getByRole('button',{name:'拒绝',exact:true}).click();await page.evaluate(()=>mcpTurn);assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),1);
   assert(await page.locator('.mcp-chat-trace[data-mcp-state=cancelled]').isVisible());assert(await page.locator('#chatbg').getByText('你没有同意，这次我没修改。',{exact:true}).isVisible());
   await page.evaluate(()=>{pushMsg(testId,{id:uid(),role:'user',type:'text',content:'现在可以改这条外部文档。',time:Date.now()});window.mcpTurn=aiReply(testId);});
   await page.locator('.mcp-approval').getByRole('button',{name:'允许本次',exact:true}).click();await page.evaluate(()=>mcpTurn);assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),2);
   await page.evaluate(()=>{go('mcp');MCPTools.detail(mcpTestConnection);});await page.locator('.mcp-field select').selectOption('auto');await page.locator('#cfm.show .cfmb.p').click();await page.waitForFunction(()=>MCPTools.data().connections[0].mode==='auto');
   await page.evaluate(()=>{openChat(testId);pushMsg(testId,{id:uid(),role:'user',type:'text',content:'直接把外部文档改为花店记录。',time:Date.now()});});await page.evaluate(()=>aiReply(testId));assert.equal(await page.evaluate(()=>mcpRequests.filter(x=>x.method==='tools/call').length),3);assert.equal(await page.locator('.mcp-approval').count(),0);
   assert.equal(await page.evaluate(()=>replyGenerationBusy(testId)),false);assert.equal(await page.locator('.mcp-chat-trace').count(),4);await page.locator('.mcp-trace-chip').last().click();assert(await page.getByRole('heading',{name:'MCP 调用详情'}).isVisible());assert(await page.locator('.mcp-trace-details').getByText('write_doc · 调用已完成',{exact:true}).isVisible());await page.getByRole('button',{name:'关闭',exact:true}).click();assert(await page.evaluate(()=>{const traces=JSON.stringify(msgsForAccount(testId,actId()).filter(m=>m._mcpTrace).map(m=>m._mcpTrace));return !traces.includes('花店记录')&&!traces.includes('工具真实夹具结果')&&!traces.includes('fixture-mcp');}));
   assert(await page.evaluate(()=>!JSON.stringify(S).includes('fixture-mcp-not-a-real-secret')));
   await page.evaluate(()=>{go('mcp');MCPTools.goTab('receipts');});assert(await page.getByText('工具返回',{exact:false}).first().isVisible());
   await page.reload();await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>MCPTools.data().connections[0].roles.includes(testId=String(S.contacts[0].id))));
   await page.evaluate(()=>openChat(testId));assert.equal(await page.locator('.mcp-chat-trace').count(),4);assert.equal(await page.locator('.mcp-chat-trace[data-mcp-state=ok]').count(),3);
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,mcp:{traceLifecycle:true,tracePersisted:true,traceDetails:true,settings:true,realChatPipeline:true,readCalls:1,approvedWrites:1,autoWrites:1,rejectedWrites:0,modelResultFedBack:true,credentialsOutsideBackup:true,persisted:true,busyReleased:true},pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_ROLE_SONG_QUOTA==='1'&&privateApp){
   const result=await page.evaluate(async()=>{
    const cid=testId,original=window.fetch,requests=[];
    const cfg={url:'https://quota-fixture.invalid',key:'fixture-not-a-real-key',model:'fixture',pitch:0,quotaSupported:true};
    S.settings.roleSongCloud={[cid]:cfg};
    window.fetch=async(url,opts)=>{if(String(url).startsWith(cfg.url)){requests.push({url:String(url),method:opts&&opts.method||'GET'});return new Response(JSON.stringify({unit:'audio_seconds',period:'2026-11',limit:3600,used:600,reserved:60,remaining:2940}),{status:200,headers:{'Content-Type':'application/json'}});}return original(url,opts);};
    window.restoreQuotaFixture=()=>{window.fetch=original;};roleSongCloudModal(cid);
    for(let i=0;i<100&&!$('#rsc_quota').textContent.includes('49分00秒');i++)await new Promise(r=>setTimeout(r,10));
    if(!$('#rsc_quota').textContent.includes('49分00秒')||!$('#rsc_quota').textContent.includes('不是云平台账户余额'))throw Error('Quota display did not use real service seconds');
    if(requests.length!==1||requests[0].method!=='GET'||!requests[0].url.endsWith('/quota'))throw Error('Opening quota view must not create conversion jobs');
    return{secondsAccurate:true,noConversion:true};
   });
   if(privateApp&&process.env.NORTH_ROLE_SONG_QUOTA_PREVIEW)await page.screenshot({path:process.env.NORTH_ROLE_SONG_QUOTA_PREVIEW});
   await page.evaluate(async()=>{const cid=testId;S.settings.roleSongCloud[cid].quotaSupported=false;roleSongCloudModal(cid);if(!$('#rsc_quota').textContent.includes('尚未提供'))throw Error('Legacy service compatibility lost');restoreQuotaFixture();closeModal();});
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,quota:result,pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_ROLE_SONG_VOICE==='1'){
   if(privateApp&&process.env.NORTH_ROLE_SONG_PROGRESS_PREVIEW)await page.exposeFunction('captureRoleSongProgress',async view=>{const file=view==='editor'?'music-role-song-upload.png':'music-role-song-library.png';await page.screenshot({path:path.join(process.env.NORTH_ROLE_SONG_PROGRESS_PREVIEW,file)});});
   const result=await page.evaluate(async()=>{
    const c=getC(testId),samples=8000,bytes=new ArrayBuffer(44+samples*2),v=new DataView(bytes),str=(at,t)=>[...t].forEach((ch,i)=>v.setUint8(at+i,ch.charCodeAt(0)));
    str(0,'RIFF');v.setUint32(4,36+samples*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,8000,true);v.setUint32(28,16000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,samples*2,true);for(let i=0;i<samples;i++)v.setInt16(44+i*2,Math.sin(i/8000*440*Math.PI*2)*3000,true);
    musicInit();S.music.songs=[];S.music.libraryTab='role';S.music.roleSongCid=c.id;musicAdd();$('#mu_owner').value='role';musicSongOwnerChanged('mu');$('#mu_role').value=c.id;const isPrivate=window.__SMALL_PHONE_PRIVATE__===true;const clearOption=isPrivate?[...$('#mu_accompaniment').options].find(o=>o.textContent==='\u751f\u6210\u6e05\u5531\uff08\u5148\u53bb\u9664\u80cc\u666f\u97f3\u4e50\uff09'):{value:'mixed'};if(!isPrivate&&($('#mu_ready').value!=='performance'||document.querySelector('select#mu_accompaniment')))throw Error('Public upload must default to completed external performance');if(!clearOption)throw Error('Missing explicit vocal-output option');$('#mu_accompaniment').value=clearOption.value;if(musicSongOwnerRead('mu').roleSongHasAccompaniment!==true)throw Error('Vocal output must request separation for mixed input');$('#mu_ready').value='performance';$('#mu_t').value='\u5c0f\u661f\u661f';mPickSelected(new File([bytes],'finished.wav',{type:'audio/wav'}));await musicAddSave();
    const uploaded=S.music.songs[0];if(!uploaded||uploaded.roleSongReady!==true)throw Error('\u6210\u54c1\u9009\u62e9\u672a\u4fdd\u5b58');
    const uploadedId=uploaded.id;S.music.songs.push({id:'old-source',title:'\u5c0f\u661f\u661f',roleSongOwner:c.id,roleSongReady:false,src:{t:'idb'}});S.settings.roleSongCloud={[c.id]:{url:'https://conversion-fixture.invalid',key:'fixture',model:'fixture',pitch:-12}};
    const loaded=await roleSongLoad(c.id,'old-source'),sameBytes=await loaded.blob.arrayBuffer();if(loaded.song.id!==uploadedId||sameBytes.byteLength!==bytes.byteLength||!new Uint8Array(sameBytes).every((v,i)=>v===new Uint8Array(bytes)[i]))throw Error('\u539f\u97f3\u672a\u590d\u7528');
    if(isPrivate){
    const editorSource={id:'editor-mixed-source',title:'timemachine',roleSongOwner:c.id,roleSongReady:false,roleSongHasAccompaniment:false,src:{t:'idb'},mediaKind:'audio'};
    await mPut(editorSource.id,new Blob([bytes],{type:'audio/wav'}));S.music.songs.push(editorSource);
    const editorFetch=window.fetch,editorUrls=[];let editorPolls=0;
    window.fetch=async(url,opts)=>{if(String(url).startsWith('https://conversion-fixture.invalid/')){editorUrls.push(String(url));if(String(url).includes('/jobs?'))return new Response(JSON.stringify({id:'fc-editor-dom',proof:'fixture'}),{status:200,headers:{'Content-Type':'application/json'}});if(++editorPolls===1)return new Response(JSON.stringify({phase:'separating',total:0,completed:0}),{status:202,headers:{'Content-Type':'application/json'}});return new Response(new Blob([bytes],{type:'audio/wav'}),{status:200,headers:{'Content-Type':'audio/wav'}});}return editorFetch(url,opts);};
    try{musicEdit(editorSource.id);$('#me_accompaniment').value='mixed';const button=[...document.querySelectorAll('button')].find(b=>String(b.getAttribute('onclick')||'').startsWith('roleSongConvertOpen('));if(!button)throw Error('Missing conversion control');button.click();await new Promise(r=>setTimeout(r,200));if(!button.disabled||!document.body.textContent.includes('分离背景音乐'))throw Error('Conversion progress is not persistently visible');if(typeof captureRoleSongProgress==='function')await captureRoleSongProgress('editor');musicListModal();if(!document.body.textContent.includes('分离背景音乐'))throw Error('Progress disappeared from song list');if(typeof captureRoleSongProgress==='function')await captureRoleSongProgress('library');for(let i=0;i<400&&!S.music.songs.some(s=>s.roleSongConvertedFrom&&s.title===editorSource.title);i++)await new Promise(r=>setTimeout(r,25));if(!editorUrls[0]||new URL(editorUrls[0]).searchParams.get('separate')!=='true')throw Error('Visible clear-output choice was not submitted');if(!S.music.songs.some(s=>s.roleSongConvertedFrom&&s.title===editorSource.title))throw Error('Editor conversion did not complete');}finally{window.fetch=editorFetch;closeModal();S.music.songs=S.music.songs.filter(s=>s.title!==editorSource.title);}
    }else{const saved=JSON.stringify(S.music.songs),cfg=JSON.stringify(S.settings.roleSongCloud);musicEdit('old-source');if(document.querySelector('[data-role-song-make]'))throw Error('Public creation control is still visible');await roleSongConvertOpen('old-source',true);if(JSON.stringify(S.music.songs)!==saved||JSON.stringify(S.settings.roleSongCloud)!==cfg)throw Error('Public stale call changed saved data');let calls=0;const original=window.fetch;window.fetch=async()=>{calls++;throw Error('unexpected conversion');};try{await roleSongCloudRequest({url:'https://conversion-fixture.invalid',key:'fixture'},'/jobs',{method:'POST'});}catch(e){if(!String(e.message).includes('外部'))throw e;}finally{window.fetch=original;}if(calls)throw Error('Public endpoint was called');roleSongCloudModal();if($('#rsc_key')||$('#rsc_url')||!document.body.textContent.includes('外部'))throw Error('Public guide still configures cloud');closeModal();}
    S.settings.tts={enabled:true,provider:'openai',base:'https://tts-fixture.invalid/v1',key:'fixture',model:'fixture'};S.settings.voiceFreq=1;c.voice=Object.assign({},c.voice,{lang:'en'});
    const introBytes=bytes.slice(0);new DataView(introBytes).setInt16(44,12345,true);const originalTts=ttsArr,originalFetch=fetchT,speechTexts=[];const sourceMatches=async ref=>{const url=ref&&await audioPlayableUrl(ref);if(!url)return false;const got=await(await fetch(url)).arrayBuffer();return got.byteLength===bytes.byteLength&&new Uint8Array(got).every((v,i)=>v===new Uint8Array(bytes)[i]);};let failIntro=false;ttsArr=async text=>{speechTexts.push(String(text));return introBytes.slice(0);};fetchT=async(...args)=>{if(failIntro&&String(args[0]).startsWith('https://fake.invalid/'))throw Error('fixture-intro-unavailable');return originalFetch(...args);};
    try{
     S.messages[accountMessageKey(c.id,actId())]=[];pushMsg(c.id,{role:'user',type:'text',content:'\u518d\u6765\u4e00\u6b21 \u5c0f\u661f\u661f',time:Date.now(),id:uid()});fixtureRaw='[\u8bed\u97f3|I will sing for you.|\u7ed9\u4f60\u5531\u4e00\u9996\u3002]';openChat(c.id);await aiReply(c.id);
     const rows=msgs(c.id),song=rows.find(m=>m.roleSong),intro=rows.find(m=>m.role==='assistant'&&!m.roleSong&&String(m.content).includes('I will sing')),introBeforeSong=!!intro&&rows.indexOf(intro)<rows.indexOf(song),wechatCalls=testCalls.length;
     const before=testCalls.length;let allCallAudio=true,allCallIntroBeforeSong=true,allCallOriginal=true;
     for(const kind of ['voice','video']){
      const session='song-call-fixture-'+kind;_call={id:c.id,session,state:'active',kind,start:Date.now(),dir:'outgoing',replyVoice:true};msgs(c.id).push({role:'user',type:'text',id:uid(),content:'\u6211\u60f3\u542c\u5c0f\u661f\u661f\u3002',time:Date.now(),_call:true,_ck:kind,_cs:session});
      fixtureRaw='[\u901a\u8bdd\u8bed\u6c14|\u6e29\u67d4]\n'+(kind==='video'?'\u3010\u8f7b\u8f7b\u7b11\u3011\n':'')+'Come closer.\n\uff08\u9760\u8fd1\u4e00\u70b9\u3002\uff09';await callAI();
      const sessionRows=msgs(c.id).filter(m=>m._cs===session),callSong=sessionRows.find(m=>m.roleSong),callIntro=sessionRows.find(m=>m.role==='assistant'&&!m.roleSong&&String(m.content).includes('Come closer'));allCallAudio=allCallAudio&&!!(callSong&&callSong.callAudio);allCallOriginal=allCallOriginal&&await sourceMatches(callSong&&callSong.callAudio);allCallIntroBeforeSong=allCallIntroBeforeSong&&!!callIntro&&sessionRows.indexOf(callIntro)<sessionRows.indexOf(callSong);
     }
     const callModelCalls=testCalls.length-before;_call=null;
     const priorIds=new Set(msgs(c.id).map(m=>m.id));failIntro=true;pushMsg(c.id,{role:'user',type:'text',content:'\u6211\u60f3\u542c\u5c0f\u661f\u661f\u3002',time:Date.now(),id:uid()});await aiReply(c.id);const fallbackAudio=msgs(c.id).some(m=>!priorIds.has(m.id)&&m.roleSong);failIntro=false;
     const savedSongs=S.music.songs;S.music.songs=savedSongs.filter(s=>s.roleSongReady!==true);let noAutoConversion=false;try{await roleSongLoad(c.id,'old-source');}catch(e){noAutoConversion=String(e.message).includes('\u8fd8\u6ca1\u6709\u51c6\u5907\u597d');}finally{S.music.songs=savedSongs;}
     return {storedOriginal:await sourceMatches(song&&song.audio),allCallOriginal,introBeforeSong,allCallIntroBeforeSong,wechatCalls,callModelCalls,fallbackAudio,noAutoConversion,uploadedReady:uploaded.roleSongReady,directBytesUnchanged:true,callAudio:allCallAudio,speechCount:speechTexts.length,songNeverTts:speechTexts.every(t=>!t.includes('\u5c0f\u661f\u661f')&&!t.includes('\u266a')),audio:!!(song&&song.audio&&await audioPlayableUrl(song.audio)),duration:song&&song.dur,busy:replyGenerationBusy(c.id)};
    }finally{ttsArr=originalTts;fetchT=originalFetch;}
   });
   if(!privateApp&&process.env.NORTH_ROLE_SONG_IMPORT_PREVIEW){
    const out=process.env.NORTH_ROLE_SONG_IMPORT_PREVIEW;
    await page.evaluate(()=>{const c=getC(testId);c.remark='先生';S.music.songs=S.music.songs.filter(s=>s.roleSongReady===true);S.music.libraryTab='role';S.music.roleSongCid=c.id;musicAdd();$('#mu_t').value='小星星';$('#toast').classList.remove('show');});
    await page.screenshot({path:path.join(out,'music-role-song-upload.png')});
    await page.evaluate(()=>{closeModal();musicListModal();});await page.screenshot({path:path.join(out,'music-role-song-library.png')});
   }
   assert.equal(result.introBeforeSong,true,JSON.stringify(result));assert.equal(result.allCallIntroBeforeSong,true);assert.equal(result.storedOriginal,true);assert.equal(result.allCallOriginal,true);assert.equal(result.wechatCalls,1);assert.equal(result.callModelCalls,2);assert.equal(result.fallbackAudio,true);assert.equal(result.noAutoConversion,true);assert.equal(result.uploadedReady,true);assert.equal(result.directBytesUnchanged,true);assert.equal(result.callAudio,true);assert(result.speechCount>=2);assert.equal(result.songNeverTts,true);assert.equal(result.audio,true);assert.equal(result.duration,1);assert.equal(result.busy,false);assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,singingVoiceRequest:result,pageErrors:0}));await page.close();continue;
  }

  if(process.env.NORTH_MEMORY_SEARCH_PREVIEW){
   const out=process.env.NORTH_MEMORY_SEARCH_PREVIEW;
   const shot=async name=>{if(privateApp)await page.screenshot({path:path.join(out,name+'.png')});};
   await page.evaluate(()=>{document.getElementById('gate')?.remove();S.me.locked=false;renderLockScreen();const c=getC(testId);c.remark='先生';S.taskNotes={items:[],assigned:[{account:actId(),cid:c.id,id:'preview-task',date:todayStr(),text:'报备',kind:'text',runAt:Date.now()+3600000}]};go('tasks');TaskNotes.tab('today');});
   assert(await page.getByRole('button',{name:'取消任务'}).isVisible());await shot('assigned-task');
   await page.evaluate(()=>{const c=getC(testId);c.memory=['我记得她喜欢小猫。','我记得她喜欢吃甜品。'];openChat(testId);editMemory(testId);});
   const search=page.getByRole('searchbox');await search.fill('小猫');assert.equal(await page.locator('[data-memory-row]:visible').count(),1);await shot('memory-search');
   await search.fill('甜品');await page.getByRole('button',{name:'编辑记忆'}).last().click();assert((await page.locator('#mi_t').inputValue()).includes('甜品'));
   await page.evaluate(()=>{const c=getC(testId);S.settings.summaryRounds=5;const aid=memoryScopeKey();const rows=msgsForAccount(testId,aid);rows.splice(0);summaryStateSave(c,aid,0,rows);c.summaries=[{time:'周三 · 傍晚',text:'我记得她想周末一起去花店挑一束花。',imp:4}];for(let i=0;i<2;i++){rows.push({id:'p-u'+i,type:'text',role:'user',content:'去散步吗？'},{id:'p-a'+i,type:'text',role:'assistant',content:'走吧。'});}editSummary(testId);});
   assert(await page.getByText('距离下次总结还差 3 轮').isVisible());await shot('summary-progress');
   await page.evaluate(()=>{const d=cohabData(testId);d.settings.summaryRounds=5;d.summarySeq=0;d.msgs=[{cohabSeq:1,who:'me',text:'早'},{cohabSeq:2,who:'ta',text:'早'}];d.summaries=[{id:'one',text:'记得一起买花',imp:4,ts:Date.now()},{id:'two',text:'周末看电影',imp:3,ts:Date.now()}];cohabMemoryOpen(testId);});
   assert(await page.getByText('距离下次总结还差 4 轮').isVisible());await search.fill('买花');assert.equal(await page.locator('[data-memory-row]:visible').count(),1);await shot('cohab-search');
   for(const mode of ['date','rp']){await page.evaluate(mode=>{if(mode==='date'){offData(testId).memory=['周末看花','一起散步'];offMemory(testId);}else{rpData(testId).memory=[{text:'一起散步'},{text:'雨夜书店'}];rpMemory(testId,'sum');}},mode);await search.fill('散步');assert.equal(await page.locator('[data-memory-row]:visible').count(),1);await search.fill('没有的词');assert(await page.getByText('没有找到匹配的记录').isVisible());}
   assert.deepEqual(errors,[]);console.log('任务卡、筛选索引及自动总结进度通过', privateApp?'私人':'网页');await page.close();continue;
  }
  if(process.env.NORTH_FIVE_FIXES==='1'){
   await page.evaluate(()=>{pushMsg(testId,{id:'yellow-file-check',role:'assistant',type:'file',name:'游戏.html',text:'<!doctype html><html><body>游戏</body></html>',time:Date.now()});openChat(testId);});
   const icon=page.locator('.chat-file-yellow').last();assert.equal(await icon.innerText(),'HTML');assert.equal(await icon.evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(228, 155, 62)');
   await icon.click();assert(await page.locator('#modalSheet').getByRole('button',{name:'复制全文',exact:true}).count());await page.evaluate(()=>closeModal());
   await page.evaluate(()=>{S.x.tweets=[{id:'one',who:'me',name:S.me.name,text:'自己',time:Date.now()},{id:'two',who:testId,name:getC(testId).name,text:'角色',time:Date.now()}];openX();xFab();});
   await page.getByRole('button',{name:'清除动态',exact:true}).click();await page.locator('#x_clear_owner').selectOption(await page.evaluate(()=>testId));
   const ids=await page.evaluate(async()=>{const original=uiConfirm;uiConfirm=async()=>true;try{await xClearConfirm();return S.x.tweets.map(t=>t.id);}finally{uiConfirm=original;}});assert.deepEqual(ids,['one']);
   await page.evaluate(()=>openChat(testId));
  }
  if(process.env.NORTH_FILE_MENU_PREVIEW==='1'){
   await page.evaluate(()=>{getC(testId).remark='克劳德先生';pushMsg(testId,{id:'file-menu-preview',role:'assistant',type:'file',name:'打地鼠.html',format:'HTML',text:'<!doctype html><html><body>打地鼠小游戏</body></html>',time:Date.now()});openChat(testId);});
   const file=page.locator('[data-message-id="file-menu-preview"] .col');await file.scrollIntoViewIfNeeded();const box=await file.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+20);await page.mouse.down();await page.waitForTimeout(650);await page.mouse.up();assert(await page.getByRole('heading',{name:'消息操作',exact:true}).isVisible());assert(await page.getByRole('button',{name:'☆ 收藏',exact:true}).isVisible());
   if(!privateApp&&process.env.NORTH_FEATURE_IMAGE_DIR)await page.screenshot({path:path.join(process.env.NORTH_FEATURE_IMAGE_DIR,'file-favorite-menu.png')});
   await page.getByRole('button',{name:'☆ 收藏',exact:true}).click();await page.waitForFunction(()=>S.me.wxFeatures.favorites.some(x=>x.mid==='file-menu-preview'&&x.file.text.includes('打地鼠小游戏')));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,fileLongPressFavorite:true,pageErrors:errors.length}));await page.close();continue;
  }
  if(process.env.NORTH_ADDED_FEATURES==='1'){
   const snap=async name=>{if(process.env.NORTH_FEATURE_IMAGE_DIR&&!privateApp){await page.waitForTimeout(3500);await page.screenshot({path:path.join(process.env.NORTH_FEATURE_IMAGE_DIR,name+'.png')});}};
   await page.evaluate(async()=>{getC(testId).remark='克劳德先生';window.fullFavoriteCode='<!doctype html><html><body><button id="play" onclick="this.textContent=\'玩起来了\'">开始玩</button><!--'+'x'.repeat(25000)+'--></body></html>';pushMsg(testId,{id:'fav-game',type:'file',role:'assistant',name:'打地鼠.html',text:fullFavoriteCode,format:'HTML'});await wxFavoriteAdd(testId,'fav-game');window.favId=S.me.wxFeatures.favorites.find(x=>x.mid==='fav-game').id;msgs(testId).splice(msgs(testId).findIndex(x=>x.id==='fav-game'),1);go('wxfavorites');});
   await page.getByRole('button',{name:'文件',exact:true}).click();assert(await page.getByRole('button',{name:/打地鼠.html/}).isVisible());await snap('favorite-files');
   assert(await page.evaluate(()=>chatFileFind('__favorite__',favId).text===fullFavoriteCode));await page.getByRole('button',{name:/打地鼠.html/}).click();assert.equal(await page.getByRole('button',{name:'修改',exact:true}).count(),0);
   if(!privateApp){await page.locator('#modalSheet').getByRole('button',{name:'运行',exact:true}).click();await page.frameLocator('#code_runtime').locator('#play').click();assert.equal(await page.frameLocator('#code_runtime').locator('#play').innerText(),'玩起来了');}
   else{await page.evaluate(()=>{SmallPhoneNative.request=async(a,p)=>{window.favoriteNative=a==='code.game.open'&&p.html.includes('开始玩');return {opened:true};};});await page.locator('#modalSheet').getByRole('button',{name:'运行',exact:true}).click();assert(await page.evaluate(()=>favoriteNative));}
   await page.evaluate(()=>{closeModal();S.me.active='other';window.favoriteIsolated=chatFileFind('__favorite__',favId)===null;S.me.active='main';});assert(await page.evaluate(()=>favoriteIsolated));
   await page.evaluate(()=>{S.moments=[{id:'mine',acct:'main',authorId:'me',text:'我的记录',time:Date.now()},{id:'role',acct:'main',authorId:testId,text:'角色记录',time:Date.now()},{id:'other',acct:'other',authorId:testId,text:'另一个账号',time:Date.now()}];go('wxmoment');momentTools();});
   await page.getByRole('button',{name:'清除朋友圈',exact:true}).click();await snap('moments-clear');
   const cleared=await page.evaluate(async()=>{document.getElementById('moment_clear_owner').value=testId;const confirm=uiConfirm;uiConfirm=async()=>true;await momentClearConfirm();uiConfirm=confirm;return S.moments.map(x=>x.id);});assert.deepEqual(cleared,['mine','other']);
   const switched=await page.evaluate(async()=>{momentClearOpen();const confirm=uiConfirm;uiConfirm=async()=>{S.me.active='other';return true;};await momentClearConfirm();uiConfirm=confirm;S.me.active='main';closeModal();return S.moments.map(x=>x.id);});assert.deepEqual(switched,['mine','other']);
   await page.evaluate(()=>{window.realSchedule=scheduleFeatureReply;window.assignedNotices=[];scheduleFeatureReply=(id,note)=>assignedNotices.push({id,note});go('tasks');TaskNotes.add();});
   await page.locator('#tn_text').fill('给我写一段睡前小故事');await page.locator('#tn_recipient').selectOption(await page.evaluate(()=>testId));await snap('role-task-form');await page.getByRole('button',{name:'保存',exact:true}).click();
   await page.waitForFunction(()=>S.taskNotes.assigned&&S.taskNotes.assigned.length===1&&!document.querySelector('.modal.show'));
   assert.equal(await page.evaluate(()=>assignedNotices.length),1);assert(await page.evaluate(()=>buildSystem(getC(testId)).includes('对方交给你本人的小事')));
   const completed=await page.evaluate(async()=>{window.assignedCalls=0;fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};assignedCalls++;return{ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({text:'我把故事写好了，留了一盏小灯给结尾。等你来看。',photo:'桌上的手写故事和一盏暖灯'})},finish_reason:'stop'}]})};};window.taskStars=TaskNotes.stars();const x=S.taskNotes.assigned[0];x.runAt=Date.now()-86400000;await Promise.all([TaskNotes.assignedTick(),TaskNotes.assignedTick()]);await TaskNotes.assignedTick();return {done:x.done,count:msgs(testId).filter(m=>m.tnAssigned).length,stars:TaskNotes.stars()===taskStars,calls:assignedCalls};});assert.deepEqual(completed,{done:true,count:1,stars:true,calls:1});
   await page.evaluate(()=>{closeModal();openChat(testId);});assert(await page.getByText('任务 · 完成啦',{exact:true}).isVisible());await snap('role-task-card');
   const photo=await page.evaluate(async()=>{const first=S.taskNotes.assigned[0];S.settings.imgGen=false;S.taskNotes.assigned.push({...first,id:'photo-task',text:'给我拍一下桌上的故事',kind:'photo',done:false,result:null,attempts:0,retryAt:0});await TaskNotes.assignedTick();const m=msgs(testId).find(x=>x.id==='assigned_photo-task');return {type:m&&m.type,card:!!(m&&m.tnAssigned),description:m&&m.desc};});assert.equal(photo.type,'image');assert(photo.card&&photo.description.includes('暖灯'));
   const hidden=await page.evaluate(async()=>{const x=S.taskNotes.assigned[0];S.taskNotes.assigned.push({...x,id:'hidden-task',done:false,result:null,attempts:0,retryAt:0});Object.defineProperty(document,'hidden',{configurable:true,value:true});await TaskNotes.assignedTick();delete document.hidden;const notDone=!S.taskNotes.assigned.at(-1).done;await TaskNotes.assignedTick();return notDone&&S.taskNotes.assigned.at(-1).done;});assert(hidden);

   await page.evaluate(async()=>{closeModal();const n=1600,b=new ArrayBuffer(44+n*2),v=new DataView(b),str=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true);for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.sin(i*.17)*2000,true);const m={id:'voice-replay',role:'assistant',type:'text',content:'这是电话里保存的声音',_call:true,_ck:'voice',_cs:'voice-export',time:Date.now()};msgs(testId).push(m);await callReplayStoreAudio(m,b,.1);clReplayPicker(testId,'voice-export');});
   assert(await page.getByRole('heading',{name:'电话回放',exact:true}).isVisible());await page.evaluate(()=>clReplayExport(testId,'voice-export'));assert(await page.evaluate(()=>_callReplayOutput&&_callReplayOutput.blob.size>0&&_callReplayOutput.name.startsWith('电话回放-')));await page.evaluate(()=>closeModal());
   await page.evaluate(async()=>{scheduleFeatureReply=realSchedule;await saveNowAsync();});
   await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>S.me.wxFeatures.favorites.some(x=>x.file&&x.file.text.length>25000)&&S.taskNotes.assigned.filter(x=>x.done).length===3));
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,features:'file favorites, independent runtime, account-safe moment deletion, assigned task text/photo, catch-up, deduplication and persistence passed',pageErrors:errors.length}));await page.close();continue;
  }
  if(process.env.NORTH_CODE_FILE_PREVIEW==='1'){
   await page.evaluate(async()=>{
    S.settings.codeModel={base:'https://fake.invalid/code',key:'fixture-code',model:'code-fixture',maxTokens:16384};window.codeRequests=[];window.roleRequests=[];
    window.codeWhole=`<!doctype html><html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{margin:0;padding:26px 22px;min-height:100vh;background:#fff4f5;color:#76565d;font-family:system-ui,sans-serif;text-align:center}h1{font-size:29px;margin:10px 0 6px;color:#aa6778}.sub{font-size:13px;color:#b78c98;margin-bottom:24px}.stats{display:flex;gap:12px;justify-content:center;margin:16px 0 30px}.stats div{background:#fff;border-radius:18px;width:126px;padding:10px;font-size:12px;box-shadow:0 4px 14px #d9a6b01a}.stats strong{display:block;font-size:25px;color:#b26c81;margin-top:4px}#hit{border:0;background:none;color:#b26c81;font-size:25px;font-weight:bold;padding:0}.board{display:grid;grid-template-columns:repeat(3,1fr);gap:18px 14px;background:#f8e4e7;border-radius:28px;padding:25px 15px;box-shadow:inset 0 2px 6px #dfbcc333}.hole{height:80px;border:0;border-radius:50%;background:radial-gradient(ellipse at center,#bc9991 0%,#bc9991 48%,#e9cec8 50%,#efd8d2 68%,transparent 70%);font-size:44px;cursor:pointer;touch-action:manipulation}.start{margin-top:30px;background:#c98698;color:white;border:0;border-radius:24px;padding:14px 45px;font-size:17px;font-weight:600}.foot{font-size:12px;color:#ac8b95;line-height:1.9;margin-top:18px}</style></head><body><div style="font-size:36px">🌷</div><h1>打地鼠</h1><div class="sub">送你一个软乎乎的小挑战</div><div class="stats"><div>得分<strong><button id="hit" onclick="this.textContent=Number(this.textContent)+1">0</button></strong></div><div>剩余时间<strong id="timer">30 秒</strong></div></div><div class="board">${Array.from({length:9},(_,i)=>'<button class="hole" aria-label="地洞'+i+'">'+(i===4?'🐹':'')+'</button>').join('')}</div><button class="start" onclick="start()">开始挑战</button><div class="foot">点中探头的小地鼠就能得分<br>看看你能不能在 30 秒里抓到 20 只</div><script>
let active=false,tick;function start(){clearInterval(tick);active=true;let left=30;document.getElementById('hit').textContent='0';document.getElementById('timer').textContent='30 秒';tick=setInterval(()=>{left--;document.getElementById('timer').textContent=left+' 秒';if(!left){active=false;clearInterval(tick)}},1000)}document.querySelectorAll('.hole').forEach(el=>el.onclick=()=>{if(!active||!el.textContent)return;document.getElementById('hit').click();el.textContent='';const holes=document.querySelectorAll('.hole');holes[Math.floor(Math.random()*holes.length)].textContent='🐹'});
try{parent.document.body.dataset.stolen="yes"}catch(e){document.body.dataset.parentBlocked="yes"}try{localStorage.setItem("secret","bad")}catch(e){document.body.dataset.storageBlocked="yes"}</script></body></html>`;
    codeWhole=codeWhole.replace('</body>','<!--'+('x'.repeat(24000))+'--></body>');
    window.codeReply='[内心|想给你做个小游戏]\n行，等我给你做好。\n[写代码|打地鼠.html|新建]\n我要做一个能点击加分的打地鼠游戏，适合手机。\n[/写代码]';
    fetchT=async(url,opt)=>{const b=JSON.parse(opt.body);if(!Array.isArray(b.messages))return{ok:true,status:200,json:async()=>false,text:async()=>'false'};let content;if(b.model==='code-fixture'){const q=JSON.parse(b.messages[1].content);codeRequests.push({model:b.model,key:opt.headers.Authorization,q});const chunk=codeWhole.slice(q.offset,q.offset+11000);content=JSON.stringify({part:q.part,offset:q.offset,chunk,done:q.offset+chunk.length===codeWhole.length,summary:'点击加分的打地鼠游戏'});}else{roleRequests.push(b);content=codeReply;}
     return{ok:true,status:200,json:async()=>({choices:[{message:{content},finish_reason:'stop'}]})};};
    S.messages[accountMessageKey(testId,actId())]=[];pushMsg(testId,{id:uid(),role:'user',type:'text',content:'给我做一个打地鼠游戏',time:Date.now()});openChat(testId);await aiReply(testId);
   });
   await page.waitForFunction(()=>msgs(testId).some(m=>m.codeTask&&m.codeTask.status==='complete'));
   const flow=await page.evaluate(()=>{window.codeMessage=msgs(testId).find(m=>m.codeTask);return{calls:codeRequests.length,whole:codeMessage.text===codeWhole,prompt:roleRequests.some(r=>r.messages.some(m=>String(m.content).includes('# 专用代码助手'))),hidden:!msgs(testId).some(m=>m.type==='text'&&String(m.content).includes('[写代码')),context:msgToText(codeMessage),busy:replyGenerationBusy(testId)};});
   assert(flow.whole&&flow.prompt&&flow.hidden&&!flow.busy,JSON.stringify(flow));assert.equal(flow.calls,Math.ceil(await page.evaluate(()=>codeWhole.length)/11000));assert(!flow.context.includes('<html>'));
   if(!privateApp&&process.env.NORTH_CODE_FILE_IMAGE_DIR){await page.evaluate(()=>{getC(testId).remark='克劳德先生';refreshChatMessages(testId);});await page.waitForTimeout(1800);await page.screenshot({path:path.join(process.env.NORTH_CODE_FILE_IMAGE_DIR,'code-file-received.png')});}
   await page.evaluate(()=>chatFileOpen(testId,codeMessage.id));assert.equal(await page.getByRole('button',{name:'运行',exact:true}).count(),1);assert(await page.getByRole('button',{name:'修改',exact:true}).isVisible());
   if(privateApp){await page.evaluate(()=>{window.gameNativePayload=null;window.SmallPhoneNative={request:async(action,payload)=>{if(action==='code.game.open'){gameNativePayload=payload;return{opened:true};}return{ok:false};}};});await page.getByRole('button',{name:'运行',exact:true}).click();assert(await page.evaluate(()=>gameNativePayload&&gameNativePayload.html.includes('Content-Security-Policy')));}
   if(!privateApp){await page.getByRole('button',{name:'运行',exact:true}).click();const frame=page.frameLocator('#code_runtime');await frame.locator('#hit').click();assert.equal(await frame.locator('#hit').innerText(),'1');assert.equal(await frame.locator('body').getAttribute('data-parent-blocked'),'yes');assert.equal(await frame.locator('body').getAttribute('data-storage-blocked'),'yes');assert.equal(await page.locator('body').getAttribute('data-stolen'),null);assert.equal(await page.locator('#code_runtime').getAttribute('sandbox'),'allow-scripts');if(process.env.NORTH_CODE_FILE_IMAGE_DIR){await page.evaluate(()=>{const sheet=document.getElementById('modalSheet');sheet.style.cssText+=';position:fixed;inset:0;margin:0;width:100%;max-width:none;height:100%;max-height:none;border-radius:0;padding:env(safe-area-inset-top) 0 0;border:0;background:#fff4f5;display:flex;flex-direction:column;';sheet.querySelector('h3').style.cssText='margin:0;padding:20px;background:#fff4f5;border-bottom:1px solid #eadce0;font-size:17px;text-align:center;color:#4c3f44;';const frame=document.getElementById('code_runtime');frame.style.cssText='display:block;flex:1;width:100%;min-height:0;border:0;background:#fff4f5;';sheet.querySelector('.btns').style.cssText='padding:10px 20px 28px;margin:0;background:#fff4f5;';});await page.screenshot({path:path.join(process.env.NORTH_CODE_FILE_IMAGE_DIR,'code-file-run.png')});} await page.getByRole('button',{name:'关闭',exact:true}).click();assert.equal(await page.locator('#code_runtime').count(),0);}
   await page.evaluate(()=>chatFileOpen(testId,codeMessage.id));await page.getByRole('button',{name:'修改',exact:true}).click();await page.locator('#code_edit_request').fill('标题改成新版打地鼠，其他保留');
   await page.evaluate(()=>{window.beforeEdit=codeMessage.text;codeWhole=codeWhole.replace('<h1>打地鼠</h1>','<h1>新版打地鼠</h1>');codeReply='我把标题改一下。\n[写代码|打地鼠.html|'+codeMessage.id+']\n我想只把标题换成新版打地鼠，其他保留。\n[/写代码]';});
   await page.getByRole('button',{name:'发给角色',exact:true}).click();await page.evaluate(async()=>{if(manualReplySceneOn('wechat'))await aiReply(testId);});
   await page.waitForFunction(()=>msgs(testId).filter(m=>m.codeTask&&m.codeTask.status==='complete').length===2,{},{timeout:60000});
   const edit=await page.evaluate(()=>({kept:codeMessage.text===beforeEdit,base:codeRequests.some(r=>r.q.original===beforeEdit),codeRoleLeak:roleRequests.some(r=>r.messages.some(m=>String(m.content).includes('dataset.parentBlocked'))),ids:msgs(testId).filter(m=>m.codeTask).map(m=>m.id)}));assert(edit.kept&&edit.base&&!edit.codeRoleLeak,JSON.stringify(edit));
   assert(await page.evaluate(()=>persistWechatMessagesNow()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);
   const restored=await page.evaluate(ids=>ids.map(id=>Object.values(S.messages).flat().find(m=>m.id===id)).map(m=>({ok:!!m&&m.codeTask.status==='complete',size:m&&m.text.length})),edit.ids);assert(restored.every(m=>m.ok&&m.size>24000));
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,codeFileFlow:flow,edit,persistence:restored,runtime:privateApp?'isolated native entry request passed with mock; device runtime unverified':'click, isolation and teardown passed',pageErrors:errors.length}));await page.close();continue;
  }
  if(process.env.NORTH_CODE_MODEL_PREVIEW==='1'){
   const originalCodeRoleRoute=await page.evaluate(()=>{window.originalRoleRoute=JSON.stringify(S.settings.chat);openSettings('');return originalRoleRoute;});
   assert.equal(await page.getByRole('button',{name:'代码模型 专用于角色委托编写与修改代码 ›',exact:true}).count(),1);
   await page.getByRole('button',{name:'代码模型 专用于角色委托编写与修改代码 ›',exact:true}).click();
   assert(await page.locator('#code_base').isVisible());assert.equal(await page.locator('#modal.show').count(),0);
   await page.locator('#code_base').fill('https://fake.invalid/code');
   await page.locator('#code_key').fill('fixture-code-only');
   await page.locator('#code_model').fill('code-fixture');
   await page.getByRole('button',{name:'保存设置',exact:true}).click();
   assert(await page.evaluate(()=>JSON.stringify(S.settings.chat)===originalRoleRoute));
   await page.getByRole('button',{name:'测试连接',exact:true}).click();
   await page.waitForFunction(()=>document.getElementById('code_test_result').textContent.includes('连接成功'));
   assert.equal(await page.evaluate(()=>testCalls.at(-1).model),'code-fixture');
   assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/\u5c0f\u624b\u673a.html'));await page.waitForFunction(()=>window.__northBootReady);
   await page.evaluate(()=>{S.me.locked=false;document.getElementById('gate')?.remove();renderLockScreen();openSettings('code');});
   assert.equal(await page.locator('#code_model').inputValue(),'code-fixture');
   assert.equal(await page.evaluate(()=>S.settings.codeModel.key),'fixture-code-only');
   // Deletions must persist after normal reload and disable paid delegation.
   for(const field of ['base','key','model','max']){
    await page.locator('#code_'+field).fill('');await page.getByRole('button',{name:'保存设置',exact:true}).click();
    assert(await page.evaluate(()=>saveNowAsync()));await page.reload();await page.waitForFunction(()=>window.__northBootReady);
    await page.evaluate(()=>{S.me.locked=false;document.getElementById('gate')?.remove();renderLockScreen();openSettings('code');});
    assert.equal(await page.locator('#code_'+field).inputValue(),'');
    if(field!=='max')assert.equal(await page.evaluate(()=>codeModelConfig().enabled),false);
   }
   await page.locator('#code_base').fill('https://fake.invalid/code');await page.locator('#code_key').fill('fixture-code-only');await page.locator('#code_model').fill('code-fixture');
   await page.getByRole('button',{name:'保存设置',exact:true}).click();
   await page.getByRole('button',{name:'路线2 · 未配齐',exact:true}).click();assert.equal(await page.locator('#code_key').inputValue(),'');
   await page.locator('#code_base').fill('https://other.invalid/v1');await page.locator('#code_key').fill('fixture-second');await page.locator('#code_model').fill('second-coder');await page.locator('#code_protocol').selectOption('responses');
   await page.getByRole('button',{name:'保存设置',exact:true}).click();await page.getByRole('button',{name:'路线1',exact:true}).click();assert.equal(await page.locator('#code_key').inputValue(),'fixture-code-only');assert.equal(await page.locator('#code_protocol').inputValue(),'auto');
   await page.locator('#code_enabled').uncheck();await page.getByRole('button',{name:'保存设置',exact:true}).click();
   assert.equal(await page.evaluate(()=>codeTaskPrompt(S.contacts[0])),'');
   const offProof=await page.evaluate(async()=>{const original=fetchT;let calls=0;fetchT=async()=>{calls++;throw new Error('不应发请求');};try{await codeModelRequest([{role:'user',content:'不应调用'}]);return false;}catch(_){return calls===0;}finally{fetchT=original;}});assert(offProof);
   assert(await page.evaluate(()=>saveNowAsync()));await page.reload();await page.waitForFunction(()=>window.__northBootReady);await page.evaluate(()=>{S.me.locked=false;document.getElementById('gate')?.remove();renderLockScreen();openSettings('code');});assert.equal(await page.locator('#code_enabled').isChecked(),false);
   await page.locator('#code_enabled').check();await page.getByRole('button',{name:'保存设置',exact:true}).click();
   assert.equal(await page.evaluate(()=>JSON.stringify(S.settings.chat)),originalCodeRoleRoute);
   await page.locator('#code_key').fill('');await page.locator('#code_base').fill('https://api.deepseek.com');await page.locator('#code_model').fill('deepseek-v4-pro');
   await page.setViewportSize({width:430,height:1000});
   await page.waitForTimeout(1800);if(privateApp&&process.env.NORTH_CODE_MODEL_IMAGE)await page.screenshot({path:process.env.NORTH_CODE_MODEL_IMAGE,fullPage:true});
   const apiProof=await page.evaluate(async()=>{
    window.apiBodies=[];fetchT=async(url,opt)=>{apiBodies.push(JSON.parse(opt.body));return{ok:true,status:200,json:async()=>({model:'deepseek-v4-pro',choices:[{message:{content:'测试正文'},finish_reason:'stop'}]})};};
    const route=chatRoutesInit()[0];Object.assign(route,{base:'https://api.deepseek.com',key:'fixture-only',model:'deepseek-v4-pro',maxTokens:4096,reasoningEnabled:false});
    await chatAPI([{role:'user',content:'测试'}],{routeIndex:0,independentRoleModel:true,groupOutput:true,max:700});
    Object.assign(chatRoutesInit()[0],{reasoningEnabled:true,reasoningEffort:'high'});
    await chatAPI([{role:'user',content:'测试'}],{routeIndex:0,independentRoleModel:true,groupOutput:true,max:700});
    return apiBodies.map(b=>({max:b.max_tokens,thinking:b.thinking?.type}));
   });
   assert.deepEqual(apiProof,[{max:4096,thinking:'disabled'},{max:12288,thinking:'enabled'}]);
   await page.evaluate(()=>{aiCoreOn=()=>false;window.roomCalls=0;fetchT=async(url,opt)=>{if((JSON.parse(opt.body).messages||[]).some(m=>String(m.content||'').includes('\u5c0f\u5c4b\u5c11\u5973')))roomCalls++;const slot=PixelHomePolicy.wardrobeSlot({},Date.now()),night=slot.period==='evening';return{ok:true,status:200,json:async()=>({choices:[{message:{content:JSON.stringify({setId:null,dress:night?'outfit3-dress':'outfit1-dress',shoes:night?'outfit3-shoes':'outfit1-shoes',accessory:night?'outfit3-accessory':null,hair:'hair6',reason:'测试角色今天选的穿搭'})},finish_reason:'stop'}]})};};const i=pixelHomeIdentity();pixelHomeEntry(i).state={version:3,wardrobe:structuredClone(PixelHomeWardrobeInfo.approved)};pixelHomeDailyTick();});
   assert.equal(await page.evaluate(()=>roomCalls),0);
   await page.evaluate(()=>openPixelHome());
   await page.waitForFunction(()=>pixelHomeEntry(pixelHomeIdentity()).dailyOutfit?.source==='role-model',{timeout:30000});
   assert.equal(await page.evaluate(()=>roomCalls),1);
   await page.waitForTimeout(1500);assert.equal(await page.evaluate(()=>roomCalls),1);
   await page.evaluate(()=>{go('home');pixelHomeDailyTick();});await page.waitForTimeout(1200);assert.equal(await page.evaluate(()=>roomCalls),1);
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,codeSettings:{saved:true,reloaded:true,isolated:true,tested:true},apiProof,room:{closedCalls:0,openCalls:1,afterExitExtraCalls:0},pageErrors:0}));
   await page.close();continue;
  }

  if(process.env.NORTH_MEMORY_FIXES_PREVIEW==='1'){
   await page.evaluate(()=>{_spyUnlock[testId]=true;_spyApp='lifelog';stack=[{p:'spy',id:testId}];lifeNotes().unshift({id:'memory-search-fixture',text:'搜索专用中文内容',tags:['life'],source:'manual',roleId:testId,accountId:memoryScopeKey(),ts:Date.now()});render();window.memoryConfirm=uiConfirm;uiConfirm=async()=>true;});
   assert(await page.locator('#slSearch').isVisible());
   assert(await page.evaluate(()=>{const e=document.getElementById('slSearch');window.memoryInput=e;e.focus();e.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));e.value='搜索';e.dispatchEvent(new InputEvent('input',{bubbles:true,isComposing:true}));return e.isConnected&&document.activeElement===e;}),'composing must not replace the input');
   await page.evaluate(()=>{const e=memoryInput;e.value='搜索专用';e.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true,data:e.value}));});
   assert(await page.evaluate(()=>memoryInput===document.getElementById('slSearch')&&document.activeElement===memoryInput));assert.equal(await page.locator('.sl-card').count(),1);
   await page.getByRole('searchbox',{name:'搜索小事内容',exact:true}).fill('');await page.getByRole('searchbox',{name:'搜索小事内容',exact:true}).pressSequentially('abc');assert.equal(await page.locator('#slSearch').inputValue(),'abc');
   await page.evaluate(()=>{const d=cohabData(testId);d.summaries=Array.from({length:40},(_,i)=>({id:'mem-fixture-'+i,text:('共同生活记忆 '+i+'，这是要保留的完整记录。').repeat(8),imp:3,ts:Date.now()-i}));stack=[{p:'home'},{p:'off',id:testId}];cohabMemoryOpen(testId);});
   const list=page.locator('[data-cohab-memory-list]');await list.evaluate(e=>e.scrollTop=600);assert.equal(await page.evaluate(()=>cohabMemoryScrollTop()),600);
   await list.evaluate(e=>{const box=e.getBoundingClientRect(),article=[...e.querySelectorAll('article')].find(a=>{const r=a.getBoundingClientRect();return r.top>box.top&&r.top<box.bottom-30;});if(!article)throw Error('no visible fixture memory');window.memoryDeleted=article.dataset.cohabMemoryId;article.querySelector('button[aria-label="删除共同生活记忆"]').click();});
   await page.waitForFunction(()=>!cohabData(testId).summaries.some(m=>m.id===memoryDeleted));await page.waitForTimeout(120);assert(Math.abs(await list.evaluate(e=>e.scrollTop)-600)<3,'deletion must retain inner list position');
   await page.evaluate(()=>{cohabData(testId).summaries=[1,2,3,4,5].map(imp=>({id:'star-'+imp,imp,text:'共同生活记忆'+imp,ts:Date.now()}));cohabMemoryOpen(testId);});await page.getByRole('button',{name:'只清4星',exact:true}).click();assert.deepEqual(await page.evaluate(()=>cohabData(testId).summaries.map(m=>m.imp)),[1,2,3,5]);
   await page.evaluate(()=>{const c=getC(testId);summaryList(c,memoryScopeKey()).splice(0);const facts=['早餐喜欢甜豆浆和热包子','家里养了一只叫团团的橘猫','下个月正式入职园艺公司','已经计划明年去云南旅行','生日当天想收到一封手写信'];[1,2,3,4,5].forEach(imp=>summaryList(c,memoryScopeKey()).push({id:'wx-star-'+imp,imp,text:facts[imp-1]}));editSummary(testId);});
   for(const star of [2,3,4])await page.getByRole('button',{name:'只清'+star+'星',exact:true}).click();assert.deepEqual(await page.evaluate(()=>summaryList(getC(testId),memoryScopeKey()).map(m=>m.imp)),[1,5]);
   await page.evaluate(()=>{offData(testId).memory=[1,2,3,4,5].map(imp=>({id:'off-star-'+imp,imp,text:'约会记忆'+imp}));offMemory(testId);});await page.getByRole('button',{name:'只清4星',exact:true}).click();await page.waitForFunction(()=>offData(testId).memory.length===4);assert.deepEqual(await page.evaluate(()=>offData(testId).memory.map(m=>m.imp)),[1,2,3,5]);
   await page.evaluate(()=>{const d=cohabData(testId);d.voiceLog=[{id:'voice-fixture',sess:'voice-session',start:Date.now()-60000,end:Date.now(),dur:60,lines:Array.from({length:40},(_,i)=>({id:'v'+i,role:i%2?'assistant':'user',content:'完整的通话内容 '+i,time:Date.now()}))}];CohabVoice.log(testId);});
   const headerDelete=page.locator('#modalSheet details>summary button[aria-label="删除这次记录"]');assert.equal(await headerDelete.count(),1);assert(await headerDelete.isVisible());assert.equal(await headerDelete.evaluate(e=>e.closest('details').open),false);await headerDelete.click();await page.waitForFunction(()=>cohabData(testId).voiceLog.length===0);
   await page.evaluate(()=>{uiConfirm=memoryConfirm;closeModal();});assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,memoryFixes:{composition:true,searchInputKept:true,listPosition:true,exactStars:true,voiceDeleteInHeader:true,pageErrors:0}}));await page.close();continue;
  }
  if(process.env.NORTH_DAILY_FEATURES_PREVIEW==='1'){
   await page.evaluate(()=>{S.couple.tasksEnabled=true;window.previewSchedule=scheduleReply;scheduleReply=()=>true;wxBubbleOpen();wxBubbleField('meBg','#f2c7d6');wxBubbleField('themBg','#c8dbe9');wxBubbleField('meText','#553645');wxBubbleField('themText','#304454');render();});
   assert(await page.locator('.wx-bubble-settings').isVisible());
   assert.equal(await page.locator('.wx-directory-head b').innerText(),'气泡设置');
   assert.equal(await page.locator('.wx-directory-head b').evaluate(el=>getComputedStyle(el).color),'rgb(245, 245, 247)');
   assert.equal(await page.locator('.modal.show').count(),0);
   assert.equal(await page.locator('.wb-apply .btn.p').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(7, 193, 96)');
   assert(await page.locator('.wb-grid input[type=color]').first().evaluate(el=>{const s=getComputedStyle(el);return s.width===s.height&&s.borderRadius==='50%';}));
   await page.locator('#wx_bubble_name').fill('奶油粉与雾蓝');
   await page.getByRole('button',{name:'＋ 保存为新方案',exact:true}).click();
   await page.getByRole('button',{name:'保存并应用到全局',exact:true}).click();
   await page.getByRole('button',{name:'角色气泡 · 展开全部角色',exact:true}).click();
   await page.locator('.wb-roles button').first().click();
   await page.getByRole('button',{name:'保存并应用到所选角色',exact:true}).click();
   assert(await page.evaluate(()=>S.me.wxFeatures.bubbleLibrary.length===1&&!!getC(S.contacts[0].id).bubbleStyle));
   const previewOut='/Users/zoushijie/Documents/Codex/2026-11-06/wj-git/outputs';
   if(privateApp){await page.waitForTimeout(3200);await page.setViewportSize({width:430,height:1500});await page.screenshot({path:path.join(previewOut,'bubble-settings-preview.png')});await page.setViewportSize({width:430,height:900});}
   await page.evaluate(()=>{const c=getC(testId);c.tasks={date:todayStr(),assignTs:Date.now(),list:['a','b','c'].map(id=>({id,text:'今天的小事 '+id,done:true,verify:'real'})).concat({id:'extra',text:'后来追加，不计入奖励',punish:true,done:false}),dailyRewardTaskIds:['a','b','c']};S.taskNotes={items:[]};go('tasks');TaskNotes.tab('today');TaskNotes.tab('reward');window.previewRandom=Math.random;Math.random=()=>0;});
   await page.locator('.tn-claim').click();
   assert.equal(await page.getByRole('button',{name:'查看卡片仓库',exact:true}).count(),0);
   assert(await page.locator('.pc-reveal').isVisible());
   await page.waitForFunction(()=>document.querySelector('.pc-reveal img')?.naturalWidth>0);
   await page.getByRole('button',{name:'收好卡片',exact:true}).click();
   await page.evaluate(()=>{Math.random=previewRandom;TaskNotes.me('cards');});
   assert(await page.getByRole('heading',{name:'卡片仓库',exact:true}).isVisible());
   assert.equal(await page.locator('.pc-rates').count(),0);
   assert.equal(await page.getByRole('button',{name:'保存概率',exact:true}).count(),0);
   await page.waitForFunction(()=>[...document.querySelectorAll('.pc-grid img')].every(x=>x.complete&&x.naturalWidth>0));
   assert.equal(await page.evaluate(()=>S.taskNotes.privileges.accounts[actId()].owners.me.reconcile),1);
   if(privateApp){await page.waitForTimeout(3200);await page.setViewportSize({width:430,height:1500});await page.screenshot({path:path.join(previewOut,'privilege-cards-preview.png')});await page.setViewportSize({width:430,height:900});}
   await page.evaluate(()=>TaskPrivilege.openAction('reconcile','gift'));
   await page.locator('#pc_target').selectOption(await page.evaluate(()=>testId));
   await page.getByRole('button',{name:'确认',exact:true}).click();
   assert(await page.evaluate(()=>{const a=S.taskNotes.privileges.accounts[actId()];return a.owners.me.reconcile===0&&a.owners['role:'+testId].reconcile===1;}));
   assert(await page.evaluate(()=>{const c=getC(testId),parts=modelUnfilteredMessages('[使用特权卡|和好卡|我们聊聊][转账|¥5|测试]',c);return parts.some(m=>m.privilege)&&parts.some(m=>m.type==='transfer'&&m.amount===5)&&S.taskNotes.privileges.accounts[actId()].owners['role:'+testId].reconcile===1;}),'特权卡与转账同行都应识别且解析不扣库存');
   await page.evaluate(async()=>{fixtureRaw='[使用特权卡|和好卡|我们把矛盾说开，好好相处。]';openChat(testId);await aiReply(testId);});
   await page.waitForFunction(()=>msgs(testId).some(m=>m.role==='assistant'&&m.privilege&&m.privilege.state==='success'),{timeout:15000});
   assert(await page.evaluate(()=>S.taskNotes.privileges.accounts[actId()].owners['role:'+testId].reconcile===0));
   assert((await page.locator('.pc-chat').count())>=2);
   assert.equal(await page.locator('.pc-detail').count(),0);
   assert(await page.locator('.pc-chat').first().evaluate(el=>el.getBoundingClientRect().width<=140));
   assert.equal(await page.locator('.pc-chat .pc-name').first().evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
   const before=await page.evaluate(()=>JSON.stringify(S.taskNotes.privileges));await page.evaluate(()=>render());
   assert.equal(await page.evaluate(()=>JSON.stringify(S.taskNotes.privileges)),before,'重复显示不扣卡');
   if(privateApp){await page.waitForTimeout(3200);await page.screenshot({path:path.join(previewOut,'privilege-chat-preview.png')});}
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,dailyFeatures:{bubblePage:true,presetSaved:true,originalThree:true,draw:true,giftOwnership:true,roleCardReply:true,noReplay:true,pageErrors:0}}));
   await page.evaluate(()=>{S.settings.deskPet={on:true,cid:testId,body:{on:true,sick:'some'}};const b=roleBodyTick(getC(testId));b.health=0;b.sick=null;b.recoverUntil=0;b.lastTick=Date.now()-60000;roleBodyTick(getC(testId));deskPetOpen();deskPetTab('body');});
   assert(await page.getByText('维生素片',{exact:true}).isVisible());
   assert.equal(await page.locator('.dp-items button').count(),6);
   assert(await page.evaluate(()=>!!S.roleBody[testId].sick));
   await page.close();continue;
  }
  if(process.env.NORTH_OWNER_TODO==='1'){
   await page.evaluate(()=>{const c=getC(testId);c.proactive={enabled:true,serverPush:true,times:2};S.settings.preciseRoleTimeEpoch='owner-todo-queue';const st=companionState();st.linked=true;st.backgroundConsent=st.backgroundConsent||{};st.backgroundConsent[testId]=true;S.spy=S.spy||{};S.spy[testId]={todo:{date:todayStr(),items:[]}};_spyUnlock[testId]=true;_spyApp='todo';stack=[{p:'spy',id:testId}];window.todoProfiles=[];window.todoOutbox=[];window.todoAcks=[];window.todoRpcOriginal=companionRpc;companionRpc=async(name,args)=>{if(name==='phone_role_push_upsert_profile'){todoProfiles.push(JSON.parse(JSON.stringify(args.p_profile)));return true;}if(name==='phone_role_push_pull')return todoOutbox;if(name==='phone_role_push_ack'){todoAcks.push(...args.p_ids);return true;}return null;};render();});
   await page.getByRole('button',{name:'添加行程',exact:false}).click();await page.locator('#soText').fill('喝水');await page.locator('#soTime').fill('11点');await page.getByRole('button',{name:'保存行程',exact:true}).click();
   assert(await page.evaluate(()=>{const x=S.spy[testId].todo.items[0];return x.source==='owner'&&!!x.id;}),'owner-entered schedule must be registered as a timed role event');
   await page.waitForFunction(()=>todoProfiles.some(p=>p.automationConfig?.ownerTodo?.items?.length===1));await page.waitForFunction(()=>!S.spy[testId].todo.reportSyncPending);
   assert(await page.evaluate(()=>{const x=S.spy[testId].todo.items[0],cfg=todoProfiles.at(-1).automationConfig.ownerTodo;return x.time==='11:00'&&x.source==='owner'&&x.accountId===actId()&&cfg.items[0].key===spyTodoKey(todayStr(),x)&&cfg.items[0].dueAt===+new Date(todayStr()+'T11:00:00')&&buildSystem(getC(testId)).includes('对方为你本人安排的今日日程');}));
   await page.evaluate(()=>{window.todoOriginalCount=msgs(testId).length;const x=S.spy[testId].todo.items[0];window.todoOriginalKey=spyTodoKey(todayStr(),x);todoOutbox=[{id:'todo_report_1',roleId:testId,body:'我去倒杯水，等会儿回来。',triggerKind:'automation:'+todoOriginalKey,createdAt:new Date().toISOString(),pushStatus:'sent'}];_roleServerPushPullAt=0;return roleServerPushPull(true);});
   assert(await page.evaluate(()=>msgs(testId).length===todoOriginalCount+1&&S.spy[testId].todo.items[0].reportedAt>0&&!S.spy[testId].todo.items[0].done));
   await page.evaluate(()=>{_roleServerPushPullAt=0;return roleServerPushPull(true);});assert.equal(await page.evaluate(()=>msgs(testId).length),await page.evaluate(()=>todoOriginalCount+1));
   await page.locator('.so-task-content').click();await page.locator('#soTime').fill('12:00');await page.getByRole('button',{name:'保存行程',exact:true}).click();await page.waitForFunction(()=>!S.spy[testId].todo.reportSyncPending);
   assert(await page.evaluate(()=>{const x=S.spy[testId].todo.items[0];return !x.reportedAt&&spyTodoKey(todayStr(),x)!==todoOriginalKey&&todoProfiles.at(-1).automationConfig.ownerTodo.items[0].time==='12:00';}));
   await page.evaluate(()=>{todoOutbox=[{id:'todo_stale_revision',roleId:testId,body:'旧时间不应出现',triggerKind:'automation:'+todoOriginalKey,createdAt:new Date().toISOString()}];_roleServerPushPullAt=0;return roleServerPushPull(true);});assert.equal(await page.evaluate(()=>msgs(testId).length),await page.evaluate(()=>todoOriginalCount+1));
   if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-todo-private.png')});
   await page.locator('.so-task-content').click();await page.getByRole('button',{name:'删除这条行程',exact:true}).click();await page.locator('#cfmYes').click();await page.waitForFunction(()=>todoProfiles.at(-1).automationConfig.ownerTodo.items.length===0&&!S.spy[testId].todo.reportSyncPending);
   assert(await page.evaluate(()=>todoAcks.includes('todo_report_1')&&todoAcks.includes('todo_stale_revision')));assert(await page.evaluate(()=>saveNowAsync()));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,ownerTodo:true,realEditor:true,backgroundPayload:true,timeNormalized:true,roleContext:true,visibleReport:true,reportedNotCompleted:true,receiptDedup:true,editDeleteInvalidation:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_TASK_PHOTO==='1'){
   await page.evaluate(()=>{const c=getC(testId);S.couple.tasksEnabled=true;c.tasks={date:todayStr(),assignTs:Date.now(),list:[{id:'photo_upload',text:'拍一张手边的东西给我看',kind:'real',verify:'photo',done:false}],rewarded:false,penalized:false};go('tasks');});
   await page.locator('[data-id=photo_upload] .tn-check').click();
   const chooserPromise=page.waitForEvent('filechooser');await page.locator('#tn_proof_pick').click();const chooser=await chooserPromise;
   assert(await chooser.element().evaluate(n=>n.isConnected),'task photo picker must remain mounted for mobile WebViews');
   await chooser.setFiles(path.join(root,'assets/task-notes/stickers/sticker-01.png'));
   await page.waitForFunction(()=>document.querySelector('#tn_proof_pick img')&&document.querySelector('#tn_proof_send').disabled===false,{timeout:8000});
   assert(await page.locator('#tn_proof_pick img').evaluate(n=>n.complete&&n.naturalWidth>0));if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/task-photo-proof.png')});
   assert.equal(await page.evaluate(()=>getC(testId).tasks.list[0].done),false);
   await page.evaluate(()=>{window.photoCompressOriginal=compress;window.photoReadWaiting=false;compress=async(...args)=>{const result=await photoCompressOriginal(...args);photoReadWaiting=true;await new Promise(r=>window.photoReadRelease=r);return result;};});
   const againPromise=page.waitForEvent('filechooser');await page.locator('#tn_proof_pick').click();await(await againPromise).setFiles(path.join(root,'assets/task-notes/stickers/sticker-01.png'));await page.waitForFunction(()=>photoReadWaiting);
   await page.evaluate(()=>{closeModal();const c=getC(testId);c.tasks.list.push({id:'photo_second',text:'拍一张杯子',verify:'photo',done:false});openPhotoProof('photo_second');photoReadRelease();compress=photoCompressOriginal;});
   await page.waitForTimeout(60);assert.equal(await page.locator('#tn_proof_pick img').count(),0);assert(await page.locator('#tn_proof_send').isDisabled(),'old photo must not leak into a reopened task');
   await page.locator('#tn_proof_file').setInputFiles(path.join(root,'assets/task-notes/stickers/sticker-01.png'));await page.waitForFunction(()=>!document.querySelector('#tn_proof_send').disabled);
   await page.evaluate(()=>{window.photoVisionOriginal=visionAPI;window.photoVisionConfiguredOriginal=visionConfigured;window.photoReplyOriginal=scheduleReply;visionConfigured=()=>true;visionAPI=async()=>'一张小猫贴纸。\n判断：不符合：不是杯子';scheduleReply=()=>true;});
   await page.locator('#tn_proof_send').click();await page.waitForFunction(()=>document.querySelector('#tn_proof_note').textContent.includes('不是杯子'));assert.equal(await page.evaluate(()=>getC(testId).tasks.list[1].done),false);
   await page.evaluate(()=>{visionAPI=async()=>'一张杯子的照片。\n判断：符合';});await page.locator('#tn_proof_send').click();await page.waitForFunction(()=>getC(testId).tasks.list[1].done===true);
   assert(await page.evaluate(()=>{const m=msgs(testId).at(-1);return m.type==='image'&&/^data:image\//.test(m.src)&&m.desc.includes('杯子');}));await page.evaluate(()=>{visionAPI=photoVisionOriginal;visionConfigured=photoVisionConfiguredOriginal;scheduleReply=photoReplyOriginal;return saveNowAsync();});
   assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,taskPhotoUpload:true,mountedPicker:true,staleReadIsolated:true,visionRejectAndAccept:true,photoDelivered:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_STICKER_FORMAT==='1'){
   const result=await page.evaluate(async()=>{previewMonitorStudio();const c=getC(testId);c.noSticker=false;c.stickerGroups=[];S.aiStickers=[{img:'assets/sticker-store/pet/pet-01.webp',meaning:'偷笑'}];const api=chatAPI,modes=modelOutputUnfiltered,results=[];try{for(const raw of [true,false]){modelOutputUnfiltered=()=>raw;S.messages[accountMessageKey(c.id,actId())]=[{role:'user',type:'text',content:'今天下班啦',time:Date.now(),id:uid()}];chatAPI=async()=> '辛苦啦。[表情包：偷笑]';openChat(c.id);await aiReply(c.id);const stickers=msgs(c.id).filter(m=>m.role==='assistant'&&m.type==='sticker');if(stickers.length!==1||stickers[0].meaning!=='偷笑'||msgs(c.id).some(m=>m.type==='text'&&/表情包：|\[表情/.test(m.content||'')))throw Error('spontaneous sticker was not dispatched as an image, raw='+raw);const background=roleServerPushParts(c,'辛苦啦。[表情包：偷笑]');const malformed=roleServerPushParts(c,'[表情包：未闭合');if(!Array.isArray(malformed))throw Error('malformed sticker recursion');const disabled=c.noSticker;c.noSticker=true;const denied=roleServerPushParts(c,'[表情包：偷笑]');c.noSticker=disabled;if(denied.some(m=>m.type==='sticker'))throw Error('sticker opt-out bypassed');if(background.filter(m=>m.type==='sticker').length!==1||background.some(m=>m.type==='text'&&String(m.content||'').includes('表情包')))throw Error('background receipt sticker dispatch failed');results.push({raw,image:true,notAsked:true,backgroundImage:true});}return results;}finally{chatAPI=api;modelOutputUnfiltered=modes;}});assert.equal(errors.length,0,errors.join(' / '));await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/sticker-format-'+(privateApp?'private':'web')+'.png')});console.log(JSON.stringify({privateApp,spontaneousSticker:result,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_PHONE_MONITOR==='1'&&privateApp){
   await page.evaluate(()=>{previewMonitorStudio();const st=companionState();Object.assign(st,{linked:true,demo:false,roleAccess:true,screenTimeAvailable:true,screenTimeMode:'per_app',usageDay:todayStr(),usageGeneratedAt:Date.now(),usageRevision:9,screenTimeSec:1425,apps:[{id:'real-dy',name:'真实抖音',usedSec:1425,limitMin:30},{id:'real-wx',name:'真实微信',usedSec:0,limitMin:0}]});st.permissions.screenTime=true;S.me.appUsage.used.browser=9999;render();});
   assert.deepEqual(await page.evaluate(()=>spyMonitorData(testId).usage.map(x=>[x.name,x.seconds])),[['真实抖音',1425],['真实微信',0]]);assert((await page.locator('.sm-scroll').innerText()).includes('真实 iPhone'));assert(!(await page.locator('.sm-scroll').innerText()).includes('9999'));
   for(const width of [320,390,430]){await page.setViewportSize({width,height:1100});assert(await page.locator('.sm-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));}await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-monitor-private.png')});
   assert(await page.evaluate(()=>{const st=companionState(),at=st.usageGeneratedAt;st.usageGeneratedAt=Date.now()-3600000;const stale=spyMonitorData(testId).usage.length===0;st.usageGeneratedAt=at;st.roleAccess=false;const denied=spyMonitorData(testId).usage.length===0;st.roleAccess=true;return stale&&denied;}));
   await page.evaluate(()=>{window.monitorNativeRequests=[];SmallPhoneNative.request=async(method,args)=>{monitorNativeRequests.push([method,args]);const now=Date.now();return {readSessionId:'monitor-real-fixture',generatedAt:now,screenTime:{reportAvailable:true,totalSeconds:1500,usageDay:todayStr(),usageRevision:10,generatedAt:now,apps:[{id:'real-dy',name:'真实抖音',usedSeconds:1500}]}};};});await page.getByRole('button',{name:'刷新监控概览',exact:true}).click();await page.waitForFunction(()=>spyMonitorData(testId).usage[0]?.seconds===1500);assert.deepEqual(await page.evaluate(()=>monitorNativeRequests.map(x=>[x[0],x[1].focus])),[['device.snapshot','iPhone屏幕使用时间']]);
   assert.equal(errors.length,0,errors.join(' / '));console.log(JSON.stringify({privateApp,realNativeUsage:true,zeroPreserved:true,staleAndConsent:true,internalNotSubstituted:true,nativeRefresh:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_PHONE_MONITOR==='1'){
   await page.evaluate(()=>{previewMonitorStudio();S.dy.liked.push({id:'monitor_other_dy',acct:'other',author:'其他账号',desc:'不应出现',liked:true});S.x.tweets.push({id:'monitor_other_x',acct:'other',name:'其他账号',likes:[S.me.name],text:'不应出现'},{id:'monitor_not_me',name:'无关点赞',likes:['别人'],text:'不应出现'});S.spy[testId].viewLog.push({ts:Date.now(),dur:99,accountId:'other'});S.me.appUsage.used.browser=999;window.monitorStateBefore=JSON.stringify({spy:S.spy,usage:S.me.appUsage,dy:S.dy,x:S.x});render();});assert(await page.evaluate(()=>monitorStateBefore===JSON.stringify({spy:S.spy,usage:S.me.appUsage,dy:S.dy,x:S.x})),'render reads existing facts');assert.deepEqual(await page.evaluate(()=>{const d=spyMonitorData(testId);return[d.views.length,d.today.length,d.dy.length,d.x.length,d.usage.length];}),[4,3,2,3,5]);assert(await page.locator('.sm-stats').textContent().then(t=>t.includes('3次')&&t.includes('10分')));assert(!(await page.locator('.sm-scroll').textContent()).includes('其他账号'));assert(!(await page.locator('.sm-scroll').textContent()).includes('浏览器'));
   for(const width of [320,390,430]){await page.setViewportSize({width,height:1100});assert(await page.locator('.sm-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert(await page.locator('.sm-panel').evaluateAll(ns=>ns.every(n=>n.scrollWidth<=n.clientWidth+1)));}await page.setViewportSize({width:430,height:1440});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-monitor-'+(privateApp?'private':'web')+'.png')});await page.setViewportSize({width:430,height:1000});
   assert.equal(await page.locator('.sm-view-row').count(),3);await page.getByRole('button',{name:'查看全部被查记录',exact:true}).click();assert.equal(await page.locator('#modal.show').count(),0);assert.equal(await page.locator('.sm-view-row').count(),4);assert.equal(await page.getByRole('button',{name:'收起被查记录',exact:true}).getAttribute('aria-expanded'),'true');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-monitor-history.png')});await page.getByRole('button',{name:'收起记录',exact:false}).click();assert.equal(await page.locator('.sm-view-row').count(),3);assert.equal(await page.getByRole('button',{name:'查看全部App时长',exact:true}).count(),0);await page.evaluate(()=>{const k=Object.keys(LOCKABLE).find(k=>!spyMonitorData(testId).usage.some(r=>r.key===k));S.couple.grant[k]=true;S.me.appUsage.used[k]=1;render();});await page.getByRole('button',{name:'查看全部App时长',exact:true}).click();assert.equal(await page.locator('#modal.show').count(),0);assert.equal(await page.locator('.sm-usage-row').count(),6);assert(await page.locator('.sm-meter>i').evaluateAll(ns=>ns.every(n=>parseFloat(n.style.width)>=0&&parseFloat(n.style.width)<=100)));await page.getByRole('button',{name:'收起App',exact:true}).click();assert.equal(await page.locator('.sm-usage-row').count(),5);
   await page.evaluate(()=>{S.spy[testId].watched=['快照一','快照二','快照三','快照四'];S.spy[testId].watchedAccount=actId();S.dy.liked.push({id:'monitor_dy_more',acct:actId(),author:'更多',desc:'更多点赞',liked:true});S.x.tweets.push({id:'monitor_x_more',acct:actId(),name:'更多',likes:[S.me.name],text:'更多点赞'});render();});for(const [label,selector,n] of [['动态','.sm-watch-row',4],['抖音点赞','.sm-panel:has(.sm-thumb) .sm-like-row',3],['X点赞','.sm-panel:has(.sm-thumb) .sm-like-row',4]]){const section=page.locator('.sm-panel').filter({has:page.getByRole('heading',{name:label==='动态'?/ta可查看/:label==='抖音点赞'?/在抖音点赞/:/在X点赞/})});await section.getByRole('button',{name:'查看全部'+label,exact:true}).last().click();assert.equal(await page.locator('#modal.show').count(),0);assert.equal(await section.locator(label==='动态'?'.sm-watch-row':'.sm-like-row').count(),n);await section.getByRole('button',{name:'收起'+label,exact:true}).last().click();assert.equal(await section.locator(label==='动态'?'.sm-watch-row':'.sm-like-row').count(),label==='抖音点赞'?2:3);}

   await page.getByRole('button',{name:'刷新',exact:true}).click();assert(await page.evaluate(()=>S.spy[testId].watched.length>0&&S.spy[testId].watchedAccount===actId()));/* Freeze timer callbacks only across the deletion transaction: usageTick normally adds one second. */await page.clock.pauseAt((await page.evaluate(()=>Date.now()))+100);await page.evaluate(()=>window.monitorSourcesBefore=JSON.stringify({messages:S.messages,usage:S.me.appUsage,dy:S.dy,x:S.x}));const before=await page.evaluate(()=>S.spy[testId].watched.length);await page.getByRole('button',{name:'删除这条动态快照',exact:true}).first().click();assert(await page.locator('#cfm.spy-monitor-modal').count());await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>S.spy[testId].watched.length),before);await page.getByRole('button',{name:'删除这条动态快照',exact:true}).first().click();if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-monitor-confirm.png')});await page.locator('#cfmYes').click();assert.equal(await page.evaluate(()=>S.spy[testId].watched.length),before-1);assert(await page.evaluate(()=>monitorSourcesBefore===JSON.stringify({messages:S.messages,usage:S.me.appUsage,dy:S.dy,x:S.x})),await page.evaluate(()=>{const before=JSON.parse(monitorSourcesBefore),after={messages:S.messages,usage:S.me.appUsage,dy:S.dy,x:S.x};return JSON.stringify({changed:Object.keys(after).filter(k=>JSON.stringify(before[k])!==JSON.stringify(after[k])),usageBefore:before.usage.used,usageAfter:after.usage.used});}));await page.clock.resume();
   await page.locator('.sm-panel').filter({has:page.getByRole('heading',{name:/在X点赞/})}).locator('.sm-like-row').first().click();assert.equal(await page.evaluate(()=>cur().p),'xtweet');assert.equal(await page.evaluate(()=>cur().id),'monitor_x_1');await page.evaluate(()=>{_spyApp='watch';stack=[{p:'spy',id:testId}];render();});await page.locator('.sm-panel').filter({has:page.getByRole('heading',{name:/在抖音点赞/})}).locator('.sm-like-row').first().click();assert.equal(await page.evaluate(()=>cur().p),'dywork');await page.evaluate(()=>{_spyApp='watch';stack=[{p:'spy',id:testId}];render();});
   assert(await page.evaluate(()=>{const original=S.me.appUsage.date;S.me.appUsage.date='1900-01-01';const empty=spyMonitorData(testId).usage.length===0;S.me.appUsage.date=original;const g=S.couple.grant.douyin;S.couple.grant.douyin=false;const hidden=!spyMonitorData(testId).usage.some(r=>r.key==='douyin');S.couple.grant.douyin=g;return empty&&hidden;}));assert(await page.evaluate(()=>{const c=getC(testId),before=JSON.stringify(S.spy);c.spy.granted=false;spyWatchRefresh(testId);const denied=spyMonitorData(testId)===null&&JSON.stringify(S.spy)===before;c.spy.granted=true;_spyEnter[testId]=Date.now()-6000;spyLogView(testId);return denied&&S.spy[testId].viewLog[0].accountId===actId();}));
   await page.evaluate(()=>{go('settings');openModal('<h3>设置</h3>');});assert.equal(await page.locator('#modal.spy-monitor-modal').count(),0);await page.evaluate(()=>closeModal());assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>Object.values(S.spy).some(d=>d.viewLog&&d.viewLog[0].accountId===actId())&&S.dy.liked.some(v=>v.id==='monitor_dy_1')));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,phoneMonitor:true,realOwners:true,viewHistory:true,permissionScopedUsage:true,currentAccountLikes:true,originalNavigation:true,snapshotDeleteKeepsSources:true,revocation:true,smallScreen:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_LIFE_CLASSIFY==='1'){
   const proof=await page.evaluate(async()=>{const c=getC(testId),originalMode=modelOutputUnfiltered,results=[];S.me.lifeNotesAuto=true;S.settings.replyDelay=0;const old={id:'legacy_classification',roleId:c.id,accountId:memoryScopeKey(),source:'role',tags:['emotion'],text:'旧记录没有保存原始类型，应保持原样。',ts:Date.now()-86400000};
    const cases=[['喜好','preference','我喜欢微甜的热可可，糖不用放太多。','热可可我会记得少放糖。','她喜欢微甜的热可可，糖放少一点就好。'],['习惯','habit','我习惯每天睡前看十分钟书。','那就留一点安静的时间给你。','她习惯睡前看十分钟书，之后再休息。'],['旅行心愿','旅行心愿','今年秋天我想去京都看枫叶。','秋天的枫叶，你期待很久了吧。','她今年秋天想去京都看枫叶，我记住了这个期待。'],['承诺','promise','明天你能陪我散步吗','我答应明天陪你去河边散步。','我答应她明天一起去河边散步。']];
    try{for(const rawMode of [true,false]){modelOutputUnfiltered=()=>rawMode;S.me.lifeNotes=[JSON.parse(JSON.stringify(old))];const oldJSON=JSON.stringify(S.me.lifeNotes[0]);for(const [kind,key,user,reply,summary] of cases){S.messages[accountMessageKey(c.id,actId())]=[];pushMsg(c.id,{id:uid(),role:'user',type:'text',content:user,time:Date.now()});const evidence=kind==='承诺'?reply:user;fixtureRaw=reply+'\n[小事簿|'+kind+'|'+evidence+'|'+summary+']';openChat(c.id);await aiReply(c.id);const row=lifeNotes().find(n=>n.recordedKind===kind);if(!row||row.tags[0]!==key||row.text!==summary||row.roleId!==c.id||row.accountId!==memoryScopeKey())throw Error('actual reply category failed '+kind+' mode='+rawMode);if(!msgs(c.id).some(m=>m.role==='assistant'&&String(m.content||'').includes(reply)))throw Error('note body was not visibly delivered');if(msgs(c.id).some(m=>String(m.content||'').includes('[小事簿|')))throw Error('internal note tag leaked');}
     const count=lifeNotes().length;fixtureRaw='我们先商量一下。\n[小事簿|自定义类型|你能答应明天陪我吗？|我答应她明天晚上一起去河边散步。]';S.messages[accountMessageKey(c.id,actId())]=[{id:uid(),role:'user',type:'text',content:'你能答应明天陪我吗？',time:Date.now()}];openChat(c.id);await aiReply(c.id);if(lifeNotes().length!==count)throw Error('custom category bypassed promise grounding');if(JSON.stringify(lifeNotes().find(n=>n.id===old.id))!==oldJSON)throw Error('legacy data was rewritten');results.push({rawMode,categories:4,visibleDelivery:true,hiddenTags:true,legacyKept:true});}
    }finally{modelOutputUnfiltered=originalMode;}return results;});assert.equal(proof.length,2);
   await page.evaluate(()=>{_spyUnlock[testId]=true;_spyApp='lifelog';stack=[{p:'spy',id:testId}];render();});assert(await page.getByRole('button',{name:'偏好 1',exact:true}).count());assert(await page.getByRole('button',{name:'习惯 1',exact:true}).count());assert(await page.getByRole('button',{name:'旅行心愿 1',exact:true}).count());await page.getByRole('button',{name:'偏好 1',exact:true}).click();assert.equal(await page.locator('.sl-card').count(),1);assert(await page.locator('.sl-card').textContent().then(t=>t.includes('热可可')));await page.getByRole('button',{name:'旅行心愿 1',exact:true}).click();assert.equal(await page.locator('.sl-card').count(),1);if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-life-auto-classify.png')});
   assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>lifeNotes().some(n=>n.recordedKind==='喜好'&&n.tags[0]==='preference')&&lifeNotes().some(n=>n.recordedKind==='旅行心愿'&&n.tags[0]==='旅行心愿')));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,classificationActualReplies:proof,filters:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_ROLE_LIFE==='1'){
   await page.evaluate(()=>{previewLifeStudio();lifeNotes().push({id:'life_foreign_role',text:'其他角色的私有记录',roleId:'another_role',accountId:memoryScopeKey(),ts:Date.now()},{id:'life_foreign_account',text:'其他账号的私有记录',roleId:testId,accountId:'other_account',ts:Date.now()});window.lifeRowsBefore=JSON.stringify(lifeNotes());render();});assert(await page.evaluate(()=>lifeRowsBefore===JSON.stringify(lifeNotes())));assert.equal(await page.locator('.sl-card').count(),4);assert(await page.locator('.sl-stats').textContent().then(t=>t.includes('共 6 条')&&t.includes('今日新增 1')));
   for(const width of [320,390,430]){await page.setViewportSize({width,height:1100});assert(await page.locator('.sl-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert(await page.locator('.sl-overview').evaluate(n=>n.scrollWidth<=n.clientWidth+1));}
   assert.equal(await page.locator('.sl-auto>.sw').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(39, 140, 255)');await page.setViewportSize({width:430,height:1280});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-life-'+(privateApp?'private':'web')+'.png')});await page.setViewportSize({width:430,height:1100});await page.getByRole('switch',{name:'角色自动记录',exact:true}).click();assert(await page.evaluate(()=>!lifeNotesAutoOn()&&lifeRowsBefore===JSON.stringify(lifeNotes())));await page.getByRole('switch',{name:'角色自动记录',exact:true}).click();
   await page.getByRole('searchbox',{name:'搜索小事内容',exact:true}).fill('热可可');assert.equal(await page.locator('.sl-card').count(),1);assert(await page.evaluate(()=>document.activeElement.id==='slSearch'));await page.getByRole('searchbox',{name:'搜索小事内容',exact:true}).fill('不存在的关键词');assert.equal(await page.locator('.sl-card').count(),0);assert(await page.locator('.sl-empty').count());await page.getByRole('searchbox',{name:'搜索小事内容',exact:true}).fill('');await page.getByRole('button',{name:'约定 1',exact:true}).click();assert.equal(await page.locator('.sl-card').count(),1);await page.getByRole('button',{name:'全部 6',exact:true}).click();await page.getByRole('button',{name:'查看更多记录',exact:false}).click();assert.equal(await page.locator('.sl-card').count(),6);
   await page.getByRole('button',{name:'添加',exact:false}).first().click();assert(await page.locator('#modal.spy-life-modal').count());await page.locator('#spy_life_note_edit').fill('下雨的时候，喜欢泡一杯热茶，再把窗边的小灯打开。');await page.locator('#slCategory').selectOption('preference');assert.equal(await page.locator('#modal .btn.p').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(39, 140, 255)');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-life-editor.png')});const longNote='这是一条完整保留的手动小事。'.repeat(12);await page.locator('#spy_life_note_edit').fill(longNote);await page.getByRole('button',{name:'记进小事簿',exact:true}).click();assert(await page.evaluate(text=>lifeNotes()[0].text===text&&lifeNotes()[0].roleId===testId&&lifeNotes()[0].accountId===memoryScopeKey()&&lifeNotes()[0].tags[0]==='preference',longNote));
   await page.locator('.sl-card header button').first().click();assert(await page.locator('#modal').textContent().then(t=>t.includes('用户手动补充的事实')));await page.getByRole('button',{name:'编辑内容与分类',exact:true}).click();await page.locator('#spy_life_note_edit').fill('修改后仍然保留的小事');await page.locator('#slCategory').selectOption('promise');await page.getByRole('button',{name:'保存修改',exact:true}).click();assert(await page.evaluate(()=>lifeNotes()[0].text==='修改后仍然保留的小事'&&lifeNotes()[0].tags[0]==='promise'));
   await page.locator('.sl-card header button').first().click();if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-life-actions.png')});await page.getByRole('button',{name:'删除这条小事',exact:true}).click();assert(await page.locator('#cfm.spy-life-modal').count());await page.locator('#cfmNo').click();assert(await page.evaluate(()=>lifeNotes()[0].text==='修改后仍然保留的小事'));await page.getByRole('button',{name:'删除这条小事',exact:true}).click();if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-life-confirm.png')});await page.evaluate(()=>lifeNotes().unshift({id:'concurrent_life_note',text:'并发新增的记录必须保留',roleId:'another_role',ts:Date.now()}));await page.locator('#cfmYes').click();assert(await page.evaluate(()=>lifeNotes().some(n=>n.id==='concurrent_life_note')&&!lifeNotes().some(n=>n.text==='修改后仍然保留的小事')));
   await page.locator('.sl-card header button').first().click();await page.getByRole('button',{name:'编辑内容与分类',exact:true}).click();await page.locator('#spy_life_note_edit').fill('手动修正角色观察');await page.getByRole('button',{name:'保存修改',exact:true}).click();assert(await page.evaluate(()=>spyLifeNoteRows(testId)[0].n.source==='manual'&&!spyLifeNoteRows(testId)[0].n.rolePerspective));
   await page.getByRole('button',{name:'添加',exact:false}).first().click();await page.evaluate(()=>_spyLifeDraft.account='stale');await page.locator('#spy_life_note_edit').fill('不可跨账号写入');await page.getByRole('button',{name:'记进小事簿',exact:true}).click();assert(await page.evaluate(()=>!lifeNotes().some(n=>n.text==='不可跨账号写入')));await page.evaluate(()=>{go('settings');openModal('<h3>设置</h3>');});assert.equal(await page.locator('#modal.spy-life-modal').count(),0);await page.evaluate(()=>closeModal());
   assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>lifeNotes().some(n=>n.text==='手动修正角色观察')&&lifeNotesAutoOn()));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,lifeStudio:true,roleAccountScope:true,search:true,filters:true,pagination:true,autoToggleKeepsHistory:true,crud:true,fullText:true,concurrentDeleteSafe:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_ROLE_DATES==='1'){
   await page.evaluate(()=>{previewDateStudio();getC(testId).summaries=[{offlineId:'demo_date_memory',text:'旧重点',imp:4}];msgs(testId).push({id:'date_accepted',type:'dateinvite',role:'assistant',accepted:true},{id:'date_declined',type:'dateinvite',role:'assistant',declined:true},{id:'date_user',type:'dateinvite',role:'user'});S.messages[accountMessageKey(testId,'other')]=[{id:'date_other_account',type:'dateinvite',role:'assistant'}];window.dateBefore=JSON.stringify({offline:S.offline,messages:S.messages});render();});
   assert(await page.evaluate(()=>dateBefore===JSON.stringify({offline:S.offline,messages:S.messages})),'render must not mutate real sessions or invitations');
   for(const width of [320,390,430]){await page.setViewportSize({width,height:1000});assert(await page.locator('.sd-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));}
   assert.equal(await page.locator('.sd-live').count(),1);assert.equal(await page.locator('.sd-next').count(),0);assert.equal(await page.locator('.sd-card-link').count(),0,'active tab must not include pending invitation cards');assert(await page.locator('.sd-elapsed').textContent().then(t=>t.includes('42分钟')));assert(await page.locator('.sd-tabs').textContent().then(t=>t.includes('正在约会 1')&&t.includes('待确认 1')&&t.includes('约会回忆 1')));await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-date-'+(privateApp?'private':'web')+'.png')});
   await page.getByRole('button',{name:'待确认 1',exact:true}).click();assert(await page.locator('.sd-records .sd-empty').count());await page.locator('.sd-month').click();assert(await page.locator('#modal.spy-date-modal').count());await page.locator('#sdDay').fill(await page.evaluate(()=>spyDateDay(Date.now()+2*86400000)));await page.getByRole('button',{name:'查看这一天',exact:true}).click();assert.equal(await page.locator('.sd-records .sd-card').count(),1);await page.locator('.sd-records .sd-card-link').click();assert(await page.locator('#modal').textContent().then(t=>t.includes('去微信查看原始邀请')));if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-date-invitation.png')});await page.getByRole('button',{name:'去微信查看邀请',exact:true}).click();assert.equal(await page.evaluate(()=>cur().p),'chat');assert(await page.evaluate(()=>!msgs(testId).find(m=>m.id==='demo_date_invite').accepted));
   await page.evaluate(()=>{_spyApp='date';stack=[{p:'spy',id:testId}];render();spyDateState(testId).filter='memory';spyDateState(testId).day=spyDateDay(Date.now()-86400000);render();});assert.equal(await page.locator('.sd-records .sd-card').count(),1);await page.locator('.sd-records .sd-card-link').click();assert.equal(await page.locator('.sd-memory').count(),1);if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-date-memory.png')});
   await page.getByRole('button',{name:'编辑这条重点 ›',exact:true}).click();await page.locator('#sdMemory').fill('修改后仍然保留的约会重点');await page.locator('#sdImportance').selectOption('5');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-date-editor.png')});await page.getByRole('button',{name:'保存重点',exact:true}).click();assert(await page.evaluate(()=>offData(testId).memory[0].text==='修改后仍然保留的约会重点'&&offData(testId).memory[0].imp===5&&getC(testId).summaries[0].text.includes('修改后仍然保留的约会重点')&&getC(testId).summaries[0].imp===5));
   await page.getByRole('button',{name:'关闭',exact:true}).click();await page.getByRole('button',{name:'约ta见面',exact:false}).click();assert(await page.locator('#modal.spy-date-modal').count());for(const width of [320,390,430]){await page.setViewportSize({width,height:1000});assert(await page.locator('#modalSheet').evaluate(n=>n.scrollWidth<=n.clientWidth+1));}if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-date-create.png')});await page.getByRole('button',{name:'取消',exact:true}).click();assert(await page.evaluate(()=>S.offline[testId].session==='demo_date_live'));
   await page.evaluate(()=>spyDateEdit(testId,0));await page.getByRole('button',{name:'删除这条重点',exact:true}).click();assert(await page.locator('#cfm.spy-date-modal').count());await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>offData(testId).memory.length),1);await page.getByRole('button',{name:'删除这条重点',exact:true}).click();await page.locator('#cfmYes').click();assert.equal(await page.evaluate(()=>offData(testId).memory.length),0);assert.equal(await page.evaluate(()=>getC(testId).summaries.length),0);await page.getByRole('button',{name:'关闭',exact:true}).click();
   await page.evaluate(()=>{offData(testId).memory=['旧格式约会记忆'];spyDateEdit(testId,0);_spyDateDraft.account='stale';});await page.locator('#sdMemory').fill('不可跨账号写入');await page.getByRole('button',{name:'保存重点',exact:true}).click();assert.equal(await page.evaluate(()=>offData(testId).memory[0]),'旧格式约会记忆');await page.evaluate(()=>{go('settings');openModal('<h3>设置</h3>');});assert.equal(await page.locator('#modal.spy-date-modal').count(),0);await page.evaluate(()=>closeModal());
   assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>Object.values(S.offline).some(o=>o.session==='demo_date_live'&&o.memory[0]==='旧格式约会记忆')));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,roleDateStudio:true,realDataReadOnly:true,dateFilter:true,archiveEditDelete:true,inviteRoute:true,smallScreen:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_ROLE_ORGANIZER==='1'){
   await page.evaluate(()=>{previewOrganizer('roleschedule');render();});
   for(const width of [320,390,430]){await page.setViewportSize({width,height:960});assert(await page.locator('.so-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'schedule fits');}
   await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-todo-'+(privateApp?'private':'web')+'.png')});
   await page.getByRole('button',{name:'添加行程',exact:false}).click();assert(await page.locator('#modal.spy-organizer-modal').count());await page.locator('#soText').fill('测试新增行程');await page.locator('#soTime').fill('21:00');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-todo-editor.png')});await page.getByRole('button',{name:'保存行程',exact:true}).click();assert(await page.evaluate(()=>S.spy[testId].todo.items[0].text==='测试新增行程'));
   await page.getByRole('button',{name:'完成行程',exact:true}).first().click();assert(await page.evaluate(()=>S.spy[testId].todo.items[0].done));await page.getByRole('button',{name:'测试新增行程',exact:false}).click();await page.locator('#soText').fill('已修改的行程');await page.getByRole('button',{name:'保存行程',exact:true}).click();assert(await page.evaluate(()=>S.spy[testId].todo.items[0].text==='已修改的行程'));
   await page.evaluate(()=>{previewOrganizer('grudgenotes');render();});
   for(const width of [320,390,430]){await page.setViewportSize({width,height:960});assert(await page.locator('.so-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'ledger fits');}
   assert.equal(await page.locator('.so-grudge').count(),3);assert.equal(await page.locator('.so-grudge-heading>button').evaluate(n=>getComputedStyle(n).color),'rgb(255, 40, 56)');await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-grudge-'+(privateApp?'private':'web')+'.png')});
   await page.getByRole('button',{name:'未消气 2',exact:true}).click();assert.equal(await page.locator('.so-grudge').count(),2);await page.getByRole('button',{name:'标记已和好 ✓',exact:true}).first().click();assert.equal(await page.locator('.so-grudge').count(),1);await page.getByRole('button',{name:'全部 3',exact:true}).click();
   await page.getByRole('button',{name:'记一笔',exact:false}).first().click();assert(await page.locator('#modal.spy-grudge-modal').count());await page.locator('#soText').fill('等你一起看电影，你却偷偷先看了。');assert.equal(await page.locator('#modal .btn.p').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(255, 40, 56)');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-grudge-editor.png')});await page.getByRole('button',{name:'保存记录',exact:true}).click();assert.equal(await page.locator('.so-grudge').count(),4);
   await page.getByRole('button',{name:'编辑这笔记仇',exact:true}).first().click();await page.getByRole('button',{name:'删除这笔记录',exact:true}).click();assert(await page.locator('#cfm.spy-grudge-modal').count());await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>getC(testId).grudges.length),4);await page.getByRole('button',{name:'删除这笔记录',exact:true}).click();if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/role-grudge-confirm.png')});await page.locator('#cfmYes').click();assert.equal(await page.locator('.so-grudge').count(),3);
   await page.getByRole('button',{name:'编辑这笔记仇',exact:true}).first().click();await page.locator('#soText').fill('修改后的真实保存记录');await page.getByRole('button',{name:'保存记录',exact:true}).click();assert(await page.evaluate(()=>getC(testId).grudges[0].text==='修改后的真实保存记录'));
   await page.evaluate(()=>{spyAddGrudge(testId);_spyOrganizerDraft.account='stale-account';});await page.locator('#soText').fill('不可跨账号保存');await page.getByRole('button',{name:'保存记录',exact:true}).click();assert.equal(await page.evaluate(()=>getC(testId).grudges.length),3);
   await page.evaluate(()=>{spyAddGrudge(testId);getC(testId).grudges=[];render();});await page.evaluate(()=>closeModal());assert.equal(await page.locator('.so-grudge').count(),0);assert(await page.getByText('小本本还是空的',{exact:true}).isVisible());await page.getByRole('button',{name:'记下第一笔',exact:false}).click();await page.locator('#soText').fill('空本新增成功');await page.getByRole('button',{name:'保存记录',exact:true}).click();assert.equal(await page.locator('.so-grudge').count(),1);
   await page.evaluate(()=>{spyOrganizerEditor('grudge',testId,0);getC(testId).grudges.splice(0,1);});await page.locator('#soText').fill('旧编辑不能覆盖');await page.getByRole('button',{name:'保存记录',exact:true}).click();assert.equal(await page.evaluate(()=>getC(testId).grudges.length),0);
   await page.evaluate(()=>{previewOrganizer('grudgenotes');getC(testId).grudges[0].text='修改后的真实保存记录';render();});
   await page.evaluate(()=>{go('settings');openModal('<h3>设置测试</h3>');});assert.equal(await page.locator('#modal.spy-organizer-modal').count(),0);await page.evaluate(()=>closeModal());
   assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert(await page.evaluate(()=>S.contacts.some(c=>c.grudges?.[0]?.text==='修改后的真实保存记录')));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,organizer:true,addEditToggleDelete:true,filters:true,modalStyle:true,smallScreen:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_ROLEPLAY_STUDIO==='1'){
   await page.evaluate(()=>{const first=S.contacts[0];S.contacts=Array.from({length:6},(_,i)=>({...first,id:i?'rp_demo_'+i:first.id,name:['克劳德先生','妈妈','爸爸','Claude','DeepSeek','Gemini'][i],remark:'',deleted:false}));window.rpStudioOriginalPersonas=JSON.stringify(S.contacts.map(c=>[c.id,c.persona]));const d=rpData(first.id);Object.assign(d,{active:true,title:'雨夜书店',scene:'书店里亮着一盏灯',msgs:[{id:'rp_line',who:'旁白',text:'书店里亮着一盏灯'}],startedAt:Date.now(),memory:[{title:'旧日书店',summary:'上次剧情的独立存档',when:'今天'}]});go('rphub');});
   await page.evaluate(()=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=()=>reject(Error('roleplay art missing'));img.src='assets/roleplay-studio/theatre-card.png?r=user-choice-4';}));assert.equal(await page.locator('.rp-cat-avatar').first().evaluate(n=>getComputedStyle(n,':before').content),'none');assert.equal(await page.locator('.rp-avatar-outline').first().evaluate(n=>getComputedStyle(n).color),'rgb(236, 168, 204)');assert.equal(await page.locator('.rp-studio-search>svg').evaluate(n=>getComputedStyle(n).color),'rgb(236, 168, 204)');assert(await page.locator('.rp-studio-refresh').evaluate(n=>{const b=n.getBoundingClientRect(),s=n.querySelector('svg').getBoundingClientRect();return Math.abs(b.x+b.width/2-s.x-s.width/2)<.15&&Math.abs(b.y+b.height/2-s.y-s.height/2)<.15;}));
   const prefix=privateApp?'roleplay-private':'roleplay-web';await page.setViewportSize({width:430,height:900});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-full.png')});assert.equal(await page.locator('[data-rp-role]').count(),5);assert.equal(await page.locator('.rp-studio-tabs button').allTextContents().then(x=>x.join('|')).then(x=>x.includes('全部 6')&&x.includes('进行中 1')&&x.includes('未开局 5')),true);
   await page.getByLabel('搜索角色',{exact:true}).fill('DeepSeek');assert.equal(await page.locator('[data-rp-role]').count(),1);await page.getByLabel('搜索角色',{exact:true}).fill('');await page.getByRole('button',{name:'未开局 5',exact:true}).click();assert.equal(await page.locator('.rp-feature').count(),0);assert.equal(await page.locator('[data-rp-role]').count(),5);await page.getByRole('button',{name:'进行中 1',exact:true}).click();assert.equal(await page.locator('.rp-feature').count(),1);await page.locator('.rp-studio-tabs button').first().click();
   await page.getByRole('button',{name:'查看说明 ›',exact:false}).click();assert(await page.locator('#modal.roleplay-modal').count());if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/roleplay-help.png')});await page.getByRole('button',{name:'知道了',exact:true}).click();
   await page.getByRole('button',{name:'当前剧情更多操作',exact:true}).click();assert(await page.locator('#modal.roleplay-modal').count());if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/roleplay-more.png')});await page.getByRole('button',{name:'查看剧情存档',exact:true}).click();assert(await page.locator('.rp-archive-card').count());if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/roleplay-archive.png')});await page.locator('.rp-archive-card button').click();assert(await page.locator('#cfm.roleplay-modal').count());await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>rpData(testId).memory.length),1);await page.locator('.rp-archive-card button').click();await page.locator('#cfmYes').click();assert.equal(await page.evaluate(()=>rpData(testId).memory.length),0);await page.getByRole('button',{name:'关闭',exact:true}).click();
   await page.locator('.rp-feature-actions').getByRole('button',{name:'继续剧情',exact:true}).click();assert.equal(await page.evaluate(()=>cur().p),'rp');await page.evaluate(()=>{rpNarrate();});assert(await page.locator('#modal.roleplay-modal').count());await page.getByRole('button',{name:'取消',exact:true}).click();await page.evaluate(()=>rpMsgMenu(testId,'rp_line'));assert(await page.locator('#modal.roleplay-modal').count());await page.locator('#rp_e').fill('编辑后的剧情旁白');await page.getByRole('button',{name:'保存',exact:true}).click();assert.equal(await page.evaluate(()=>rpData(testId).msgs[0].text),'编辑后的剧情旁白');await page.evaluate(()=>go('rphub'));await page.getByRole('button',{name:'当前剧情更多操作',exact:true}).click();await page.getByRole('button',{name:'结束本局并存档',exact:true}).click();assert(await page.locator('#cfm.roleplay-modal').count());await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>rpData(testId).active),true);await page.evaluate(()=>{openSettings('network');openModal('<h3>设置隔离</h3><button class="btn p">保存</button>');});assert.equal(await page.locator('#modal.roleplay-modal').count(),0);assert.equal(await page.locator('#modal .btn.p').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(10, 132, 255)');await page.evaluate(()=>{closeModal();go('rphub');});
   await page.locator('[data-rp-role="rp_demo_1"] .rp-row-start').click();assert.equal(await page.evaluate(()=>cur().p),'rpset');assert(await page.locator('.roleplay-config').count());for(const width of [320,375,430]){await page.setViewportSize({width,height:900});assert(await page.locator('[data-rp-member]').evaluateAll(ns=>ns.every(n=>{const l=n.closest('label'),a=l.querySelector('.avatar'),b=l.parentElement.getBoundingClientRect(),r=a.getBoundingClientRect();return n.getBoundingClientRect().width<=24&&r.left>=b.left&&r.right<=b.right&&l.scrollWidth<=l.clientWidth+1;})),'roleplay member avatars and checkboxes stay inside their card');assert(await page.locator('.roleplay-config>.scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'roleplay setup has no horizontal overflow');}await page.setViewportSize({width:430,height:900});const rpSelectedMemberId=await page.locator('[data-rp-member]').first().getAttribute('data-rp-member');await page.locator('[data-rp-member]').first().check();assert(await page.locator('[data-rp-member]').first().evaluate(n=>n.checked));await page.locator('#rp_title').fill('真实配置保存');await page.locator('#rp_plot').fill('独立剧情背景');await page.locator('#rp_scene').fill('开场场景');await page.locator('#rp_his_role').fill('书店主人');await page.locator('#rp_me_role').fill('访客');await page.evaluate(()=>{window.rpAI=async()=>{};});if(privateApp){await page.locator('#rp_date').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/roleplay-setup.png')});}await page.getByRole('button',{name:'直接开局',exact:true}).click();assert.equal(await page.evaluate(()=>rpData('rp_demo_1').title),'真实配置保存');assert.equal(await page.evaluate(()=>rpData('rp_demo_1').active),true);assert.equal(await page.evaluate(()=>rpData('rp_demo_1').hisRole),'书店主人');assert(await page.evaluate(cid=>rpData('rp_demo_1').members.some(m=>m.id===cid),rpSelectedMemberId));await page.evaluate(()=>go('rphub'));
   await page.evaluate(()=>go('wxsteps'));assert.equal(await page.locator('.wx-steps-icon .sb-wechat-icon').count(),1);assert.equal(await page.locator('.wx-steps-icon path[fill="#07c160"]').evaluate(n=>getComputedStyle(n).fill),'rgb(7, 193, 96)');assert.equal(await page.locator('.wx-steps-icon path[fill="#fff"]').evaluate(n=>getComputedStyle(n).fill),'rgb(255, 255, 255)');assert.equal(await page.locator('.wx-steps-icon circle').count(),4);await page.evaluate(()=>go('rphub'));await page.setViewportSize({width:375,height:812});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-375.png')});assert(await page.locator('.rp-studio-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));assert(await page.evaluate(()=>JSON.stringify(S.contacts.map(c=>[c.id,c.persona]))===rpStudioOriginalPersonas));await page.evaluate(()=>{chatAPI=async()=> '这次剧情在书店相遇，两人交换了线索，并约好下次继续。';});await page.getByRole('button',{name:'克劳德先生更多操作',exact:true}).click();await page.getByRole('button',{name:'结束本局并存档',exact:true}).click();await page.locator('#cfmYes').click();await page.waitForFunction(()=>!rpData(testId).active&&rpData(testId).memory.length===1);assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);assert.equal(await page.evaluate(()=>rpData('rp_demo_1').title),'真实配置保存');assert(await page.evaluate(cid=>rpData('rp_demo_1').members.some(m=>m.id===cid),rpSelectedMemberId));assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,roleplayStudio:true,search:true,filters:true,continue:true,setupSave:true,archiveDeleteConfirm:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_WORLDBOOK_ARCHIVE==='1'){
   await page.evaluate(()=>{S.worldbookCategories=[{id:'daily',name:'日常'},{id:'games',name:'游戏'},{id:'settings',name:'设定'},{id:'story',name:'剧情'},{id:'chat',name:'聊天'}];S.worldbook=[['social','微信 / 电话 / 朋友圈','社交相关的称呼与行为习惯','daily',true,true],['roleplay','角色扮演','角色身份、性格与互动边界','settings',true,true],['date','线下约会','地点、约会场景与互动规则','daily',false,false],['jail','小黑屋','剧情规则、氛围与限制','story',false,false],['games','各种游戏','各类游戏的玩法和世界观','games',false,false],['alter','马甲聊天','身份切换与聊天规则','chat',true,false]].map(([id,name,content,categoryId,always,pinned])=>({id,name,content,categoryId,always,pinned,enabled:true,keys:always?'':'演示词',contacts:[]}));S.settings.worldbookApps={wechat:true,offline:false,roleplay:true,jail:true,games:true,alter:true};save();go('worldbook');});
   await page.evaluate(()=>Promise.all(['archive-icons.png','footer-cat.png'].map(n=>new Promise((resolve,reject)=>{const im=new Image();im.onload=resolve;im.onerror=()=>reject(new Error(n));im.src='assets/worldbook-archive/'+n;}))));
   const prefix=privateApp?'worldbook-private':'worldbook-web';await page.setViewportSize({width:430,height:1000});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-full.png')});assert.equal(await page.locator('.wb-stats b').allTextContents().then(x=>x.join('/')),'6/6');
   await page.getByLabel('搜索世界书',{exact:true}).fill('地点');assert.equal(await page.locator('[data-world-id]').count(),1);assert.equal(await page.locator('[data-world-id]').getAttribute('data-world-id'),'date');await page.getByLabel('搜索世界书',{exact:true}).fill('');
   await page.locator('.wb-tabs button').filter({hasText:'日常'}).click();assert.equal(await page.locator('[data-world-id]').count(),2);await page.locator('.wb-tabs button').filter({hasText:'全部'}).click();
   await page.getByRole('switch',{name:'允许软件使用世界书',exact:true}).click();assert.equal(await page.evaluate(()=>WORLD_SCOPE_OPTIONS.some(([k])=>worldbookScopeOn(k))),false);await page.getByRole('switch',{name:'允许软件使用世界书',exact:true}).click();assert.equal(await page.evaluate(()=>worldbookScopeOn('offline')),false);assert.equal(await page.evaluate(()=>worldbookScopeOn('wechat')),true);
   await page.getByRole('switch',{name:'启用线下约会',exact:true}).click();assert.equal(await page.evaluate(()=>S.worldbook.find(w=>w.id==='date').enabled),false,JSON.stringify({errors,onclick:await page.getByRole('switch',{name:'启用线下约会',exact:true}).getAttribute('onclick')}));
   await page.getByRole('button',{name:'线下约会更多操作',exact:true}).click();assert(await page.locator('#modal.worldbook-modal').count());if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/worldbook-menu.png')});await page.getByRole('button',{name:'设为常用档案',exact:true}).click();assert.equal(await page.evaluate(()=>S.worldbook.find(w=>w.id==='date').pinned),true);
   await page.getByRole('button',{name:'新建世界书',exact:true}).first().click();await page.locator('#w_name').fill('验证档案');await page.locator('#w_content').fill('这是真实保存的验证内容');await page.locator('#w_category').selectOption('daily');await page.locator('#modal .btn.p').click();assert.equal(await page.evaluate(()=>S.worldbook.find(w=>w.name==='验证档案').categoryId),'daily');
   await page.locator('[data-world-id="date"] .wb-row-main').click();await page.locator('#w_keys').fill('地点,餐厅');await page.locator('#modal .btn.p').click();assert(await page.evaluate(()=>{const w=S.worldbook.find(w=>w.id==='date');return w.pinned&&w.enabled===false&&w.keys==='地点,餐厅';}));
   await page.getByRole('button',{name:'验证档案更多操作',exact:true}).click();const downloadWait=page.waitForEvent('download');await page.getByRole('button',{name:'导出 JSON',exact:true}).click();const download=await downloadWait;assert.equal(JSON.parse(fs.readFileSync(await download.path(),'utf8')).worldbook[0].name,'验证档案');await page.evaluate(()=>closeModal());
   await page.getByRole('button',{name:'验证档案更多操作',exact:true}).click();await page.getByRole('button',{name:'复制档案（副本默认停用）',exact:true}).click();assert.equal(await page.evaluate(()=>S.worldbook.find(w=>w.name==='验证档案（副本）').enabled),false);
   await page.getByRole('button',{name:'验证档案（副本）更多操作',exact:true}).click();await page.getByRole('button',{name:'删除档案',exact:true}).click();assert(await page.locator('#cfm.worldbook-modal').count());await page.locator('#cfmNo').click();assert(await page.evaluate(()=>S.worldbook.some(w=>w.name==='验证档案（副本）')));await page.getByRole('button',{name:'删除档案',exact:true}).click();await page.locator('#cfmYes').click();assert.equal(await page.evaluate(()=>S.worldbook.some(w=>w.name==='验证档案（副本）')),false);
   await page.getByRole('button',{name:'分类',exact:true}).click();await page.locator('#worldbook_category_new').fill('新分类');await page.getByRole('button',{name:'添加',exact:true}).click();assert(await page.evaluate(()=>S.worldbookCategories.some(c=>c.name==='新分类')));await page.locator('#modal .it').filter({hasText:'新分类'}).getByRole('button',{name:'改名',exact:true}).click();await page.locator('#worldbook_category_rename').fill('改名分类');await page.locator('#modal .btn.p').click();assert(await page.evaluate(()=>S.worldbookCategories.some(c=>c.name==='改名分类')));await page.evaluate(()=>{S.worldbook.find(w=>w.name==='验证档案').categoryId=S.worldbookCategories.find(c=>c.name==='改名分类').id;});await page.locator('#modal .it').filter({hasText:'改名分类'}).getByRole('button',{name:'删除',exact:true}).click();await page.locator('#cfmYes').click();assert(await page.evaluate(()=>S.worldbook.some(w=>w.name==='验证档案'&&w.categoryId==='')));
   await page.evaluate(()=>{S.worldbook.push({id:'quoted\"id',name:'引号\"档案',content:'特殊字符验证',enabled:true,always:true,contacts:[]});render();});await page.getByRole('switch',{name:'启用引号"档案',exact:true}).click();await page.getByRole('button',{name:'引号"档案更多操作',exact:true}).click();await page.getByRole('button',{name:'编辑内容、分类与触发方式',exact:true}).click();assert.equal(await page.locator('#w_name').inputValue(),'引号"档案');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/worldbook-editor.png')});await page.locator('#w_content').fill('特殊字符编辑保存');await page.locator('#modal .btn.p').click();assert(await page.evaluate(()=>S.worldbook.some(w=>w.id==='quoted"id'&&w.content==='特殊字符编辑保存'&&!w.enabled)));
   const chooserPromise=page.waitForEvent('filechooser');await page.getByRole('button',{name:'导入',exact:true}).click();const chooser=await chooserPromise;await chooser.setFiles({name:'验证导入.txt',mimeType:'text/plain',buffer:Buffer.from('真实文件选择与FileReader导入')});await page.waitForFunction(()=>S.worldbook.some(w=>w.name==='验证导入'));assert.equal(await page.evaluate(()=>S.worldbook.find(w=>w.name==='验证导入').always),true);
   await page.getByRole('button',{name:'查看说明 ›',exact:false}).click();assert(await page.locator('#modal').textContent().then(x=>x.includes('常用档案')));await page.evaluate(()=>closeModal());await page.getByRole('button',{name:'共享范围更多操作',exact:true}).click();if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/worldbook-scope.png')});await page.evaluate(()=>closeModal());
   await page.setViewportSize({width:375,height:812});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-375.png')});assert(await page.locator('.wb-scroll').evaluate(n=>n.scrollWidth<=n.clientWidth+1));await page.evaluate(()=>{save();});assert(await page.evaluate(()=>saveNowAsync()));await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html'));await page.waitForFunction(()=>window.__northBootReady);await page.evaluate(()=>{if(!S.worldbook.some(w=>w.name==='验证档案'))throw new Error('worldbook persistence lost');if(!S.worldbook.find(w=>w.id==='date').pinned)throw new Error('pin persistence lost');});assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,worldbookArchive:true,search:true,categories:true,crud:true,importFile:true,scopeRestore:true,persistence:true,pageErrors:0}));await page.close();continue;
  }
  if(process.env.NORTH_GAMEHUB_MODALS==='1'){
   await page.evaluate(()=>openGames());const proof=[];
   const inspect=async(name,selector='#modal')=>{const result=await page.locator(selector).evaluate(m=>{const panel=m.querySelector('.sheet,.cfmbox'),c=getComputedStyle(panel);return{marked:m.classList.contains('gamehub-modal'),border:c.borderTopColor,radius:c.borderTopLeftRadius,bg:c.backgroundImage,blur:c.backdropFilter,overflow:panel.scrollWidth>panel.clientWidth+1,buttons:[...panel.querySelectorAll('.btn.p,.cfmb.p')].map(n=>{const a=getComputedStyle(n);return{color:a.color,image:a.backgroundImage}})};});assert(result.marked,name+' marker');assert.equal(result.border,'rgb(139, 103, 126)',name+' border');assert.equal(result.blur,'none',name+' solid');assert.equal(result.overflow,false,name+' horizontal overflow');assert(result.buttons.every(x=>x.color==='rgb(53, 35, 47)'&&x.image.includes('linear-gradient')),name+' pink action');proof.push({name,...result});};
   for(const [name,kind] of [['settings','settings'],['invitation','invite'],['drawing','drawing'],['beads','beads'],['soup','soup'],['escape','escape'],['undercover','undercover'],['multiplayer-soup','multi-soup'],['multiplayer-drama','multi-drama'],['multiplayer-undercover','multi-undercover'],['multiplayer-wordguess','multi-wordguess'],['gallery','gallery']]){
    await page.evaluate(kind=>{closeModal();openGames();if(kind==='settings')gameHubSettings();else if(kind==='invite')pickGameChar('drawguess');else if(kind==='drawing')dgOpenSetup(testId);else if(kind==='beads')beadOpenSetup(testId);else if(kind==='soup')soupCfg(testId);else if(kind==='escape')escapeCfg(testId);else if(kind==='undercover')ucConfig(testId);else if(kind.startsWith('multi-'))openMixedGamePicker(kind.slice(6));else dgOpenGallery();},kind);await inspect(name);
    assert(await page.locator('#modal label.avline').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).display==='flex'&&n.getBoundingClientRect().height>=50)),name+' role rows aligned');
    if(privateApp&&['settings','drawing','multiplayer-soup'].includes(name))await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/gamehub-modal-'+name+'.png')});
   }
   await page.evaluate(()=>{closeModal();openMixedGamePicker('soup');});await page.locator('[data-mgr-role]').first().click();assert.equal(await page.locator('[data-mgr-role].on').count(),1);await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-mgr-role].on')).backgroundColor==='rgb(217, 154, 184)');assert.equal(await page.locator('[data-mgr-role].on').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(217, 154, 184)');
   await page.evaluate(()=>{closeModal();window.modalConfirmResult=undefined;uiConfirm('结束本局并保留记录？').then(v=>modalConfirmResult=v);});await inspect('confirmation','#cfm');if(privateApp)await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/gamehub-modal-confirm.png')});await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>modalConfirmResult),false);
   await page.evaluate(()=>{openChat(testId);dgOpenSetup(testId);});await inspect('game-setup-from-chat');await page.evaluate(()=>{uiConfirm('保留当前游戏选择？');});await inspect('nested-confirm-from-chat','#cfm');await page.locator('#cfmNo').click();await page.evaluate(()=>closeModal());
   await page.evaluate(()=>{openChat(testId);chatAddMenu();});assert.equal(await page.locator('#modal').evaluate(m=>m.classList.contains('gamehub-modal')),false);await page.evaluate(()=>{closeModal();openSettings('network');openModal('<h3>设置隔离检查</h3><button class="btn p">保存</button>');});assert.equal(await page.locator('#modal .btn.p').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(10, 132, 255)');
   await page.setViewportSize({width:375,height:812});await page.evaluate(()=>{closeModal();openGames();dgOpenSetup(testId);});await inspect('drawing-375');assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,gameHubModals:proof.length,isolated:true,pageErrors:errors.length,proof}));await page.close();continue;
  }
  if(process.env.NORTH_GAMEHUB_REFERENCE==='1'){
   await page.evaluate(privateApp=>{const c=getC(testId);c.name='测试角色';c.remark='';const g=__beadTest.fresh(c.id,23,22);g.phase='play';g.target=g.target.map((x,i)=>i===0?'':'#d59cb9');S.me.beadStudio={drafts:{[c.id]:g},works:[]};
    if(privateApp){S.settings.gameUseAux=true;save();openGames();return;}
    const routes=[0,1,2,3].map(i=>chatRouteCopy({base:'https://fake.invalid/route'+i,key:'fixture',model:'main'+i,aux:{model:'aux'+i}}));
    Object.assign(S.settings,{chatRoutes:routes,chatRouteActive:3,chat:chatMainCopy(routes[3]),aux:routes[3].aux,gameFollowWechat:false,gameRouteIndex:2,gameUseAux:true});
    Object.assign(c,{chatRouteIndex:1,model:'aux'});save();openGames();
   },privateApp);
   await page.waitForFunction(()=>document.querySelector('.gamehub-reference'));
   await page.waitForFunction(()=>{const a=new Image();a.src='assets/game-hub/hero-board.png';return a.complete&&a.naturalWidth>0;});
   await page.evaluate(()=>Promise.all(['assets/game-hub/hero-board.png','assets/game-hub/game-icons.png','assets/game-hub/heart-card.png','assets/game-hub/dice.png'].map(src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>image.naturalWidth>0?resolve():reject(new Error(src));image.onerror=()=>reject(new Error('Missing game asset: '+src));image.src=src;}))));
   const diceProof=await page.locator('.gamehub-icon-tod').evaluate(n=>{const c=getComputedStyle(n);return{image:c.backgroundImage,border:c.borderTopWidth,shadow:c.boxShadow,width:n.getBoundingClientRect().width};});assert(diceProof.image.includes('/dice.png'));assert.equal(diceProof.border,'0px');assert.equal(diceProof.shadow,'none');assert(diceProof.width>=46);
   const prefix=privateApp?'gamehub-private':'gamehub-web';
   const inspect=async()=>page.evaluate(()=>({count:document.querySelectorAll('.gamehub-card').length,headline:document.querySelector('.gamehub-hero h2').textContent,top:document.querySelector('.gamehub-nav .t').textContent,letters:document.querySelector('.gamehub-hero').textContent,overflow:document.querySelector('.gamehub-scroll').scrollWidth>document.querySelector('.gamehub-scroll').clientWidth}));
   let proof=await inspect();assert.equal(proof.count,privateApp?13:14);assert.equal(await page.locator('.gamehub-card[data-game="gomoku"]').count(),privateApp?0:1);assert.equal(proof.headline,'游戏大厅');assert.equal(proof.top,'');assert(proof.letters.includes('GAME STUDIO')&&proof.letters.includes('PLAY TOGETHER'));assert.equal(proof.overflow,false);
   await page.setViewportSize({width:430,height:1000});await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-full.png'),fullPage:true});if(privateApp)await page.locator('.gamehub-card.featured').screenshot({path:path.join(root,'.codex_tmp/eight-chat/gamehub-private-heart.png')});await page.setViewportSize({width:430,height:900});
   for(const label of ['双人','剧情','轻松']){await page.getByRole('button',{name:label,exact:true}).click();const count=await page.locator('.gamehub-card').count();assert(count>0&&count<proof.count);}
   await page.getByRole('button',{name:'全部',exact:true}).click();assert.equal(await page.locator('.gamehub-card').count(),proof.count);
   await page.getByRole('button',{name:'双人',exact:true}).click();await page.evaluate(()=>{window.hubRandomSaved=Math.random;Math.random=()=>0;});try{await page.locator('.gamehub-random').click();assert((await page.locator('#modal').textContent()).includes('邀请谁一起玩'));}finally{await page.evaluate(()=>{Math.random=hubRandomSaved;closeModal();gameHubFilterSet('all');});}
   assert(await page.locator('.gamehub-multi').evaluateAll(ns=>ns.every(n=>getComputedStyle(n).color==='rgb(53, 35, 47)'&&getComputedStyle(n).borderTopColor==='rgb(231, 179, 204)')));
   if(privateApp){
    await page.locator('.gamehub-model').click();assert.equal(await page.evaluate(()=>gameModelUseAux()),false);await page.locator('.gamehub-settings').click();assert(await page.locator('#game_hist').count());await page.evaluate(()=>closeModal());
   }else{
    assert.equal(await page.locator('.gamehub-nav .gamehub-model').count(),0);
    const openHubSettings=async()=>{await page.locator('.gamehub-settings').click();await page.locator('#game_hist').waitFor();};
    const saveHubSettings=async()=>{await page.locator('#modal').getByRole('button',{name:'保存',exact:true}).click();await page.locator('#game_hist').waitFor({state:'hidden'});};
    const gameProbe=()=>page.evaluate(async()=>{
     const role=getC(testId),previous=_gs,begin=testCalls.length;
     _gs={cid:role.id,kind:'quick',title:'快问快答',intro:'检查游戏选路',msgs:[],busy:false,t:100};
     try{
      await gsKick();
      _gs.msgs.push({id:uid(),who:'me',text:'继续'});await gsReply();
      return testCalls.slice(begin).filter(call=>call.messages.some(m=>String(m.content).includes('检查游戏选路'))).map(call=>call.model);
     }finally{_gs=previous;}
    });
    const wxSettings=()=>page.evaluate(()=>{const s=S.settings,c=getC(testId);return [s.chatRouteActive,s.chat.model,s.aux.model,c.chatRouteIndex,c.model,s.chatRoutes.map(r=>[r.base,r.model,r.aux.model])];});
    const beforeWechat=await wxSettings();
    const follow=page.locator('#game_follow'),gameRoute=page.locator('#game_route'),gameModel=page.locator('#game_model');
    await openHubSettings();assert.equal(await follow.getAttribute('aria-checked'),'false');
    assert.equal(await gameRoute.inputValue(),'2');assert.equal(await gameModel.inputValue(),'aux');
    await gameRoute.selectOption('0');await gameModel.selectOption('main');await page.locator('#game_hist').fill('9');
    await saveHubSettings();assert.deepEqual(await gameProbe(),['main0','main0']);
    await openHubSettings();assert.equal(await gameRoute.inputValue(),'0');assert.equal(await gameModel.inputValue(),'main');
    assert.equal(await page.locator('#game_hist').inputValue(),'9');
    await gameRoute.selectOption('3');await gameModel.selectOption('aux');
    await page.locator('#modal').getByRole('button',{name:'取消',exact:true}).click();
    await openHubSettings();assert.equal(await gameRoute.inputValue(),'0');assert.equal(await gameModel.inputValue(),'main');
    await follow.click();assert.equal(await follow.getAttribute('aria-checked'),'true');
    await saveHubSettings();assert.deepEqual(await gameProbe(),['aux1','aux1']);
    await openHubSettings();assert.equal(await follow.getAttribute('aria-checked'),'true');await follow.click();
    assert.equal(await gameRoute.inputValue(),'0');assert.equal(await gameModel.inputValue(),'main');
    await gameRoute.selectOption('2');await gameModel.selectOption('aux');await saveHubSettings();
    assert.deepEqual(await gameProbe(),['aux2','aux2']);assert.deepEqual(await wxSettings(),beforeWechat);
   }
   await page.locator('.gamehub-card[data-game="drawguess"]').click();assert((await page.locator('#modal').textContent()).includes('邀请谁一起玩'));await page.evaluate(()=>closeModal());
   await page.getByRole('button',{name:'多人',exact:true}).first().click();assert(await page.locator('#modal').isVisible());await page.evaluate(()=>closeModal());
   await page.locator('.gamehub-drafts button').first().click();assert.equal(await page.evaluate(()=>cur().p),'beadstudio');await page.evaluate(()=>openGames());
   await page.getByRole('button',{name:'我的画作',exact:false}).click();assert((await page.locator('#modal').textContent()).includes('我的画作'));await page.evaluate(()=>closeModal());
   const labelsFit=()=>page.evaluate(()=>[...document.querySelectorAll('.gamehub-card')].every(card=>{const title=card.querySelector('.gamehub-card-copy>b'),box=card.getBoundingClientRect(),t=title.getBoundingClientRect();return t.left>=box.left&&t.right<=box.right-10;}));assert(await labelsFit(),'430px title bounds');
   await page.setViewportSize({width:375,height:812});await page.evaluate(()=>{S.settings.gameUseAux=true;openGames();});await page.waitForTimeout(2100);proof=await inspect();assert.equal(proof.overflow,false);assert(await labelsFit(),'375px title bounds');await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-375.png')});assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,gameHubReference:true,entries:proof.count,gameRoutes:!privateApp,filters:true,drafts:true,gallery:true,pageErrors:errors.length}));await page.close();continue;
  }
  if(process.env.NORTH_SETTINGS_BLUE==='1'){
   await page.evaluate(()=>{S.me.name='North';openSettings();});
   const prefix=privateApp?'settings-private':'settings-web',proof={};
   const inspect=async(name)=>{await page.waitForTimeout(150);const colors=await page.evaluate(()=>{const page=document.querySelector('.page'),scroll=page.querySelector(':scope>.scroll'),nav=page.querySelector(':scope>.nav');return{route:cur().p,cls:page.className,scope:document.body.hasAttribute('data-settings-appearance'),css:[...document.styleSheets].filter(x=>x.href&&x.href.includes('glass-theme')).length,page:getComputedStyle(page).backgroundColor,image:getComputedStyle(page).backgroundImage,scroll:scroll&&getComputedStyle(scroll).backgroundColor,nav:nav&&getComputedStyle(nav).backgroundColor,buttons:[...document.querySelectorAll('.page .btn.p,.page .sw.on')].filter(x=>x.getClientRects().length).map(x=>getComputedStyle(x).backgroundColor)};});assert.equal(colors.page,'rgb(0, 0, 0)',name+' '+JSON.stringify(colors));assert.equal(colors.image,'none',name);if(colors.scroll)assert.equal(colors.scroll,'rgb(0, 0, 0)',name);if(colors.nav)assert.equal(colors.nav,'rgb(0, 0, 0)',name);assert(colors.buttons.every(x=>x==='rgb(10, 132, 255)'),JSON.stringify(colors));proof[name]=colors;};
   await inspect('home');await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-home.png')});
   for(const key of ['network','vision','voice','behavior','appearance','media','data']){await page.evaluate(k=>settingsCategoryOpen(k),key);await inspect(key);if(['network','behavior'].includes(key))await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-'+key+'.png')});}
   if(privateApp){await page.evaluate(()=>{const c=getC(testId);c.name='克劳德先生';S.couple={cid:c.id};S.settings.checkinByAccount={main:{enabled:true,cid:c.id,scope:'settings-color-preview',lines:['给我看看屏幕，别切。','你刚才在干嘛，眼神飘了。'],plans:[Date.now()+3600e3,Date.now()+4*3600e3,Date.now()+7*3600e3],planDay:new Date().getFullYear()+'-'+(new Date().getMonth()+1)+'-'+new Date().getDate(),receipts:[]}};PhoneCheckIn.open();PhoneCheckIn.peek();});await inspect('shortcuts');await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/'+prefix+'-shortcuts.png')});}
   await page.evaluate(()=>{openSettings('network');openModal('<h3>连接检查</h3><button class="btn p">确定</button>');});assert.equal(await page.locator('#modal .btn.p').evaluate(x=>getComputedStyle(x).backgroundColor),'rgb(10, 132, 255)');await page.evaluate(()=>{closeModal();openChat(testId);});assert.equal(await page.evaluate(()=>document.body.hasAttribute('data-settings-appearance')),false);assert.deepEqual(errors,[]);console.log(JSON.stringify({privateApp,settingsBlackBlue:proof,pageErrors:errors.length,scoped:true}));await page.close();continue;
  }
  if(process.env.NORTH_SEARCH_PARITY==='1'){
   await page.evaluate(()=>{window.searchFixtureSaved={messages:msgs(testId).slice(),groups:S.groups,theme:S.me.wxTheme};const rows=msgs(testId);rows.splice(0,rows.length,...Array.from({length:420},(_,i)=>({id:'search-gate-'+i,role:i%2?'assistant':'user',type:'text',content:i===5?'定位词 较早消息':i===410?'定位词 最近消息':'普通消息 '+i,time:Date.now()-500000+i*500})));S.groups=(S.groups||[]).concat([{id:'search-gate-group',name:'搜索核验群',members:[testId],msgs:[{id:'search-group-hit',senderId:testId,type:'text',content:'定位词 群里的消息',time:Date.now()-1000}]}]);S.me.wxTheme='white';openChatSearch(testId);});
   await page.locator('#wxs_in').fill('定位词');assert.equal(await page.locator('.wxs-row').count(),2);
   assert.equal(await page.locator('.wxs-page').evaluate(n=>getComputedStyle(n).backgroundColor),'rgb(237, 237, 237)');
   await page.locator('.wxs-row').filter({hasText:'较早消息'}).click();
   await page.waitForFunction(()=>cur().p==='chat'&&document.querySelector('.msg-jump-hit[data-message-id="search-gate-5"]'));
   const positioned=await page.locator('[data-message-id="search-gate-5"]').evaluate(n=>{const b=n.closest('.chatbg'),a=n.getBoundingClientRect(),r=b.getBoundingClientRect();return a.bottom>r.top&&a.top<r.bottom;});assert(positioned,'old matching message must be visibly positioned');
   await page.evaluate(()=>back());assert.equal(await page.locator('#wxs_in').inputValue(),'定位词');assert.equal(await page.locator('.wxs-row').count(),2);
   await page.evaluate(()=>{go('wechat');openWxSearch();});await page.locator('#wxs_in').fill('定位词');assert.equal(await page.locator('.wxs-row').count(),2,'one role row plus one group row');
   await page.locator('.wxs-row').filter({hasText:'搜索核验群'}).click();await page.waitForFunction(()=>cur().p==='group'&&document.querySelector('.msg-jump-hit[data-message-id="search-group-hit"]'));
   await page.evaluate(()=>go('gsettings',{id:'search-gate-group'}));await page.locator('#g_total').fill('4');await page.locator('.g-role-max').fill('2');await page.getByRole('button',{name:'完成',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>{const g=S.groups.find(g=>g.id==='search-gate-group');return[g.totalMax,g.roleMsgMax[testId]];}),[4,2]);
   await page.evaluate(()=>{const a=searchFixtureSaved;msgs(testId).splice(0,msgs(testId).length,...a.messages);S.groups=a.groups;S.me.wxTheme=a.theme;delete window.searchFixtureSaved;openChat(testId);});
   console.log(JSON.stringify({privateApp,searchParityActualPage:{oldMessagePositioned:true,keywordPreserved:true,groupJump:true,lightTheme:true,groupLimitsSaved:true}}));
  }
  // Real calendar UI: hidden-category defaults, saved participation switches and network setting.
  await page.evaluate(()=>{S.calendar=[];S.calendarPreferences={main:{legacyVisible:false}};S.calendarCollections=[{id:'gate-hidden',owner:'main',name:'隐藏分类',visible:false}];go('calendar');calNewEvent(todayStr());});
  await page.getByRole('textbox',{name:'日程标题',exact:true}).fill('手动新建可见回归');
  await page.evaluate(()=>{_calEventDraft.invitees=[testId];_calEventDraft.roleParticipation={[testId]:{mode:'remind',response:'accepted',prepare:true,followup:true}};calNewRender();});
  await page.getByRole('button',{name:/只告知/}).click();assert.equal(await page.evaluate(()=>calParticipation(_calEventDraft,testId).mode),'inform');
  await page.evaluate(()=>calNewSave());await page.waitForFunction(()=>!_calSaving);assert.equal(await page.evaluate(()=>S.calendar.length),1);assert.equal(await page.evaluate(()=>calEventVisible(S.calendar[0])),true);
  assert(await page.getByText('手动新建可见回归',{exact:true}).count());
  await page.evaluate(()=>calDetailOpen(S.calendar[0].id,S.calendar[0].date));
  await page.getByRole('button',{name:/帮我提醒/}).click();await page.waitForFunction(()=>!_calSaving);
  await page.getByRole('switch',{name:/提前准备/}).click();await page.waitForFunction(()=>!_calSaving);assert.equal(await page.evaluate(()=>calParticipation(S.calendar[0],testId).prepare),true);
  await page.getByRole('button',{name:/只告知/}).click();await page.waitForFunction(()=>!_calSaving);assert.equal(await page.evaluate(()=>calRoleCanRemind(S.calendar[0],testId)),false);assert.equal(await page.evaluate(()=>calParticipation(S.calendar[0],testId).prepare),false);
  await page.evaluate(()=>openSettings('network'));await page.getByRole('checkbox',{name:'流式回复',exact:true}).check();await page.evaluate(()=>chatRouteSaveCurrent());assert.equal(await page.evaluate(()=>S.settings.chat.streaming),true);
  console.log(JSON.stringify({privateApp,manualSaveVisible:true,participationButtons:true,streamToggle:true}));
  // Optional local thinking preview gate; fixture data is clearly labelled, never a paid API request.
  if(process.env.NORTH_THINKING_PREVIEW==='1'){
   await page.evaluate(()=>{S.settings.roleThinkingPreview=false;openSettings('media');});
   assert.equal(await page.locator('#s_rolethinking_budget').inputValue(),'2048');
   assert.equal(await page.getByRole('switch',{name:'在心声中查看思考摘要'}).getAttribute('aria-checked'),'false');
   await page.getByRole('switch',{name:'在心声中查看思考摘要'}).click();
   if(!privateApp){await page.locator('#s_rolethinking_budget').scrollIntoViewIfNeeded();await page.waitForTimeout(1800);await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/thinking-settings.png')});}
   const result=await page.evaluate(async()=>{const c=getC(testId),previousFetch=fetchT,previousChat=S.settings.chat,previousRoutes=S.settings.chatRoutes;try{S.settings.chat={base:'https://thinking-test.invalid/v1',key:'fixture',model:'[测试]claude-opus-4-6',maxTokens:4096,temp:.7};S.settings.chatRoutes=[];chatRoutesInit();window.thinkingCalls=[];fetchT=async(url,opt)=>{if(!String(url).startsWith('https://thinking-test.invalid/'))return previousFetch(url,opt);thinkingCalls.push({url,body:JSON.parse(opt.body)});return {ok:true,json:async()=>({model:'claude-opus-4-6',content:[{type:'thinking',thinking:'【界面测试摘要】用户希望我自然回应。结合上一条消息，简短表达关心，再继续话题。',signature:'fixture-secret-signature'},{type:'text',text:'[内心|听见你说话，心里安稳了些。]\n我在，慢慢说，今天过得怎么样？'}],stop_reason:'end_turn',usage:{input_tokens:100,output_tokens:100}})};};S.messages[accountMessageKey(testId,actId())]=[];pushMsg(testId,{role:'user',type:'text',content:'我回来啦。'});openChat(testId);await aiReply(testId);refreshChatMood(testId);return {calls:thinkingCalls,summary:c.roleThinkingPreview,visible:msgs(testId).filter(m=>m.role==='assistant'&&m.type==='text').map(m=>m.content),busy:replyGenerationBusy(testId)};}finally{fetchT=previousFetch;S.settings.chat=previousChat;S.settings.chatRoutes=previousRoutes;}});
   assert(result.calls.some(c=>c.url.endsWith('/messages')),JSON.stringify(result));assert(result.summary&&result.summary.summary.includes('界面测试摘要'),JSON.stringify(result));assert(result.visible.some(t=>t.includes('我在')));assert(!result.busy);
   await page.locator('#chatMoodBar').click();assert(await page.locator('#chatThoughtPanel').isVisible());assert.equal(await page.locator('.modal:visible').count(),0);assert.equal(await page.locator('#chatThoughtPanel').evaluate(el=>el.parentElement.id),'chatMoodBar');
   await page.locator('#roleThinkingExpand').click();assert(await page.locator('#roleThinkingPanel').isVisible());if(!privateApp){await page.waitForTimeout(1800);await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/thinking-expanded.png')});}
   await page.locator('#chatMoodBar').click();assert(!(await page.locator('#chatThoughtPanel').isVisible()));await page.evaluate(()=>refreshChatMood(testId));await page.locator('#chatMoodBar').click();assert(await page.locator('#chatThoughtPanel').isVisible());assert.equal(await page.locator('.modal:visible').count(),0);assert.equal(await page.locator('#chatThoughtPanel').evaluate(el=>el.parentElement.id),'chatMoodBar');
   await page.locator('#chatMoodBar').getByRole('button',{name:'关闭',exact:true}).click();assert(!(await page.locator('#chatThoughtPanel').isVisible()));assert.equal(await page.evaluate(()=>S.settings.roleThinkingPreview),true);await page.evaluate(()=>{S.settings.roleThinkingPreview=false;S.messages[accountMessageKey(testId,actId())]=[];openChat(testId);});console.log(JSON.stringify({privateApp,thinkingPreviewAccepted:true,inlineToggle:true}));
  }
  // Check-in exercises the actual HTML, IndexedDB, model routing and normal reply path.
  if(process.env.NORTH_CHECKIN_PREVIEW==='1'){
   await page.evaluate(()=>PhoneShortcuts.open());
   // The web cannot take a screenshot check-in, so it must not show that page; it opens the cloud actions it can use.
   if(!privateApp){assert.notEqual(await page.evaluate(()=>cur().p),'shortcutSettings');assert.equal(await page.getByText('查岗截屏',{exact:true}).count(),0);assert(await page.getByText('快捷指令自动化教程',{exact:true}).isVisible());assert(await page.getByText('你还没在情侣空间连接 North',{exact:false}).first().isVisible());assert(await page.getByText('第二步：在「快捷指令」App 里建快捷指令',{exact:true}).isVisible());await page.evaluate(()=>closeModal());await page.evaluate(()=>{openSettings();});assert(await page.getByText('替你发消息、向角色报告事件',{exact:true}).isVisible());await page.evaluate(()=>{closeModal();openChat(testId);});}
   else{assert(await page.getByText('快捷指令与查岗',{exact:true}).isVisible());assert(await page.getByRole('button',{name:'管理云端动作',exact:true}).isVisible());}
   if(privateApp){
    await page.evaluate(()=>{window.checkinOriginalFetch=fetchT;window.checkinOriginalBridge=SmallPhoneNative.request;window.checkinNativeItem=null;window.checkinNativeEvents=[];window.checkinHttp=[];
     SmallPhoneNative.request=async(action,args)=>{if(action.startsWith('checkin.')){checkinNativeEvents.push(action);if(action==='checkin.configure')return{configured:true};if(action==='checkin.take')return checkinNativeItem||{found:false};if(action==='checkin.ack'){checkinNativeItem=null;return{removed:true};}}if(action==='storage.put')return{saved:true};if(action==='storage.delete')return{deleted:true};return checkinOriginalBridge(action,args);};
     fetchT=async(url,opt,ms)=>{const request=opt&&opt.body?JSON.parse(opt.body):{};if(String(url).startsWith('https://fake.invalid/')){checkinHttp.push(request);if((request.messages||[]).some(m=>typeof m.content==='string'&&m.content.includes('只输出JSON对象')))return{ok:true,json:async()=>({choices:[{message:{content:'{"times":["23:10","23:58","01:30"],"lines":["你在忙什么？","让我看看你现在在看什么。"]}'},finish_reason:'stop'}]})};if((request.messages||[]).some(m=>Array.isArray(m.content)&&m.content.some(p=>p.type==='image_url')))return{ok:true,json:async()=>({choices:[{message:{content:'手机画面上有一块蓝色区域。'},finish_reason:'stop'}]})};}return checkinOriginalFetch(url,opt,ms);};
    });
    await page.evaluate(()=>PhoneCheckIn.select(testId));await page.getByRole('button',{name:'让TA写今天的',exact:true}).click();await page.waitForFunction(()=>{const cfg=S.settings.checkinByAccount.main;return cfg.lines.length===2&&Array.isArray(cfg.plans)&&cfg.plans.length===3&&cfg.plans.every(t=>t>Date.now())&&!!cfg.planDay&&!document.body.innerText.includes('什么时候查');});
    await page.evaluate(async()=>{const confirm=uiConfirm;uiConfirm=async()=>true;try{await PhoneCheckIn.toggle(true);}finally{uiConfirm=confirm;}const canvas=document.createElement('canvas');canvas.width=30;canvas.height=40;const ctx=canvas.getContext('2d');ctx.fillStyle='blue';ctx.fillRect(0,0,30,40);checkinNativeItem={found:true,id:'1792120000000-ABCDEF12',at:Date.now(),account:'main',cid:testId,scope:S.settings.checkinByAccount.main.scope,mime:'image/jpeg',base64:canvas.toDataURL('image/jpeg').split(',')[1]};const other=S.contacts.find(c=>c.id!==testId&&!c.deleted);if(other)openChat(other.id);await PhoneCheckIn.receive(true);});
    try{await page.waitForFunction(()=>msgs(testId).some(m=>m.role==='assistant'&&m.type==='text'&&m.content.includes('我在')));}catch(e){console.log(JSON.stringify(await page.evaluate(()=>({events:checkinNativeEvents,requests:checkinHttp.length,cfg:S.settings.checkinByAccount.main,messages:msgs(testId).map(m=>({role:m.role,type:m.type,desc:m.desc,visionState:m.visionState,visionError:m.visionError,status:m._checkinStatus,queued:m._checkinReplyQueued})),pending:!!checkinNativeItem}))));throw e;}
    // The screenshot must be visible to the owner in that role's chat, not only to the role.
    await page.waitForFunction(()=>{const img=document.querySelector('#chatbg [data-idb-src="checkin-1792120000000-ABCDEF12"],#chatbg img[src^="data:image/jpeg"]');return cur().p==='chat'&&cur().id===testId&&img&&String(img.src).startsWith('data:image/jpeg')&&img.naturalWidth>1;},null,{timeout:8000}).catch(async e=>{console.log(JSON.stringify(await page.evaluate(()=>({route:cur(),imgs:[...document.querySelectorAll('#chatbg img')].map(i=>({src:String(i.src).slice(0,40),key:i.getAttribute('data-idb-src'),w:i.naturalWidth}))}))));throw e;});
    const qa=await page.evaluate(async()=>{const image=msgs(testId).find(m=>m._checkinID==='1792120000000-ABCDEF12');const before=checkinHttp.length;await PhoneCheckIn.receive(true);return{imageStored:image&&image.src.startsWith('data:image/jpeg')&&await imgGet('checkin-1792120000000-ABCDEF12')===image.src&&_imgRev.get(image.src)==='checkin-1792120000000-ABCDEF12',recognized:image&&image.visionState==='success'&&image.desc.includes('蓝色'),singleImage:msgs(testId).filter(m=>m._checkinID).length===1,noReplay:checkinHttp.length===before,nativeAck:checkinNativeEvents.includes('checkin.ack'),visionHttp:checkinHttp.some(r=>(r.messages||[]).some(m=>Array.isArray(m.content)&&m.content.some(p=>p.type==='image_url')))};});for(const [name,value] of Object.entries(qa))assert.equal(value,true,name+' '+JSON.stringify(qa));
    await page.evaluate(async()=>{await PhoneCheckIn.toggle(false);fetchT=checkinOriginalFetch;SmallPhoneNative.request=checkinOriginalBridge;S.messages[accountMessageKey(testId,actId())]=[];testCalls.length=0;openChat(testId);});console.log(JSON.stringify({privateApp,checkinActualPage:qa}));
   }
  }
  // A translation arriving patches only its own bubble; the diary follows the letter length, rewrites on its own refresh and has a brown bar.
  const diaryTransQA=await page.evaluate(async()=>{const c=getC(testId),baseFetch=fetchT,baseRefresh=refreshChatMessages,key=accountMessageKey(testId,actId());let refreshes=0,diaryMax=[],diaryN=0;const keepLetter=S.settings.chat.letterMaxTokens;S.settings.chat.letterMaxTokens=3000;
   fetchT=async(url,opt,ms)=>{const req=opt&&opt.body?JSON.parse(opt.body):{};if(String(url).startsWith('https://fake.invalid/')){const text=(req.messages||[]).map(m=>typeof m.content==='string'?m.content:'').join('\n');if(text.includes('微信消息翻译器'))return{ok:true,json:async()=>({choices:[{message:{content:'你好，今天过得怎么样？'},finish_reason:'stop'}]})};if(text.includes('私人日记')){diaryMax.push(req.max_tokens||0);diaryN++;return{ok:true,json:async()=>({choices:[{message:{content:diaryN>1?'第二版日记，今天换个写法记下来。':'第一版日记，今天很安静。'},finish_reason:'stop'}]})};}}return baseFetch(url,opt,ms);};
   try{S.messages[key]=[{id:'trans-gate-1',role:'assistant',type:'text',content:'Hello there, how are you doing today?',time:Date.now()}];openChat(testId);refreshChatMessages=function(...a){refreshes++;return baseRefresh.apply(this,a);};
    for(let i=0;i<60&&!msgs(testId)[0].textTrans;i++)await sleep(100);await sleep(150);const shown=document.querySelector('#chatbg').innerText.includes('你好，今天过得怎么样？');const translationPatched=shown&&refreshes===0;refreshChatMessages=baseRefresh;
    S.spy[testId]=S.spy[testId]||{};S.spy[testId].diaryLog=[];_spyDiaryUnlock[testId]=true;await spyDiaryOpenToday(testId,false);const sp=S.spy[testId],first=(sp.diaryLog[0]||{}).text;const lengthFollowsLetter=diaryMax[0]===letterReplyBudget(c)&&diaryMax[0]!==500;
    _spyUnlock[testId]=true;go('spy',{id:testId});spyOpen(testId,'diary');render();await sleep(200);const nav=document.querySelector('.spy-diary-nav'),brownBar=!!nav&&getComputedStyle(nav).backgroundImage.includes('111, 82, 67')&&/spyDiaryRewriteToday/.test(nav.innerHTML);
    await spyDiaryRewriteToday(testId);const rewritten=sp.diaryLog.length===1&&first==='第一版日记，今天很安静。'&&sp.diaryLog[0].text==='第二版日记，今天换个写法记下来。';
    return{translationPatched,lengthFollowsLetter,brownBar,rewritten};
   }finally{fetchT=baseFetch;refreshChatMessages=baseRefresh;S.settings.chat.letterMaxTokens=keepLetter;S.messages[key]=[];if(S.spy[testId])S.spy[testId].diaryLog=[];_spyDiaryUnlock[testId]=false;_spyUnlock[testId]=false;openChat(testId);}});
  for(const [name,ok] of Object.entries(diaryTransQA))assert.equal(ok,true,name+' '+JSON.stringify(diaryTransQA));console.log(JSON.stringify({privateApp,diaryAndTranslation:diaryTransQA}));
  // Task notes (TASK_NOTES_V2): late chips, old-card cleanup, stars, role awareness, praise and native reminders.
  const taskQA=await page.evaluate(async(privateApp)=>{const c=getC(testId),k=d=>{const date=new Date();date.setDate(date.getDate()-d);return roleDiaryDateKey(date.getTime());},today=k(0),keep={couple:S.couple,tasks:c.tasks,notes:S.taskNotes};const past=new Date(Date.now()-3600e3),hm=String(past.getHours()).padStart(2,'0')+':'+String(past.getMinutes()).padStart(2,'0'),sameDay=past.getDate()===new Date().getDate();const baseReq=window.SmallPhoneNative&&SmallPhoneNative.request,sfr=scheduleFeatureReply,rnd=Math.random;let praised=0,sent=null;
   try{S.couple={cid:c.id,tasksEnabled:true};c.tasks={date:todayStr(),assignTs:Date.now(),list:[{id:'role-done',text:'写三句想你的话',kind:'app',verify:'essay',done:true}],rewarded:false,penalized:false};
    S.taskNotes={items:[{id:'t-late',text:'喝一杯水',time:sameDay?hm:'',cat:'water',date:today},{id:'t-old',text:'很久以前',date:k(4)},{id:'t-recent',text:'前天的',date:k(2)},{id:'t-olddone',text:'旧的完成',date:k(40),done:true}]};
    TaskNotes.prune();const pruned=!S.taskNotes.items.some(x=>x.id==='t-old'||x.id==='t-olddone')&&S.taskNotes.items.some(x=>x.id==='t-recent');
    go('tasks');TaskNotes.tab('today');await sleep(120);const late=!sameDay||!!document.querySelector('.tn-chip.late');const roleStar=S.taskNotes.stars===3;render();await sleep(80);const roleStarOnce=S.taskNotes.stars===3;
    Math.random=()=>0;scheduleFeatureReply=()=>{praised++;};TaskNotes.toggle('t-late');const gained=S.taskNotes.stars===4;TaskNotes.toggle('t-late');const refunded=S.taskNotes.stars===3;Math.random=rnd;scheduleFeatureReply=sfr;
    const sys=buildSystem(c),roleKnows=sys.includes('今天自己记的小事')&&sys.includes('喝一杯水');
    let reminder=true;if(privateApp){SmallPhoneNative.request=async(action,args)=>{if(action==='tasknotes.reminders'){sent=args;return{scheduled:(args.items||[]).length};}return baseReq(action,args);};const later=new Date(Date.now()+2*3600e3);S.taskNotes.items.push({id:'t-later',text:'早点睡',time:String(later.getHours()).padStart(2,'0')+':'+String(later.getMinutes()).padStart(2,'0'),cat:'sleep',date:roleDiaryDateKey(later.getTime())});TaskNotes.syncReminders();await sleep(30);reminder=!!sent&&sent.items.some(x=>x.id==='t-later'&&x.at>Date.now()&&/早点睡/.test(x.body));}
    S.taskNotes.items=[{id:'p',text:'昨天没做',date:k(1)},{id:'q',text:'今天的',date:today},{id:'r',text:'明天的',date:roleDiaryDateKey(Date.now()+86400e3)},{id:'s',text:'做完的',date:today,done:true}];TaskNotes.tab('all');const count=f=>{TaskNotes.filter(f);return [...document.querySelectorAll('.tn-card')].map(el=>el.getAttribute('data-id')).filter(id=>id!=='role-done').join(',');};
    const order=count('all'),filters=order.indexOf('q')<order.indexOf('r')&&order.indexOf('r')<order.indexOf('p')&&count('today').split(',').sort().join(',')==='q,s'&&count('todo')==='q,r'&&count('late')==='p'&&count('done')==='s';TaskNotes.filter('all');
    TaskNotes.add();await sleep(30);const tomorrow=roleDiaryDateKey(Date.now()+2*86400e3);document.getElementById('tn_text').value='后天的事';document.getElementById('tn_date').value=tomorrow;TaskNotes.save('');const pickedDay=S.taskNotes.items.some(x=>x.text==='后天的事'&&x.date===tomorrow);TaskNotes.tab('today');
    // Hidden role reminder line: written on save (retry once on the auxiliary model), unseen until the time, then in the chat.
    const baseFetch=fetchT;let lineCalls=0;fetchT=async(url,opt,ms)=>{const req=opt&&opt.body?JSON.parse(opt.body):{};if(String(url).startsWith('https://fake.invalid/')&&(req.messages||[]).some(m=>typeof m.content==='string'&&m.content.includes('在任务便签里记了一件小事'))){lineCalls++;if(lineCalls===1)return{ok:false,status:500,json:async()=>({error:{message:'fixture busy'}}),text:async()=>'fixture busy'};return{ok:true,json:async()=>({choices:[{message:{content:'到点啦，去喝水，乖。'},finish_reason:'stop'}]})};}return baseFetch(url,opt,ms);};
    let lineQA={};try{const soon=new Date(Date.now()+2*3600e3),hm2=String(soon.getHours()).padStart(2,'0')+':'+String(soon.getMinutes()).padStart(2,'0');S.taskNotes.items=[{id:'line-a',text:'喝水',time:hm2,cat:'water',date:roleDiaryDateKey(soon.getTime())},{id:'line-b',text:'早睡',time:hm2,cat:'sleep',date:roleDiaryDateKey(soon.getTime())}];
     await TaskNotes.writeLine('line-a');const xa=S.taskNotes.items[0];const retried=lineCalls===2&&xa.roleLine==='到点啦，去喝水，乖。';TaskNotes.tab('today');go('tasks');await sleep(60);const hidden=!document.body.innerText.includes('到点啦，去喝水');
     const row=TaskNotes.reminders().find(r=>r.id==='line-a'),plain=TaskNotes.reminders().find(r=>r.id==='line-b');const noticeUsesLine=!!row&&row.body==='到点啦，去喝水，乖。'&&row.title===(c.remark||c.name)&&!!plain&&plain.body==='到时间啦：早睡';
     S.taskNotes.items[1].roleLine='不该发出来';S.taskNotes.items[1].lineFor=[S.taskNotes.items[1].text,S.taskNotes.items[1].date,S.taskNotes.items[1].time,c.id].join('|');S.taskNotes.items[1].done=true;S.taskNotes.items[1].doneAt=Date.now();
     const realNow=Date.now;Date.now=()=>realNow()+3*3600e3;try{TaskNotes.deliverDue();}finally{Date.now=realNow;}const inChat=msgs(c.id).some(m=>m._taskReminder&&m.content==='到点啦，去喝水，乖。'),skipDone=!msgs(c.id).some(m=>m.content==='不该发出来');
     lineQA={retried,hidden,noticeUsesLine,inChat,skipDone};}finally{fetchT=baseFetch;S.messages[accountMessageKey(testId,actId())]=(msgs(testId)||[]).filter(m=>!m._taskReminder);}
    // Reward house: own stars capped at 2 a day, daily box needs 3 finished tasks, themes unlock once, sticker packs wait for the art.
    c.tasks={date:todayStr(),assignTs:Date.now(),dailyRewardTaskIds:['base-1','base-2','base-3'],list:[1,2,3].map(i=>({id:'base-'+i,text:'原定任务'+i,done:true})).concat({id:'added',text:'额外任务不影响奖励',punish:true,done:false})};TaskNotes.tab('today');const originalBonus=S.taskNotes.roleBonus[today]===3;S.taskNotes.stars=0;const kk=today;S.taskNotes.items=[{id:'o1',text:'一',date:kk},{id:'o2',text:'二',date:kk},{id:'o3',text:'三',date:kk}];S.taskNotes.stats.days[kk].ownStars=0;['o1','o2','o3'].forEach(id=>TaskNotes.toggle(id));const ownCap=S.taskNotes.stars===2;
    TaskNotes.tab('reward');await sleep(30);const boxBtn=!!document.querySelector('.tn-claim');const r1=Math.random;Math.random=()=>0;TaskNotes.openDailyBox();Math.random=r1;const boxed=S.taskNotes.stars===4&&!!S.taskNotes.dailyBox[kk];TaskNotes.openDailyBox();const boxOnce=S.taskNotes.stars===4;document.getElementById('pc_reveal')?.remove();
    const rndShop=Math.random;Math.random=()=>0.99;S.taskNotes.stars=59;TaskNotes.redeem('sakura');const sakuraLack=!(S.taskNotes.owned&&S.taskNotes.owned.sakura)&&S.taskNotes.stars===59;S.taskNotes.stars=60;TaskNotes.redeem('sakura');const sakuraOwned=!!S.taskNotes.owned.sakura&&S.taskNotes.stars===0;const keepAi={stk:S.aiStickers,grp:S.aiStickerGroups,cg:c.stickerGroups};S.aiStickers=[];c.stickerGroups=['sg-test'];S.taskNotes.stickers={};S.taskNotes.packDay='';S.taskNotes.packOffer=null;S.taskNotes.stars=40;TaskNotes.redeem('pack');const packWaits=S.taskNotes.stars===30&&document.querySelectorAll('.tn-pack-ov .tn-card3').length===3;document.querySelector('.tn-pack-ov .tn-card3').click();const pickOne=Object.keys(S.taskNotes.stickers).length===1&&!S.taskNotes.packOffer;document.querySelectorAll('.tn-pack-ov').forEach(n=>n.remove());TaskNotes.redeem('pack');const dailyOnce=S.taskNotes.stars===30&&!document.querySelector('.tn-pack-ov');Math.random=rndShop;const SK=TaskNoteStickers;S.taskNotes.stickers={};S.taskNotes.packsSinceRare=0;let newEvery=true,rareByFive=true;for(let k=0;k<12;k++){const before=Object.keys(S.taskNotes.stickers).length,o=SK.offer();if(o.length!==3||new Set(o.map(x=>x.id)).size!==3||o.some(x=>S.taskNotes.stickers[x.id]))newEvery=false;SK.take(0);if(Object.keys(S.taskNotes.stickers).length!==before+1)newEvery=false;}
    S.taskNotes.stickers={};S.taskNotes.packsSinceRare=4;rareByFive=SK.offer().some(x=>x.rare);S.taskNotes.packOffer=null;const bx=SK.box(),boxRare=!!bx.x&&bx.x.rare&&!!S.taskNotes.stickers[bx.x.id];
    S.aiStickers=[];S.taskNotes.chatPack={};S.taskNotes.chatPackRole={};c.stickerGroups=['sg-test'];SK.sync();const ownN=Object.keys(S.taskNotes.stickers).length,chatPack=S.aiStickers.filter(x=>x.groupId==='tn-cats').length===ownN&&c.stickerGroups.includes('tn-cats')&&emojiPanel(testId).includes('tn-epacks')&&isImg('assets/task-notes/stickers/sticker-01.png')&&!isImg('assets/other/x.png')&&getComputedStyle(Object.assign(document.body.appendChild(document.createElement('div')),{className:'stickermsg',innerHTML:'<img src="assets/task-notes/stickers/sticker-01.png"><div class="stkm">t</div>'}).querySelector('.stkm')).display==='none';document.querySelectorAll('body>.stickermsg').forEach(n=>n.remove());const keptN=S.aiStickers.length;S.aiStickers.pop();SK.sync();const removalSticks=S.aiStickers.length===keptN-1;S.aiStickers=keepAi.stk;S.aiStickerGroups=keepAi.grp;c.stickerGroups=keepAi.cg;
    const cfa=chatAPI;let globeQA=false;try{scheduleFeatureReply=()=>{};const letterCalls=[];chatAPI=async(rows,opt)=>{letterCalls.push(opt||{});if(letterCalls.length===1)throw new Error('fixture route down');return '这是一封测试用的信。这三十天里，你每天都把小事一件一件做完，有几天明明很累，还是把最后一件也勾上了。三十张贴纸是你自己一天一天攒回来的，这颗水晶球送给你，以后也慢慢来，我一直都在。';};S.taskNotes.stickers=Object.fromEntries(SK.list().map(x=>[x.id,1]));for(let d=0;d<30;d++)S.taskNotes.stats.days[k(d)]={done:1,total:1};delete S.taskNotes.globe;const got=TaskNoteGlobe.check(false);for(let wait=0;wait<100&&!(S.taskNotes.globe&&S.taskNotes.globe.letter);wait++)await sleep(50);const gm=msgs(c.id).find(m=>m.tnGlobe);globeQA=got&&!!gm&&buildPart(c,gm,false).includes('tn-gcard')&&S.taskNotes.globe.letter.includes('测试用的信')&&S.taskNotes.globe.letter.endsWith('。')&&letterCalls.length===2&&letterCalls[1].aux===true&&letterCalls[0].complete===true&&gm.name==='喵喵水晶球'&&!TaskNoteGlobe.check(false);window.globeQADiagnostic={got,hasGift:!!gm,card:!!gm&&buildPart(c,gm,false).includes('tn-gcard'),letter:S.taskNotes.globe&&S.taskNotes.globe.letter,calls:letterCalls.map(o=>({aux:o.aux,complete:o.complete})),giftName:gm&&gm.name,model:c.model};}finally{chatAPI=cfa;scheduleFeatureReply=sfr;S.messages[accountMessageKey(testId,actId())]=(msgs(testId)||[]).filter(m=>!m.tnGlobe);delete S.taskNotes.globe;S.taskNotes.stickers={};}
    // 实机：漏做任务的提醒和“今天的任务布置好了”分成两条几乎同时发出，第二条把第一条又说了一遍；两个月前的旧任务也被翻出来骂。
    const srKeep=scheduleReply,agKeep=aiGen,grKeep=JSON.stringify(grudgesOf(c)),tasksKeep=c.tasks;let taskNotesSent=[];scheduleReply=(id,n)=>{taskNotesSent.push(String(n||''));return true;};let mergedOnce=false,staleQuiet=false,longDetail=false,avatarPhoto=false;
    try{aiGen=async()=>[{text:'喝一杯温水',kind:'real',verify:'real'},{text:'写三句想我的话',kind:'app',verify:'essay',target:60},{text:'今天最想对我说的一句话是什么？',verify:'truth'}];c.tasks={date:k(1),list:[{id:'old1',text:'昨天的任务',kind:'real',verify:'real',done:false}],penalized:false};c.taskAuto=null;_taskBusy=false;
     await genTasks({automatic:true});await sleep(4300);mergedOnce=taskNotesSent.length===1&&/没完成/.test(taskNotesSent[0])&&/布置了今天的任务/.test(taskNotesSent[0])&&!!tasksToday(c);window.mergedQADiagnostic={notes:taskNotesSent.slice(),date:c.tasks&&c.tasks.date,today:todayStr(),count:c.tasks&&c.tasks.list&&c.tasks.list.length,auto:c.taskAuto};
     taskNotesSent=[];const g0=grudgesOf(c).length;c.tasks={date:k(60),list:[{id:'old2',text:'两个月前的任务',kind:'real',verify:'real',done:false}],penalized:false};checkTaskPenalty(c);const staleMarked=c.tasks.penalized===true&&grudgesOf(c).length===g0&&!_taskPenaltyNote[c.id];await sleep(4300);staleQuiet=staleMarked&&!taskNotesSent.some(n=>/没完成/.test(n));
     const longText='真心话，认真答：今晚我替你涂药的时候，你低头看我的那几秒钟，心里闪过的第一个念头是什么——是心疼、是得意、还是别的你不敢说出口的东西？';c.tasks={date:todayStr(),assignTs:Date.now(),list:[{id:'long1',text:longText,kind:'truth',verify:'truth',truth:true,done:false}],rewarded:false,penalized:false};TaskNotes.tab('today');await sleep(60);const lc=[...document.querySelectorAll('.tn-card')].find(el=>el.getAttribute('data-id')==='long1');TaskNotes.detail('long1');await sleep(60);longDetail=!!lc&&!!lc.querySelector('.tn-text.long')&&!!lc.querySelector('.tn-more')&&(document.getElementById('modalSheet')||document.body).innerText.includes('不敢说出口的东西');closeModal();
     const avKeep=S.me.avatar;S.me.avatar='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';TaskNotes.tab('me');await sleep(40);avatarPhoto=!!document.querySelector('.tn-avatar img.photo');S.me.avatar=avKeep;
    }finally{scheduleReply=srKeep;aiGen=agKeep;c.grudges=JSON.parse(grKeep);c.tasks=tasksKeep;_taskBusy=false;}
    // 拍照任务（实机反馈）：不传照片点不了完成；照片和任务明显无关会被退回；对得上才完成并把照片发进聊天。
    let photoGate=false,photoReject=false,photoPass=false;const vKeep=visionAPI,vcKeep=visionConfigured,srKeep2=scheduleReply,tKeep2=c.tasks;
    try{scheduleReply=()=>true;visionConfigured=()=>true;c.tasks={date:todayStr(),assignTs:Date.now(),list:[{id:'ph1',text:'给我拍张自拍，现在就拍',kind:'real',verify:'photo',done:false}],rewarded:false,penalized:false};
     await completeTask('ph1');await sleep(60);photoGate=!c.tasks.list[0].done&&!!document.getElementById('tn_proof_pick')&&taskNeedsPhoto({verify:'real',text:'拍下你手边的东西'})&&!taskNeedsPhoto({verify:'real',text:'喝杯水'});
     const pic='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',n0=msgs(c.id).length;
     TaskNotes.setProof(pic);visionAPI=async()=>'一张风景照，远处是山。\n判断：不符合：这是风景不是自拍';await TaskNotes.sendProof('ph1');photoReject=!c.tasks.list[0].done&&msgs(c.id).length===n0&&(document.getElementById('tn_proof_note')||{}).textContent.includes('这是风景不是自拍');
     visionAPI=async()=>'一张自拍，女生对着镜头比耶。\n判断：符合';await TaskNotes.sendProof('ph1');const last=msgs(c.id).at(-1);photoPass=c.tasks.list[0].done===true&&!!last&&last.type==='image'&&last.src===pic&&/对着镜头比耶/.test(last.desc)&&!/判断/.test(last.desc);closeModal();
    }finally{visionAPI=vKeep;visionConfigured=vcKeep;scheduleReply=srKeep2;c.tasks=tKeep2;S.messages[accountMessageKey(testId,actId())]=(msgs(testId)||[]).filter(m=>!(m.type==='image'&&/为完成任务/.test(m.desc||'')));}
    // 共同生活语音模式（COHAB_VOICE_V1）：角色收到的是共同生活当面相处的说明和共同生活历史，不是视频通话；结束后从微信里整段移走，
    // 微信通话记录和微信上下文看不到，共同生活历史（隐藏）和长期记忆【共同生活语音】里都有；恢复后台通话时仍是语音模式。
    let cvNoReplay=false,cvTray=false,cvModalGlass=false,cvReplyPos=false,cvNoPaint=false,solidApps=false,cvTapMenu=false,cvMic=false,cvNarr=false,cvLiveLog=false,cvPrompt=false,cvHistory=false,cvNoCamera=false,cvStored=false,cvMoved=false,cvNoWechatLog=false,cvMemory=false,cvNotice=false,cvRestore=false,cvPaused=false,cvInspection=false;
    const cohabKeep=JSON.stringify(S.cohabitation||null),capi=chatAPI,sumKeep=JSON.stringify(c.summaries||[]),srKeep3=scheduleReply,sfrKeep3=scheduleFeatureReply;
    try{scheduleReply=()=>true;scheduleFeatureReply=()=>true;const r=cohabRoot();r.cid=c.id;r.enabled=true;r.paused=false;const d=cohabData(c.id);d.phase='home';d.place='客厅';d.nextAt=0;d.nextPhase='';
     cohabPushMessage(d,{id:uid(),who:'me',source:'me',text:'共同生活里的一句：回来啦',time:Date.now()-5000});cohabEnter(c.id);await sleep(80);
     // ＋ 里有语音模式和多选删除，顶上不再有「多选」；共同生活里点消息不弹编辑/删除（COHAB_VOICE_GLASS_V1）
     render();await sleep(30);const acts=(document.querySelector('.cohab-meta-acts')||{}).innerText||'',tray=document.getElementById('cvTray');CohabVoice.note();CohabVoice.multi();await sleep(30);cvTray=!/多选/.test(acts)&&!!tray&&/语音模式/.test(tray.innerText)&&/多选删除/.test(tray.innerText)&&!!document.querySelector('.offselect')&&Array.isArray(_offSel);offSelToggle();await sleep(30);
     // 从共同生活点开的页面用气泡材质（7% 白、不磨砂），关掉后别的页面不受影响
     cohabControls(c.id);await sleep(30);const gm=document.getElementById('modal'),gs=getComputedStyle(document.getElementById('modalSheet'));cvModalGlass=gm.classList.contains('cohab-glass-modal')&&gs.backgroundColor==='rgba(0, 0, 0, 0)'&&/blur/.test(gs.backdropFilter||gs.webkitBackdropFilter||'')&&getComputedStyle(document.getElementById('modalSheet'),'::before').display==='none';closeModal();await sleep(30);cvModalGlass=cvModalGlass&&!gm.classList.contains('cohab-glass-modal');
     // COHAB_MSG_EDIT_V1（2026-10-21 她要回来了）：共同生活里点一句话要弹出「编辑 / 删除」，并且是共同生活的液态玻璃框
     const tapRow=document.querySelector('#offbg .offmsg, .offmsg');try{_offComposerGuardUntil=0;}catch(_){}if(tapRow)tapRow.click();await sleep(30);const ms=document.getElementById('modalSheet');cvTapMenu=!!tapRow&&!!(ms&&ms.offsetParent&&/编辑 \/ 删除/.test(ms.innerText))&&document.getElementById('modal').classList.contains('cohab-glass-modal');closeModal();
     // 微信里点开的框是实心的（APP_SOLID_MODAL_V1）：夜间纯黑、白色主题白底；共同生活里点开的框不受影响（下面 cvModalGlass 还是透明玻璃）
     {const wkeep=S.me.wxTheme,skeep=stack.slice();try{S.me.wxTheme='';stack=[{p:'home'},{p:'wechat'}];render();await sleep(30);chatAddMenu&&openChat(c.id);await sleep(30);chatAddMenu();await sleep(30);const m1=document.getElementById('modal'),b1=getComputedStyle(document.getElementById('modalSheet')).backgroundColor;closeModal();S.me.wxTheme='white';chatAddMenu();await sleep(30);const b2=getComputedStyle(document.getElementById('modalSheet')).backgroundColor,l2=document.getElementById('modal').classList.contains('dy-solid-light');closeModal();solidApps=m1.classList.contains('dy-solid-modal')&&b1==='rgb(0, 0, 0)'&&b2==='rgb(255, 255, 255)'&&l2;}finally{S.me.wxTheme=wkeep;stack=skeep;cohabEnter(c.id);await sleep(60);}}
     // 液态玻璃不涂颜色（COHAB_GLASS_NO_COLOR_V1）：共同生活设置里的块、点开的页面里的按钮和输入框、删除确认框，背景色都得是透明的（颜色只能来自后面的背景）
     {const painted=sel=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').filter(e=>{const m=getComputedStyle(e).backgroundColor.match(/rgba?\(([^)]*)\)/);const p=m?m[1].split(',').map(Number):[0,0,0,0];return (p.length>3?p[3]:1)>0.03;}).map(e=>e.className||e.tagName);
      const st=document.querySelector('.cohab-settings');if(st)st.open=true;await sleep(30);let bad=painted('.offstage .cohab-settings,.offstage .cohab-settings-grid label,.offstage .cohab-settings-grid input,.offstage .cohab-settings-grid select,.offstage .cohab-memory-open,.offstage .offinput .send,.offstage .off-field');if(st)st.open=false;
      cohabMemoryOpen(c.id);await sleep(30);bad=bad.concat(painted('#modalSheet,#modalSheet .btn,#modalSheet .minibtn,#modalSheet input,#modalSheet select,#modalSheet .section'));closeModal();
      const cp=uiConfirm('确认框检查');await sleep(30);bad=bad.concat(painted('#cfm .cfmbox,#cfm .cfmb'));const no=document.getElementById('cfmNo');if(no)no.click();await cp;await sleep(30);cvNoPaint=bad.length===0;if(bad.length)console.log('cvNoPaint painted:',JSON.stringify(bad.slice(0,8)));}
     // 「让TA回」挪到输入栏里，浮在 ＋ 正上方（COHAB_REPLY_ABOVE_PLUS_V1）
     {const keepMr=manualReplySceneOn;manualReplySceneOn=()=>true;try{render();await sleep(30);const rb=document.querySelector('.offinput .cohab-float-acts .cohab-debug-reply'),pl=document.querySelector('.cv-note');if(rb&&pl){const a=rb.getBoundingClientRect(),b=pl.getBoundingClientRect();cvReplyPos=a.bottom<=b.top&&Math.abs(a.right-b.right)<2;}}finally{manualReplySceneOn=keepMr;render();await sleep(30);}}
     let seen=null;chatAPI=async(rows)=>{seen=rows;return '[通话语气|温柔]\n【他笑着把你往怀里带】\n过来，让我抱一下。';};
     CohabVoice.start();const sess=_call&&_call.session;await sleep(40);const dp=cohabData(c.id);dp.nextAt=Date.now()-1000;dp.nextPhase='work';cohabAdvance(c.id);cvPaused=!!sess&&cohabData(c.id).phase==='home';
     msgs(c.id).push({role:'user',type:'text',content:'你今天想我了吗',time:Date.now(),id:uid(),_call:true,_ck:'video',_cs:sess});
     // 防闪：每一句的进场动画只播一次（旧做法字幕一变就整段重写，最后一句的动画重播，看起来上下跳）
     const anim={},onAnim=e=>{const n=e.target;if(!n||!n.parentNode||n.parentNode.id!=='cvrBody')return;const k=n.textContent;anim[k]=(anim[k]||0)+1;};document.addEventListener('animationstart',onAnim,true);
     await callAI();await sleep(700);document.removeEventListener('animationstart',onAnim,true);cvNoReplay=Object.keys(anim).length>0&&Object.values(anim).every(n=>n===1);
     {const longNar='【'+'他抱着手臂靠在门框上，眉头挑了一下，盯着她看了两秒，然后从鼻腔里漏出一声很短的笑，嘴角往上弯了一点，眼尾的弧度跟着软了半分，但眼神还是那副“你在跟我转移话题”的锐利。他没说话，就那样看着她，等她自己先开口。'+'】';cvNoReplay=cvNoReplay&&Array.from(longNar).length>82&&callIsActionLine(longNar)&&CohabVoice._transcript!==undefined;const keepCall=_call;_call=null;try{cvNoReplay=cvNoReplay&&!callIsActionLine(longNar);}finally{_call=keepCall;}}
     // 话筒一点就变色
     const hfKeep=callHFToggle;callHFToggle=()=>{_callHF=!_callHF;};try{CohabVoice.mic();cvMic=document.querySelector('.cvr-mic').classList.contains('on');CohabVoice.mic();cvMic=cvMic&&!document.querySelector('.cvr-mic').classList.contains('on');}finally{callHFToggle=hfKeep;}
     const sys=String(seen&&seen[0]&&seen[0].content||''),hist=(seen||[]).slice(1).map(x=>String(x.content||'')).join('\n');
     const allText=(seen||[]).map(x=>String(x.content||'')).join('\n');cvPrompt=sys.includes('共同生活里的语音模式')&&sys.includes('共同生活实时状态')&&!sys.includes('正在视频通话')&&!sys.includes('凑近镜头')&&!/\[视频通话\]|\[电话\]/.test(allText)&&sys.includes('没有谁打给谁');
     cvHistory=hist.includes('共同生活里的一句：回来啦')&&hist.includes('你今天想我了吗');
     const L=document.getElementById('callLayer');cvNoCamera=!!L&&L.classList.contains('cvr-mode')&&!!L.querySelector('#cvrBody')&&(L.querySelector('.cvr-end')||{}).textContent==='结束'&&!L.querySelector('.cav,.call-camera-tools,.call-screen-tools,#callStat')&&!L.innerText.includes('挂断')&&L.querySelector('#cvrBody').innerText.includes('让我抱一下');
     CohabVoice.log(c.id);await sleep(30);const lg=(document.getElementById('modalSheet')||document.body).innerText;cvLiveLog=lg.includes('正在进行')&&lg.includes('让我抱一下')&&lg.includes('✕删');closeModal();
     const nb=document.querySelector('.cvr-dock .off-narrate'),ne=new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'touch'});nb.dispatchEvent(ne);if(!ne.defaultPrevented)nb.click();const ni=document.getElementById('callMsg');ni.value='我扑进他怀里';CohabVoice.send();await sleep(40);if(!String((seen||[]).map(x=>x.content).join('')).includes('【我扑进他怀里】')){CohabVoice.reply();}await sleep(80);cvNarr=msgs(c.id).some(m=>m._cs===sess&&m.role==='user'&&m.content==='【我扑进他怀里】')&&!!document.querySelector('#cvrBody .cvr-nar-me')&&String(seen&&seen.slice(1).map(x=>x.content).join('\n')||'').includes('【我扑进他怀里】');CohabVoice.narr();
     {const ckeep=chatAPI,oldFresh=cohabData(c.id).phoneInspection;try{let factSeen=false;chatAPI=async rows=>{const joined=rows.map(x=>x.content||'').join('\n');if(joined.includes('共同生活真实查看完成')){factSeen=true;return '【他把手机放回桌面】\n我看完了，你记的这些我都知道了。';}return '【他伸出手】\n我看看朋友圈。\n[共同生活查看|朋友圈]';};const before=new Set(msgs(c.id).map(m=>m.id));await callAI();for(let n=0;n<250&&(!factSeen||_callBusy||rolePhoneInspectionLaneActive());n++)await sleep(50);cohabPhoneProgress(c.id,'朋友圈','正在查看朋友圈',false);const visible=document.getElementById('cvrInspection')?.textContent.includes('正在查看朋友圈');window.cvInspectionDiagnostic={visible,factSeen,phase:cohabData(c.id).phase,error:_call?.lastError,lane:rolePhoneInspectionLaneActive(),busy:_callBusy,rows:msgs(c.id).filter(m=>!before.has(m.id)).map(m=>({role:m.role,text:m.content,cs:m._cs})),retry:cohabData(c.id).phoneFactRetry};cvInspection=!!visible&&factSeen&&msgs(c.id).some(m=>!before.has(m.id)&&m._cs===sess&&m.content.includes('我看完了'))&&!msgs(c.id).some(m=>!before.has(m.id)&&m.content.includes('[共同生活查看|'));}finally{chatAPI=ckeep;cohabData(c.id).phoneInspection=oldFresh;CohabVoice.refresh(false);}}
     cvStored=msgs(c.id).some(m=>m._cs===sess&&m.role==='assistant'&&/让我抱一下/.test(m.content||''));
     callPersist();cvRestore=!!(S._activeCall&&S._activeCall.cohab);
     chatAPI=async()=>'我们在客厅当面说了会儿话，她问我今天想没想她，我说想，把她抱进怀里。[重要度:3]';CohabVoice.end();await sleep(60);
     const dd=cohabData(c.id);cvMoved=!msgs(c.id).some(m=>m._cs===sess)&&dd.msgs.some(m=>m._voice===sess&&/让我抱一下/.test(m.text))&&!document.body.innerText.includes('让我抱一下');
     const wx=String(buildSystem(c)||''),wi=wx.indexOf('让我抱一下');cvNoWechatLog=!String(renderCallLog(c.id)||'').includes('让我抱一下')&&(wi<0||/最近共同生活现场/.test(wx.slice(Math.max(0,wi-400),wi))&&!/视频通话|语音通话|通话里/.test(wx.slice(Math.max(0,wi-160),wi)));
     cvMemory=(c.summaries||[]).some(x=>/共同生活语音/.test(JSON.stringify(x)));cvNotice=!(dd.notices||[]).some(n=>/语音/.test(n.text))&&(dd.voiceLog||[]).length>0&&dd.voiceLog.at(-1).lines.every(l=>!!l.hid);
    }finally{if(typeof _call!=='undefined'&&_call&&_call.cohab){try{CohabVoice.end();}catch(_){}}chatAPI=capi;scheduleReply=srKeep3;scheduleFeatureReply=sfrKeep3;S.cohabitation=JSON.parse(cohabKeep)||undefined;c.summaries=JSON.parse(sumKeep);delete S._activeCall;closeModal();go('home');}
    TaskNotes.tab('today');
    const shop={originalBonus,ownCap,boxBtn,boxed,boxOnce,sakuraLack,sakuraOwned,packWaits,pickOne,dailyOnce,newEvery,rareByFive,boxRare,chatPack,removalSticks,globeQA,mergedOnce,staleQuiet,longDetail,avatarPhoto,photoGate,photoReject,photoPass,cvPrompt,cvHistory,cvNoCamera,cvStored,cvMoved,cvNoWechatLog,cvMemory,cvNotice,cvRestore,cvPaused,cvInspection,cvLiveLog,cvNarr,cvNoReplay,cvTray,cvModalGlass,cvReplyPos,cvNoPaint,solidApps,cvTapMenu,cvMic};
    return Object.assign(shop,{pruned,late,roleStar,roleStarOnce,gained,refunded,praised:praised===1,roleKnows,reminder,filters,pickedDay},lineQA);
   }finally{Math.random=rnd;scheduleFeatureReply=sfr;if(baseReq)SmallPhoneNative.request=baseReq;S.couple=keep.couple;c.tasks=keep.tasks;S.taskNotes=keep.notes||{items:[]};openChat(testId);}},privateApp);
  for(const [name,ok] of Object.entries(taskQA))assert.equal(ok,true,name+' '+JSON.stringify({privateApp,taskQA,globeDiagnostic:await page.evaluate(()=>window.globeQADiagnostic),mergedDiagnostic:await page.evaluate(()=>window.mergedQADiagnostic),inspectionDiagnostic:await page.evaluate(()=>window.cvInspectionDiagnostic)}));console.log(JSON.stringify({privateApp,taskNotes:taskQA}));
  // Current role repair scenarios use the real prompt and action consumers; only HTTP replies are controlled.
  const repairQA=await page.evaluate(async()=>{const c=getC(testId),baseFetch=fetchT,baseAllDispatch=companionDispatchRoleAll;let shopQueries=0,allDispatches=0,lockWasSavedFirst=false;companionDispatchRoleAll=(action,opt)=>{allDispatches++;lockWasSavedFirst=msgs(testId).some(m=>m.role==='assistant'&&m.type==='text'&&roleAllLockAnnounced(m.content));return true;};S.couple={cid:c.id,grant:{wechat:true,cinema:true},locks:{wechat:{pwd:'1234'}}};S.travel.trips=[];c.wallet=5000;S.settings.showMoodTag=true;
   fetchT=async(url,opt,ms)=>{if(String(url).includes('/north_market_list'))shopQueries++;const req=opt&&opt.body?JSON.parse(opt.body):{};if(String(url).startsWith('https://fake.invalid/')&&(req.messages||[]).some(m=>m.role==='system'&&String(m.content).includes('这轮至少一项行程预订未成功')))return{ok:true,json:async()=>({choices:[{message:{content:'这趟没有订成，先核对城市和日期再选。'},finish_reason:'stop'}]})};return baseFetch(url,opt,ms);};
   async function turn(user,raw){S.messages[accountMessageKey(testId,actId())]=[];pushMsg(testId,{role:'user',type:'text',content:user,time:Date.now(),id:uid()});fixtureRaw=raw;openChat(testId);await aiReply(testId);return msgs(testId).filter(m=>m.role==='assistant'||m.role==='system').map(m=>m.content||'').join('\n');}
   try{await turn('给我解一下微信','[内心|仍然不想松口]\n不给你解锁。\n[解锁|微信]');const refusalKeepsLock=!!S.couple.locks.wechat;
    await turn('先聊点别的','[内心|想[锁定|全部应用]，还想[查店铺|奶茶]，但没有决定]\n晚点再说。');const hiddenActionsBlocked=!S.couple.locks.cinema&&shopQueries===0;
    await turn('你看着决定','[锁定|全部应用]');const silentAllLockBlocked=allDispatches===0;await turn('你看着决定','我现在把全部应用锁上。\n[锁定|全部应用]');const announcedAllLockOrdered=allDispatches===1&&lockWasSavedFirst;
    const key=accountMessageKey(testId,actId());S.messages[key]=[{id:'old-photo',role:'user',type:'image',textCard:true,desc:'轮回对戒',time:Date.now()-3600000},{id:'photo-answer',role:'assistant',type:'text',content:'已经看过了',time:Date.now()-3599000},{id:'current-user',role:'user',type:'text',content:'好～',time:Date.now()}];const callsBefore=testCalls.length;fixtureRaw='那就慢慢聊。';openChat(testId);await aiReply(testId);const oldPhotoNotCurrent=testCalls.slice(callsBefore).every(r=>!r.messages.some(m=>m.role==='system'&&String(m.content).includes('# 本轮图片事实')));
    const moneyBefore=S.me.balance,ordersBefore=S.travel.trips.length;const failureText=await turn('你自己订从不存在的城市到上海的模拟机票','我先看看。\n[订机票|不存在的城市|上海|'+todayStr()+'|经济舱|我自己]');const failedFlightVisible=/没有订成|预订未成功/.test(failureText)&&S.travel.trips.length===ordersBefore&&S.me.balance===moneyBefore;
    const day=new Date();day.setDate(day.getDate()+8);const date=calDateString(day);await turn('你自己从延安去上海，选早上的模拟机票','这次我自己过去。\n[订机票|延安|上海|'+date+'|经济舱|我自己|早上]');const o=S.travel.trips.at(-1),selfFlight=(typeof NorthTravelFlight==='undefined'?S.travel.trips.length===ordersBefore:!!o&&o.from==='延安'&&o.to==='上海'&&o.people.length===1&&o.people[0].id==='role:'+testId&&+o.dep.slice(0,2)<12&&S.me.balance===moneyBefore);
    return {silentAllLockBlocked,announcedAllLockOrdered,refusalKeepsLock,hiddenActionsBlocked,oldPhotoNotCurrent,failedFlightVisible,selfFlight};
   }finally{fetchT=baseFetch;companionDispatchRoleAll=baseAllDispatch;S.couple={cid:c.id};S.messages[accountMessageKey(testId,actId())]=[];testCalls.length=0;fixtureRaw='[内心|想听你说话]\n我在，慢慢说。';openChat(testId);}
  });for(const [name,ok] of Object.entries(repairQA))assert.equal(ok,true,name+' '+JSON.stringify(repairQA));console.log(JSON.stringify({privateApp,privateRepairScenarios:repairQA}));
  // Exercise actual notification handlers and nearby permission controls in both HTML runtimes.
  const controls=await page.evaluate(()=>{
   const role=getC(testId);home();showMsgBanner(role,{type:'text',content:'手势测试消息'});
   const b=document.getElementById('msgBanner'),event=(type,x,y)=>b.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:17,isPrimary:true,pointerType:'touch',clientX:x,clientY:y}));
   const before=JSON.stringify(msgs(testId));event('pointerdown',100,80);event('pointermove',101,45);event('pointerup',101,45);b.click();
   const dismissed=!b.classList.contains('show')&&cur().p==='home'&&JSON.stringify(msgs(testId))===before;
   showMsgBanner(role,{type:'text',content:'新的横幅'});event('pointerdown',100,80);event('pointermove',145,75);event('pointerup',145,75);b.click();
   const horizontal=b.classList.contains('show')&&cur().p==='home';
   _msgBannerNoClickUntil=0;event('pointerdown',100,80);event('pointerup',100,80);b.click();const tap=cur().p==='chat'&&cur().id===role.id;
   home();showMsgBanner(role,{type:'text',content:'旧通知'});event('pointerdown',100,80);showMsgBanner(role,{type:'text',content:'后到的新通知'});event('pointermove',100,30);
   const newNoticeSafe=b.classList.contains('show');b.className='msgbanner';clearTimeout(_bannerT);
   S.couple={cid:role.id,grant:{},locks:{}};
   applyControlTags('[锁定|附近的人]',role,role.id,'','');const defaultDenied=!appLocked('nearby');
   coupleGrant('nearby');const permission=!!S.couple.grant.nearby;
   applyControlTags('[锁定|附近的人]',{id:'other-role'},'other-role','','');const otherDenied=!appLocked('nearby');
   applyControlTags('[锁定|附近的人]',role,role.id,'','');const locked=appLocked('nearby');
   home();wxDiscoverOpen('nearby');const discoverBlocked=cur().p!=='wxnearby';home();go('wxnearby');const routeBlocked=cur().p!=='wxnearby';
   const callsBefore=testCalls.length;wxNearbyRefresh();const refreshBlocked=testCalls.length===callsBefore&&!_wxNearbyBusy;const beforeRequests=wxNearbyState().requests.length;wxNearbyAdd('missing');const addBlocked=wxNearbyState().requests.length===beforeRequests;
   const lockedMarkup=renderWxNearby();const pageBlocked=lockedMarkup.includes('已被锁定')&&!lockedMarkup.includes('wx-nearby-list');
   applyControlTags('[解锁|附近的人]',role,role.id,'','');wxDiscoverOpen('nearby');const unlocked=!appLocked('nearby')&&cur().p==='wxnearby'&&curAppKey()==='nearby';
   applyControlTags('[锁定|附近的人]',role,role.id,'','');const wasBlocked=role.blocked;role.blocked=true;coupleGrant('nearby');role.blocked=wasBlocked;const revoked=!S.couple.grant.nearby&&!appLocked('nearby');
   const snapshot=remoteControlCouplePermissions().find(x=>x.key==='grant:nearby');
   S.couple={cid:role.id};openChat(role.id);
   return{dismissed,horizontal,tap,newNoticeSafe,defaultDenied,permission,otherDenied,locked,discoverBlocked,routeBlocked,refreshBlocked,addBlocked,pageBlocked,unlocked,revoked,snapshot:!!snapshot};
  });
  for(const [key,value] of Object.entries(controls))assert.equal(value,true,JSON.stringify({privateApp,key,controls}));
  console.log(JSON.stringify({privateApp,notificationSwipeAndNearbyControls:controls}));
  // A role lock carries an unlock time and reopens by itself (ROLE_LOCK_UNTIL_V1), through the real tag consumer.
  const lockUntilQA=await page.evaluate(async()=>{const role=getC(testId);S.couple={cid:role.id,grant:{nearby:true},locks:{}};const t0=Date.now();applyControlTags('我锁上了。\n[锁定|附近的人|2小时]',role,role.id,'','');const locked=appLocked('nearby');const at=+(S.couple.lockUntil&&S.couple.lockUntil['int:nearby']||0);const timed=Math.abs(at-(t0+2*3600e3))<60e3;const roleSys=buildSystem(role),roleKnows=roleSys.includes('你定的解锁时间')&&roleSys.includes('还剩1小时59分')||roleSys.includes('你定的解锁时间')&&roleSys.includes('还剩2小时0分');_couTab=2;go('couple',{list:1});const shown=document.body.innerText.includes('自动解锁');_couTab=1;S.couple.lockUntil['int:nearby']=Date.now()-1000;lockUntilSweep();const reopened=!appLocked('nearby')&&!S.couple.lockUntil['int:nearby'];applyControlTags('[锁定|附近的人]',role,role.id,'','');const d=new Date(+S.couple.lockUntil['int:nearby']);const defaultSeven=appLocked('nearby')&&d.getHours()===7&&d.getMinutes()===0;await window._lockUntilAsking;delete S.couple.locks.nearby;delete S.couple.lockUntil['int:nearby'];applyControlTags('今晚别玩了，明天中午再给你开。\n[锁定|附近的人]',role,role.id,'','');const noon=new Date(+S.couple.lockUntil['int:nearby']),tomorrow=new Date(Date.now()+86400e3);const fromWords=noon.getHours()===12&&noon.getDate()===tomorrow.getDate();await window._lockUntilAsking;delete S.couple.locks.nearby;delete S.couple.lockUntil['int:nearby'];const keepRaw=fixtureRaw,callsBefore=testCalls.length;fixtureRaw='3小时';applyControlTags('乖，我锁上了。\n[锁定|附近的人]',role,role.id,'','');await window._lockUntilAsking;fixtureRaw=keepRaw;const askedAt=+S.couple.lockUntil['int:nearby'];const askedRole=testCalls.length===callsBefore+1&&Math.abs(askedAt-(Date.now()+3*3600e3))<120e3;testCalls.length=callsBefore;S.couple={cid:role.id};openChat(role.id);S.couple={cid:role.id,grant:{},locks:{nearby:{pwd:0,time:Date.now()}},lockUntil:{'int:nearby':Date.now()+5*3600e3}};const bareSys=buildSystem(role),knowsWithoutGrants=bareSys.includes('# 你自己定的自动解锁时间')&&bareSys.includes('· 附近的人：');S.couple={cid:role.id};return{locked,timed,roleKnows,knowsWithoutGrants,shown,reopened,defaultSeven,fromWords,askedRole};});
  for(const [key,value] of Object.entries(lockUntilQA))assert.equal(value,true,JSON.stringify({privateApp,key,lockUntilQA}));
  console.log(JSON.stringify({privateApp,roleLockUntil:lockUntilQA}));
  for(const granted of [false,true])for(const raw of [false,true])for(const populated of [false,true]){
   const result=await page.evaluate(async({granted,raw,populated})=>{
    const role=getC(testId);role.spy={granted,loc:false};S.settings.modelOutputUnfiltered=raw;
    S.me.lifeNotes=populated?[
     {text:'旧记录保留标记',source:'manual',ts:Date.now()},
     {text:'她因为被认真倾听而感到安心 OWN_NOTE',roleId:role.id,accountId:'main',rolePerspective:true,ts:Date.now()},
     {text:'OTHER_ROLE_SECRET',roleId:'another-role',accountId:'main',rolePerspective:true,ts:Date.now()},
     {text:'OTHER_ACCOUNT_SECRET',roleId:role.id,accountId:'other-account',rolePerspective:true,ts:Date.now()}
    ]:[];
    fixtureRaw='[内心|想听你说话]\n我在，慢慢说。'+(populated?'\n[应用处理|提醒]':'');
    const before=JSON.stringify(S.me.lifeNotes),sys=buildSystem(role),activity=myActivity(role.id);
    S.messages[testId]=[{id:uid(),role:'user',type:'text',content:'先生N',time:Date.now()}];testCalls.length=0;
    await aiReply(testId);
    return{sys,activity,calls:testCalls.length,rows:msgs(testId).filter(m=>m.role==='assistant').map(m=>m.content),unchanged:before===JSON.stringify(S.me.lifeNotes),busy:replyGenerationBusy(testId,actId()),visible:document.body.innerText.includes('我在，慢慢说。')};
   },{granted,raw,populated});
   assert.equal(result.calls,1,JSON.stringify(result));assert.deepEqual(result.rows,['我在，慢慢说。']);assert(result.visible);assert(result.unchanged);assert(!result.busy);
   if(process.env.NORTH_MISSING_CONCERT==='1')assert(result.sys.includes('已有模拟演唱会'),'existing concert order must still reach the real model request');
   assert(!result.sys.includes('OTHER_ROLE_SECRET'));assert(!result.sys.includes('OTHER_ACCOUNT_SECRET'));
   assert(!result.activity.includes('OTHER_ROLE_SECRET'));assert(!result.activity.includes('OTHER_ACCOUNT_SECRET'));
   if(populated){assert(result.activity.includes('OWN_NOTE'));assert(result.activity.includes('旧记录保留标记'));}
   console.log(JSON.stringify({privateApp,granted,raw,populated,delivered:true,notesPreserved:true}));
  }
  const otherPaths=await page.evaluate(()=>{
   const role=getC(testId);role.spy={granted:true,loc:false};S.spy[testId]=S.spy[testId]||{};
   const previousSpyUnlock=_spyUnlock[testId];_spyUnlock[testId]=true;try{spyWatchRefresh(testId);}finally{if(previousSpyUnlock===undefined)delete _spyUnlock[testId];else _spyUnlock[testId]=previousSpyUnlock;}const watched=S.spy[testId].watched;
   const recent=myActivity(testId,Date.now()-60000),future=myActivity(testId,Date.now()+60000);
   role.spy.memorySince=Date.now();const cleared=buildSystem(role);role.spy.granted=false;const revoked=buildSystem(role);
   return{watched:watched.join('\n'),recent,future,cleared:cleared.includes('你的旧记忆已经被清除'),revoked:!revoked.includes('# 你能查看')};
  });
  assert(otherPaths.watched.includes('OWN_NOTE'));assert(otherPaths.recent.includes('OWN_NOTE'));assert(!otherPaths.future.includes('OWN_NOTE'));assert(otherPaths.cleared);assert(otherPaths.revoked);
  assert(!otherPaths.watched.includes('OTHER_ROLE_SECRET'));
  await page.evaluate(()=>{getC(testId).spy={granted:true,loc:false};S.settings.manualReplyScenes={wechat:true,games:true,roleplay:true,offline:true};S.settings.manualReply=true;S.messages[testId]=[];testCalls.length=0;openChat(testId);});
  await page.locator('#cinput').fill('先生N');
  await page.evaluate(()=>{sendText(testId);manualReply(testId);});
  try{await page.waitForFunction(()=>testCalls.length===1&&!replyGenerationBusy(testId,actId()));}catch(e){console.log(JSON.stringify({privateApp,manualReplyFailure:await page.evaluate(()=>({calls:testCalls.length,busy:replyGenerationBusy(testId,actId()),messages:msgs(testId).map(m=>({role:m.role,type:m.type,content:m.content})),requests:testCalls.map(x=>({last:x.messages?.at(-1),system:x.messages?.find(m=>m.role==='system')?.content?.slice(-400)}))}))}));throw e;}
  assert.deepEqual(await page.evaluate(()=>msgs(testId).map(m=>m.content)),['先生N','我在，慢慢说。']);
  const auto=await page.evaluate(async()=>{testCalls.length=0;fixtureRaw='刚才那些话我都记着呢。';S._spySeen={};const before=msgs(testId).length,oldSleep=sleep;sleep=async()=>{};try{const result=await doSpyViewCore(testId,true,{});return{result,calls:testCalls.length,delivered:msgs(testId).slice(before).some(m=>m.role==='assistant'&&m.content==='刚才那些话我都记着呢。')};}finally{sleep=oldSleep;}});
  assert.equal(auto.calls,1,JSON.stringify(auto));assert(auto.delivered,JSON.stringify(auto));
  if(process.env.NORTH_MISSING_FLIGHT==='1'&&!privateApp){await page.evaluate(()=>openChat(S.contacts[0].id));await page.waitForTimeout(2500);await page.screenshot({path:path.join(root,'.codex_tmp/eight-chat/chat-missing-flight.png')});}
  if(process.env.NORTH_GRUDGE_JAIL==='1'){
   await page.evaluate(()=>{const c=getC(testId);window.jailGateOriginal={messages:msgs(testId).slice(),grudges:c.grudges,couple:S.couple};S.couple={cid:testId,jailAuth:true};c.grudges=Array.from({length:7},(_,i)=>({text:'待谈的事情'+i,done:false}));if(buildSystem(c).includes('记仇已达到必须处理的门槛'))throw Error('seven must not trigger');c.grudges.push({text:'第八件',done:false});if(!buildSystem(c).includes('第8笔已经到线'))throw Error('eight must trigger in actual buildSystem');openChat(testId);});
   for(const announced of [false,true]){
    await page.evaluate(yes=>{S.jail={active:false};S.messages[accountMessageKey(testId,actId())]=[];window.jailGateTrace=[];window.jailGateWatch=setInterval(()=>{jailGateTrace.push({active:!!S.jail.active,text:msgs(testId).filter(m=>m.role==='assistant').map(m=>m.content).join('\n'),pageText:document.body.innerText});},30);fixtureRaw=yes?'这些事今天一件件说清。\n现在跟我去小黑屋，我们慢慢谈。\n[关小黑屋|逐一解决这些事]':'嗯。\n[关小黑屋|逐一解决这些事]';openChat(testId);pushMsg(testId,{id:uid(),role:'user',type:'text',content:'这几件事怎么办？',time:Date.now()});manualReply(testId);},announced);
    await page.waitForFunction(()=>!replyGenerationBusy(testId,actId()));
    if(announced)await page.waitForFunction(()=>S.jail&&S.jail.active);else await page.waitForTimeout(900);
    const result=await page.evaluate(()=>{clearInterval(jailGateWatch);const first=jailGateTrace.find(x=>x.active);return{active:!!S.jail.active,firstEntryHadWords:!!first&&first.text.includes('现在跟我去小黑屋'),shownBeforeEntry:jailGateTrace.some(x=>!x.active&&x.pageText.includes('现在跟我去小黑屋')),reason:S.jail.reason||''};});
    assert.equal(result.active,announced,JSON.stringify(result));if(announced){assert(result.firstEntryHadWords&&result.shownBeforeEntry,JSON.stringify(result));assert.equal(result.reason,'逐一解决这些事');}console.log(JSON.stringify({privateApp,grudgeJail:result,announced}));
   }
   await page.evaluate(()=>{clearInterval(jailGateWatch);const c=getC(testId);S.jail={active:false};c.grudges=jailGateOriginal.grudges;S.couple=jailGateOriginal.couple;S.messages[accountMessageKey(testId,actId())]=jailGateOriginal.messages;fixtureRaw='[内心|想听你说话]\n我在，慢慢说。';openChat(testId);save();});
  }
  await page.evaluate(async()=>{S.couple.grant={nearby:true};S.couple.locks={nearby:{pwd:'3456',time:Date.now()}};await saveNowAsync();});await page.goto(page.url().split('?')[0]);await page.waitForFunction(()=>window.__northBootReady);
  const restored=await page.evaluate(()=>{const role=S.contacts[0];return{granted:role.spy.granted,reply:msgs(role.id).some(m=>m.content==='我在，慢慢说。'),sys:buildSystem(role).length,nearbyPermission:!!S.couple.grant.nearby,nearbyLock:appLocked('nearby'),streaming:S.settings.chat.streaming===true};});
  if(process.env.NORTH_MISSING_CONCERT==='1')assert(await page.evaluate(()=>NorthConcertBooking.rows().some(o=>o.id==='missing-component-saved-concert')),'missing query component must not erase persisted orders');
  assert(restored.granted&&restored.reply&&restored.sys>0&&restored.nearbyPermission&&restored.nearbyLock&&restored.streaming);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({privateApp,composerAndManualReply:true,automaticInspection:auto,persisted:true}));
  console.log(JSON.stringify({privateApp,refreshAndSinceAndRevocation:true,pageErrors:errors.length}));
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
