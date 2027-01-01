// Isolated browser integration. Stub relay and model only, never open WeChat.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((req,res)=>{const file=path.resolve(root,decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png'}[path.extname(file)]||'application/octet-stream')+'; charset=utf-8');let body=fs.readFileSync(file);if(process.env.NORTH_CONCERT_BASELINE==='1'&&path.basename(file)==='travel-concert-booking.js')body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root});if(process.env.NORTH_CHECKIN_BASELINE==='1'&&file.endsWith('phone-shortcuts.js')){const source=body.toString('utf8'),marker=source.indexOf('/* CHECKIN_SHORTCUTS_V1:');if(marker>=0)body=Buffer.from(source.slice(0,marker));}if(process.env.NORTH_TASK_PHOTO_BASELINE==='1'&&file.endsWith('task-notes.js'))body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root});if((process.env.NORTH_OWNER_TODO_BASELINE==='1'||process.env.NORTH_CALL_EVENT_BASELINE==='1')&&path.basename(file)==='app.js')body=require('node:child_process').execFileSync('git',['show','HEAD:'+path.relative(root,file).replace(/\\/g,'/')],{cwd:root,maxBuffer:32*1024*1024});res.end(body);});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
 const browser=await chromium.launch({headless:true,args:['--mute-audio'],executablePath:'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'});
 try{for(const privateApp of [false]){
  const page=await browser.newPage({viewport:{width:430,height:900}}),errors=[];
  if(privateApp)await page.addInitScript(()=>{window.__SMALL_PHONE_PRIVATE__=true;window.__SMALL_PHONE_DEVICE_SYNC_RETIRED__=true;window.SmallPhoneNative={request:async()=>({ok:false,error:'fixture-native-unavailable'})};});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html')+'?northPreview='+(process.env.NORTH_PAGE_ART==='1'?'page-art':'black-home'));
  await page.waitForFunction(()=>window.__northBootReady);if(privateApp)assert(await page.evaluate(()=>NorthPrivateDeviceSyncClient.status().retired===true),'private chat release gate must use the retired-sync runtime');
  await page.evaluate(()=>{
   S.me.locked=false;S.me.active='main';const role=S.contacts[0];window.testId=role.id;
   S.couple={cid:role.id};role.spy={granted:true,loc:false};role.proactive={enabled:false};S._spyCount={[role.id]:{date:new Date().toDateString(),n:2}}; // Opening an empty chat must not race this manual-reply test with an independent idle inspection; forced inspection is verified below.
   // This fixture isolates requested replies; the unrelated daily 23:00 step report is already delivered.
   S.me._stepRptDate=new Date().toDateString();
   S.settings.replyDelay=0;S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture',maxTokens:9000,temp:.7};
   aiCoreOn=()=>false;window.testCalls=[];window.fixtureRaw='[内心|想听你说话]\n我在，慢慢说。';
   fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};testCalls.push(JSON.parse(opt.body));return{ok:true,json:async()=>({choices:[{message:{content:fixtureRaw},finish_reason:'stop'}]})};};
   openChat(role.id);
  });
  await page.evaluate(()=>{
    document.getElementById('gate')?.remove();
    const f=window.fetch;
    window.fetch=async(u,o)=>{
      if(!String(u).endsWith('/rest/v1/rpc/wxpair_v1'))return f(u,o);
      const {action}=JSON.parse(o.body).p;
      (window.fixtureRPC??=[]).push(action);
      return Response.json({status:action==='unlink'?'GONE':'PAIRED',pc:true,phone:action==='on',enabled:action==='on',gen:1,online:true})
    };
    coupleOpen('remote')
  });
  page.setDefaultTimeout(5000);
  const group=page.locator('#wx-v1-controls');
  assert.match(await group.innerText(),/安卓微信/);
  await group.locator('[data-wx-url]').fill('https://relay.example');
  await group.locator('[data-wx-key]').fill('a'.repeat(64));
  await group.locator('[data-wx-pin]').fill('K1-'+'A'.repeat(20));
  await group.locator('[data-wxp=pair]').click();
  await group.locator('[data-wxp=toggle]').click();
  await page.waitForFunction(()=>WxRoleConnection.pairedHere(testId),null,{timeout:4000});
  assert.equal(await page.evaluate(()=>WxRoleConnection.pairedHere('wrong')),false);
  await group.locator('[data-wxp=ledger]').click();
  assert.equal(await page.evaluate(()=>WxRoleConnection.ledger(testId)),true);
  await group.locator('[data-wxp=unlink]').click();
  await group.locator('[data-wx-pin]').waitFor();
  console.log('pair test',await page.evaluate(()=>fixtureRPC));
  await page.evaluate(()=>{openChat(testId)});

  const result=await page.evaluate(async()=>{
   const original=window.WxRoleConnection;
   if(!original||!window.WxDay||!window.WxLedger)throw Error('module missing');
   const role=getC(testId);role.name='春晓';
   const seen=[],choices=[];
   window.WxRoleConnection={...original,pairedHere:id=>id===testId,ledger:id=>id===testId,scope:()=>'fixture',returnKey:()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),request:async(cid,{op,id})=>{
    seen.push(op);if(cid!==testId)throw Error('wrong role');
    const peer='测试乙';
    if(op==='menu')return {id,status:'MENU',rows:[{code:'P01',name:peer}]};
    if(op==='pick')return {id,status:'OK',peer,needsIntro:false,actions:'ABC',url:'data:image/png;base64,'+'A'.repeat(104)};
    if(op==='ledger_today')return {id,status:'BOOK',book:{date:'2026-12-17',items:[],count:0}};
    if(op==='ledger_due')return {id,status:'IDLE'};
    if(op==='send'||op==='delete')return {id,status:op==='send'?'CLICKED':'SUBMITTED',peer};
    return {id,status:'SAVED'}
   }};
   const oldFetch=window.fetch;
   window.fetch=async(u,o)=>{
    if(!String(u).startsWith('https://fake.invalid'))return oldFetch(u,o);
    const content=choices.shift();
    if(o.body.includes('仅整理输出格式')&&/image_url|data:image|测试乙/.test(o.body))throw Error('repair included image or roster');
    seen.push('model');
    return Response.json({choices:[{finish_reason:'stop',message:{content}}]})
   };
   const auth=S.couple.wxLoginAuth,paired=WxRoleConnection.pairedHere;
   S.couple.wxLoginAuth=true;
   const queuedLogin=()=>{
    const old=window.setTimeout;let queued=false;
    try{
     window.setTimeout=(fn,ms,...args)=>{if(String(fn).includes('wxDoLogin')){queued=true;return 0}return old(fn,ms,...args)};
     const clean=applyControlTags('好呀。\n[登录微信]',role,testId,'','要不要查查我的微信');
     if(clean.includes('登录微信'))throw Error('tag leaked');
     return queued;
    }finally{window.setTimeout=old}
   };
   const virtualQueued=queuedLogin();
   WxRoleConnection.pairedHere=()=>false;
   if(!queuedLogin())throw Error('virtual login unavailable after unlink');
   WxRoleConnection.pairedHere=paired;
   const offer='要不要查查我的微信？';
   const ask=async (content,choice=2)=>{
    S.messages[accountMessageKey(testId,actId())]=[];
    const msg={role:'user',type:'text',content,time:Date.now(),id:uid()};
    pushMsg(testId,msg);openChat(testId);choices.length=0;choices.push(...[choice].flat().map(String));
    return window.WxDailyDecision({root:S,pair:S.couple,id:testId,c:role,msg,auto:false,request:content,account:actId(),scope:'fixture'});
   };
   const picked=await ask(offer);
   if(await ask('给你查我的微信')!==2)throw Error('second offer missed');
   if(virtualQueued||picked!==2)throw Error('virtualQueued='+virtualQueued+' realChoice='+picked);
   for(const text of [offer,'给你查我的微信','查一下妹妹的聊天','别查微信','你要不要查查我的微信？算了，别查','不许查微信']){
     for(const choice of [0,2]){
       seen.length=0;
       if(await ask(text,choice)!==choice||seen.filter(x=>x==='model').length!==1)throw Error('role choice overridden '+text);
      if(window.wxDecisionStatus.at(-1).status!==(choice?'角色选查岗':'角色选普通聊天'))throw Error('incorrect status');
     }
   }
   for(const text of ['查我的微信','查我今天跟谁聊了天','你看看我今天和谁聊过','给你查我的微信','查一下妹妹的聊天']){
     if(await ask(text,[1,1])!==0)throw Error('wrong ledger '+text);
     if(await ask(text,[1,2])!==2)throw Error('wrong correction '+text);
     if(await ask(text,[1,0])!==0)throw Error('forced chat '+text);
     if(await ask(text,2)!==2)throw Error('missed chat '+text);
   }
   if(await ask('今天买了个好东西',1)!==1)throw Error('proactive ledger disabled');
   wxDoLogin(testId);
   if(wxLoginActive())throw Error('stale virtual login');
   S.couple.wxLoginAuth=auth;
   const decision=window.WxDailyDecision;
   const allowed=WxRoleConnection.ledger;
   for(const [content,on,expected] of [['查看账单',true,1],['查看微信账单',true,1],['微信账单',true,0],['别看微信账单',true,0],['查看微信账单',false,0],['虚拟钱包的账单',true,0]]){
    WxRoleConnection.ledger=()=>on;
    S.messages[accountMessageKey(testId,actId())]=[];
    const msg={role:'user',type:'text',content,time:Date.now(),id:uid()};
    pushMsg(testId,msg);openChat(testId);
    choices.length=0;choices.push('2');
    const got=await decision({root:S,pair:S.couple,id:testId,c:role,msg,auto:false,request:content,account:actId(),scope:'fixture'});
    if(got!==expected)throw Error('bill route '+content+' '+got);
   }
   WxRoleConnection.ledger=allowed;
   const out=[];
   for(const [action,format] of [['A'],['B'],['C'],['B+C'],['ledger'],['A','object'],['B','labels'],['C','short'],['B+C','wide'],['A','repair'],['B','repair'],['stop','changed'],['stop','invalid'],['stop','ambiguous']]){
    choices.length=0;seen.length=0;
    if(action==='ledger')choices.push('账本查看完成啦。\n今天的收支都在这里。');
    else if(format){
      const line='这次查看完成啦。',draft='我是她的伴侣。';
      choices.push('2');if(format!=='object')choices.push('P01');
      if(format==='object')choices.push(JSON.stringify({选择:'a',回复:line}));
      if(format==='labels')choices.push('选择：B\n代发：'+draft+'\n回复：'+line);
      if(format==='short')choices.push('结果：\n```json\n["C","'+line+'"]\n```');
      if(format==='wide')choices.push('【“B＋C”，“'+draft+'”，“'+line+'”，】');
      if(format==='repair')choices.push(action==='A'?'A：'+line:'["B","'+draft+'",'+line+']',JSON.stringify([action,action==='A'?'':draft,line]));
      if(format==='changed')choices.push('A：'+line,JSON.stringify(['C','',line]));
      if(format==='invalid')choices.push('A：'+line,'A：'+line);
      if(format==='ambiguous')choices.push('["A","","只看"] ["C","","删除"]');
    }else choices.push('2','P01',JSON.stringify([action,action.includes('B')?'我是她的伴侣。':'','这次查看完成啦。']));
    S.messages[accountMessageKey(testId,actId())]=[];
    pushMsg(testId,{role:'user',type:'text',content:action==='ledger'?'帮我查看微信账单':action==='A'?(format==='object'?'查一下测试乙的聊天':format?'给你查我的微信':offer):'手机给你，你自己看吧',time:Date.now(),id:uid()});
    openChat(testId);await new Promise(r=>setTimeout(r,200));await aiReply(testId);
    if(document.querySelector('#chatbg #typing')||document.querySelector('.wx-title-typing')?.getClientRects().length)throw Error('typing stuck '+(typeof action==='string'?action+' '+format:mode));
    if(action==='ledger'){
      const replies=msgs(testId).filter(m=>m.role==='assistant');
      if(replies.length!==2||replies[1].time-replies[0].time<1050)throw Error('wrong bubble pace '+JSON.stringify(replies.map(m=>m.time)));
      const lines=Array.from(document.querySelectorAll('#chatbg .wx-inline-status'));
      if(lines.map(x=>x.textContent.trim()).join('|')!=='TA 已连接微信|TA 已读取微信账本'||!lines[0].querySelector('img')||lines[1].querySelector('img'))throw Error('ledger notices '+lines.map(x=>x.textContent).join('|'));
    }
    if(action==='stop'&&format==='ambiguous'){
      const banner=document.querySelector('#toast'),errorText=banner.textContent;
      if(!errorText.includes('未提交')||!banner.classList.contains('show'))throw Error('missing WeChat error');
      await new Promise(resolve=>setTimeout(resolve,4600));
      if(banner.textContent!==errorText||!banner.classList.contains('show'))throw Error('WeChat error disappeared early');
      await new Promise(resolve=>setTimeout(resolve,800));
      if(banner.textContent===errorText&&banner.classList.contains('show'))throw Error('WeChat error did not close');
    }
    out.push({action,format,seen:[...seen],result:msgs(testId).filter(m=>m.role==='assistant').map(m=>m.content).join('').slice(0,55)});
   }
   for(const mode of ['OFF','BUSY','UNAVAILABLE','transport','modelDown','stale']){
    seen.length=0;choices.length=0;
    const unique='role-'+crypto.randomUUID();
    const originalRequest=WxRoleConnection.request;
    WxRoleConnection.request=async(cid,task)=>{
     if(task.op!=='ledger_today')return originalRequest(cid,task);
     seen.push(task.op);
     if(mode==='transport')throw Error('fixture');
     if(mode==='stale')WxLedger.toggle(false);
     return {id:task.id,status:mode==='modelDown'?'UNAVAILABLE':mode};
    };
    choices.push(mode==='modelDown'?'':unique);
    S.messages[accountMessageKey(testId,actId())]=[];
    pushMsg(testId,{role:'user',type:'text',content:'帮我查看微信账单',time:Date.now(),id:uid()});
    openChat(testId);await new Promise(r=>setTimeout(r,200));await aiReply(testId);
    if(document.querySelector('#chatbg #typing')||document.querySelector('.wx-title-typing')?.getClientRects().length)throw Error('typing stuck '+(typeof action==='string'?action+' '+format:mode));
    const got=msgs(testId).filter(m=>m.role==='assistant').map(m=>m.content);
    const silent=mode==='stale'||mode==='modelDown';
    if(JSON.stringify(got)!==JSON.stringify(silent?[]:[unique]))throw Error('non-model ledger bubble '+mode);
    const calls=seen.filter(x=>x!=='ledger_due'&&x!=='ledger_pause').join(',');
    if(calls!==(mode==='stale'?'ledger_today':'ledger_today,model'))throw Error('unexpected requests '+mode+' '+calls);
    if(document.querySelector('#chatbg .wx-inline-status')?.parentElement?.textContent.includes('TA 已读取微信账本'))throw Error('false ledger success');
    WxRoleConnection.request=originalRequest;
   }
   const savedReq=WxRoleConnection.request;
   let beforeMenu=false;
   WxRoleConnection.request=async(cid,task)=>{
     if(task.op==='menu'){
       beforeMenu=document.querySelector('#chatbg .wx-inline-status')?.textContent==='TA 正在连接微信';
       return {id:task.id,status:'STOP'};
     }
     return savedReq(cid,task);
   };
   S.messages[accountMessageKey(testId,actId())]=[];
   pushMsg(testId,{role:'user',type:'text',content:'查我的微信',time:Date.now(),id:uid()});
   choices.length=0;choices.push('2');openChat(testId);await new Promise(r=>setTimeout(r,200));await aiReply(testId);
   const panel=document.createElement('div');WxCheckHistory.render(panel,'fixture');
   const marks=[...document.querySelectorAll('#chatbg .wx-inline-status')].map(x=>x.textContent);
   if(!beforeMenu||marks.length!==1||!marks[0].includes('未能获取好友名单')||!panel.textContent.includes('MENU_STOP'))throw Error('missing early status/history '+JSON.stringify([beforeMenu,marks,panel.textContent]));
   WxRoleConnection.request=savedReq;
   return out
  });
  console.log(JSON.stringify({privateApp,result,errors}));
  assert(!errors.length);
  for(const r of result){
   if(r.action==='stop'){
     assert.deepEqual(r.seen.filter(x=>x!=='ledger_due'),['model','menu','model','pick','model',...(r.format==='ambiguous'?[]:['model']),'fail']);
     continue;
   }
   const expected=r.action==='ledger'?['ledger_today','model']:['model','menu',...(r.format==='object'?[]:['model']),'pick','model',...(r.format==='repair'?['model']:[]),...(r.action.includes('B')?['send']:[]),...(r.action.includes('C')?['delete','delete_saved']:[r.action==='A'?'read_saved':'saved'])];
   assert.deepEqual(r.seen.filter(x=>x!=='ledger_due'),expected);
   assert.ok(r.result.includes('查看完成'));
  }
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
