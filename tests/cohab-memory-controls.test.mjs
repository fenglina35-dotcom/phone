import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {read, fnSource, BUNDLES, ROOT, PRIV_DIR} from './_helpers.mjs';

for(const [label,file] of BUNDLES){
 test(label+': memory scroll follows the inner list and exact-star cleanup keeps every other star',()=>{
  const code=read(file),list={scrollTop:420,scrollHeight:1800,clientHeight:300,isConnected:true},outer={scrollTop:0,scrollHeight:700,clientHeight:650};
  const x=vm.createContext({$:sel=>sel==='[data-cohab-memory-list]'?list:outer,requestAnimationFrame:f=>f(),Math,Array});
  for(const name of ['cohabMemoryScrollTop','cohabMemoryRestoreScroll','memoryPruneLowStars'])vm.runInContext(fnSource(code,name),x);
  assert.equal(x.cohabMemoryScrollTop(),420,'must capture the list, not the outer sheet');
  list.scrollTop=0;x.cohabMemoryRestoreScroll(420);assert.equal(list.scrollTop,420);
  const rows=[1,2,3,4,5].map(imp=>({imp}));assert.equal(x.memoryPruneLowStars(rows,2,true),1);assert.deepEqual(rows.map(m=>m.imp),[1,3,4,5]);
 });
 test(label+': life search keeps the composing input and does not rebuild the page',()=>{
  const view={},el={selectionStart:1,focus(){},setSelectionRange(){}};let renders=0,results=0;
  const x=vm.createContext({spyLifeNoteView:()=>view,document:{getElementById:()=>el},render:()=>renders++,spyLifeNoteRenderResults:()=>results++,String});
  vm.runInContext(fnSource(read(file),'spyLifeNoteSearch'),x);
  x.spyLifeNoteSearch('role','家',{isComposing:true});assert.equal(renders,0);assert.equal(results,0);
  x.spyLifeNoteSearch('role','家庭');assert.equal(renders,0);assert.equal(results,1);assert.equal(view.query,'家庭');
 });
 test(label+': switching accounts while confirming exact-star cleanup cannot delete another account memory',async()=>{
  let account='main',removed=0;const original={memory:[{id:'original',imp:4}]},other={memory:[{id:'other',imp:4}]};
  const x=vm.createContext({S:{},Math,offData:()=>account==='main'?original:other,memoryScopeKey:()=>account,offMemoryScrollTop:()=>0,uiConfirm:async()=>{account='other';return true;},offMemoryRemoveAt:()=>removed++,save(){},offMemory(){},toast(){}});
  vm.runInContext(fnSource(read(file),'offMemoryPruneExactStar'),x);await x.offMemoryPruneExactStar('role',4);
  assert.equal(removed,0);assert.equal(original.memory.length,1);assert.equal(other.memory.length,1);
 });
}

const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const bundledApp = fs.readFileSync(new URL('../native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js', import.meta.url), 'utf8');

function functionSource(source, name) {
  const marker = `function ${name}(`;
  const found = source.indexOf(marker);
  assert.notEqual(found, -1, `missing ${name}`);
  const start = source.slice(Math.max(0, found - 6), found) === 'async ' ? found - 6 : found;
  const brace = source.indexOf('{', found);
  let depth = 0;
  let quote = '';
  let escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}

for (const source of [app, bundledApp]) {
  test('cohab memory controls use stable ids and HTML datasets', () => {
    const view = functionSource(source, 'cohabMemoryOpen');
    assert.match(source, /function cohabMemoryEnsureIds\(d\)/);
    assert.match(view, /data-cohab-memory-id=/);
    assert.match(view, /data-mid="\$\{esc\(key\)\}"/);
    assert.match(view, /cohabMemoryDelete\(this\.dataset\.cid,this\.dataset\.mid\)/);
    assert.doesNotMatch(view, /cohabMemoryDelete\('\$\{id\}','\$\{key\}'\)/);
  });

  test('cohab memory deletion and star changes preserve the modal reading position', () => {
    assert.match(functionSource(source, 'cohabMemoryDelete'), /const top=cohabMemoryScrollTop\(\)/);
    assert.match(functionSource(source, 'cohabMemoryDelete'), /cohabMemoryOpen\(id,\{scrollTop:top\}\)/);
    assert.match(functionSource(source, 'cohabMemorySetImp'), /cohabMemoryOpen\(id,\{scrollTop:top\}\)/);
    const restore = functionSource(source, 'cohabMemoryRestoreScroll');
    assert.match(restore, /requestAnimationFrame\(\(\)=>\{restore\(\);requestAnimationFrame\(restore\);\}\)/);
  });

  test('cohab memories expose direct 1-5 star controls and importance-aware recall', () => {
    const view = functionSource(source, 'cohabMemoryOpen');
    assert.match(view, /\[1,2,3,4,5\]\.map/);
    assert.match(view, /aria-label="设为\$\{v\}星"/);
    assert.match(view, /5 星不会被容量清理/);
    assert.match(functionSource(source, 'cohabMemoryPrompt'), /星级越高越重要/);
    assert.match(functionSource(source, 'cohabMemoryPrompt'), /\(\+b\.imp\|\|3\)-\(\+a\.imp\|\|3\)/);
  });
}

test('stable ids distinguish otherwise identical cohab memories', () => {
  const sandbox = {};
  vm.runInNewContext(
    `${functionSource(app, 'cohabMemoryKey')}\n${functionSource(app, 'cohabMemoryFindIndex')}\nthis.find=cohabMemoryFindIndex;`,
    sandbox
  );
  const d = {summaries: [
    {id: 'first', ts: 1, text: "we can't forget"},
    {id: 'second', ts: 1, text: "we can't forget"}
  ]};
  assert.equal(sandbox.find(d, 'second'), 1);
});

test('five-star cohab memories survive capacity pruning', () => {
  const sandbox = {};
  vm.runInNewContext(`${functionSource(app, 'cohabMemoryPrune')}\nthis.prune=cohabMemoryPrune;`, sandbox);
  const d = {summaries: [
    {id: 'treasured', imp: 5},
    {id: 'old-low', imp: 2},
    {id: 'new-low', imp: 4}
  ]};
  sandbox.prune(d, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(d.summaries)).map(x => x.id), ['treasured', 'new-low']);
});

test('web and private bundle share the same cohab memory control block', () => {
  const start = source => source.indexOf('function cohabMemoryKey(');
  const end = source => source.indexOf('function cohabPushMessage(', start(source));
  assert.equal(app.slice(start(app), end(app)).replace(/\r\n/g, '\n'), bundledApp.slice(start(bundledApp), end(bundledApp)).replace(/\r\n/g, '\n'));
});


for(const [label,file] of BUNDLES){
 test(label+': joint memory consent blocks immediate manual deletion while the role is deciding',async()=>{
  const c={id:'r',memory:['共同的约定']},d={summaries:[{id:'s',text:'一起看雪'}]};let requests=0;
  const x=vm.createContext({getC:()=>c,memoryList:()=>c.memory,memoryMetaStore:()=>({}),memoryNorm:String,save(){},editMemory(){},cohabData:()=>d,cohabMemoryFindIndex:()=>0,cohabMemoryScrollTop:()=>0,cohabMemoryOpen(){},uiConfirm:async()=>true,toast(){},jointMemoryGate:()=>{requests++;return true;}});
  for(const n of ['memoryDeleteAt','cohabMemoryDelete'])vm.runInContext(fnSource(read(file),n),x);
  await x.memoryDeleteAt('r',0);await x.cohabMemoryDelete('r','s');
  assert.equal(c.memory.length,1,'用户点击不能视为角色也同意');assert.equal(d.summaries.length,1);assert.equal(requests,2);
 });
}


// Joint memory is now an outgoing chat attachment. Spoken search, draft
// editing and secondary confirmation no longer exist.
for(const [label,file] of BUNDLES){
 test(label+': forwarding binds decisions to the source and restores changes on save failure',async()=>{
  const c={id:'c',memory:['tea','snow','tea'],summaries:[]},S={contacts:[c]},messages=[];
  const x=vm.createContext({S,memoryScopeKey:()=> 'main',getC:()=>c,actId:()=> 'main',
   msgs:()=>messages,jointMemoryRepaint(){},saveNowAsync:async()=>false,memoryNorm:String});
  const code=read(file);
  for(const name of ['jointMemoryState','jointMemoryCollect','jointMemoryText','jointMemoryHash','jointMemoryRowsList',
    'jointMemoryReadVotes','jointMemoryApplyCard','jointMemoryCardText','jointMemoryProcess'])vm.runInContext(fnSource(code,name),x);
  vm.runInContext('const _jointCardRuns=new Map()',x);
  for(const raw of ['["删除"]','["删除","全部删除"]','[]','{}'])assert.throws(()=>x.jointMemoryReadVotes(raw,2));
  const st=x.jointMemoryState(c),rows=x.jointMemoryCollect(c),request={epoch:0,rows};
  const m={role:'user',id:'card',memoryShare:{rows:rows.slice().map(r=>({...r}))}};
  st.enabled=true;st.pendingShares={card:request};messages.push(m);
  const votes=['保留','保留','删除'];
  await assert.rejects(x.jointMemoryApplyCard(c,m,votes,st,request,'main'));
  assert.deepEqual(c.memory,['tea','snow','tea']);assert.equal(st.pendingShares.card,request);
  x.saveNowAsync=async()=>true;
  x.jointMemoryVote=async()=>{st.epoch++;return votes};
  assert.equal(await x.jointMemoryProcess(c,m,()=>true),false);
  assert.deepEqual(c.memory,['tea','snow','tea']);
  request.epoch=st.epoch;x.jointMemoryVote=async()=>votes;
  assert.equal(await x.jointMemoryProcess(c,m,()=>true),true);
  assert.deepEqual(c.memory,['tea','snow']);assert.equal(st.pendingShares.card,undefined);
  const receipt=JSON.parse(x.jointMemoryCardText(m));
  assert.match(receipt.申请人,/用户/);assert.match(receipt.决定人,/当前角色/);
  assert.deepEqual(receipt.条目.map(r=>r.结果),['保留','保留','已删除']);
  await x.jointMemoryProcess(c,m,()=>true);assert.deepEqual(c.memory,['tea','snow']);
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': the multi-select list sorts newest first and opens full text without changing a checkbox',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const page=await browser.newPage(),errors=[],apiCalls=[];
  page.on('pageerror',e=>errors.push(e.message));
  const path=(await import('node:path')).default;
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),file=path.resolve(ROOT,'.'+decodeURIComponent(u.pathname));
   if(u.origin==='https://fixture.invalid'&&file.startsWith(path.resolve(ROOT)+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return route.fulfill({path:file});
   if(route.request().method()==='POST')apiCalls.push(u.pathname);
   return route.abort();
  });
  await page.goto('https://fixture.invalid/'+encodeURI(entry)+'?northPreview=joint-memory');
  await page.waitForSelector('#jmSelection',{timeout:6500});
  const full='最新一条摘要。'+'原文不能截掉。'.repeat(22)+'\n<全文最后一句>';
  await page.setViewportSize({width:320,height:780});
  await page.evaluate(text=>{
   const role=getC(cur().id);
   role.memory=[
    {id:'early',text:'最早的记忆',ts:Date.UTC(2024,0,1,12)},
    '没有时间的第一条',
    {id:'legacy',text:'日期有保存但没有时间戳',time:'2026/12/01 09:30:00'},
    ...Array.from({length:7},(_,i)=>({id:'mid-'+i,text:'旧记录 '+i,ts:Date.UTC(2025,0,i+1,12)})),
    '没有时间的第二条'
   ];
   role.summaries=[{id:'new',text,ts:Date.UTC(2026,11,2,12)}];
   cohabData(role.id).summaries=[];S.offline={};role.aiMemoryImports=[];role.grudges=[];
  },full);
  const before=await page.evaluate(()=>JSON.stringify(getC(cur().id).memory));
  await page.evaluate(()=>jointMemoryManage(cur().id));
  const rows=page.locator('#jmSelection .jm-select');
  assert.match(await rows.first().innerText(),/最新一条摘要/);
  assert.match(await rows.nth(1).innerText(),/日期有保存但没有时间戳/);
  const first=rows.first(),checkbox=first.getByRole('checkbox'),summary=first.locator('summary');
  assert(!(await first.innerText()).includes('全文最后一句'));
  await summary.click();
  const body=first.locator('.jm-original');
  assert(await body.isVisible());
  assert.equal(await body.textContent(),full);
  assert.equal(await checkbox.isChecked(),false);
  assert(await page.getByText('已选 0 条',{exact:true}).isVisible());
  await checkbox.check();
  assert(await body.isVisible());
  assert(await page.getByText('已选 1 条',{exact:true}).isVisible());
  await summary.click();
  assert(!(await body.isVisible()));
  assert(await checkbox.isChecked());
  await page.getByRole('button',{name:'下一页',exact:true}).click();
  assert.deepEqual((await rows.allInnerTexts()).map(text=>text.match(/没有时间的第[一二]条/)?.[0]),['没有时间的第一条','没有时间的第二条']);
  await page.getByRole('button',{name:'上一页',exact:true}).click();
  assert(await rows.first().getByRole('checkbox').isChecked());
  assert(await page.locator('#jmSelection').evaluate(list=>list.scrollWidth<=list.clientWidth+1));
  assert.equal(await page.evaluate(()=>JSON.stringify(getC(cur().id).memory)),before);
  assert.deepEqual(apiCalls,[]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

// Chat card integration with controlled model responses. No production account or provider.
for(const privateApp of [false,true])test((privateApp?'private':'web')+': forward, decide, resend, preserve changed records and retry invalid decisions',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 const path=(await import('node:path')).default,root=path.resolve(ROOT),origin='https://test.invalid';
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  if(privateApp)await page.addInitScript(()=>{window.__SMALL_PHONE_PRIVATE__=true;window.__SMALL_PHONE_DEVICE_SYNC_RETIRED__=true;window.SmallPhoneNative={request:async()=>({ok:false,error:'fixture-native-unavailable'})};});
  page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.join(root,decodeURIComponent(u.pathname));return u.origin===origin&&f.startsWith(root+'/')&&fs.existsSync(f)&&fs.statSync(f).isFile()?r.fulfill({path:f}):r.abort()});
  await page.goto(origin+(privateApp?'/native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html':'/小手机.html')+'?northPreview='+(process.env.NORTH_PAGE_ART==='1'?'page-art':'black-home'));
  await page.waitForFunction(()=>window.__northBootReady);if(privateApp)assert(await page.evaluate(()=>NorthPrivateDeviceSyncClient.status().retired===true),'private chat release gate must use the retired-sync runtime');
  await page.evaluate(()=>{
   S.me.locked=false;S.me.active='main';const role=S.contacts[0];window.testId=role.id;
   S.couple={cid:role.id};role.spy={granted:true,loc:false};role.proactive={enabled:false};S._spyCount={[role.id]:{date:new Date().toDateString(),n:2}}; // Opening an empty chat must not race this manual-reply test with an independent idle inspection; forced inspection is verified below.
   // This fixture isolates requested replies; the unrelated daily 23:00 step report is already delivered.
   S.me._stepRptDate=new Date().toDateString();
   S.settings.replyDelay=0;S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture',maxTokens:9000,temp:.7};
   aiCoreOn=()=>false; window.testCalls=[];role.name='林深';role.remark='先生^ ^';role.persona='你喜欢冬天。';
   S.settings.manualReply=true;role._jointMemory={};jointMemoryState(role).enabled=true;
   role.memory=['周五下班顺路去取洗好的大衣。','我们说好，每年下第一场雪的时候，都要一起出门走走。','上次订的餐厅换到了七点半。'].map((text,i)=>({text,id:'record'+i,ts:new Date(2026,11,15-i,18,32).getTime()}));
   role.summaries=[];S.messages[accountMessageKey(role.id,actId())]=[];
   window.choices=['删除','保留','删除'];window.hold=true;
   fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return{ok:true,json:async()=>false,text:async()=>'false'};
    const b=JSON.parse(opt.body);testCalls.push(b);const vote=JSON.stringify(b.messages[0]).includes('逐条独立决定');
    if(vote&&hold)await new Promise(r=>{window.releaseVote=r;});
    const content=vote?JSON.stringify(choices):choices.length>1?'[内心|还记得那天的雪]\n大衣和订位那两条我删啦。初雪那条我想留着，今年还得牵你出去走走。':'这条你又发来啦，我还是想留着。';
    return{ok:true,json:async()=>({choices:[{message:{content},finish_reason:'stop'}]})}};
   openChat(role.id);jointMemoryManage(role.id,'onlineMemory');
  });
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>console.log(e.stack.slice(0,420)));
  const go=async()=>{await page.locator('.jm-actions button').first().click();await page.locator('.jm-primary').click()};
  const wait=async n=>page.waitForFunction(n=>msgs(testId).filter(x=>x.role==='assistant').length>=n&&!replyGenerationBusy(testId,actId()),n,{timeout:7200});
  await page.locator('.jm-selection-detail summary').first().click();
  assert.equal(await page.locator('.jm-select input:checked').count(),0);
  await go();await page.waitForFunction(()=>window.releaseVote!=null);
  const pending=await page.locator('.jm-card-face').last().innerText();
  assert(pending.includes('待处理')&&pending.includes('共 3 条')&&!pending.includes('第一场雪'));
  await page.evaluate(()=>{hold=false;releaseVote()});await wait(1);
  const face=await page.locator('.jm-card-face').last().innerText();
  assert(face.includes('已删除 2 条 · 保留 1 条'));
  assert(face.includes('我们的记忆')&&!face.includes('第一场雪')&&!face.includes('大衣'));
  await page.locator('.jm-card-face').last().click();
  assert((await page.locator('[data-memory-detail]').innerText()).includes('第一场雪'));
  const results=await page.evaluate(()=>[getC(testId).memory.length,...msgs(testId).find(x=>x.memoryShare).memoryShare.rows.map(r=>r.result)]);
  assert.deepEqual(results,[1,'已删除','保留','已删除']);
  await page.locator('.jm-close').click();
  await page.evaluate(()=>{choices=['保留'];jointMemoryManage(testId,'onlineMemory')});await go();await wait(2);
  assert((await page.locator('.jm-card-face').last().innerText()).includes('已删除 0 条 · 保留 1 条'));
  const data=await page.evaluate(()=>testCalls.map(x=>JSON.stringify(x.messages)));
  assert(data[1].includes('大衣')&&data[1].includes('已删除'));assert(data[2].includes('"转发次数\\":2')&&data[2].includes('上次结果'));
  await page.setViewportSize({width:320,height:700});
  await page.evaluate(()=>{const d=cohabData(testId);d.summaries=[{text:'一起去买花',id:'home1',ts:1800000000000},{text:'夜宵',id:'home2',ts:1700000000000}];choices=['保留','删除'];cohabMemoryOpen(testId)});
  await page.locator('.jm-toolbar button').click();await go();await wait(3);
  assert.deepEqual(await page.evaluate(()=>cohabData(testId).summaries.map(x=>x.text)),['一起去买花']);
  await page.locator('.jm-card-face').last().click();assert(await page.evaluate(()=>document.querySelector('.jm-modal').getBoundingClientRect().right<=320));
  await page.locator('.jm-close').click();
  await page.evaluate(()=>{hold=true;releaseVote=null;choices=['删除'];jointMemoryManage(testId,'cohab')});await go();await page.waitForFunction(()=>!!window.releaseVote);
  await page.evaluate(()=>{cohabData(testId).summaries[0].text='已修改';hold=false;releaseVote()});await wait(4);
  assert.equal(await page.evaluate(()=>cohabData(testId).summaries[0].text),'已修改');
  await page.evaluate(()=>{choices=['无效'];jointMemoryManage(testId,'cohab')});await go();
  await page.waitForFunction(()=>msgs(testId).filter(x=>x.memoryShare).at(-1).memoryShare.failed);
  await page.locator('.jm-card-face').last().click();await page.evaluate(()=>{choices=['删除']});await page.locator('[data-memory-detail] .minibtn').click();await wait(5);
  assert.equal(await page.evaluate(()=>cohabData(testId).summaries.length),0);
  await page.evaluate(()=>closeModal());
  await page.setViewportSize({width:390,height:844});
  const download=async kind=>{
   const button=page.locator('[data-memory-export="'+kind+'"]');
   await button.scrollIntoViewIfNeeded();
   assert(await button.evaluate(el=>getComputedStyle(el).borderTopColor==='rgb(7, 193, 96)'&&el.getBoundingClientRect().right<=innerWidth));
   const [file]=await Promise.all([page.waitForEvent('download'),button.click()]);
   const data=fs.readFileSync(await file.path(),'utf8');
   assert(!data.includes('隐私资料')&&!data.includes('订位')&&!data.includes('上次订的餐厅'));
   assert(file.suggestedFilename().endsWith('.txt'));
   return data;
  };
  await page.evaluate(()=>{
   const c=getC(testId);c.summaries=[{text:'上周我们一起看了雪。',time:'2026/12/08',imp:5}];c._accountMemory={alt:['隐私资料']};
   cohabData(testId).summaries=[{id:'xyz',ts:1797000000000,text:'一起种下的薄荷发芽了。',imp:4}];
   go('roleFeatures',{id:testId,group:'profile'});
  });
  const wechat=await download('wechat');
  assert(wechat.includes('第一场雪')&&wechat.includes('上周我们一起看了雪。')&&!wechat.includes('薄荷'));
  await page.evaluate(()=>cohabMemoryOpen(testId));
  const home=await download('cohab');
  assert(home.includes('薄荷')&&!home.includes('第一场雪')&&!home.includes('上周'));
  await page.setViewportSize({width:320,height:700});
  for(const kind of ['cohab','wechat']){
   if(kind==='wechat')await page.evaluate(()=>closeModal());
   assert(await page.locator('[data-memory-export="'+kind+'"]').evaluate(el=>el.getBoundingClientRect().right<=320));
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
});
