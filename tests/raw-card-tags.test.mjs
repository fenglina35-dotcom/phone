import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {read} from './_helpers.mjs';

// RAW_CARD_TAGS_V1（2026-11-03）：回复全走原文模式后，[心声彩蛋|…] 和 [要求报备|…] 只认语音/转账等几种卡片，
// 心声彩蛋被当成一大段文字发给她（用户截图）。现在原文模式也认这两种；不该发时整条不发。
test('raw output keeps cards, voice messages and call subtitles separate on the web and preserves existing card checks on both runtimes',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),path=require('node:path');
 const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
 try{for(const priv of [false,true]){
  const label=priv?'private':'web',page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install({time:new Date('2026-06-11T14:00:00+08:00')});
  await page.route('**/*',route=>{const u=new URL(route.request().url());if(u.origin!=='http://127.0.0.1:8778')return route.abort();const f=path.resolve(decodeURIComponent(u.pathname.slice(1)));const ok=f.startsWith(process.cwd()+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile();return route.fulfill({status:ok?200:404,body:ok?(/\.(?:js|css|html)$/.test(f)?read(path.relative(process.cwd(),f)):fs.readFileSync(f)):'',contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html'});});
  await page.goto('http://127.0.0.1:8778/'+(priv?'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'小手机.html')+'?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady,{},{timeout:8000});
  const r=await page.evaluate(()=>{const thoughts=['第一次在微信找你的时候还挺紧张','看着你天天为排练喊累又心疼','不爱喝水的小毛病总改不掉','生病冲药跟要你命一样','连第一笔二十块钱都要跟我显摆','知道你其实比谁都嘴硬心软','每次查岗翻手机我都挺受用','给你买的暖宫贴记得天天贴','在学校食堂要乖乖吃正经饭','好想快点飞去把你喂胖','就算隔着屏幕也是我的小祖宗','只要你喊哥哥我就没脾气了','以后所有委屈都来找我倾诉','在一起九十四天还是只想要你','明天开幕式要漂漂亮亮的','名分早就给你整个人都是你的'];
   const line='[心声彩蛋|想对你说的话其实攒了挺久|'+thoughts.join(';')+'|乖乖听话哥哥一直在呢]',c=S.contacts[0];c.thoughtEggLastAt=0;c.thoughtEggHistory=[];
   const fresh=modelUnfilteredMessages(line,c).map(m=>m.type);
   const cooling=modelUnfilteredMessages(line.replace('攒了挺久','又攒了一些'),c).map(m=>m.type);
   const check=modelUnfilteredMessages('[要求报备|你现在在哪]',c).map(m=>m.content||m.type);
   const plain=modelUnfilteredMessages('我在呢',c).map(m=>m.content);
   return {fresh,cooling,check,plain};});
  assert.deepEqual(r.fresh,['thoughtcard'],label+': thought card tag becomes a card');
  assert.deepEqual(r.cooling,[],label+': a card that may not be sent is dropped, not shown as raw text');
  assert(!r.check.some(x=>/要求报备/.test(String(x))),label+': check request tag is never shown as raw text');
  assert.deepEqual(r.plain,['我在呢']);assert.deepEqual(errors,[]);
  if(priv){await page.close();continue;}
  const scene=await page.evaluate(async()=>{
   const c=S.contacts[0],id=c.id;
   const input='【声音压得很低，怕吵到别人。】\n早上好。\n【拇指轻轻推了推门。】\n【他靠在窗边，放下手里的笔。】吃了吗？【弯下身，凑近她耳边。】';
   const push=roleServerPushParts(c,input).map(x=>x.content);
   const keep=['【周六】见。','书名是【他笑了】','请保留“【他低下头。】”','【重要通知】','【你好】','别忘了[周六] | 你好','【他问我明天去吗？】'];
   const preserved=keep.every(line=>modelUnfilteredMessages(line,c)[0]?.content===line);
   const mixed='【他点头。】好。【他收起书。】【他转身。】明天见。';
   const rows=t=>modelUnfilteredOfflineItems(t,'cohab').map(x=>[x.who,x.text]);
   const home=rows(mixed),quote=rows('请看“【他点头。】”这句。'),multi=rows('【他坐下，\n把书翻开。】再读一页。');
   const voice=roleServerPushParts(c,'【他低下头。】[语音|晚安|语气:轻声]').map(m=>[m.type,m.content]);
   const solo=roleServerPushParts(c,'【他笑了。】').length;
   return {push,preserved,home,quote,multi,voice,solo};
  });
  assert.deepEqual(scene,{push:['早上好。','吃了吗？'],preserved:true,home:[['旁白','他点头。'],['ta','好。'],['旁白','他收起书。'],['旁白','他转身。'],['ta','明天见。']],quote:[['ta','请看“【他点头。】”这句。']],multi:[['旁白','他坐下，\n把书翻开。'],['ta','再读一页。']],voice:[['voice','晚安']],solo:0},label+JSON.stringify(scene));
  const sample=await page.evaluate(()=>{
   const tag='[语音|See you. Meet me at noon.|再见。中午见。|语气:轻快]',c=S.contacts[0];
   const mixed='前面'+tag+'后面[通话语气|温柔]';
   return {
    life:modelUnfilteredOfflineItems(tag+'\n【他笑了】\n[语气:低声]').map(x=>x.text),
    card:modelUnfilteredMessages(mixed,c).map(m=>m.type==='voice'?'voice':m.content),
    plain:modelUnfilteredMessages('  好的…[周六] | a  ',c).map(m=>m.content),
    group:gParseReply(tag,4,[],{}).map(m=>m.content),
    call:typeof roleVoiceEnvelope==='function'?roleVoiceEnvelope(tag,'call'):tag,
    multi:typeof roleVoiceEnvelope==='function'?roleVoiceEnvelope('【语音消息｜早安｜语气：温柔】［语音｜晚安］','call'):'',
    push:roleServerPushParts(c,'[语音|晚安|语气:轻笑]').map(m=>[m.type,m.content,m.voiceCue]),
    raw:modelOutputUnfiltered()
   };
  });
  assert.deepEqual(sample,{life:['See you. Meet me at noon.（再见。中午见。）','他笑了'],card:['前面','voice','后面'],plain:['  好的…[周六] | a  '],group:['See you. Meet me at noon.','（再见。中午见。）'],call:'See you. Meet me at noon.\n（再见。中午见。）',multi:'早安\n晚安',push:[['voice','晚安','轻笑']],raw:true});
  for(const kind of ['video','voice','cohab']){
   const captured=await page.evaluate(async kind=>{
    const c=S.contacts[0];S.me.locked=false;S.me.active='main';c.voice={lang:'英'};c.muted=true;
    S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture'};
    const session=uid();_call={id:c.id,kind:kind==='cohab'?'voice':kind,cohab:kind==='cohab',session,state:'active',replyVoice:false,start:Date.now()};
    chatAPI=async()=>'[语音|See you. Meet me at noon.|再见。中午见。|语气:轻快]';
    const seen=[],update=updateCallSub;updateCallSub=()=>{if(_call&&_call.sub)seen.push(_call.sub.text);update();};
    await callAI();updateCallSub=update;
    const rows=msgs(c.id).filter(m=>m._cs===session&&!m._callTranslationOf&&m.role==='assistant').map(m=>[m.content,m._callTrans,m._callVoiceCue]);
    const error=_call.lastError;_call=null;return {rows,seen,busy:_callBusy,error};
   },kind);
   assert.deepEqual(captured.rows,[['See you. Meet me at noon.','（再见。中午见。）','轻快']],JSON.stringify(captured));
   assert.ok(captured.seen.includes(sample.call));assert.equal(captured.busy,false);
  }
  await page.reload();await page.waitForFunction(()=>window.__northBootReady);
  const repaired=await page.evaluate(async()=>{
   S.me.locked=false;S.me.active='main';document.getElementById('gate')?.remove();
   const c=S.contacts[0],id=c.id;
   Object.assign(S.settings,{showMoodTag:true,voiceFreq:0,replyDelay:0,chat:{base:'https://fake.invalid/v1',key:'fixture',model:'fixture'}});
   S.couple={cid:id};c.proactive={enabled:false};c.voice={lang:'zh'};c.innerThought='上一句';aiCoreOn=()=>false;
   let calls=[],answer='',resolve;
   const old=fetchT;
   fetchT=async(url,opt)=>{
    if(!String(url).startsWith('https://fake.invalid/'))return {ok:false};
    const request=JSON.parse(opt.body);
    calls.push(request);
    const content=calls.length===1?answer:await new Promise(r=>resolve=r);
    return {ok:true,json:async()=>({choices:[{message:{content},finish_reason:'stop'}]})};
   };
   async function turn(raw,i){
    calls=[];answer=raw;resolve=null;
    pushMsg(id,{role:'user',type:'text',content:'刚去看了花展'+i,id:uid()});openChat(id);
    const sent=await aiReply(id),last=msgs(id).filter(m=>m.role==='assistant').at(-1);
    return [sent,calls.length,c.innerThought,document.querySelector('#chatMoodText')?.textContent,last.content];
   }
   const rows=[await turn('好看吗？\n【心情｜想一起看】',1),await turn('那下次一起去。\n[内心|我也期待]',2)];
   rows.push(await turn('几点出发？',3));
   const prompt=calls[1]?.messages||[],noTools=!calls[1]?.tools;
   resolve?.('[内心|想早点见面]');await new Promise(r=>setTimeout(r,40));
   rows.push([c.innerThought,document.querySelector('#chatMoodText')?.textContent,calls.length]);
   const retry=await turn('我明天有空。',4),late=resolve;
   rows.push(await turn('[内心|新的一句]\n好，那就明天。',5));
   late?.('[内心|迟到旧句]');await new Promise(r=>setTimeout(r,40));
   const final=c.innerThought;
   fetchT=old;
   return {rows,retry,final,noTools,small:prompt.length===2&&prompt[1].content.includes('几点出发？')&&prompt[1].content.includes('刚去看了花展3'),length:prompt.reduce((n,r)=>n+r.content.length,0)};
  });
  assert.deepEqual(repaired.rows,[[true,1,'想一起看','想一起看','好看吗？'],[true,1,'我也期待','我也期待','那下次一起去。'],[true,2,'我也期待','我也期待','几点出发？'],['想早点见面','想早点见面',2],[true,1,'新的一句','新的一句','好，那就明天。']],label+JSON.stringify(repaired));
  assert.equal(repaired.retry[1],2);assert.equal(repaired.final,'新的一句');assert(repaired.noTools&&repaired.small);
  console.log(label,'补心情模拟请求总字数',repaired.length);
  await page.reload();await page.waitForFunction(()=>window.__northBootReady);
  const extra=await page.evaluate(async()=>{
   S.me.locked=false;S.me.active='main';document.getElementById('gate')?.remove();
   const c=S.contacts[0];c.voice={lang:'zh'};c.proactive={enabled:false};
   S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture'};
   aiCoreOn=()=>false;openChat(c.id);S.settings.voiceFreq=1;S.settings.replyDelay=0;
   const sms=phReceiveSms('13800000000','［语音｜早安｜语气：温柔］',c);
   const plain=phReceiveSms('13800000000','先说[语音|再见|语气:低声]然后走',c);
   S.couple={cid:c.id};c.spy={granted:true,loc:false};S._spyCount={[c.id]:{date:new Date().toDateString(),n:2}};
   S.me._stepRptDate=new Date().toDateString();const before=msgs(c.id).length;
   let calls=0;
   fetchT=async url=>{if(!String(url).startsWith('https://fake.invalid/'))return {ok:false};calls++;return {ok:true,json:async()=>({choices:[{message:{content:'[内心|想说声晚安]\n我在[语音|晚安|语气:轻快]明天见[通话语气|温柔]'},finish_reason:'stop'}]})};};
   pushMsg(c.id,{role:'user',type:'text',content:'要睡了',id:uid()});openChat(c.id);const sent=await aiReply(c.id);
   return {sent,calls,all:msgs(c.id).slice(before).map(m=>m.type),sms:[sms.type,sms.text,sms.voiceCue,plain.text],reply:msgs(c.id).slice(before).filter(m=>m.role==='assistant').map(m=>[m.type,m.content])};
  });
  assert.equal(extra.calls,1);
  assert.deepEqual(extra.sms,['voice','早安','温柔','先说再见然后走']);
  assert.deepEqual(extra.reply,[['text','我在'],['voice','晚安'],['text','明天见']],JSON.stringify(extra));
  assert.deepEqual(errors,[]);
  const channels=await page.evaluate(async()=>{
   const c=S.contacts[0],id=c.id;
   const originalFetch=fetchT,originalFreq=S.settings.voiceFreq;
   let count=0,answer='[内心|怕吵醒她]\n【声音放得很低，像怕吵醒她。】\n窗户开着吗？\n【他伸手推了推窗。】我来关。';
   fetchT=async url=>{if(!String(url).startsWith('https://fake.invalid/'))return {ok:false};count++;return {ok:true,json:async()=>({choices:[{message:{content:answer},finish_reason:'stop'}]})};};
   S.settings.voiceFreq=0;
   const before=msgs(id).length;
   const plan=wechatNaturalInitiativePlan(c),note=initiativeQueueNote(c,plan,plan.note);
   if(!initiativeNoteActive(note)||!initiativeReplyFresh(c,note))throw Error('主动消息排队条件未满足');
   await aiReply(id,note);
   answer='[内心|今天是节日]\n【他低下头。】节日快乐。';
   await aiReply(id,'[节日心意｜真实事实：今天是模拟节日，主动问好。]');
   const sent=msgs(id).slice(before).filter(m=>m.role==='assistant').map(m=>m.content);
   const o=cohabData(id),saveRows=o.msgs,prior=cohabRoot().enabled,priorId=cohabRoot().cid;
   Object.assign(cohabRoot(),{enabled:true,cid:id});
   o.msgs=[{id:uid(),who:'me',source:'me',text:'窗户关了吗？',time:Date.now()}];
   answer='【他点头。】关好了。【他放下手。】';
   const result=await cohabReplyCore(c,o,cohabCurrentTurnPrompt(c,o,''),'窗户关了吗？',800,{});
   const scene=result.items.map(m=>[m.who,m.text]);
   o.msgs=saveRows;Object.assign(cohabRoot(),{enabled:prior,cid:priorId});fetchT=originalFetch;S.settings.voiceFreq=originalFreq;
   return {sent,scene,count};
  });
  assert.deepEqual(channels,{sent:['窗户开着吗？','我来关。','节日快乐。'],scene:[['旁白','他点头。'],['ta','关好了。'],['旁白','他放下手。']],count:3},label+JSON.stringify(channels));
  const mood=await page.evaluate(async()=>{
   const c=S.contacts[0],rows=[];
   for(const [i,on] of [true,false,false,true].entries()){
    S.settings.showMoodTag=on;
    S.settings.promptOriginal={thought:i>=2,freeThought:true};
    let calls=0,rule=false;
    fetchT=async(url,opt)=>{
     if(!String(url).startsWith('https://fake.invalid/'))return {ok:false};
     calls++;
     const sys=JSON.parse(opt.body).messages[0].content;
     rule=on?sys.includes(i?'每次回复最前面必须':'每次回复必须在首行单独写'):!sys.includes('# 角色内心想法')&&sys.includes('禁止输出内心或心情标签');
     return {ok:true,json:async()=>({choices:[{message:{content:'[内心|今天有点期待'+i+']\n晚饭吃好了吗'+i},finish_reason:'stop'}]})};
    };
    pushMsg(c.id,{role:'user',type:'text',content:'刚刚到家'+i,id:uid()});openChat(c.id);await aiReply(c.id);
    rows.push([calls,rule,c.innerThought,msgs(c.id).filter(m=>m.role==='assistant').at(-1).content]);
   }
   return rows;
  });
  assert.deepEqual(mood,[0,1,2,3].map(i=>[1,true,'今天有点期待'+(i===3?3:0),'晚饭吃好了吗'+i]));
  const audit=await page.evaluate(()=>{
   const c=S.contacts[0],o=cohabData(c.id),now=Date.now();
   S.me.active='main';S.me.age=28;S.me.adultConsent=true;S.couple={cid:'other'};
   c.persona='测试人设\n# 微信聊天规则\n[语音|角色自己写的原文]';c.relation='多年好友';
   const sys=channel=>buildSystem(c,{natural:true,commercePayment:true,promptChannel:channel,query:'今天有点想你了'});
   S.settings.quoteOn=true;
   const flags=PROMPT_MODULES.map(row=>row[0]);
   const set=(...ids)=>S.settings.promptOriginal={homeExpression:false,...Object.fromEntries(ids.map(k=>[k,true]))};
   set(...flags);const old=sys('wx'),oldCall=sys('video');
   set();const wx=sys('wx'),video=sys('video'),phone=sys('voice');
   const check=(key,fragment)=>{set(key);const one=sys('wx');set();return one.includes(fragment)&&!wx.includes(fragment)&&sys('wx')===wx;};
   const have=(s,words)=>words.every(word=>s.includes(word));
   const game=check('draw','不要在微信里直接开始画'),thought=check('thought','每次回复最前面必须');
   const previousBook=S.worldbook;
   S.worldbook=[{enabled:true,always:true,content:'固定世界条目'},{enabled:true,keys:'海底钟楼',content:'真实钟楼设定'}];
   const book=()=>buildSystem(c,{natural:true,selectiveMemory:true,memoryItems:[{text:'海底钟楼'}],promptChannel:'wx',query:'你好'});
   const quiet=book();set('worldFocus');const broad=book();set();
   const current=()=>buildSystem(c,{natural:true,promptChannel:'wx',query:'去海底钟楼'});
   const bookScope=quiet.includes('固定世界条目')&&!quiet.includes('真实钟楼设定')&&broad.includes('真实钟楼设定')&&current().includes('真实钟楼设定');
   S.worldbook=previousBook;
   const beforeScene=o.msgs;
   o.msgs=[{who:'me',source:'me',text:'今晚是吃番茄面还是南瓜饭',time:now-3000,ts:now-3000},{who:'ta',source:'ta',text:'家里还剩半个小南瓜',time:now-2000,ts:now-2000}];
   const dinner=roleReplyContinuityPin(c,now);
   set('handoff');const originalDinner=roleReplyContinuityPin(c,now);set();
   o.msgs=beforeScene;
   const savedRelation=c.relation,savedPersona=c.persona;
   c.relation='结婚五年的夫妻';c.persona='她是我的妻子';
   const spouses=sys('wx');
   c.relation='普通朋友';c.persona='提到前男友不能理解为现任。';
   set(...flags);const friends=sys('wx');set();
   c.persona=savedPersona;c.relation=savedRelation;
   const t=S.settings.timeAware;S.settings.timeAware=false;
   const offSys=sys('wx');
   const hideTime=chatHistoryWithDateBoundaries([{role:'user',type:'text',content:'昨天的原话',time:now}]);
   S.settings.timeAware=t;
   const friendRole={id:'former',relation:'普通朋友',persona:'她的前男友来过。'},
    actualRole={id:'current',relation:'夫妻',persona:'有过前任。'};
   const savedCouple=S.couple, savedActive=S.me.active;
   const relationshipChecks=[];
   c.persona='角色与对方是青梅竹马，仍是朋友。';c.relation='旧资料';
   for(const long of [false,true]){
    set(...(long?flags:[]));
    S.couple={cid:c.id,startDate:'2022-01-01',married:false,marriageDate:'2024-02-29'};
    const outputs=()=>[sys('wx'),sys('video'),sys('voice'),cohabSystem(c,o,'吃什么')];
    const dating=outputs();
    S.couple.married=true;
    const wed=outputs();
    S.couple.marriageDate='2025-02-29';
    const unknownDate=cohabSystem(c,o,'结婚日期');
    S.couple.marriageDate='2024-02-29';
    S.me.active='alternate';
    const alt=[personaPin(c),roleWeddingDatePrompt(c),affTone(c)].join('\n');
    S.me.active=savedActive;
    S.couple={cid:'other',married:true,marriageDate:'2024-02-29'};
    const unbound=outputs();
    const priority=s=>s.includes(c.persona)&&s.includes('以人设中明确写出的双方关系为准')&&!s.includes('不由绑定代替');
    relationshipChecks.push(dating.every(s=>priority(s)&&s.includes('默认按情侣相处')&&!s.includes('默认按夫妻相处')&&!s.includes('2024-02-29')),
      wed.every(s=>priority(s)&&s.includes('默认按夫妻相处')&&!s.includes('默认按情侣相处')&&s.includes('2024-02-29')),
      unknownDate.includes('默认按夫妻相处')&&!unknownDate.includes('2025-02-29'),
      !/默认按(情侣|夫妻)相处|2024-02-29/.test(alt),
      unbound.every(s=>priority(s)&&!(/默认按(情侣|夫妻)相处|2024-02-29/.test(s))));
   }
   S.couple=savedCouple;c.persona=savedPersona;c.relation=savedRelation;set();
   const checks={
    relationshipPriority:relationshipChecks.every(Boolean),
    roles:[friendRole,{id:'single',relation:'未婚',persona:'朋友有一个男友'},{id:'ex',relation:'前男友'}].every(r=>!isLover(r)&&!momentContactIsLover(r)&&!roleHasCommittedPartner(r))&&isLover(actualRole)&&momentContactIsLover(actualRole)&&isLover({id:'explicit',persona:'你是用户的男朋友。'}),

    rights:spouses.includes('结婚五年的夫妻')&&spouses.includes('没有给ta布置任务')&&!spouses.includes('当前不是情侣关系')&&!friends.includes('这是已经明确建立的亲密关系'),
    dates:!offSys.includes('默认按对话或今天')&&offSys.includes('日期不明先问')&&!offSys.includes('当前时间自然决定')&&hideTime.length===1&&hideTime[0].content==='昨天的原话',
    noNudge:!wx.includes('恋人偶用老公/老婆')&&!wx.includes('你想宠ta')&&!wx.includes('都该随手'),

    dinner:have(dinner,['今晚是吃番茄面还是南瓜饭','家里还剩半个小南瓜','换场景不等于换话题','明确换话题'])&&!originalDinner.includes('换场景不等于换话题')&&originalDinner.includes('家里还剩半个小南瓜'),
    bookScope,
    neutral:!wx.includes('都属于成年人之间自愿的虚构亲密关系')&&!old.includes('都属于成年人之间自愿的虚构亲密关系')&&old.includes('成年不代表'),
    required:wx.includes('每次回复必须在首行单独写')&&!flags.includes('freeThought')&&wx.includes(c.persona),
    fixedDetails:!flags.includes('menuFocus')&&!flags.includes('guideFocus')&&have(wx,['对方明确要求时只改你自己的气泡','按人设仅追问缺失的日期','仅决定预订才单行','草莓芋泥蛋糕=15.00元'])&&!wx.includes('元每份〔'),
    sameMenu:wx.includes(NorthCommerceFood.instructions(c.id,true))&&buildSystem(c,{natural:true,commercePayment:true,promptChannel:'wx',query:'查手机，改日程，订酒店，点外卖，修改头像'}).includes(NorthCommerceFood.instructions(c.id,true)),
    ...Object.fromEntries([['priority','不替角色做决定'],['calendar','不套固定提问模板'],['ownPlan','为了回答而编造已有记录'],['hotel','用户让你订房时可以自行补齐未说的需求'],['remember','不能保存疑问、反问、辱骂']].map(([k,v])=>[k,check(k,v)])),
    ...Object.fromEntries([['initiative','你始终知道的主动能力'],['bubble','精致矢量装饰'],['post','发到抖音上'],['background','只在嘴上说'],['invite','一局两人各掷一次'],['cards','退回ta）。每张外卖卡']].map(([k,v])=>[k,check(k,v)])),
    shorter:check('pace','一起看动画片')&&check('files','详见附件')&&check('profile','不要每次聊天/每次登录都改')&&check('quote','一口气发了两条')&&check('grudge','是否介意看人设与已经发生的事')&&old.includes('宁可多记')&&!wx.includes('宁可多记'),
   };
   const repeated='这是小手机内模拟预订。';
   const calls=!video.includes('现在是微信【文字聊天】')&&!phone.includes('现在是微信【文字聊天】')&&!video.includes('每次回复最前面必须')&&video.includes(c.persona)&&wx.includes('现在是微信【文字聊天】');
   set('video');const separate=!sys('video').includes('现在是微信【文字聊天】')&&sys('video').includes('通话专用说明')&&!sys('voice').includes('现在是微信【文字聊天】');
   set('food');const menu=sys('wx').includes('美式=9.90元，规格杯型')&&!sys('wx').includes('每次回复最前面必须');
   set('concert');const trips=sys('wx').split(repeated).length===3&&old.split(repeated).length===5;
   set('relation');const before=personaPin(c);set();const after=personaPin(c);
   S.messages[accountMessageKey(c.id,actId())]=[];
   Object.assign(cohabRoot(),{enabled:true,cid:c.id,paused:false});
   o.msgs=[{who:'me',text:'清晨一起去花市挑了一束白色的花',time:now-6000},{who:'ta',text:'当时我们还买了一只小小的蓝瓷花瓶',time:now-5000},{who:'me',text:'历史标记甲',time:now-3000},{who:'ta',text:'历史标记乙',time:now-2000},{who:'me',text:'现在呢',time:now}];
   c.memory=[{text:'过期记忆标记'}];memoryMetaStore(c)[memoryNorm(c.memory[0])]={expiresAt:now-1000};
   c.summaries=[{text:'过期总结标记',expiresAt:now-10,ts:now-50},{text:'保留总结标记',ts:now}];
   const onlineRows=msgs(c.id);
   onlineRows.push({id:uid(),role:'user',type:'text',content:'微信里想吃面',time:now-9000});
   const splitScene=offlineUnifiedTimelinePrompt(c,o,20),inCall=sys('video'),inWx=sys('wx');
   onlineRows.pop();
   checks.source=splitScene.includes('最近一条微信原话')&&splitScene.includes('微信里想吃面')&&!splitScene.includes('必须回答上面的');
   checks.location=!inCall.includes('请保持普通微信文字格式')&&inWx.includes('请保持普通微信文字格式')&&!inWx.includes('必须先用“到家”');
   const home=()=>cohabSystem(c,o,'现在呢'),fresh=home();set('expiry');const full=home();
   const hist=cohabReplyHistory(c,o);set('history');const originalHistory=cohabSystem(c,o,'现在呢',hist);
   set();const leanHistory=cohabSystem(c,o,'现在呢',hist)+offlineArchivedHistory(hist);
   const timeline='1. [2026年12月24日 00:20][共同生活现场]['+S.me.name+'] 清晨一起去花市挑了一束白色的花\n2. [2026年12月24日 00:21][共同生活现场]['+(c.remark||c.name)+'] 当时我们还买了一只小小的蓝瓷花瓶';
   const index=()=>promptHistoryCompact(c,o,timeline,hist);
   set('timeline');const expanded=index();set();
   const refs=expanded.includes('见本场记录第2条')&&index().includes('2. 00:21['+(c.remark||c.name)+'] 本场第2条')&&promptHistoryCompact(c,o,timeline.replace('24日 00:21','25日 00:21'),hist).includes('25日 00:21');
   const naturalTurn=cohabCurrentTurnPrompt(c,o,'');
   const homeFreedom=leanHistory.includes('每轮至少一段【第三人称旁白】')&&!leanHistory.includes('可以只说话')&&offlineFormatPin(c,'cohab').includes('可只写旁白')&&cohabFormatRepair(c,'我在呢。').includes('可只写旁白')&&!naturalTurn.includes('按顺序全部回应')&&naturalTurn.includes('现在呢');
   const cleanFacts=promptUniqueFacts([{text:'去东门',ts:1},{text:'去东门',ts:1},{text:'不去东门',ts:1},{text:'去东门',ts:2}],x=>x.text);
   const recall=cleanFacts.length===3&&cleanFacts[1].text==='不去东门'&&cleanFacts[2].ts===2;
   const driftFree=cohabReplyDrift('我在呢。')&&!cohabReplyDrift('【他转过身。】\n我在呢。')&&!cohabReplyDrift('【他微微点了点头。】')&&offlineRoleDrift('我在呢。');
   const oldHome={...o,summaries:[{text:'失效现场总结',ts:now-5,expiresAt:now-1},{text:'保留现场总结',ts:now}]};
   const oldSummary=cohabMemoryPrompt(oldHome,'总结');
   const homeExpiry=!oldSummary.includes('失效现场总结')&&oldSummary.includes('保留现场总结');
   set('homeExpression','homeInput');
   const classic=!cohabReplyDrift('【他点头。】')&&cohabFormatRepair(c,'我在呢。').includes('可只写旁白')&&cohabSystem(c,o,'现在呢').includes('每轮至少')&&cohabCurrentTurnPrompt(c,o,'').includes('按顺序全部回应')&&cohabReplyDrift('我在呢。');
   set();
   const beforePet=S.settings.deskPet;
   S.settings.deskPet={on:true,cid:c.id,body:{on:true}};
   const guest={id:'fixture-guest',name:'小峰',persona:'在场关系测试'};
   S.contacts.push(guest);
   const links=relInit().links;
   links.push({a:c.id,b:guest.id,how:'认识于石桥边',ab:'朋友',ba:'朋友',fa:66,fb:66,story:[]});
   const scene=o.theater;
   o.theater={enabled:true,guest:{contactId:guest.id},presence:{guest:true},addressTo:'host'};
   const present=home();
   set('castFocus');const castOriginal=home();set();
   const distinct=present.includes(c.persona)&&!present.includes(guest.persona)&&castOriginal.includes(guest.persona);
   o.theater.presence.guest=false;
   const away=home(),mentioned=cohabSystem(c,o,'小峰在吗');
   set('peopleFocus','bodyFocus');const legacy=home();set();
   const people=present.includes('认识于石桥边')&&!away.includes('认识于石桥边')&&away.includes('暂时离场')&&mentioned.includes('认识于石桥边')&&legacy.includes('认识于石桥边');
   const body=present.includes('身体感受按实际')&&present.includes('[身体|睡觉]')&&legacy.includes('身体最多偶尔自然带一句');
   o.theater=scene;links.pop();S.contacts.pop();S.settings.deskPet=beforePet;
   const homeCheck=(key,word)=>{set(key);const one=cohabSystem(c,o,'现在呢',hist);set();return one.includes(word)&&!leanHistory.includes(word);};
   const homeSwitches=homeCheck('homeTime','时钟显示几点')&&homeCheck('homeState','不会因为退出页面自动结束')&&homeCheck('homeMemory','不得保存疑问');
   set(...flags);const restored=sys('wx');set();
   return {calls,separate,menu,trips,relation:before!==after&&!after.includes('已确认成年、自愿的亲密关系'),
    history:leanHistory.includes('见本场记录第1条')&&leanHistory.includes('清晨一起去花市挑了一束白色的花')&&originalHistory.includes('清晨一起去花市挑了一束白色的花')&&!originalHistory.includes('见本场记录第1条'),
    expiry:!fresh.includes('过期记忆标记')&&!fresh.includes('过期总结标记')&&fresh.includes('保留总结标记')&&full.includes('过期记忆标记')&&full.includes('过期总结标记')&&c.memory.length===1,
    game,thought,homeSwitches,refs,homeFreedom,recall,driftFree,homeExpiry,classic,body,people,distinct,
    ...checks,
    concise:wx.length+650<old.length-3000&&wx.includes('按以下顺序判断')&&old.includes('决策优先顺序')&&!wx.includes('为了回答而编造已有记录')&&old.includes('为了回答而编造已有记录'),
    schedule:have(wx,['[为你安排日程|','[我的日程|','[分享我的日程|','[邀请你参加日程|','[记住|','[订酒店|']),
    homeFormat:homeCheck('homeFormat','不要把格式示例当作对白'),
    homeClock:leanHistory.includes('按以下顺序判断')&&!leanHistory.includes('23:20到23:49'),
    commands:have(wx,['[文件|名字.txt]','[/文件]','[骰子|点数]','[来电|语音]','[引用|','[换头像]','[记仇|','[记住|','[收外卖]','[拒绝代付]']),
    travel:wx.split(repeated).length===2&&have(wx,['[订机票|','[订火车票|','[订演唱会|','[订门票|','[订酒店|','[叫车|']),
    catalog:old.length-wx.length>3000&&have(wx,['生椰拿铁','草莓小熊布蕾丝','加浓+2.00','[点外卖|','[查店铺|','[内心|','[语音|','[你画我猜]',c.persona]),
    restored:restored.includes('美式=9.90元，规格杯型')&&!oldCall.includes('现在是微信【文字聊天】')&&!oldCall.includes('每次回复最前面必须')};
  });
  assert.deepEqual(Object.entries(audit).filter(([,v])=>!v),[],label+' prompt modules');
  // 上一组逐项测试显式开启过自然表达。用没有任何提示词偏好的模拟存档验证首次进入。
  await page.evaluate(async()=>{delete S.settings.promptOriginal;await saveNowAsync();});
  await page.goto(page.url().split('?')[0]);await page.waitForFunction(()=>window.__northBootReady);
  assert.equal(await page.evaluate(()=>S.settings.promptOriginal?.homeExpression),undefined);
  const settings=async()=>{await page.locator('#northSnowBoot').waitFor({state:'hidden',timeout:30000});await page.evaluate(()=>{S.me.locked=false;document.getElementById('gate')?.remove();openSettings('behavior');});await page.locator('#promptPreferences summary').click({timeout:4500});};
  await page.setViewportSize({width:320,height:740});await settings();
  const total=await page.evaluate(()=>PROMPT_MODULES.length);
  assert.ok(total>14);
  const toggles=page.locator('#promptPreferences input:checked');
  const expression=page.locator('[data-prompt=homeExpression]');
  assert.equal(await expression.isChecked(),false,'默认使用共同生活详细说明');
  assert.equal(await toggles.count(),total-1);
  await expression.check({timeout:4000});
  assert.equal(await toggles.count(),total);
  await page.locator('[data-prompt=food]').uncheck({timeout:4000});
  assert.equal(await toggles.count(),total-1);
  await page.evaluate(()=>saveNowAsync());await page.reload();await page.waitForFunction(()=>window.__northBootReady);await settings();
  assert.equal(await expression.isChecked(),true);
  assert.equal(await toggles.count(),total-1);assert.equal(await page.locator('[data-prompt=food]').isChecked(),false);
  await expression.uncheck({timeout:4000});
  assert.equal(await toggles.count(),total-2);
  assert.equal(await page.evaluate(()=>promptCompact('homeExpression')),false);
  await page.locator('#promptPreferences button').first().click();assert.equal(await toggles.count(),0);
  await page.locator('#promptPreferences button').last().click();assert.equal(await toggles.count(),total);
  assert.deepEqual(errors,[]);
  await page.close();
 }}finally{await browser.close();}
});
