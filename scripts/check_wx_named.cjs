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
  await group.locator('summary').click();
  await group.locator('[data-wx-url]').fill('https://demo.one.workers.dev');
  await group.locator('[data-wx-key]').fill('a'.repeat(64));
  await group.getByLabel('输入配对码').fill('A'.repeat(20));
  await group.locator('[data-wxp=pair]').click();
  await group.locator('[data-wxp=toggle]').click();
  await page.waitForFunction(()=>WxRoleConnection.pairedHere(testId),null,{timeout:4000});
  assert.equal(await page.evaluate(()=>WxRoleConnection.pairedHere('wrong')),false);
  await group.locator('[data-wxp=ledger]').click();
  assert.equal(await page.evaluate(()=>WxRoleConnection.ledger(testId)),true);
  await group.locator('[data-wxp=unlink]').click();
  await group.getByLabel('输入配对码').waitFor();
  console.log('pair test',await page.evaluate(()=>fixtureRPC));
  await page.evaluate(()=>{openChat(testId)});

  const result=await page.evaluate(async()=>{
   const original=window.WxRoleConnection;
   if(!original||!window.WxDay||!window.WxLedger)throw Error('module missing');
   const role=getC(testId);role.name='春晓';
   const seen=[],choices=[];let menu=[],selectedCode='';
   window.WxRoleConnection={...original,pairedHere:id=>id===testId,ledger:id=>id===testId,scope:()=>'fixture',returnKey:()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),request:async(cid,{id,op,pick})=>{
    if(op==='pick')selectedCode=pick;seen.push(op);if(cid!==testId)throw Error('wrong role');
    const peer=menu.find(x=>x.code===selectedCode)?.name||'测试丙';
    if(op==='menu')return {id,status:'MENU',rows:menu};
    if(op==='pick')return {id,status:'OK',peer,needsIntro:false,actions:'ABC',url:'data:image/png;base64,'+'A'.repeat(104)};
    if(op==='ledger_today')return {id,status:'BOOK',book:{date:'2026-12-17',items:[],count:0}};
    if(op==='ledger_due')return {id,status:'IDLE'};
    if(op==='send'||op==='delete')return {id,status:op==='send'?'CLICKED':'SUBMITTED',peer};
    return {id,status:'SAVED'}
   }};
   const oldFetch=window.fetch;
   window.fetch=async(u,o)=>{
    if(!String(u).startsWith('https://fake.invalid'))return oldFetch(u,o);
    const content=!menu.length||choices.length===3?choices.shift():o.body.includes('本轮没有打开任何好友')?'你说的是谁呀？':o.body.includes('image_url')?choices.at(-1):'P01';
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
   for(const [text,names,expected,action="A",prior,wrong] of [
    ['就叫妹妹',['测试丙'],'','A','看妹妹的聊天记录'],
    ['就叫妹妹',['测试丙','妹妹'],'P02','A','看妹妹的聊天记录'],
    ['就叫妹妹',['测试丙','妹'],'','A','看妹妹的聊天记录'],
    ['妹妹',['测试丙'],'','A','看妹妹的聊天记录'],
    ['妹妹',['测试丙','妹妹'],'P02','A','看妹妹的聊天记录'],
    ['备注就是妹妹',['测试丙','妹妹酱'],'','A','看妹妹的聊天记录'],
    ['就叫妹妹',['妹妹','妹妹'],'','A','看妹妹的聊天记录'],
    ['就叫测试丙',['妹妹','测试丙'],'P02','A','看妹妹的聊天记录'],
    ['那你查呀',['测试丙'],'','A','看妹妹的聊天记录|就叫妹妹'],
    ['你看妹妹的',['测试丙'],''],
    ['你看妹妹的',['测试丙','妹妹'],'P02'],
    ['查一下妹妹的聊天',['测试丙','妹妹'],'P02'],
    ['手机给你，随便看吧',['测试丙','妹妹'],'P01'],
    ['别看测试丙，看妹妹的',['测试丙','妹妹'],'P02'],
    ['你看妹妹的',['测试丙','妹妹酱'],''],
    ['你看看妹妹的',['妹妹','妹妹'],''],
    ['那你查呀',['测试丙','妹妹'],'P02','A','去看妹妹的|快点呀'],
    ['看妹妹，不要删除',['测试丙','妹妹'],'P02','A',null,'C'],
    ['那你查呀',['测试丙','妹妹'],'P02','A','去看妹妹的'],
    ['那你查呀',['测试丙'],'','A','去看妹妹的'],
    ['你看看测试丙的',['测试丙','妹妹'],'P01','A','去看妹妹的'],
    ['帮我回复妹妹',['测试丙','妹妹'],'P02','B'],
    ['把妹妹删掉',['测试丙','妹妹'],'P02','C'],
    ['看看测试甲的聊天吧，只看哦。',['测试乙','测试甲'],'P02','A'],
    ['给测试乙发条消息，打声招呼吧。',['测试乙','测试甲'],'P01','B'],
    ['帮我把测试乙删了吧，聊天留着。',['测试甲','测试乙'],'P02','C'],
    ['给测试甲打个招呼，发完再删。',['测试甲','测试乙'],'P01','B+C'],
    ['给妹妹发一句再删除',['测试丙','妹妹'],'P02','B+C'],
    ['给妹妹发一句再删除',['测试丙'],'','B+C'],
    ['帮我回复妹妹',['测试丙','妹妹'],'P02','B',null,'C'],
    ['给妹妹发一句再删除',['测试丙','妹妹'],'P02','B+C',null,'B'],
    ['帮我查查测Q的聊天',['测试丙','测Q'],'P02']
   ]){
    selectedCode='';seen.length=choices.length=0;
    menu=names.map((name,i)=>({name,code:'P0'+(i+1)}));
    S.messages[accountMessageKey(testId,actId())]=[];
    if(prior)for(const line of prior.split('|')){
     pushMsg(testId,{role:'user',type:'text',content:line,id:uid(),time:Date.now()});
     pushMsg(testId,{role:'assistant',type:'text',content:line==='看妹妹的聊天记录'?'哪个妹妹？':'好。',id:uid(),time:Date.now()});
    }
    pushMsg(testId,{role:'user',type:'text',content:text,id:uid(),time:Date.now()});
    openChat(testId);await new Promise(r=>setTimeout(r,150));
    choices.push('2','P01',JSON.stringify([wrong||action,(wrong||action).includes('B')?'我是她的伴侣。':'','我看过了。']));
    await aiReply(testId);
    const rows=msgs(testId).filter(x=>x.role==='assistant');
    out.push({text,expected,action,wrong,selectedCode,seen:[...seen],returned:rows.length>(prior?prior.split('|').length:0),visit:rows.some(x=>!!x.wxVisit)});
   }
   return out;
  });
  console.log(JSON.stringify({result,errors}));
  assert(!errors.length);
  for(const r of result){assert.equal(r.selectedCode,r.expected);const ops=r.seen.filter(x=>['send','delete'].includes(x));if(!r.wrong){assert(r.returned);assert.equal(r.visit,!!r.expected)}assert.deepEqual(ops,!r.expected||r.wrong?[]:r.action==='B+C'?['send','delete']:r.action==='B'?['send']:r.action==='C'?['delete']:[])}
  await page.close();
 }}finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
