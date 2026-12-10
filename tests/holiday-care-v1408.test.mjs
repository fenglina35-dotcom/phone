import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {read as christmasRead,fnSource,BUNDLES} from './_helpers.mjs';

const P='native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
function fn(s,name){const start=s.indexOf(`function ${name}(`);assert.ok(start>=0,`missing ${name}`);const brace=s.indexOf('{',start);let d=0,q='',e=false;
  for(let i=brace;i<s.length;i++){const ch=s[i];if(q){if(e)e=false;else if(ch==='\\')e=true;else if(ch===q)q='';continue;}if(ch==='"'||ch==="'"||ch==='`'){q=ch;continue;}if(ch==='{')d++;else if(ch==='}'&&--d===0)return s.slice(start,i+1);}throw new Error('unterminated '+name);}

for(const [label,p] of [['web','app.js'],['private',P+'app.js']]){
  const s=read(p);
  test(`${label}: lunar festivals are known and only the couple role is sent a holiday task`,()=>{
    for(const k of ["'2026-02-17':'春节'","'2026-08-19':'七夕'","'2026-09-25':'中秋节'","'2026-06-19':'端午节'","'2027-02-05':'除夕'"])assert.ok(s.includes(k),k);
    const cal=fn(s,'checkCalendar');
    assert.doesNotMatch(cal,/holidayGreet\(/,'其他角色过节不再主动发祝福');
    assert.match(cal,/calendarDeliver\('gift_hol_'\+coupleCid,today,\(\)=>holidayCare\(coupleCid,hol,today\)\)/);
    assert.match(cal,/holidayCareWindow\(hol,now\)/);
    assert.match(cal,/\/生日\/\.test\(a\.title\)\?holidayCare\(coupleCid,a\.title,today,\{birthday:true\}\)/);
  });
  test(`${label}: important days require a gift, red packet or transfer; others only a greeting`,()=>{
    const care=fn(s,'holidayCare');
    assert.match(care,/一定要准备一份心意/);assert.match(care,/\[送礼\|礼物名\|价格\|附言\]/);assert.match(care,/\[红包\|金额\|祝福语\]/);assert.match(care,/\[转账\|金额\|说明\]/);
    assert.match(care,/不送也可以，但祝福一定要有/);assert.match(care,/不要输出 \[保持安静\]/);
    const imp=new Function(fn(s,'holidayCareImportant')+';return holidayCareImportant;')();
    for(const n of ['情人节','520','七夕','春节','除夕','中秋节','圣诞节','生日'])assert.ok(imp(n),n);
    for(const n of ['元旦','劳动节','国庆节','端午节'])assert.ok(!imp(n),n);
  });
  test(`${label}: background only changes when she explicitly asks in words`,()=>{
    const req=new Function(fn(s,'wechatBgRequest')+';return wechatBgRequest;')();
    for(const t of ['把这张换成背景','拿这张当背景','帮我换个背景','背景换成这张吧','设成我们的聊天背景'])assert.ok(req(t),t);
    for(const t of ['你看这张照片','这张照片背景好看吗','我今天拍的，背景是海','背景音乐好吵','这是我的手机背景','别换背景'])assert.ok(!req(t),t);
    assert.match(s,/if\(!_wantBg\)continue;\n\s*if\(wechatApplyBgRequest\(c,id\)\)_bgApplied=true;/);
    assert.match(s,/ta只是发了照片、没用文字明确说「换背景」，那就只是给你看照片，绝对不是让你换背景/);
  });
}
test('desk pet settings page no longer shows the explanatory line under the name',()=>{
  assert.doesNotMatch(read('desk-pet.js'),/屏幕里的虚拟小机器人，和实体的小 K 是分开的<\/small>/);
});


// CHRISTMAS_COUPLE_TREE_V1：真实模型先生成祝福，同一保存里附上互动HTML卡片。
function christmasFixture(source){
 let now=+new Date('2026-12-25T00:00:00'),account='main',counter=0;
 class Clock extends Date{constructor(...args){super(...(args.length?args:[now]));}static now(){return now;}}
 const contact={id:'partner',name:'Claude',model:'aux'},other={id:'friend',name:'朋友'};
 const owner={me:{name:'North'},couple:{cid:'partner'},contacts:[contact,other],messages:{},_calFired:{},settings:{}};
 const list=[],calls=[],notices=[];let persist=true;
 const ctx=vm.createContext({S:owner,Date:Clock,Map,Set,Promise,TextEncoder,document:{hidden:false},actId:()=>account,isMain:()=>account==='main',gateOK:()=>true,getC:id=>owner.contacts.find(c=>c.id===id),msgs:()=>list,uid:()=> 'christmas-'+(++counter),roleChatRouteIndex:()=>2,buildSystem:c=>'真实角色系统：'+c.name,splitBubbles:s=>s.split('\n'),chatAPI:async(messages,opt)=>{calls.push({messages,opt});return '愿这一年的冬夜，都有我陪你。\n来，把星星点亮。';},persistWechatMessagesNow:async()=>persist,save(){},notifyIncoming:(c,m)=>notices.push(m),cur:()=>({p:'home'}),refreshChatMessages(){},render(){},replyGenerationBusy:()=>false});
 vm.runInContext('const _christmasFlights=new Map(),_christmasRetryAt=new Map();',ctx);
 for(const n of ['christmasDay','christmasContext','christmasContextValid','christmasGreetingLines','christmasGreetingRequest','christmasDeliver','christmasGenerationBusy','christmasTyping','christmasTick','christmasReplayRequest','christmasReplayRun'])vm.runInContext(fnSource(source,n),ctx);
 return{ctx,list,calls,notices,owner,contact,setNow:n=>now=+new Date(n),setAccount:a=>account=a,setPersist:b=>persist=b};
}
for(const [label,file]of BUNDLES){
 test(label+': Christmas starts at local midnight and stops exactly at December 26',async()=>{
  const f=christmasFixture(christmasRead(file));
  for(const date of ['2026-12-24T23:59:59.999','2026-12-26T00:00:00']){f.setNow(date);assert.equal(await f.ctx.christmasTick(),false);}
  assert.equal(f.calls.length,0);
  f.setNow('2026-12-25T00:00:00');assert.equal(await f.ctx.christmasTick(),true);
  assert.equal(f.calls.length,1);assert.equal(f.list.at(-1).type,'file');assert.equal(f.list.at(-1).christmasTree.year,2026);
  assert.equal(f.list[0].content,'愿这一年的冬夜，都有我陪你。');assert.equal(f.list[1].content,'来，把星星点亮。');
  assert.equal(f.calls[0].opt.aux,true);assert.equal(f.calls[0].opt.routeIndex,2);assert.equal(f.calls[0].opt.diagnosticFeatureKey,'christmas_tree');
  assert.equal(f.calls[0].messages[0].content,'真实角色系统：Claude');assert.match(f.calls[0].messages.at(-1).content,/自己|人设/);
  assert.equal(await f.ctx.christmasTick(),false);assert.equal(f.calls.length,1,'reopening cannot call the model twice');
  f.setNow('2027-12-25T23:59:59');assert.equal(await f.ctx.christmasTick(),true);assert.equal(f.calls.length,2);
 });
 test(label+': only the bound couple can receive the egg, and concurrent opens send it once',async()=>{
  const f=christmasFixture(christmasRead(file));f.owner.couple=null;assert.equal(await f.ctx.christmasTick(),false);assert.equal(f.calls.length,0);
  f.owner.couple={cid:'partner'};f.contact.deleted=true;assert.equal(await f.ctx.christmasTick(),false);f.contact.deleted=false;f.contact.blocked=true;assert.equal(await f.ctx.christmasTick(),false);f.contact.blocked=false;
  await Promise.all([f.ctx.christmasTick(),f.ctx.christmasTick(),f.ctx.christmasTick()]);assert.equal(f.calls.length,1);assert.equal(f.list.filter(m=>m.type==='file').length,1);assert.equal(f.list.at(-1).christmasTree.roleId,'partner');
 });
 for(const change of ['account','couple','midnight'])test(label+': late Christmas model output cannot cross '+change,async()=>{
  const f=christmasFixture(christmasRead(file));let resolve;
  f.ctx.chatAPI=()=>new Promise(r=>resolve=r);const job=f.ctx.christmasTick();await new Promise(r=>setImmediate(r));
  if(change==='account')f.setAccount('other');if(change==='couple')f.owner.couple={cid:'friend'};if(change==='midnight')f.setNow('2026-12-26T00:00:00');
  resolve('这段迟到祝福不能发出。');assert.equal(await job,false);assert.equal(f.list.length,0);assert.equal(f.notices.length,0);assert.deepEqual(f.owner._calFired,{});
 });
 test(label+': empty/error model and failed storage never fabricate blessings or mark the egg delivered',async()=>{
  for(const failure of ['empty','error','persist']){const f=christmasFixture(christmasRead(file));
   if(failure==='empty')f.ctx.chatAPI=async()=>'';if(failure==='error')f.ctx.chatAPI=async()=>{throw Error('test-network');};if(failure==='persist')f.setPersist(false);
   assert.equal(await f.ctx.christmasTick(),false);assert.equal(f.list.length,0);assert.equal(f.notices.length,0);assert.deepEqual(f.owner._calFired,{});
  }
 });
}

for(const [label,file] of BUNDLES){
 test(label+': exact Christmas keyword can occur anywhere and replay outside the holiday',async()=>{
  const f=christmasFixture(christmasRead(file));f.setNow('2026-12-08T12:00:00');
  for(const text of ['圣诞快乐','圣诞节快 乐','普通聊天']){
   f.list.push({id:'no-'+text,role:'user',type:'text',content:text});assert.equal(f.ctx.christmasReplayRequest('partner','main'),null,text);
  }
  for(const [i,text]of ['圣诞节快乐','宝贝，圣诞节快乐呀','我们重温圣诞节快乐的那一晚吧'].entries()){
   f.list.push({id:'source-'+i,role:'user',type:'text',content:text});
   const ctx=f.ctx.christmasReplayRequest('partner','main');assert(ctx,text);assert.equal(await f.ctx.christmasReplayRun(ctx),true);
   assert.equal(f.list.at(-1).type,'file');assert.match(f.calls.at(-1).messages.at(-1).content,/不表示今天就是12月25日/);
   assert.equal(f.ctx.christmasReplayRequest('partner','main'),null,'assistant output cannot re-trigger replay');
  }
  assert.equal(f.calls.length,3);
  f.list.push({id:'not-couple',role:'user',type:'text',content:'圣诞节快乐'});assert.equal(f.ctx.christmasReplayRequest('friend','main'),null);
 });
}

for(const [label,file] of BUNDLES){
 test(label+': Christmas thinking replies inherit the configured output budget',async()=>{
  const source=christmasRead(file);
  for(const aux of [false,true]){
   const f=christmasFixture(source),configured=aux?8192:16384;
   f.contact.model=aux?'aux':'main';
   vm.runInContext(fnSource(source,'chatCompletionBody'),f.ctx);
   const bodies=[];
   f.ctx.chatAPI=async(messages,opt)=>{
    const body=f.ctx.chatCompletionBody(messages,opt,{model:'gemini-thinking-fixture',temp:.7,maxTokens:configured,base:'https://fixture.invalid/v1'},false);
    bodies.push(body);
    if(body.max_tokens<4096)throw Object.assign(new Error('thinking used the output budget before visible text'),{code:'reasoning-budget'});
    return '今晚的星光，想和你一起看。';
   };
   assert.equal(await f.ctx.christmasTick(),true,'a configured thinking model can deliver its own blessing');
   assert.equal(bodies.length,1);assert.equal(bodies[0].max_tokens,configured);
   assert.equal(f.list.at(-1).type,'file');assert.equal(f.list[0].content,'今晚的星光，想和你一起看。');
  }
 });
}

test('mobile Christmas gift opens under a legacy shell route, keeps the full portrait and returns with the arrow',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true});
 try{
  for(const [width,height] of [[320,568],[390,844],[430,932]]){
   const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1}),errors=[],requests=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const request=route.request(),url=new URL(request.url());requests.push({path:url.pathname,nav:request.isNavigationRequest()});
    if(url.origin!=='http://mobile-tree.test')return route.abort();
    // 复现已观察到的旧缓存：普通HTML导航回到小手机；index.html直接访问独立页面。
    if(request.isNavigationRequest()&&url.pathname==='/christmas-tree.html')return route.fulfill({body:'<!doctype html><title>cached phone</title><main id="cached-phone">小手机首页</main>',contentType:'text/html'});
    const file=url.pathname==='/christmas-mobile/index.html'?'christmas-mobile/index.html':url.pathname==='/christmas-tree.html'?'christmas-tree.html':'';
    return file?route.fulfill({body:read(file),contentType:'text/html'}):route.abort();
   });
   const entry=process.env.FIX_TEST_OLD?'/christmas-tree.html':'/christmas-mobile/index.html';
   await page.goto('http://mobile-tree.test'+entry);
   await page.getByLabel('第一个名字',{exact:true}).waitFor({timeout:2500});
   assert.equal(await page.locator('#cached-phone').count(),0);
   const box=await page.locator('#christmas-tree-preview').boundingBox();
   assert(box.height>box.width&&Math.abs(box.height-height)<2&&box.width<=width+1,JSON.stringify(box));
   assert.equal(await page.locator('body').evaluate(el=>el.scrollHeight<=innerHeight+1),true);
   await page.getByRole('button',{name:'点亮我们的圣诞树',exact:true}).click();
   assert.equal(await page.locator('#christmas-tree-preview').getAttribute('data-phase'),'intro','empty names must not start');
   await page.getByLabel('第一个名字',{exact:true}).fill('送给');
   await page.getByLabel('第二个名字',{exact:true}).fill('朋友');
   for(const color of ['粉色','蓝色','绿色','白色']){
    const button=page.getByRole('button',{name:color,exact:true});await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');
   }
   await page.getByRole('button',{name:'点亮我们的圣诞树',exact:true}).click();
   await page.waitForFunction(()=>document.querySelector('#christmas-tree-preview').dataset.phase==='playing');
   const arrow=page.getByRole('button',{name:'返回名字卡片',exact:true});assert(await arrow.isVisible());
   const arrowBox=await arrow.boundingBox();assert(arrowBox.x>=0&&arrowBox.y>=0&&arrowBox.x+arrowBox.width<=width);
   await arrow.click();await page.waitForFunction(()=>document.querySelector('#christmas-tree-preview').dataset.phase==='intro');
   assert.equal(await page.getByLabel('第二个名字',{exact:true}).inputValue(),'朋友');
   assert.equal(requests.filter(r=>r.path==='/christmas-tree.html'&&!r.nav).length,1,'one asset fetch must load the existing template');
   assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();}
});

test('mobile Christmas gift shows a retry instead of opening the phone when its template is unavailable',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route('**/*',route=>new URL(route.request().url()).pathname==='/christmas-mobile/index.html'?route.fulfill({body:read('christmas-mobile/index.html'),contentType:'text/html'}):route.fulfill({status:503,body:'unavailable'}));
  await page.goto('http://mobile-tree.test/christmas-mobile/index.html');
  await page.getByRole('button',{name:'重新打开',exact:true}).waitFor();
  assert.equal(await page.locator('#christmas-experience').count(),0);
  assert.match(await page.locator('body').innerText(),/星光暂时没有打开/);
 }finally{await browser.close();}
});
