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


function jointFixture(code){
 const c={id:'r',name:'林深',persona:'我珍惜生日和约定，琐事可以商量删除',memory:['重要约定：每年一起看雪','琐事：午饭吃过面'],summaries:[]},state={me:{name:'测试者'},settings:{onlineMemoryRecall:1},contacts:[c],offline:{r:{memory:[],history:[]}},cohabitation:{homes:{r:{summaries:[]}}}},messages=[],calls=[];let account='main',seq=0;
 const x=vm.createContext({S:state,getC:id=>state.contacts.find(c=>c.id===id),memoryScopeKey:aid=>aid||account,uid:()=>`j${++seq}`,toast(){},save(){},saveNowAsync:async()=>true,cur:()=>({p:'home'}),render(){},pushMsg:(id,m)=>messages.push(m),msgs:()=>messages,openModal(){},uiConfirm:async()=>true,esc:s=>String(s==null?'':s).replace(/[&<>"']/g,'_'),northLocaleDate:ts=>new Date(ts).toISOString().slice(0,10),roleChatRouteIndex:()=>0,chatAPI:async ms=>{calls.push(ms);if(ms[0].content.includes('本次先决定是否查看'))return JSON.stringify({inspect:true,reply:'我想先看看这几条，再决定哪些要保留。'});const batch=JSON.parse(ms[1].content);return JSON.stringify({items:batch.map(r=>({id:r.id,matched:true,decision:r.text.includes('重要约定')?'keep':'delete',reason:r.text.includes('重要约定')?'这个约定我想留下':'这件琐事我同意放下'}))});}});
 vm.runInContext('const _jointMemoryRuns=new Map(),_jointMemoryContexts=new Map(),_jointMemorySelections=new Map();\n'+[...code.matchAll(/^(?:async )?function (jointMemory\w+)\(/gm)].map(m=>fnSource(code,m[1])).join('\n'),x);
 x.jointMemoryState(c).enabled=true;
 return{x,c,state,messages,calls,setAccount:a=>{account=a;}};
}
function jointMemoryDecided(f,text,action){return f.x.jointMemoryHandle(f.c,text,{role:f.c,state:f.state,aid:'main',epoch:f.x.jointMemoryState(f.c).epoch,action,query:text});}
for(const [label,file] of BUNDLES){
 test(label+': joint memory role veto survives approval to delete every candidate',async()=>{
  const {x,c,calls,state}=jointFixture(read(file));const job=await x.jointMemoryStart('r','把选中的记忆都删了，你也有权决定保留',{action:'review'});
  assert.equal(c.memory.length,2,'未得到双方确认前一条也不删');assert.equal(job.read,2);assert.equal(job.total,2);assert.equal(job.found,2);
  assert.equal(job.rows[0].date,'','旧记录没有日期时不编造');assert.match(calls[0][0].content,/不能因为对方要求删除就被迫同意/);
  assert.equal(await x.jointMemoryApply('r',job.id,true),true);assert.deepEqual(c.memory,['重要约定：每年一起看雪']);assert.equal(job.deleted,1);assert.equal(job.kept,1);assert.equal(state.settings.onlineMemoryRecall,1,'日常读取上限不变');
 });
 test(label+': joint memory can review remaining items after a completed cleanup without replaying its deletion',async()=>{
  const f=jointFixture(read(file));const first=await f.x.jointMemoryStart('r','你自己清理琐事记忆',{action:'review',userApproved:true});
  assert.equal(first.status,'done');assert.equal(f.c.memory.length,1);const before=f.calls.length;
  assert.equal(jointMemoryDecided(f,'这些都删掉','confirm'),true);await new Promise(setImmediate);assert.equal(f.calls.length,before,'重复确认不重新执行已完成的卡片');
  assert.equal(jointMemoryDecided(f,'这些剩下的记忆我都同意删除，你也看看；你珍惜的可以决定留下。','confirm'),true);await new Promise(setImmediate);
  const jobs=f.x.jointMemoryState(f.c).jobs;assert.equal(jobs.length,2,'已完成后明确查看剩下的记忆应新建审核');assert.equal(jobs[1].status,'kept');assert.equal(jobs[1].total,1);assert.equal(f.c.memory[0],'重要约定：每年一起看雪');assert.equal(first.deleted,1);
 });
 test(label+': joint memory reads all pages and full long records, without deleting on view requests',async()=>{
  const {x,c,calls}=jointFixture(read(file));c.memory=Array.from({length:19},(_,i)=>i===0?'重要约定'+('原文'.repeat(4200)):('琐事'+i));
  const job=await x.jointMemoryStart('r','把我们所有记忆都看一遍，只看看，不删除',{action:'read',userApproved:true});
  assert.equal(job.status,'viewed');assert.equal(job.read,19);assert.equal(job.rows.length,19);assert.equal(c.memory.length,19);assert.ok(calls.length>2);
  const parts=calls.flatMap(ms=>JSON.parse(ms[1].content)).filter(p=>p.id.split('@')[0]===job.rows[0].id);assert.equal(parts.map(p=>p.text).join(''),c.memory[0],'不截断长记忆');assert.ok(job.rows.every(r=>r.decision==='keep'));
 });
 test(label+': incomplete role response and switching account retain every memory',async()=>{
  const f=jointFixture(read(file));f.x.chatAPI=async()=>'{"items":[]}';let job=await f.x.jointMemoryStart('r','清理记忆',{action:'review',userApproved:true});assert.equal(job.status,'failed');assert.equal(f.c.memory.length,2);
  let release;f.x.chatAPI=()=>new Promise(r=>{release=r;});const pending=f.x.jointMemoryStart('r','清理记忆',{action:'review',userApproved:true});f.setAccount('other');release('{"items":[]}');job=await pending;assert.equal(job.status,'failed');assert.equal(f.c.memory.length,2);
 });
 test(label+': joint memory refuses stale candidates and restores originals without losing concurrent additions',async()=>{
  const f=jointFixture(read(file));let job=await f.x.jointMemoryStart('r','删除琐事记忆',{action:'review'});f.c.memory[1]='已经补充的新记忆';await f.x.jointMemoryApply('r',job.id,true);assert.equal(f.c.memory[1],'已经补充的新记忆');assert.equal(job.deleted,0);
  f.c.memory=['琐事一','琐事二'];job=await f.x.jointMemoryStart('r','删除这两条记忆',{action:'review'});f.x.saveNowAsync=async()=>{f.c.memory.push('刚刚新记下的内容');return false;};await f.x.jointMemoryApply('r',job.id,true);assert.equal(job.status,'failed');assert.ok(f.c.memory.includes('琐事一'));assert.ok(f.c.memory.includes('琐事二'));assert.ok(f.c.memory.includes('刚刚新记下的内容'));
 });
 test(label+': joint memory deduplicates linked date copies, preserves raw chat and audits exact decisions',async()=>{
  const f=jointFixture(read(file)),raw=[{who:'me',text:'原始约会聊天'}];f.c.memory=[];f.state.offline.r={memory:[{id:'d1',text:'琐事：散步时买水',ts:123}],history:[{id:'h',memoryIds:['d1'],memory:'原重点',msgs:raw}]};f.c.summaries=[{text:'琐事：散步时买水',offlineId:'d1'}];
  const job=await f.x.jointMemoryStart('r','你自己清理一下无关紧要的记忆',{action:'review',userApproved:true});assert.equal(job.total,1);assert.equal(job.deleted,1);assert.equal(f.c.summaries.length,0);assert.equal(f.state.offline.r.memory.length,0);assert.equal(f.state.offline.r.history[0].msgs,raw);assert.equal(job.rows[0].text,'琐事：散步时买水');assert.equal(job.rows[0].result,'已删除');
 });
}

for(const [label,file] of BUNDLES){
 test(label+': joint memory natural negatives remain read-only and HTML action args cannot break quoted attributes',()=>{
  const {x}=jointFixture(read(file));
  for(const t of ['找找我们去年冬天看雪的记忆，只查找，不删除','看看所有回忆，别清理任何记忆','查看一下记忆，不要删除'])assert.equal(x.jointMemoryIntent(t).action,'read',t);
  assert.equal(x.jointMemoryIntent('别删我们的生日约定，其他不重要的记忆清理一下').action,'review');
  assert.equal(x.jointMemoryIntent('你自己看看我们的全部记忆，把已经过时的琐事清理一下，你觉得珍贵的都保留。').auto,true);
  assert.equal(x.jointMemoryIntent('你自己看看全部记忆哪些可以删，先发卡片等我确认').auto,false);
  assert.equal(x.jointMemoryIntent('帮我把2025年12月24日的记忆删除').auto,false);
  assert.equal(x.jointMemoryIntent('帮我把那天的记忆删了').action,'review');
  const y=vm.createContext({esc:v=>String(v)});vm.runInContext(fnSource(read(file),'jointMemoryArgs'),y);const args=y.jointMemoryArgs('a"b','c');assert.ok(!args.includes('"'));assert.ok(args.includes('&quot;'));
 });
}


async function jointMemoryBrowserFixture(browser,entry,opt={}){const path=(await import('node:path')).default;
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[],apiCalls=[];let memoryCalls=0;page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{const u=new URL(route.request().url());if(opt.archiveOrigin&&u.origin===opt.archiveOrigin&&u.pathname.endsWith('/chat/completions')){const body=JSON.parse(route.request().postData()||'{}');if(!(body.messages||[]).some(m=>String(m.content).includes('这是你们共同拥有的记忆')))return route.abort();let response;try{response=await route.fetch({timeout:190000});}catch(error){const code=(String(error&&error.message||'').match(/ENOTFOUND|ECONNRESET|ETIMEDOUT|ECONNREFUSED/)||['NETWORK_FAILURE'])[0];page.archiveNetworkErrors=page.archiveNetworkErrors||[];page.archiveNetworkErrors.push(code);try{await page.evaluate(code=>{window.__jointArchiveNetworkFailure=code;},code);await route.abort('failed');}catch(_){}return;}try{const j=await response.json();page.archiveResponses=page.archiveResponses||[];page.archiveResponses.push(j.choices?.[0]?.message?.content||'');}catch(_){}return route.fulfill({response});}if(opt.realKey&&u.origin==='https://api.groq.com')return route.continue();if(u.hostname==='api.jm.test'){const body=JSON.parse(route.request().postData()),parts=(body.messages||[]).map(m=>{try{const v=JSON.parse(m.content);return Array.isArray(v)&&v.every(p=>p&&p.id&&typeof p.text==='string')?v:null;}catch(_){return null;}}).find(Boolean),read=(body.messages||[]).some(m=>String(m.content).includes('本次只查看')),rewrite=(body.messages||[]).some(m=>String(m.content).includes('本次整理重写')),verify=(body.messages||[]).some(m=>String(m.content).includes('覆盖前事实核对')),targets=(body.messages||[]).some(m=>String(m.content).includes('这是在找对方想整理重写的对象'));apiCalls.push({memory:!!parts,ids:parts?parts.map(p=>p.id):[]});if(!parts){if(body.messages.some(m=>String(m.content).includes('本次先决定是否查看')))return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:JSON.stringify({inspect:!opt.declineManual,reply:opt.declineManual?'这会儿我想先陪你，暂时不翻旧事。':'我想先看看这几条，再决定哪些要保留。'})}}]})});const user=String((body.messages||[]).filter(m=>m.role==='user').at(-1)?.content||'');let content='好，我在。';if(opt.receiptTurn){const message=body.messages.find(m=>String(m.content).includes('【你刚调用的共同记忆工具的真实回执】'));if(message){const receipt=JSON.parse(message.content.split('\n')[1]);apiCalls.at(-1).receipt=receipt;content=receipt.needsSelection?'我找到了几条可能的记忆，你指的是哪一条？':receipt.deleted?'那条已经删掉了。':receipt.rows?.some(r=>r.decision==='想保留')?'看雪的那条，我想留下。':'我找到了这条记忆。';}else if(user.includes('我在听'))content='[查看记忆卡片|上一张]';else if(user.includes('刚才那条删'))content='[商量删除记忆|上一张]';else content='[查阅共同记忆|雪]';}else if(user.includes('做了一个记忆按钮'))content='嗯，这是我们两个人的回忆，我也会认真决定哪些想留下。';else if(opt.declineMemory)content='这会儿我不想翻旧事，先陪你说说话。';else if(/^(?:对[，, ]|就是|确认(?:这|覆盖|整理)|我确认|同意覆盖|可以覆盖|就这)/.test(user))content='好，这些我也同意。\n[确认记忆处理|上一张]';else if(/重写|精简|简洁/.test(user))content='我想先看看你指的是哪几条，再一起确认。\n[整理共同记忆|'+user+']';else if(/清理|删除/.test(user)&&!/只查找|不删除|只查看/.test(user))content='我想先看看，珍惜的回忆我会决定留下。\n[商量删除记忆|'+user+']';else if(/记忆|回忆/.test(user)&&/找|查|看/.test(user))content='我想翻翻那段回忆，先认真看一遍。\n[查阅共同记忆|'+user+']';return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content}}]})});}memoryCalls++;if(opt.holdAtBatch===memoryCalls)await new Promise(resolve=>{page.jointMemoryRelease=resolve;});if(opt.failFromBatch&&memoryCalls>=opt.failFromBatch&&!page.jointMemoryRetryAllowed)return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:'{"items":[]}'}}]})});const instructions=body.messages[0]?.content||'',specific=read&&(/南山书店蓝色雨伞/.test(instructions)?'南山书店':/北山银色围巾/.test(instructions)?'北山银色围巾':'');const items=parts.map(p=>({id:p.id,matched:specific?p.text.includes(specific):!read||targets||p.text.includes('雪'),decision:verify?'rewrite':rewrite?(p.text.startsWith('保留原文')?'keep':'rewrite'):/雪|约定|生日|香菜/.test(p.text)?'keep':'delete',replacement:verify?p.candidate:p.text.split('；')[0],unsafe:false,missing:[],reason:verify?'已核对重要事实完整':rewrite?(p.text.startsWith('保留原文')?'这条我想保持原文':'保留重要事实，精简重复的说法'):/雪|约定|生日|香菜/.test(p.text)?'这段对我很珍贵，我想留下':'这是已经结束的小事，我愿意放下'}));return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:JSON.stringify({items})}}]})});}
    if(u.origin!=='http://joint-memory.test')return route.fulfill({status:200,body:'{}'});const f=path.join(ROOT,decodeURIComponent(u.pathname.slice(1)));if(!f.startsWith(ROOT+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return route.fulfill({status:404,body:''});return route.fulfill({status:200,contentType:f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':f.endsWith('.html')?'text/html':'application/octet-stream',body:fs.readFileSync(f)});});
   await page.goto('http://joint-memory.test/'+encodeURI(entry)+'?northPreview=joint-memory');await page.waitForFunction(()=>window.__northBootReady&&document.querySelector('.jm-preview'),null,{timeout:60000});
   await page.evaluate(opt=>{S.settings.chat={base:opt.realKey?'https://api.groq.com/openai/v1':'https://api.jm.test/v1',key:opt.realKey||'test-only',model:opt.realKey?'openai/gpt-oss-20b':'test'};S.settings.chatRoutes=[];S.settings.manualReplyScenes=Object.assign({},manualReplyScenes(),{wechat:!!opt.manual});S.settings.manualReply=!!opt.manual;},opt);
return {page,errors,apiCalls};}

for(const entry of ['小手机.html',PRIV_DIR+'index.html']){
 test(entry+': joint memory actual preview supports plain requests, compact cards, details and role refusal',async()=>{
  const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),path=require('node:path');
  const browser=await chromium.launch({headless:true,args:['--mute-audio']});
  try{const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
   const cid=await page.evaluate(()=>cur().id);assert.match(cid,/^joint_preview_/);assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),13);
   await page.getByRole('button',{name:'试试口头查找',exact:true}).click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.some(j=>j.status==='viewed'),null,{timeout:30000});
   const card=page.getByRole('button',{name:'查看共同记忆详情',exact:true}).last();const box=await card.boundingBox();assert.ok(box.width<=340&&box.height<250,'卡面保持紧凑');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'窄屏不横向撑开');
   await card.click();assert.equal(await page.getByRole('combobox',{name:'筛选记忆'}).count(),0,'一条结果不需要筛选');assert((await page.locator('.jm-detail-list article').count())>1,'查找保留首批已确认的多个候选，不自动挑一条');await page.locator('.jm-detail-list summary').first().click();assert.ok((await page.locator('.jm-original').first().innerText()).includes('雪'));
   await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();await page.evaluate(()=>jointMemoryManualStart(cur().id,'明确查看全部13条记忆，只查阅',{action:'read',modal:true}));const filter=page.getByRole('combobox',{name:'筛选记忆'});if(await filter.count())await filter.selectOption('all');await page.locator('.jm-modal footer').getByRole('button',{name:'下一页'}).click();assert.equal(await page.locator('.jm-detail-list article').count(),3,'明确看全部仍保留分页');await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();
   await page.getByRole('button',{name:'试试共同整理',exact:true}).click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.some(j=>j.status==='done'),null,{timeout:30000});assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),8,'只删除模型也同意的五条琐事');
   await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();await page.evaluate(()=>jointMemoryPreviewAsk('我想把剩下的这些记忆全部删除，但是你也可以保留你珍惜的。'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.some(j=>j.status==='kept'),null,{timeout:30000});assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),8,'用户要求全删也不能越过角色拒绝');
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}

for(const [label,file] of BUNDLES){
 test(label+': multi-select consent cannot cross into another account while the confirmation is open',async()=>{
  const f=jointFixture(read(file));f.c._accountMemory={other:f.c.memory.slice()};f.x.jointMemoryState(f.c,'other').enabled=true;
  const selected=f.x.jointMemoryCollect(f.c)[1];f.x.jointMemorySelect('r',selected.id,true);
  f.x.uiConfirm=async()=>{f.setAccount('other');return true;};await f.x.jointMemoryAskSelected('r');
  assert.equal(f.calls.length,0,'不能用旧账号的勾选和确认查阅新账号');assert.equal(f.c._accountMemory.other.length,2);
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html']){
 test(entry+': manual joint memory deletion respects cancel and veto, updates counts, and keeps disabled behavior',async()=>{
  const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
  try{const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
   await page.evaluate(()=>go('roleFeatures',{id:cur().id,group:'profile'}));const memoryEntry=page.locator('[onclick^="editMemory("]');await memoryEntry.click();
   await page.getByRole('button',{name:'删除记忆',exact:true}).nth(0).click();await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0,'取消不调用角色也不删除');
   await page.getByRole('button',{name:'删除记忆',exact:true}).nth(0).click();await page.locator('#cfmYes').click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='kept');assert.equal(await page.evaluate(()=>getC(cur().id).memory.length),4,'单条删除也允许角色否决');
   await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();await memoryEntry.click();await page.getByRole('button',{name:'删除记忆',exact:true}).nth(2).click();await page.locator('#cfmYes').click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');
   assert.equal(await page.evaluate(()=>getC(cur().id).memory.length),3);await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();assert.match(await memoryEntry.innerText(),/3条/,'完成后资料页数量立即刷新');
   await page.evaluate(()=>go('chat',{id:cur().id}));await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();for(const hint of ['每年冬天下雪时都陪她一起看雪','出门前顺手买了两瓶水','临时提醒她明天清理冰箱'])await page.locator('#jmSelection .jm-select').filter({hasText:hint}).getByRole('checkbox').check();assert.match(await page.locator('.jm-modal').innerText(),/已选 3 条/,'勾选数量即时反馈');
   await page.getByRole('button',{name:'请Ta决定选中的记忆',exact:true}).click();await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),12,'多选取消全部保留');
   const previousBatchJob=await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.id);await page.getByRole('button',{name:'请Ta决定选中的记忆',exact:true}).click();await page.locator('#cfmYes').click();await page.waitForFunction(prior=>{const job=jointMemoryState(getC(cur().id)).jobs.at(-1);return job&&job.id!==prior&&job.status==='done';},previousBatchJob);const result=await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{total:j.total,deleted:j.deleted,kept:j.kept,left:jointMemoryCollect(c).length};});assert.deepEqual(result,{total:3,deleted:2,kept:1,left:10});
   await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();assert.match(await page.locator('.jm-modal').innerText(),/已选 1 条/,'已删除条目不继续计入勾选');await page.locator('.jm-modal').getByRole('button',{name:'关闭',exact:true}).click();
   const jobs=await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length);await page.evaluate(()=>{jointMemoryState(getC(cur().id)).enabled=false;go('roleFeatures',{id:cur().id,group:'profile'});});await memoryEntry.click();await page.getByRole('button',{name:'删除记忆',exact:true}).nth(0).click();assert.equal(await page.evaluate(()=>getC(cur().id).memory.length),2,'关闭授权后恢复原手动删除');assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),jobs,'关闭授权不多调用模型');assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html']){
 test(entry+': manual joint memory selection counter follows checks immediately',async()=>{
  const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
  try{const {page}=await jointMemoryBrowserFixture(browser,entry);await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();await page.locator('#jmSelection input').nth(0).check();await page.locator('#jmSelection input').nth(1).check();assert.match(await page.locator('.jm-modal').innerText(),/已选 2 条/);await page.locator('#jmSelection input').nth(0).uncheck();assert.match(await page.locator('.jm-modal').innerText(),/已选 1 条/);
  }finally{await browser.close();}
 });
}

for(const [label,file] of BUNDLES){
 test(label+': joint memory bulk audit covers 4001 mixed records and a 100k record without truncating',async()=>{
  const f=jointFixture(read(file)),make=(k,i)=>({id:k+i,text:k+'琐事'+i+'：'+('原始记录🌙'.repeat(90)),...(i%3?{ts:1700000000000+i}:{})});
  f.c.memory=Array.from({length:1000},(_,i)=>make('线上',i));f.c.summaries=Array.from({length:1000},(_,i)=>make('总结',i));f.state.cohabitation.homes.r.summaries=Array.from({length:1000},(_,i)=>make('共同生活',i));f.state.offline.r.memory=Array.from({length:1000},(_,i)=>make('约会',i));f.c.aiMemoryImports=[{id:'doc',name:'完整导入',chunks:[{id:'long',text:'导入原文'+('长文本🌙'.repeat(20000))+'重要约定：末尾也要读完'}]}];
  const before=f.x.jointMemoryCollect(f.c),job=await f.x.jointMemoryStart('r','查看全部线上线下记忆，只看，不删除',{action:'read'});assert.equal(job.total,4001);assert.equal(job.read,4001);assert.equal(job.status,'viewed');assert.ok(f.calls.length>500);assert.equal(f.x.jointMemoryCollect(f.c).length,4001);assert.equal(f.state.settings.onlineMemoryRecall,1);
  const texts=new Map();for(const ms of f.calls)for(const p of JSON.parse(ms[1].content)){const key=p.id.split('@')[0],a=texts.get(key)||[];a.push(p);texts.set(key,a);}assert.equal(texts.size,4001);for(const row of before){const parts=texts.get(row.id).sort((a,b)=>a.part-b.part);assert.equal(parts.map(p=>p.text).join(''),row.text,row.id);assert.equal(job.rows.find(r=>r.id===row.id).date,row.date,'缺日期不补造');}
 });
 test(label+': joint memory long record keeps the whole original when its final part refuses deletion',async()=>{
  const f=jointFixture(read(file));f.c.memory=['琐事'+('很长的原文'.repeat(6000))+'重要约定：这段我不愿意删除','琐事：已经结束'];const original=f.c.memory[0];const job=await f.x.jointMemoryStart('r','你自己清理过时记忆，珍贵的保留',{action:'review',userApproved:true});assert.equal(job.read,2);assert.equal(job.deleted,1);assert.equal(job.kept,1);assert.equal(f.c.memory[0],original,'末尾一段保留就不得把整条删掉');
 });
 test(label+': joint memory middle batch failure never partially deletes approved records',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:50},(_,i)=>'琐事'+i);const original=f.c.memory.slice(),run=f.x.chatAPI;let n=0;f.x.chatAPI=async ms=>{n++;if(n===3)throw new Error('测试断网');return run(ms);};const job=await f.x.jointMemoryStart('r','你自己删除过时记忆',{action:'review',userApproved:true});assert.equal(job.status,'failed');assert.ok(job.read>0&&job.read<50);assert.deepEqual(f.c.memory,original);assert.equal(n,3);assert.ok(!job.rows.some(r=>r.result==='已删除'));
 });
 test(label+': joint memory chunks never split an emoji surrogate pair',()=>{
  const f=jointFixture(read(file)),text='文'.repeat(4799)+'🌙'+('末尾🌸'.repeat(2000)),parts=f.x.jointMemoryBatches([{id:'unicode',text,label:'原文',date:''}]).flat();assert.equal(parts.map(p=>p.text).join(''),text);assert.ok(parts.every(p=>!/[\uD800-\uDBFF]$/.test(p.text)&&!/^([\uDC00-\uDFFF])/.test(p.text)),'每批都必须是有效的完整Unicode文本');
 });
 test(label+': joint memory reload marks orphaned progress interrupted without restarting deletion',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:30},(_,i)=>'琐事'+i);let release;f.x.chatAPI=()=>new Promise(r=>{release=r;});const pending=f.x.jointMemoryStart('r','你自己整理记忆',{action:'review',userApproved:true});const id=f.x.jointMemoryState(f.c).jobs[0].id;vm.runInContext('_jointMemoryContexts.clear();_jointMemoryRuns.clear();',f.x);const j=f.x.jointMemoryFindJob(f.c,id);assert.ok(['cancelled','failed'].includes(j.status),'重载后不能永远显示正在查阅');assert.equal(f.c.memory.length,30);release('{"items":[]}');await pending;assert.equal(f.c.memory.length,30);
 });
}

function jointRewriteFixture(code){const f=jointFixture(code);f.c.memory=[{id:'one',text:'重要约定：每年一起看雪；啰嗦的重复重复重复重复重复重复',ts:12345,imp:5,custom:'保留元数据'},{id:'two',text:'保留原文：这条不愿重写，很重要很重要很重要很重要',ts:12346,imp:4}];f.x.chatAPI=async ms=>{f.calls.push(ms);if(ms[0].content.includes('本次先决定是否查看'))return JSON.stringify({inspect:true,reply:'我想先看看，再决定怎样整理。'});const rewrite=ms[0].content.includes('本次整理重写'),verify=ms[0].content.includes('覆盖前事实核对'),batch=JSON.parse(ms[1].content);return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:verify?'rewrite':rewrite?(p.text.startsWith('保留原文')?'keep':'rewrite'):'keep',replacement:verify?p.candidate:p.text.split('；')[0],unsafe:false,missing:[],reason:'保留重要约定，删去重复表达'}))});};return f;}
for(const [label,file] of BUNDLES){
 test(label+': oral rewrite first asks which records and only covers them after confirmation',async()=>{
  const f=jointRewriteFixture(read(file)),before=JSON.stringify(f.c.memory);assert.equal(f.x.jointMemoryIntent('帮我把这些记忆全部重写，简洁些').action,'rewrite');assert.equal(jointMemoryDecided(f,'帮我把所有记忆重写简洁些','rewrite'),true);await new Promise(setImmediate);const target=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(target.status,'targets');assert.equal(JSON.stringify(f.c.memory),before,'找对象不能提前覆盖');assert.equal(target.read,2);f.x.jointMemoryHandle(f.c,'不是这些，先别处理');await new Promise(setImmediate);assert.equal(JSON.stringify(f.c.memory),before);
  jointMemoryDecided(f,'对，就是这些','confirm');await new Promise(setImmediate);const job=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(job.action,'rewrite');assert.equal(job.status,'done');assert.equal(job.rewritten,1);assert.equal(job.kept,1);assert.equal(job.deleted,0);assert.equal(f.c.memory[0].text,'重要约定：每年一起看雪');assert.equal(f.c.memory[0].id,'one');assert.equal(f.c.memory[0].ts,12345);assert.equal(f.c.memory[0].imp,5);assert.equal(f.c.memory[0].custom,'保留元数据');assert.ok(job.rows[0].text.includes('重复'));assert.equal(job.rows[0].replacement,f.c.memory[0].text);assert.equal(f.state.settings.onlineMemoryRecall,1);
 });
 test(label+': manual rewrite supports one, selected and all while a stale candidate cannot cover new text',async()=>{
  const f=jointRewriteFixture(read(file));let rows=f.x.jointMemoryCollect(f.c);f.x.jointMemorySelect('r',rows[0].id,true);const job=await f.x.jointMemoryAskSelected('r','rewrite');assert.equal(job.total,1);assert.equal(job.rewritten,1);f.x.jointMemorySelectAll('r','',true);assert.equal(vm.runInContext('_jointMemorySelections.get("r#main").size',f.x),2);
  const target=await f.x.jointMemoryStart('r','重写全部记忆',{action:'read',nextAction:'rewrite'}),old=f.c.memory[0].text;f.c.memory[0].text=old+'，刚刚补充的新事实';f.x.jointMemoryConfirmRewrite('r',target.id);await new Promise(setImmediate);assert.equal(f.c.memory[0].text,old+'，刚刚补充的新事实');assert.equal(target.status,'targets');
 });
 test(label+': rewriting linked date memory updates copies while preserving raw chats and original timestamps',async()=>{
  const f=jointRewriteFixture(read(file)),raw=[{who:'me',text:'原始聊天不许改'}],text='一起看雪；啰嗦重复重复重复重复重复重复';f.c.memory=[];f.c.summaries=[{text,offlineId:'date-one',ts:1,imp:5}];f.state.offline.r={memory:[{id:'date-one',text,ts:9,imp:5}],history:[{id:'history',memoryIds:['date-one'],memory:text,msgs:raw}]};const job=await f.x.jointMemoryStart('r','精简这条记忆',{action:'rewrite',userApproved:true});assert.equal(job.total,1);assert.equal(job.rewritten,1);assert.equal(f.state.offline.r.memory[0].text,'一起看雪');assert.equal(f.c.summaries[0].text,'一起看雪');assert.equal(f.state.offline.r.history[0].memory,'一起看雪');assert.equal(f.state.offline.r.history[0].msgs,raw);assert.equal(f.state.offline.r.memory[0].ts,9);assert.equal(f.c.summaries[0].ts,1);
 });
 test(label+': rewrite save failure restores both originals and keeps concurrent new memories',async()=>{
  const f=jointRewriteFixture(read(file)),before=JSON.stringify(f.c.memory);f.x.saveNowAsync=async()=>{f.c.memory.push({id:'new',text:'刚刚新增'});return false;};const job=await f.x.jointMemoryStart('r','把记忆重写简洁些',{action:'rewrite',userApproved:true});assert.equal(job.status,'failed');assert.equal(job.rewritten,0);assert.equal(JSON.stringify(f.c.memory.slice(0,2)),before);assert.equal(f.c.memory[2].id,'new');
 });
}
if(process.env.NORTH_JOINT_REAL_KEY)test('real model long rewrite keeps facts through full app and requires target confirmation',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,'小手机.html',{realKey:process.env.NORTH_JOINT_REAL_KEY}),statuses=[];page.on('response',async r=>{if(!r.url().includes('api.groq.com'))return;let d={};try{d=await r.json();}catch(_){}const m=String(d.error&&d.error.message||''),wait=m.match(/try again in\s*([0-9.ms ]+)/i);let shape={};try{const raw=String(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content||'').trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');const v=JSON.parse(raw);shape={keys:Object.keys(v),items:Array.isArray(v.items)?v.items.map(x=>({id:x.id,decision:x.decision,keys:Object.keys(x),replacementLength:String(x.replacement||'').length})):null};}catch(_){}statuses.push({shape,status:r.status(),finish:d.choices&&d.choices[0]&&d.choices[0].finish_reason,contentLength:String(d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content||'').length,code:d.error&&d.error.code,wait:wait&&wait[1],tooLarge:/too large/i.test(m)});});const length=await page.evaluate(()=>{const c=getC(cur().id),text=Array.from({length:180},(_,i)=>'第'+i+'次记录：我又想起那天的家务琐事，已经做完，重复说了很多遍。').join('')+'重要约定：2025年12月24日我们在南山看雪，她戴银色围巾；说好以后每年都一起看雪。';c.memory=[{id:'long-test',text,ts:1766577600000,imp:5}];c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];jointMemoryPreviewAsk('请把所有记忆重写简洁一些，保留重要内容');return text.length;});await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status!=='reading',null,{timeout:120000});let info=await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{status:j.status,total:j.total,read:j.read,found:j.found,originalLength:c.memory[0].text.length};});console.log('real long candidate',JSON.stringify({...info,statuses}));assert.equal(info.status,'targets');assert.equal(info.originalLength,length);await page.getByRole('button',{name:/确认这 1 条，整理并覆盖/}).click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status!=='reading',null,{timeout:120000});info=await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{status:j.status,error:j.error||'',read:j.read,rewritten:j.rewritten,left:c.memory.length,text:c.memory[0].text};});console.log('real long rewrite',JSON.stringify({status:info.status,error:info.error,read:info.read,rewritten:info.rewritten,originalLength:length,resultLength:info.text.length,statuses}));assert.equal(info.status,'done');assert.equal(info.rewritten,1);assert.equal(info.left,1);for(const fact of ['2025','12','24','南山','银色','每年'])assert.ok(info.text.includes(fact),'重要事实必须保留 '+fact);assert.ok(info.text.length<length);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES){
 test(label+': joint memory oversized requests split safely without losing parts',async()=>{
  const f=jointFixture(read(file)),run=f.x.chatAPI;let attempts=0;f.c.memory=['文'.repeat(4799)+'🌙'+('原始记录'.repeat(1800))];const original=f.c.memory[0];f.x.chatAPI=async ms=>{attempts++;const rows=JSON.parse(ms[1].content);if(rows.length>1||rows[0].text.length>900){const e=new Error('过大');e.status=413;e.raw='request too large';throw e;}return run(ms);};const job=await f.x.jointMemoryStart('r','看全部记忆，不删除',{action:'read'});assert.equal(job.status,'viewed');assert.equal(job.read,1);assert.equal(f.c.memory[0],original);assert.ok(attempts>10);assert.ok(f.calls.every(ms=>JSON.parse(ms[1].content).every(p=>!/[\uD800-\uDBFF]$/.test(p.text))));
 });
 test(label+': joint memory rate wait can continue, cancel, and refuses daily quota retries',async()=>{
  const f=jointFixture(read(file)),run=f.x.chatAPI;let attempts=0,waits=0;f.x.setTimeout=(cb)=>{waits++;cb();};f.x.chatAPI=async ms=>{attempts++;if(attempts===1){const e=new Error('限流');e.status=429;e.raw='tokens per minute (TPM). Please try again in 0.01s. Upgrade at https://console.groq.com/settings/billing';throw e;}return run(ms);};let job=await f.x.jointMemoryStart('r','查看记忆',{action:'read'});assert.equal(job.status,'viewed');assert.equal(attempts,2);assert.ok(waits>0);
  attempts=0;f.x.setTimeout=cb=>{const j=f.x.jointMemoryState(f.c).jobs.at(-1);f.x.jointMemoryStop('r',j.id);cb();};job=await f.x.jointMemoryStart('r','查看记忆',{action:'read'});assert.equal(job.status,'cancelled');assert.equal(attempts,1);assert.equal(f.c.memory.length,2);
  attempts=0;f.x.chatAPI=async()=>{attempts++;const e=new Error('日限额');e.status=429;e.raw='tokens per day limit Please try again in 0.01s';throw e;};job=await f.x.jointMemoryStart('r','整理记忆',{action:'rewrite',userApproved:true});assert.equal(job.status,'failed');assert.equal(attempts,1);assert.equal(f.c.memory.length,2);
 });
 test(label+': rewrite keeps concurrent edits and only a second approval covers a preview draft',async()=>{
  const f=jointRewriteFixture(read(file));jointMemoryDecided(f,'把所有记忆重写一下','rewrite');await new Promise(setImmediate);jointMemoryDecided(f,'就是这些，先给我看整理稿','confirm');await new Promise(setImmediate);let job=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(job.status,'ready');assert.ok(f.c.memory[0].text.includes('重复'));jointMemoryDecided(f,'确认覆盖','confirm');await new Promise(setImmediate);assert.equal(job.status,'done');assert.equal(f.c.memory[0].text,'重要约定：每年一起看雪');
  f.c.memory=[{id:'edit',text:'重要事实；啰嗦啰嗦啰嗦啰嗦'}];f.x.saveNowAsync=async()=>{f.c.memory[0].text='同时手动补充的重要新事实';return false;};job=await f.x.jointMemoryStart('r','重写记忆',{action:'rewrite',userApproved:true});assert.equal(job.status,'failed');assert.equal(f.c.memory[0].text,'同时手动补充的重要新事实');
 });
}
for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': oral and manual rewrite show targets, support selecting all, and audit before after',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{for(const manual of [false,true]){const {page,errors}=await jointMemoryBrowserFixture(browser,entry);await page.evaluate(()=>{const c=getC(cur().id);c.memory=[{id:'a',text:'看雪约定：每年一起去；那天聊了很久，同一句约定反复记了好几遍，后来又重复写了一遍',ts:Date.UTC(2025,11,24,12),imp:5},{id:'b',text:'生日愿望：一直在一起；说了好几遍同样的愿望，后面又记下了一遍相同的意思',ts:Date.UTC(2026,7,15,12),imp:4},{id:'c',text:'保留原文：这条我不想改，已经表达得很清楚',ts:Date.UTC(2026,11,1,12)}];c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];});const before=await page.evaluate(()=>JSON.stringify(getC(cur().id).memory));
  if(manual){await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();await page.getByRole('button',{name:'全选当前 3 条',exact:true}).click();assert.match(await page.locator('.jm-modal').innerText(),/已选 3 条/);await page.getByRole('button',{name:'请Ta整理并覆盖选中记忆',exact:true}).click();await page.locator('#cfmNo').click();assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);await page.getByRole('button',{name:'请Ta整理并覆盖选中记忆',exact:true}).click();await page.locator('#cfmYes').click();}
  else{await page.evaluate(()=>jointMemoryPreviewAsk('请把所有记忆重写简洁些'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='targets');assert.equal(await page.evaluate(()=>JSON.stringify(getC(cur().id).memory)),before);await page.getByRole('button',{name:'确认这 3 条，整理并覆盖',exact:true}).click();}
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');assert.deepEqual(await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{rewritten:j.rewritten,kept:j.kept,deleted:j.deleted,length:c.memory.length,ts:c.memory[0].ts};}),{rewritten:2,kept:1,deleted:0,length:3,ts:Date.UTC(2025,11,24,12)});if(await page.locator('.jm-modal').isVisible())await page.getByRole('button',{name:'关闭',exact:true}).click();await page.locator('.joint-memory-card').last().getByRole('button',{name:'查看共同记忆详情'}).click();assert.equal(await page.locator('.jm-detail-query').count(),0,'展开结果不显示操作原话');const savedRow=page.locator('.jm-detail-list .jm-receipt-row').first(),currentPanel=savedRow.getByText('查看当前正文',{exact:true}).locator('..'),originalPanel=savedRow.getByText('查看覆盖前原文',{exact:true}).locator('..');await currentPanel.locator('summary').click();assert.equal(await currentPanel.locator('.jm-original').innerText(),'看雪约定：每年一起去');assert.equal(await originalPanel.locator('.jm-original').isVisible(),false);await originalPanel.locator('summary').click();assert.equal(await originalPanel.locator('.jm-original').innerText(),'看雪约定：每年一起去；那天聊了很久，同一句约定反复记了好几遍，后来又重复写了一遍');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);if(process.env.NORTH_JOINT_PROOF&&entry==='小手机.html'&&!manual){await page.screenshot({path:'.codex_tmp/joint-memory-rewrite-preview.png',animations:'disabled'});}assert.deepEqual(errors,[]);await page.close();}
 }finally{await browser.close();}
});

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': bulk memory UI stays bounded, stops late batches, and can read all 800 records',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});let release=()=>{};
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,entry);let calls=0,notify,paused=false;const reached=new Promise(r=>{notify=r;}),resume=new Promise(r=>{release=r;});
  await page.route('https://api.jm.test/v1/chat/completions',async route=>{const body=JSON.parse(route.request().postData()),parts=body.messages.map(m=>{try{const a=JSON.parse(m.content);return Array.isArray(a)&&a.every(p=>p&&p.id&&typeof p.text==='string')?a:null;}catch(_){return null;}}).find(Boolean);if(!parts)return route.fallback();calls++;if(calls===5&&!paused){paused=true;notify();await resume;}return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({choices:[{message:{content:JSON.stringify({items:parts.map(p=>({id:p.id,matched:true,decision:'delete',reason:'测试逐条回执'}))})}}]})});});
  const original=await page.evaluate(()=>{const c=getC(cur().id),make=(tag,i)=>({id:tag+i,text:tag+i+'：'+('完整原文🌙'.repeat(90)),ts:1700000000000+i});c.memory=Array.from({length:400},(_,i)=>make('微信',i));c.summaries=[];S.cohabitation.homes[c.id].summaries=Array.from({length:400},(_,i)=>make('共同生活',i));S.offline[c.id].memory=[];return JSON.stringify(jointMemoryCollect(c).map(r=>r.text));});
  await page.evaluate(()=>jointMemoryPreviewAsk('你自己清理所有过时记忆'));await reached;assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).read),32);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.getByRole('button',{name:'停止查阅',exact:true}).click();release();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.equal(calls,5);assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).status),'cancelled');assert.equal(await page.evaluate(()=>JSON.stringify(jointMemoryCollect(getC(cur().id)).map(r=>r.text))),original);
  await page.evaluate(()=>jointMemoryPreviewAsk('查看全部线上线下记忆，只看不删'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='viewed',null,{timeout:120000});assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).read),800);assert.equal(await page.evaluate(()=>JSON.stringify(jointMemoryCollect(getC(cur().id)).map(r=>r.text))),original);const box=await page.locator('.joint-memory-card').last().boundingBox();assert.ok(box.height<250&&box.width<=340);assert.deepEqual(errors,[]);
 }finally{release();await browser.close();}
});

for(const [label,file] of BUNDLES)test(label+': bulk rewrite does not rescan every source for every covered row',async()=>{
 const f=jointRewriteFixture(read(file));f.c.memory=Array.from({length:1000},(_,i)=>({id:'bulk-'+i,text:'第'+i+'条重要事实；'+('啰嗦重复'.repeat(60)),ts:123000+i,imp:5}));const collect=f.x.jointMemoryCollect;let scans=0;f.x.jointMemoryCollect=(...args)=>{scans++;return collect(...args);};const job=await f.x.jointMemoryStart('r','重写全部记忆，保留重要事实',{action:'rewrite',userApproved:true});assert.equal(job.rewritten,1000);assert.equal(job.deleted,0);assert.equal(f.c.memory.length,1000);assert.equal(f.c.memory[999].text,'第999条重要事实');assert.equal(f.c.memory[999].ts,123999);assert.equal(f.c.memory[999].imp,5);assert.ok(scans<10,'覆盖事务不能对每一条重扫全部来源，实际 '+scans+' 次');
});

for(const [label,file] of BUNDLES){
 test(label+': rewrite restores missing source facts and rejects invented or conflicting facts',async()=>{
  const f=jointRewriteFixture(read(file)),run=f.x.chatAPI;f.c.memory=[{id:'facts',text:'2025年12月24日在南山看雪，她戴银色围巾，约定每年都去；'+('重复啰嗦'.repeat(40)),ts:9}];let checks=0;
  f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content),verify=ms[0].content.includes('覆盖前事实核对');if(verify)checks++;return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:verify&&!p.candidate.includes('南山')?'keep':'rewrite',replacement:verify?p.candidate:'2025年12月24日看雪，她戴银色围巾，约定每年都去',unsafe:false,missing:verify&&!p.candidate.includes('南山')?['南山']:[],reason:'具体地点需要保留'}))});};let job=await f.x.jointMemoryStart('r','精简全部记忆',{action:'rewrite',userApproved:true});assert.equal(job.rewritten,1);assert.ok(f.c.memory[0].text.includes('南山'));assert.equal(checks,2);assert.equal(job.rows[0].verified,true);
  const original='2025年12月24日在南山看雪；'+('啰嗦'.repeat(60));f.c.memory=[{id:'bad',text:original}];f.x.chatAPI=async ms=>{if(!ms[0].content.includes('覆盖前事实核对'))return run(ms);return JSON.stringify({items:JSON.parse(ms[1].content).map(p=>({id:p.id,matched:true,decision:'keep',replacement:p.candidate,unsafe:false,missing:['北山'],reason:'错误引用'}))});};job=await f.x.jointMemoryStart('r','精简记忆',{action:'rewrite',userApproved:true});assert.equal(job.status,'failed');assert.equal(f.c.memory[0].text,original,'不得添加原文没有的事实');
  f.x.chatAPI=async ms=>{if(!ms[0].content.includes('覆盖前事实核对'))return run(ms);return JSON.stringify({items:JSON.parse(ms[1].content).map(p=>({id:p.id,matched:true,decision:'keep',replacement:p.candidate,unsafe:true,missing:[],reason:'稿件事实不可靠'}))});};job=await f.x.jointMemoryStart('r','精简记忆',{action:'rewrite',userApproved:true});assert.equal(job.status,'kept');assert.equal(f.c.memory[0].text,original);
 });
 test(label+': rewrite cannot apply unverified drafts even after user confirmation',async()=>{
  const f=jointRewriteFixture(read(file)),before=JSON.stringify(f.c.memory),job=await f.x.jointMemoryStart('r','精简记忆',{action:'rewrite'});assert.equal(job.status,'ready');job.rows[0].verified=false;await f.x.jointMemoryApply('r',job.id,true);assert.equal(job.rewritten,0);assert.equal(JSON.stringify(f.c.memory),before);
 });
}

for(const [label,file] of BUNDLES)test(label+': memory query payload preserves recorded milliseconds and unknown time without showing the request in details',async()=>{
 const f=jointFixture(read(file)),at=Date.UTC(2025,11,24,12,30);f.c.memory=[{id:'a',text:'一起看雪',ts:at},{id:'b',text:'同一时刻的另一件事',ts:at},{id:'c',text:'没有保存时间的旧记忆'}];const job=await f.x.jointMemoryStart('r','查同一时刻的记忆',{action:'read'}),parts=f.calls.flatMap(ms=>JSON.parse(ms[1].content));assert.equal(parts[0].recordedAt,at);assert.equal(parts[1].recordedAt,at);assert.equal(parts[2].recordedAt,null);assert.equal(parts[2].recordedTime,'');assert.ok(parts.every(p=>!Object.prototype.hasOwnProperty.call(p,'recordId')),'不传容易和段id混淆的内部父id');let html='';f.x.openModal=s=>{html=s;};f.x.jointMemoryDetails('r',job.id);assert.ok(!html.includes('查同一时刻的记忆'));assert.ok(html.includes('一起看雪'));assert.ok(html.includes('未记录日期'));
});

if(process.env.NORTH_JOINT_REAL_KEY)test('real model queries recorded minute and similar meanings across sources',async()=>{
 const {createRequire}=await import('node:module'),require=createRequire(import.meta.url),{chromium}=require('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,'小手机.html',{realKey:process.env.NORTH_JOINT_REAL_KEY});await page.evaluate(()=>{const c=getC(cur().id),at=Date.UTC(2025,11,24,12,30);S.settings.timeZone='Asia/Shanghai';S.settings.onlineMemoryRecall=1;c.memory=[{id:'a',text:'我们约好每年下雪时一起去南山看雪，我给她系好银色围巾。',ts:at},{id:'b',text:'晚餐吃了面，点餐不要放香菜。',ts:at+20000},{id:'c',text:'今天整理了房间。',ts:at+60000},{id:'d',text:'又说起雪天一同上山、帮她围好银色围巾的约定，每年冬天都要结伴去看雪。',ts:Date.UTC(2026,0,3,12)},{id:'e',text:'2025年12月24日去买过热饮，这条没有保存时间。'}];c.summaries=[];S.cohabitation.homes[c.id].summaries=[{id:'f',text:'在家靠窗看雪，说好往后每个雪天都陪着对方。',ts:at},{id:'g',text:'一起等跨年倒计时，有事情要好好说。',ts:Date.UTC(2025,11,31,12)}];S.offline[c.id].memory=[];jointMemoryPreviewAsk('找找2025年12月24日晚上20点30分这一分钟保存的记忆，所有来源都看看，按记录时间找，只查看不删除。');});await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status!=='reading',null,{timeout:120000});let result=await page.evaluate(()=>{const j=jointMemoryState(getC(cur().id)).jobs.at(-1);return{status:j.status,read:j.read,total:j.total,ids:j.rows.filter(r=>r.matched).map(r=>r.originalId).sort()};});console.log('real minute query',JSON.stringify(result));assert.equal(result.status,'viewed');assert.equal(result.read,7);assert.deepEqual(result.ids,['a','b','f']);
  await page.evaluate(()=>jointMemoryPreviewAsk('找找一起看雪、每年雪天陪伴对方的那些记忆，换一种说法的也找出，意思相近的都看看，只查看不删除。'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status!=='reading',null,{timeout:120000});result=await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{status:j.status,read:j.read,ids:j.rows.filter(r=>r.matched).map(r=>r.originalId).sort(),left:jointMemoryCollect(c).length,normalRecall:S.settings.onlineMemoryRecall};});console.log('real similar query',JSON.stringify(result));assert.equal(result.status,'viewed');assert.equal(result.read,7);assert.deepEqual(result.ids,['a','d','f']);assert.equal(result.left,7);assert.equal(result.normalRecall,1);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES){
 test(label+': regression: joint memory introduction never replaces normal role chat',async()=>{
  const f=jointFixture(read(file)),intro='先生，我做了一个记忆按钮，以后我们的记忆，删除整理都可以一起决定';
  assert.equal(f.x.jointMemoryHandle(f.c,intro),false,'介绍功能不是角色选择使用工具');
  await new Promise(setImmediate);assert.equal(f.calls.length,0);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
 });
 test(label+': regression: joint memory resumes only unfinished receipts without replaying completed batches',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:20},(_,i)=>'原记忆'+i);const requested=[];let calls=0,fail=true;
  f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);requested.push(batch.map(p=>p.id));if(++calls===2&&fail)throw new Error('Load failed');return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:'delete',reason:'我读过这一条'}))});};
  const first=await f.x.jointMemoryStart('r','查阅所有记忆',{action:'read'});assert.equal(first.status,'failed');assert.equal(first.read,8);const completed=requested[0].slice();
  fail=false;const resumed=await f.x.jointMemoryResume('r',first.id);assert.equal(resumed.id,first.id);assert.equal(resumed.status,'viewed');assert.equal(resumed.read,20);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(f.messages.length,1);assert.equal(f.c.memory.length,20);
  for(const id of completed)assert.equal(requested.flat().filter(x=>x===id).length,1,'已读回执不能重新请求');
 });
 test(label+': regression: joint memory card hides the operation sentence',async()=>{
  const f=jointFixture(read(file)),request='这里是操作原话不应重复出现在卡面';const job=await f.x.jointMemoryStart('r',request,{action:'read'});assert.ok(!f.x.jointMemoryCardHTML(f.c,{jointMemoryId:job.id}).includes(request));
 });
}

for(const [label,file] of BUNDLES){
 test(label+': resume keeps partial long-record segments across a persisted restart',async()=>{
  const f=jointFixture(read(file));f.c.memory=['原文'.repeat(15000)];let count=0,fail=true;const ids=[];f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);ids.push(batch.map(p=>p.id));if(++count===2&&fail)throw new Error('Load failed');return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:'keep',reason:'我读过这一段'}))});};
  const first=await f.x.jointMemoryStart('r','完整看这条长记忆',{action:'read'});assert.equal(first.read,0);assert.equal(first.partsRead,2);assert.equal(first.partsTotal,7);assert.equal(Object.keys(first.checkpoint.receipts).length,2);const saved=JSON.parse(JSON.stringify(first));f.x.jointMemoryState(f.c).jobs=[saved];vm.runInContext('_jointMemoryContexts.clear();_jointMemoryRuns.clear()',f.x);fail=false;
  const next=await f.x.jointMemoryResume('r',saved.id);assert.equal(next.status,'viewed');assert.equal(next.read,1);assert.equal(f.c.memory[0].length,30000);for(const id of ids[0])assert.equal(ids.flat().filter(x=>x===id).length,1);
 });
 test(label+': installed 610 legacy progress 56 of 73 resumes without discarding read rows or inheriting deletion approval',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:73},(_,i)=>'琐事记录'+i);let count=0,failed=true;const requests=[];f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);requests.push(batch.map(p=>p.id));if(++count===8&&failed)throw new Error('Load failed');return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:'delete',reason:'我同意放下这条'}))});};
  const first=await f.x.jointMemoryStart('r','旧版的查阅任务',{action:'review',userApproved:true});assert.equal(first.read,56);delete first.checkpoint;delete first.epoch;const first56=requests.slice(0,7).flat();vm.runInContext('_jointMemoryContexts.clear();_jointMemoryRuns.clear()',f.x);failed=false;const next=await f.x.jointMemoryResume('r',first.id);assert.equal(next.id,first.id);assert.equal(next.read,73);assert.equal(next.status,'ready');assert.equal(next.userApproved,false);assert.equal(f.c.memory.length,73);for(const id of first56)assert.equal(requests.flat().filter(x=>x===id).length,1);
 });
 test(label+': role tools are optional, scoped, and cannot start before an actual spoken reply',async()=>{
  const f=jointFixture(read(file));f.x.setTimeout=fn=>{fn();return 1;};const plain=f.x.jointMemoryRoleTake(f.c,'我暂时不想翻旧事，先陪你说说。','帮我查看全部记忆');assert.equal(plain.items.length,0);assert.equal(f.x.jointMemoryRoleQueue(plain,true),false);assert.equal(f.calls.length,0);
  const chosen=f.x.jointMemoryRoleTake(f.c,'我想认真看看。\n[查阅共同记忆|一起看雪的约定]','我们有好多记忆');assert.ok(!chosen.text.includes('[查阅共同记忆'));assert.equal(f.x.jointMemoryRoleQueue(chosen,true),false,'没有发送真实话语不能开始');f.messages.push({id:'role-spoke',role:'assistant',type:'text',content:'我想认真看看。'});assert.equal(f.x.jointMemoryRoleQueue(chosen,true),true);await new Promise(setImmediate);assert.equal(f.x.jointMemoryState(f.c).jobs.at(-1).action,'read');
  const stale=f.x.jointMemoryRoleTake(f.c,'我看看。\n[查阅共同记忆|全部]','看看记忆');f.setAccount('other');assert.equal(await f.x.jointMemoryRoleRun(stale),false);
 });
 test(label+': the role can inspect a card including deleted originals without modifying live memories',async()=>{
  const f=jointFixture(read(file)),original=await f.x.jointMemoryStart('r','清理琐事',{action:'review',userApproved:true});assert.equal(original.deleted,1);const before=JSON.stringify(f.c.memory),oldCalls=f.calls.length,plan=f.x.jointMemoryRoleTake(f.c,'我看看刚才的处理记录。\n[查看记忆卡片|'+original.id+']','看看刚才那张卡');const viewed=await f.x.jointMemoryRoleRun(plan);assert.equal(viewed.action,'review');assert.equal(viewed.total,2);assert.equal(JSON.stringify(f.c.memory),before);assert.equal(f.calls.length,oldCalls);assert.ok(viewed.rows.some(p=>p.result==='已删除'&&p.text.includes('午饭')));
 });
}
for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': ordinary memory talk stays one normal reply and the role can refuse an explicit inspection',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});try{
  const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry,{declineMemory:true});await page.evaluate(()=>jointMemoryPreviewAsk('先生，我做了一个记忆按钮，以后我们的记忆，删除整理都可以一起决定'));await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content&&m.content.includes('两个人的回忆')));assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);assert.equal(apiCalls.length,1);
  await page.evaluate(()=>jointMemoryPreviewAsk('请看看我们全部的记忆'));await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content&&m.content.includes('这会儿我不想翻旧事')));assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);assert.equal(apiCalls.length,2);assert.deepEqual(errors,[]);await page.close();
 }finally{await browser.close();}
});
for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': the role speaks before the card, failed progress resumes, and ordinary chat remains usable',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});try{
  const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry,{failFromBatch:2});await page.evaluate(()=>{const c=getC(cur().id);msgs(c.id)[0].content='这是独立演示，不会修改你的真实角色和记忆。';c.memory=Array.from({length:20},(_,i)=>'一起看雪的记录'+i);c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];jointMemoryPreviewAsk('查看我们全部记忆，只看不删');});await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='failed');const first=await page.evaluate(()=>{const c=getC(cur().id),job=jointMemoryState(c).jobs.at(-1),messages=msgs(c.id),card=messages.findIndex(m=>m.type==='jointmemory');return{id:job.id,read:job.read,total:job.total,spokenBefore:messages.slice(1,card).some(m=>m.role==='assistant'&&m.type==='text'),jobs:jointMemoryState(c).jobs.length};});assert.equal(first.read,8);assert.equal(first.total,20);assert.equal(first.spokenBefore,true);assert.equal(first.jobs,1);assert.ok(!(await page.locator('.joint-memory-card').innerText()).includes('查看我们全部记忆'));await page.getByRole('button',{name:'继续查阅',exact:true}).waitFor();if(process.env.NORTH_JOINT_PROOF&&entry==='小手机.html')await page.screenshot({path:'.codex_tmp/joint-memory-card.png',animations:'disabled'});
  const normal=apiCalls.filter(x=>!x.memory).length;await page.evaluate(()=>jointMemoryPreviewAsk('我今天带了蓝色雨伞'));await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content==='好，我在。'));assert.equal(apiCalls.filter(x=>!x.memory).length,normal+1);assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).read),8);
  await page.locator('#cinput').fill('还没发送的草稿');await page.evaluate(()=>{window.jmComposerBeforeResume=document.getElementById('cinput');});const doneIds=apiCalls.find(x=>x.memory).ids;page.jointMemoryRetryAllowed=true;await page.getByRole('button',{name:'继续查阅',exact:true}).click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='viewed');assert.deepEqual(await page.evaluate(()=>{const j=jointMemoryState(getC(cur().id)).jobs.at(-1);return{id:j.id,read:j.read,total:j.total,jobs:jointMemoryState(getC(cur().id)).jobs.length};}),{id:first.id,read:20,total:20,jobs:1});assert.equal(await page.evaluate(()=>document.getElementById('cinput')===window.jmComposerBeforeResume&&document.getElementById('cinput').value==='还没发送的草稿'),true,'查阅进度不能重建输入框或清掉草稿');for(const id of doneIds)assert.equal(apiCalls.filter(x=>x.memory).flatMap(x=>x.ids).filter(x=>x===id).length,1);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': active memory reading never occupies ordinary chat and manual replies remain manual',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});let heldPage;
 try{const first=await jointMemoryBrowserFixture(browser,entry,{manual:true});await first.page.evaluate(()=>{render();jointMemoryPreviewAsk('查找我们一起看雪的记忆');});await first.page.waitForTimeout(200);assert.equal(first.apiCalls.length,0);assert.equal(await first.page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);await first.page.locator('.manual-reply-chip').click();await first.page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='viewed');assert.equal(await first.page.evaluate(()=>manualReplySceneOn('wechat')),true);assert.deepEqual(first.errors,[]);await first.page.close();
 const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry,{holdAtBatch:2});heldPage=page;await page.evaluate(()=>{const c=getC(cur().id);c.memory=Array.from({length:20},(_,i)=>'看雪记录'+i);c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];jointMemoryPreviewAsk('查找全部记忆，只查看不删除');});await page.waitForFunction(()=>{const j=jointMemoryState(getC(cur().id)).jobs.at(-1);return j&&j.status==='reading'&&j.read===8;});await page.evaluate(()=>jointMemoryPreviewAsk('蓝色雨伞真好看'));await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content==='好，我在。'));assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).status),'reading');assert.equal(apiCalls.filter(x=>!x.memory).length,2);assert.equal(await page.evaluate(()=>replyGenerationBusy(cur().id,actId())),false);assert.equal(typeof page.jointMemoryRelease,'function');page.jointMemoryRelease();page.jointMemoryRelease=null;await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='viewed');assert.deepEqual(errors,[]);
 }finally{if(heldPage&&heldPage.jointMemoryRelease)heldPage.jointMemoryRelease();await browser.close();}
});

for(const [label,file] of BUNDLES)test(label+': manual inspection also belongs to the role and refusal never uploads memory contents',async()=>{
 const f=jointFixture(read(file));let calls=0;f.x.chatAPI=async ms=>{calls++;assert.ok(!JSON.stringify(ms).includes('重要约定：每年一起看雪'));return JSON.stringify({inspect:false,reply:'这会儿我想先陪你，暂时不翻旧事。'});};const result=await f.x.jointMemoryManualStart('r','请看看我们的全部记忆',{action:'read',modal:true});assert.equal(result,null);assert.equal(calls,1);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);assert.equal(f.c.memory.length,2);assert.equal(f.messages.at(-1).content,'这会儿我想先陪你，暂时不翻旧事。');
});

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': manual ask-all can be refused before any original is read',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});try{const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry,{declineManual:true});await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();await page.getByRole('button',{name:'请Ta查看全部',exact:true}).click();await page.getByRole('heading',{name:'Ta的决定',exact:true}).waitFor();assert.ok((await page.locator('.jm-modal').innerText()).includes('暂时不翻旧事'));assert.equal(apiCalls.length,1);assert.equal(apiCalls.filter(x=>x.memory).length,0);assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),13);assert.deepEqual(errors,[]);}finally{await browser.close();}
});
for(const [label,file] of BUNDLES)test(label+': a changed authorization while confirming manual deletion cancels the request before any role query',async()=>{
 const f=jointFixture(read(file));f.x.uiConfirm=async()=>{f.x.jointMemoryState(f.c).epoch++;return true;};f.x.jointMemoryGate('r','onlineMemory',0,'删除这条');await new Promise(setImmediate);assert.equal(f.calls.length,0);assert.equal(f.c.memory.length,2);
});

for(const [label,file] of BUNDLES)test(label+': continue button asks the role first and refusal keeps the same checkpoint',async()=>{
 const f=jointFixture(read(file));f.c.memory=Array.from({length:20},(_,i)=>'原记忆'+i);let n=0;f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);if(++n===2)throw new Error('Load failed');return JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:'keep',reason:'我读过这一条'}))});};const job=await f.x.jointMemoryStart('r','只查看全部',{action:'read'});assert.equal(job.read,8);const checkpoint=JSON.stringify(job.checkpoint),calls=n;f.x.chatAPI=async ms=>{n++;assert.ok(ms[0].content.includes('本次先决定是否查看'));return JSON.stringify({inspect:false,reply:'我想先停一会儿，读过的会留着。'});};await f.x.jointMemoryAskResume('r',job.id);assert.equal(n,calls+1);assert.equal(job.read,8);assert.equal(JSON.stringify(job.checkpoint),checkpoint);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(job.status,'failed');assert.ok(f.x.jointMemoryCardHTML(f.c,{jointMemoryId:job.id}).includes('jointMemoryAskResume('));
});

// JOINT_MEMORY_JSON_ENVELOPE_V1: 同一真实模型返回“说明 + 完整JSON围栏 + 总结”，不能把完整回执判成0条。
for(const [label,file] of BUNDLES){
 test(label+': real provider prose-wrapped receipts finish 73 memories and resume the same card',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:73},(_,i)=>'联调记忆'+i);const original=JSON.stringify(f.c.memory),seen=[];let n=0,fail=true;
  f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);seen.push(batch.map(p=>p.id));if(++n===3&&fail)throw new Error('Load failed');return '我逐条读完了全部'+batch.length+'条记忆，以下是查看结果。本次只查看，不删除。\n\n```json\n'+JSON.stringify({items:batch.map(p=>({id:p.id,matched:true,decision:'keep',reason:'原文里的括号 {、}、[、] 和引号 " 与反斜线 \\ 不影响完整JSON'}))})+'\n```\n\n本批全部查看完毕，本次未删除。';};
  const job=await f.x.jointMemoryStart('r','完整查看全部，只查看不删除',{action:'read'});assert.equal(job.read,16);assert.equal(job.status,'failed');const first=seen.slice(0,2).flat();fail=false;
  const resumed=await f.x.jointMemoryResume('r',job.id);assert.equal(resumed.id,job.id);assert.equal(resumed.status,'viewed');assert.equal(resumed.read,73);assert.equal(resumed.found,73);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(JSON.stringify(f.c.memory),original);for(const id of first)assert.equal(seen.flat().filter(k=>k===id).length,1);
 });
 test(label+': wrapped manual decisions respect role refusal and then complete read-only inspection',async()=>{
  const f=jointFixture(read(file));let inspect=false,reads=0;const run=f.x.chatAPI;
  f.x.chatAPI=async(ms,opt)=>{if(ms[0].content.includes('本次先决定是否查看'))return '这是我的决定：\n```json\n'+JSON.stringify({inspect,reply:inspect?'我想现在看看。':'我想先陪你，不查看。'})+'\n```\n';reads++;return '查看结果：\n'+await run(ms,opt)+'\n这次只查看。';};
  assert.equal(await f.x.jointMemoryManualStart('r','看全部',{action:'read'}),null);assert.equal(reads,0);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);inspect=true;const job=await f.x.jointMemoryManualStart('r','看全部',{action:'read'});assert.equal(job.status,'viewed');assert.equal(job.read,2);assert.equal(f.c.memory.length,2);
 });
 test(label+': wrapped JSON never accepts ambiguous, truncated, missing, duplicate or foreign receipts',()=>{
  const f=jointFixture(read(file)),batch=[{id:'one@0'},{id:'two@0'}],one={id:'one@0',matched:true,decision:'delete',reason:'我同意'},two={id:'two@0',matched:true,decision:'keep',reason:'我保留'},good=JSON.stringify({items:[one,two]});
  assert.equal(f.x.jointMemoryParse('看完了\n```json\n'+good+'\n```\n共2条',batch,'review').size,2);
  for(const bad of [good+'\n'+good,good.slice(0,-1),JSON.stringify({items:[one]}),JSON.stringify({items:[one,one]}),JSON.stringify({items:[one,{...two,id:'foreign'}]}),'```json\n'+JSON.stringify({items:[one]})+'\n```\n{"items":[',JSON.stringify([{items:[one,two]}])])assert.throws(()=>f.x.jointMemoryParse(bad,batch,'review'));
 });
}

for(const [label,file] of BUNDLES){
 test(label+': an accepted organize request cannot silently become another plain read card',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:20},(_,i)=>'记忆'+i+'一起看雪的原始内容');const first=await f.x.jointMemoryStart('r','查看所有记忆',{action:'read'});let n=0;
  f.x.chatAPI=async ms=>{n++;const batch=JSON.parse(ms[1].content);return JSON.stringify({items:batch.map(p=>({id:p.id,matched:/记忆[12]一起/.test(p.text),decision:'keep',reason:'这一条表达重复，先列为候选'}))});};
  assert.equal(jointMemoryDecided(f,'你现在整理一份，把啰嗦的精简，先给我看','read'),true);await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.nextAction,'rewrite');assert.equal(j.status,'targets');assert.equal(j.cachedReadId,first.id);assert.equal(j.reusedRead,20);assert.equal(j.found,2);assert.equal(f.c.memory.length,20);assert.match(f.x.jointMemoryCardHTML(f.c,{jointMemoryId:j.id}),/待整理|整理对象/);assert(!f.x.jointMemoryCardHTML(f.c,{jointMemoryId:j.id}).includes('只查阅，记忆保持原样'));
 });
 test(label+': showing already selected memories posts their real card without another model call or scan',async()=>{
  const f=jointFixture(read(file));const source=await f.x.jointMemoryStart('r','看全部',{action:'read'});const run=f.x.chatAPI;f.x.chatAPI=async ms=>{const batch=JSON.parse(ms[1].content);return JSON.stringify({items:batch.map(p=>({id:p.id,matched:p.text.includes('琐事'),decision:'keep',reason:'这条重复表达可以精简'}))});};jointMemoryDecided(f,'把啰嗦的整理一下，先让我看哪些','rewrite');await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.status,'targets');const jobs=f.x.jointMemoryState(f.c).jobs.length,before=f.messages.length;
  f.x.chatAPI=async()=>{throw new Error('展示候选不应该请求模型');};const plan=f.x.jointMemoryRoleTake(f.c,'我把刚才筛出的候选发给你看。\n[展示记忆候选|上一张]','把那几条重复的发给我看');assert.equal(plan.items.length,1);assert.equal(await f.x.jointMemoryRoleRun(plan),true);assert.equal(f.messages.length,before+1);assert.equal(f.messages.at(-1).jointMemoryId,j.id);assert.equal(f.x.jointMemoryState(f.c).jobs.length,jobs);assert.equal(f.c.memory.length,2);
 });
 test(label+': status distinguishes read-only completion from selected targets and actual rewriting',async()=>{
  const f=jointFixture(read(file));const job=await f.x.jointMemoryStart('r','看全部',{action:'read'});const prompt=f.x.jointMemoryChatPrompt(f.c);assert.match(prompt,/没有.*候选|尚未.*候选|未生成.*候选/);assert.match(prompt,/不能.*标记|不得.*标记/);assert.match(f.x.jointMemoryCardHTML(f.c,{jointMemoryId:job.id}),/未整理|没有整理|尚未整理/);assert.match(prompt,/展示记忆候选/);
 });
}

for(const [label,file] of BUNDLES){
 test(label+': a single-memory search stops at its first confirmed match and returns only that record',async()=>{
  const f=jointFixture(read(file));f.c.memory=Array.from({length:73},(_,i)=>i===55?'蓝色雨伞放在南山书店，特定的准确记录':'别的日常记忆'+i);let calls=0;
  f.x.chatAPI=async ms=>{calls++;const batch=JSON.parse(ms[1].content);return JSON.stringify({items:batch.map(p=>({id:p.id,matched:p.text.includes('南山书店'),decision:'keep',reason:'原文明确提到蓝色雨伞与南山书店'}))});};
  jointMemoryDecided(f,'找那一条蓝色雨伞放在南山书店的记忆，找到了给我看','read');await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.status,'viewed');assert.equal(j.rows.length,1);assert.equal(j.total,1);assert.equal(j.found,1);assert(j.rows[0].text.includes('南山书店'));assert.equal(calls,1,'本地相关性排序后首批找到，不继续扫剩余批次');assert.equal(f.messages.filter(m=>m.type==='jointmemory').length,1);assert.equal(f.c.memory.length,73);
 });
 test(label+': a precise timestamp retrieves cached original evidence, preserves ambiguity and never floods ordinary chat',async()=>{
  const f=jointFixture(read(file)),at=Date.UTC(2026,10,26,2,24,34);f.x.roleTimeParts=ts=>{const d=new Date(ts);return{year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds(),zone:'UTC'};};f.c.memory=[{id:'a',text:'第一条准确原文：南山书店蓝色雨伞',ts:at},{id:'b',text:'同一时间的另一条独立原文',ts:at},{id:'c',text:'绝不能混进来的其他时间原文',ts:at+1000}];await f.x.jointMemoryStart('r','查看全部记忆',{action:'read'});
  const normal=f.x.jointMemoryChatPrompt(f.c,'早上好');assert(!normal.includes('第一条准确原文'));const prompt=f.x.jointMemoryChatPrompt(f.c,'2026/11/26 02:24:34这条为什么不让删？');assert(prompt.includes('第一条准确原文'));assert(prompt.includes('同一时间的另一条独立原文'));assert(!prompt.includes('绝不能混进来的'));assert.match(prompt,/不等于.*否决|未作.*删除决定|尚未.*删除/);
  const before=f.calls.length,plan=f.x.jointMemoryRoleTake(f.c,'这个时间有两条，我把它们发给你辨认。\n[定位记忆|2026/11/26 02:24:34]','这条是哪条');assert.equal(plan.items.length,1);await f.x.jointMemoryRoleRun(plan);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.rows.length,2);assert.equal(j.lookup,true);assert.equal(f.calls.length,before);assert.equal(f.c.memory.length,3);
 });
 test(label+': read-only keep receipts are never presented as a character veto of deletion',async()=>{
  const f=jointFixture(read(file)),j=await f.x.jointMemoryStart('r','只看全部，不处理',{action:'read'});f.x.jointMemoryDetails('r',j.id);let html='';f.x.openModal=x=>html=x;f.x.jointMemoryDetails('r',j.id);assert(!html.includes('>同意删除</button>'));assert(!html.includes('>决定保留</button>'));assert.match(html,/尚未.*删除|未作.*删除/);
 });
}

for(const [label,file] of BUNDLES){
 test(label+': a role accepting an explicitly confirmed pair rewrites only that pair instead of selecting all again',async()=>{
  const f=jointRewriteFixture(read(file));f.c.memory.push({id:'untouched',text:'另一个未选对象，完整原文必须保留',ts:12347});jointMemoryDecided(f,'请把所有记忆重写一下','rewrite');await new Promise(setImmediate);const selected=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(selected.status,'targets');selected.rows[2].matched=false;selected.found=2;const ids=Array.from(selected.rows.filter(r=>r.matched),r=>r.id);const before=f.c.memory[2].text;
  jointMemoryDecided(f,'就是这两条，请现在精简整理，先给我看稿不覆盖','rewrite');await new Promise(setImmediate);const result=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(result.action,'rewrite');assert.equal(result.status,'ready');assert.equal(result.total,2);assert.deepEqual(Array.from(result.rows,r=>r.id),ids);assert.equal(f.c.memory[2].text,before);assert.equal(f.c.memory.length,3);
 });
 test(label+': a changed cached memory never silently falls back to a new whole-library scan',async()=>{
  const f=jointFixture(read(file));await f.x.jointMemoryStart('r','查看所有',{action:'read'});const count=f.calls.length;f.c.memory[0]='后来修改的新内容';jointMemoryDecided(f,'把啰嗦的筛出来','rewrite');await new Promise(setImmediate);assert.equal(f.calls.length,count);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(f.c.memory[0],'后来修改的新内容');
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': precise-result cards stay small and an approved pair shows only its completed rewrites',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry);await page.evaluate(()=>{const c=getC(cur().id);c.memory=Array.from({length:73},(_,i)=>({id:'other-'+i,text:'其他生活记录'+i,ts:Date.UTC(2026,10,1,12)}));c.memory[55]={id:'one',text:'南山书店的蓝色雨伞和看雪记录',ts:Date.UTC(2026,10,26,2,24,34)};c.memory[30]={id:'pair-a',text:'北山银色围巾看雪；啰嗦重复重复重复重复重复',ts:Date.UTC(2025,11,24,12)};c.memory[60]={id:'pair-b',text:'北山银色围巾每年一起看雪；啰嗦重复重复重复重复重复',ts:Date.UTC(2025,11,24,13)};c.summaries=[];S.offline[c.id].memory=[];S.cohabitation.homes[c.id].summaries=[];window.untouchedMemory=JSON.stringify(c.memory.filter(x=>!x.id.startsWith('pair-')));jointMemoryPreviewAsk('找那一条南山书店蓝色雨伞的记忆，找到给我看。');});await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.searchFinished);assert.equal(apiCalls.filter(x=>x.memory).length,1);assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).rows.length),1);await page.locator('.joint-memory-card').last().getByRole('button',{name:'查看共同记忆详情'}).click();assert.equal(await page.locator('.jm-detail-list article').count(),1);await page.getByRole('button',{name:'关闭',exact:true}).click();
 await page.evaluate(()=>jointMemoryPreviewAsk('把北山银色围巾的那两条啰嗦记忆整理精简，先给我确认是哪两条。'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='targets');const selected=await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).rows.map(r=>r.originalId));assert.deepEqual(selected.sort(),['pair-a','pair-b']);await page.locator('.joint-memory-card').last().getByRole('button',{name:'确认这 2 条，整理并覆盖',exact:true}).click();await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');assert.deepEqual(await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{total:j.total,rewritten:j.rewritten,unchanged:untouchedMemory===JSON.stringify(c.memory.filter(x=>!x.id.startsWith('pair-'))),count:c.memory.length};}),{total:2,rewritten:2,unchanged:true,count:73});assert.match(await page.locator('.joint-memory-card').last().innerText(),/已整理 2 条记忆/);if(await page.locator('.jm-modal').isVisible())await page.getByRole('button',{name:'关闭',exact:true}).click();
 for(const width of [320,430]){await page.setViewportSize({width,height:760});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));const box=await page.locator('.jm-card-face').last().boundingBox();assert(box.width<width&&box.height<280);await page.locator('.joint-memory-card').last().getByRole('button',{name:'查看共同记忆详情'}).click();assert.equal(await page.locator('.jm-detail-list article').count(),2);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.getByRole('button',{name:'关闭',exact:true}).click();}
 if(process.env.NORTH_JOINT_PROOF&&entry===PRIV_DIR+'index.html'){await page.setViewportSize({width:390,height:844});await page.locator('.joint-memory-card').last().screenshot({path:'.codex_tmp/joint-memory-card.png',animations:'disabled'});}assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES)test(label+': an explicit draft tool prepares each selected record without covering originals',async()=>{
 const f=jointRewriteFixture(read(file));jointMemoryDecided(f,'请把所有记忆重写一下','rewrite');await new Promise(setImmediate);const targets=f.x.jointMemoryState(f.c).jobs.at(-1),before=JSON.stringify(f.c.memory);const p=f.x.jointMemoryRoleTake(f.c,'我愿意先把这两条分别整理成稿给你看。\n[准备记忆整理稿|上一张]','就是这两条，先给我看整理稿，不覆盖');assert.equal(p.items.length,1);assert.equal(await f.x.jointMemoryRoleRun(p),true);await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.notEqual(j.id,targets.id);assert.equal(j.action,'rewrite');assert.equal(j.status,'ready');assert.equal(j.total,2);assert.equal(j.userApproved,false);assert.equal(JSON.stringify(f.c.memory),before);
});

for(const [label,file] of BUNDLES)test(label+': explicit followup can see the two actual drafts while ordinary chat never receives their audit',async()=>{
 const f=jointRewriteFixture(read(file));jointMemoryDecided(f,'请把所有记忆重写一下','rewrite');await new Promise(setImmediate);const target=f.x.jointMemoryState(f.c).jobs.at(-1);f.x.jointMemoryConfirmRewrite('r',target.id,true);await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.status,'ready');const plain=f.x.jointMemoryChatPrompt(f.c,'我们聊聊今天的天气');assert(!plain.includes('重要约定：每年一起看雪'));assert(!f.x.jointMemoryChatPrompt(f.c,'这条消息内容可以吗？').includes('重要约定：每年一起看雪'));const specific=f.x.jointMemoryChatPrompt(f.c,'刚才这两条记忆整理后的内容是什么？');assert(specific.includes('重要约定：每年一起看雪'));assert(specific.includes('replacement'));assert(specific.includes(j.id));assert.equal(f.c.memory.length,2);
});

for(const [label,file] of BUNDLES)test(label+': a recent single-item manual read never replaces the complete cached scope',async()=>{
 const f=jointFixture(read(file));const full=await f.x.jointMemoryStart('r','查看全部',{action:'read'});await f.x.jointMemoryStart('r','只看选中的这一条',{ids:[full.rows[0].id],action:'read'});assert.equal(f.x.jointMemoryCachedRead(f.c).id,full.id);
});

// JOINT_MEMORY_BOUND_RECORD_V1: lookup -> rewrite must keep the displayed record identity.
function jointBoundFixture(code){
 const f=jointRewriteFixture(code);f.x.roleTimeParts=ts=>{const d=new Date(ts);return{year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:d.getUTCHours(),minute:d.getUTCMinutes(),second:d.getUTCSeconds(),zone:'UTC'};};
 f.c.memory=[{id:'flower',text:'喜欢郁金香；重复重复重复重复重复重复重复',ts:Date.UTC(2026,11,1)}];
 f.c.summaries=[{id:'child',text:'我们约定一起照顾孩子；重复重复重复重复重复重复重复',ts:Date.UTC(2026,10,15,17,28,53)}];return f;
}
for(const [label,file] of BUNDLES){
 for(const tool of ['准备记忆整理稿','整理共同记忆','确认记忆处理'])test(label+': bound lookup survives stale candidate for '+tool,async()=>{
  const f=jointBoundFixture(read(file)),all=f.x.jointMemoryCollect(f.c),flower=all.find(r=>r.originalId==='flower');
  await f.x.jointMemoryStart('r','先看花的记忆',{ids:[flower.id],action:'read',nextAction:'rewrite'});
  assert.equal(f.x.jointMemoryShowLookup(f.c,'2026/11/15 17:28:53'),true);
  const located=f.x.jointMemoryState(f.c).jobs.at(-1),before=JSON.stringify(f.c.memory);
  const plan=f.x.jointMemoryRoleTake(f.c,'我愿意整理刚才找到的这一条。\n['+tool+'|上一张]','这次对了，就是这条记忆，整理它，先给我看稿不覆盖');
  assert.equal(await f.x.jointMemoryRoleRun(plan),true);await new Promise(setImmediate);
  const result=f.x.jointMemoryState(f.c).jobs.at(-1);assert.notEqual(result.id,located.id);assert.equal(result.action,'rewrite');assert.equal(result.status,'ready');assert.equal(result.total,1);assert.equal(result.rows[0].originalId,'child');assert.equal(result.rows[0].id,located.rows[0].id);assert.equal(JSON.stringify(f.c.memory),before);assert.equal(f.c.summaries[0].text,located.rows[0].text);
 });
 test(label+': explicit month day overrides wrong model date and previous flower card',async()=>{
  const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/12/1');
  const plan=f.x.jointMemoryRoleTake(f.c,'我愿意定位。\n[定位记忆|2026/12/1]','找11月15日17:28:53那条记忆');
  assert.equal(await f.x.jointMemoryRoleRun(plan),true);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.total,1);assert.equal(j.rows[0].originalId,'child');
  const evidence=f.x.jointMemoryEvidence(f.c,'整理11月15日17:28:53这条记忆');assert(evidence.includes('一起照顾孩子'));assert(!evidence.includes('喜欢郁金香'));
 });
 test(label+': an explicit missing date never rewrites the last located record',async()=>{
  const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/12/1');const before=JSON.stringify([f.c.memory,f.c.summaries]),n=f.x.jointMemoryState(f.c).jobs.length;
  jointMemoryDecided(f,'整理2026/10/20这一条记忆，先给我看稿','rewrite');await new Promise(setImmediate);
  const jobs=f.x.jointMemoryState(f.c).jobs;assert(jobs.length===n||jobs.at(-1).total===0);assert.equal(JSON.stringify([f.c.memory,f.c.summaries]),before);assert(!jobs.slice(n).some(j=>j.rows.some(r=>r.originalId==='flower')));
 });
}

for(const [label,file] of BUNDLES){
 test(label+': single summary rewrites after one bounded schema repair without inventing consent',async()=>{
  const f=jointRewriteFixture(read(file));f.c.memory=[];f.c.summaries=[{id:'summary',text:'照顾孩子的重要约定；'+('重复表述'.repeat(90)),ts:Date.UTC(2026,10,15)}];const id=f.x.jointMemoryCollect(f.c)[0].id,run=f.x.chatAPI;let attempts=0;
  f.x.chatAPI=async(ms,opt)=>{if(ms[0].content.includes('本次整理重写')&&++attempts===1){const parts=JSON.parse(ms[1].content);return JSON.stringify({items:parts.map(p=>({id:p.id,decision:'rewrite',replacement:'照顾孩子的重要约定',reason:'保留约定，去掉重复'}))});}return run(ms,opt);};
  const original=f.c.summaries[0].text,j=await f.x.jointMemoryManualStart('r','整理选中的这一条，先看稿不覆盖',{ids:[id],action:'rewrite',userApproved:false});assert.equal(j.status,'ready');assert.equal(j.read,1);assert.equal(j.rows[0].verified,true);assert.equal(attempts,2);assert.equal(f.c.summaries[0].text,original);
 });
 test(label+': malformed receipts stop after one repair and expose only a safe diagnostic code',async()=>{
  const f=jointRewriteFixture(read(file)),before=JSON.stringify(f.c.memory);let n=0;f.x.chatAPI=async()=>{n++;return JSON.stringify({items:[{id:'wrong-id',matched:true,decision:'rewrite',reason:'private raw must not enter diagnostics',replacement:'draft'}]});};
  const j=await f.x.jointMemoryStart('r','整理所有',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'rewrite'});assert.equal(j.status,'failed');assert.equal(n,2);assert.match(j.protocolError,/ID/);assert.equal(JSON.stringify(f.c.memory),before);assert(!j.error.includes('private raw'));
 });
 test(label+': memory processing follows the selected auxiliary role model',async()=>{
  const f=jointRewriteFixture(read(file));f.c.model='aux';const run=f.x.chatAPI,options=[];f.x.chatAPI=async(ms,opt)=>{options.push(opt);return run(ms,opt);};await f.x.jointMemoryManualStart('r','查看选中的这一条',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'read'});assert(options.length>=2);assert(options.every(x=>x.aux===true));
 });
}

for(const [label,file] of BUNDLES){
 test(label+': same month-day ambiguity cannot silently rewrite one record',async()=>{
  const f=jointBoundFixture(read(file));f.c.summaries.push({...f.c.summaries[0],id:'other-year',ts:Date.UTC(2025,10,15,17,28,53)});f.x.jointMemoryShowLookup(f.c,'11月15日17:28:53');const card=f.x.jointMemoryState(f.c).jobs.at(-1),n=f.x.jointMemoryState(f.c).jobs.length;assert.equal(card.total,2);assert.equal(f.x.jointMemoryConfirmRewrite('r',card.id,true,'就是这一条，整理它'),false);assert.equal(f.x.jointMemoryState(f.c).jobs.length,n);
  f.x.jointMemoryShowLookup(f.c,'2026/11/15 17:28:53');const j=f.x.jointMemoryState(f.c).jobs.at(-1);f.c.summaries[0].text='后来新编辑';assert.equal(f.x.jointMemoryConfirmRewrite('r',j.id,true),false);assert.equal(f.c.summaries[0].text,'后来新编辑');
 });
 test(label+': explicit date does not expose unread originals or parse decimal speech',()=>{
  const f=jointBoundFixture(read(file));assert(!f.x.jointMemoryEvidence(f.c,'找11月15日那条记忆').includes('一起照顾孩子'));assert.equal(f.x.jointMemoryDateQuery('语速1.5倍'),null);
 });
 for(const mode of ['single','selected','all'])test(label+': full manual rewrite matrix preserves other records for '+mode,async()=>{
  const f=jointRewriteFixture(read(file));f.c.summaries=[{id:'sum',text:'去南山书店的约定；重复重复重复重复重复重复重复',ts:12348,custom:'metadata'}];f.state.cohabitation.homes.r.summaries=[{id:'home',text:'共同生活看雪的约定；重复重复重复重复重复重复重复',ts:12349,imp:4}];const all=f.x.jointMemoryCollect(f.c),ids=mode==='single'?[all[2].id]:mode==='selected'?[all[0].id,all[3].id]:all.map(r=>r.id);const j=await f.x.jointMemoryManualStart('r','请分别整理选中的记忆，我确认整理并覆盖，不愿改的保留原文',{ids,action:'rewrite',userApproved:true});assert.equal(j.status,'done');assert.equal(j.total,ids.length);assert(j.rewritten>0);assert.deepEqual(Array.from(j.rows,r=>r.id),Array.from(ids));const after=f.x.jointMemoryCollect(f.c);for(const r of all.filter(r=>!ids.includes(r.id)))assert(after.some(x=>x.fingerprint===r.fingerprint));for(const r of j.rows){const current=after.find(x=>x.originalId===r.originalId&&x.kind===r.kind);assert.equal(current.ts,r.ts);assert.equal(current.text,r.decision==='rewrite'?r.replacement:r.text);}
 });
}
for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': actual conversation keeps located summary through draft and save',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,entry);await page.evaluate(async()=>{const c=getC(cur().id);c.memory=[{id:'flower',text:'喜欢郁金香；重复重复重复重复重复重复重复',ts:Date.UTC(2026,11,1)}];c.summaries=[{id:'child',text:'一起照顾孩子的约定；重复重复重复重复重复重复重复',ts:Date.UTC(2026,10,15,17,28,53)}];S.settings.timeZone='UTC';S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];const id=jointMemoryCollect(c).find(r=>r.originalId==='flower').id;await jointMemoryStart(c.id,'花的候选',{ids:[id],action:'read',nextAction:'rewrite'});window.flowerBefore=JSON.stringify(c.memory);jointMemoryPreviewAsk('找2026/11/15那条记忆');});
 await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.lookup===true);const located=await page.evaluate(()=>{const j=jointMemoryState(getC(cur().id)).jobs.at(-1);return{id:j.id,record:j.rows[0].id,original:j.rows[0].originalId};});assert.equal(located.original,'child');
 await page.evaluate(()=>jointMemoryPreviewAsk('就是这条，精简整理，先给我看稿不覆盖'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='ready');assert.deepEqual(await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{bound:j.boundCardId,id:j.rows[0].id,original:j.rows[0].originalId,unchanged:j.rows[0].text===c.summaries[0].text,flower:flowerBefore===JSON.stringify(c.memory)};}),{bound:located.id,id:located.record,original:'child',unchanged:true,flower:true});
 if(await page.locator('.jm-modal').isVisible())await page.getByRole('button',{name:'关闭',exact:true}).click();await page.evaluate(()=>jointMemoryPreviewAsk('确认覆盖'));await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');assert.deepEqual(await page.evaluate(()=>{const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);return{rewritten:j.rewritten,original:j.rows[0].originalId,flower:flowerBefore===JSON.stringify(c.memory),saved:c.summaries[0].text===j.rows[0].replacement};}),{rewritten:1,original:'child',flower:true,saved:true});assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES){
 for(const sentence of ['我确认用这张卡里的整理稿覆盖原文，你也同意的话现在保存。','就按这个整理稿改吧','可以，保存吧'])test(label+': natural cover consent completes the existing draft: '+sentence,async()=>{
  const f=jointRewriteFixture(read(file)),j=await f.x.jointMemoryStart('r','先出稿不覆盖',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'rewrite'});assert.equal(j.status,'ready');const plan=f.x.jointMemoryRoleTake(f.c,'我也同意，现在保存。\n[确认记忆处理|上一张]',sentence);await f.x.jointMemoryRoleRun(plan);await new Promise(setImmediate);assert.equal(j.status,'done');assert.equal(j.rewritten,1);assert.equal(f.c.memory[0].text,j.rows[0].replacement);
 });
 for(const sentence of ['我没确认，为什么覆盖了？','不要覆盖，先给我看','你觉得可以覆盖吗？'])test(label+': ambiguous or negative cover consent never writes: '+sentence,async()=>{
  const f=jointRewriteFixture(read(file)),before=JSON.stringify(f.c.memory),j=await f.x.jointMemoryStart('r','先出稿',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'rewrite'}),plan=f.x.jointMemoryRoleTake(f.c,'先保留。\n[确认记忆处理|上一张]',sentence);await f.x.jointMemoryRoleRun(plan);await new Promise(setImmediate);assert.equal(j.status,'ready');assert.equal(JSON.stringify(f.c.memory),before);
 });
}

for(const [label,file] of BUNDLES)for(const target of ['上一张','explicit'])test(label+': role selected card identity works without fixed organize keywords '+target,async()=>{
 const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/11/15 17:28:53');const selected=f.x.jointMemoryState(f.c).jobs.at(-1),body=target==='explicit'?selected.id:target,plan=f.x.jointMemoryRoleTake(f.c,'我愿意把这段理得清楚些，先给你过目。\n[整理共同记忆|'+body+']','把刚找到的这段弄清爽一点，先让我瞧瞧');await f.x.jointMemoryRoleRun(plan);await new Promise(setImmediate);const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(j.action,'rewrite');assert.equal(j.status,'ready');assert.equal(j.boundCardId,selected.id);assert.equal(j.rows[0].originalId,'child');assert.equal(f.c.summaries[0].text,selected.rows[0].text);
});

for(const [label,file] of BUNDLES)test(label+': missing lookup and an older late result never reselect the previous record',async()=>{
 const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/12/1');assert.equal(f.x.jointMemoryShowLookup(f.c,'2026/10/20'),false);const n=f.x.jointMemoryState(f.c).jobs.length,before=JSON.stringify([f.c.memory,f.c.summaries]),p=f.x.jointMemoryRoleTake(f.c,'我准备出稿。\n[准备记忆整理稿|上一张]','就是这条，整理它');assert.equal(await f.x.jointMemoryRoleRun(p),false);assert.equal(f.x.jointMemoryState(f.c).jobs.length,n);assert.equal(JSON.stringify([f.c.memory,f.c.summaries]),before);
 const run=f.x.chatAPI;let release;f.x.chatAPI=ms=>new Promise(resolve=>{release=()=>resolve(run(ms));});const pending=f.x.jointMemoryStart('r','找花的记忆',{ids:[f.x.jointMemoryCollect(f.c).find(r=>r.originalId==='flower').id],action:'read',searchLimit:1});f.x.jointMemoryShowLookup(f.c,'2026/11/15');const selected=f.x.jointMemoryRoleCard(f.c,'上一张');release();await pending;assert.equal(f.x.jointMemoryRoleCard(f.c,'上一张').id,selected.id);assert.equal(selected.rows[0].originalId,'child');
});

// JOINT_MEMORY_REQUEST_SCOPE_V1: no autonomous writes or scope changes on display followups.
for(const [label,file] of BUNDLES){
 test(label+': no-user automatic event cannot create a memory task',async()=>{
  const f=jointRewriteFixture(read(file)),p=f.x.jointMemoryRoleTake(f.c,'我看看。\n[整理共同记忆|重复的记忆]','');
  await f.x.jointMemoryRoleRun(p);await new Promise(setImmediate);
  assert.equal(f.calls.length,0);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);assert.equal(p.items.length,0);
 });
 for(const speech of ['发卡片','宝宝发出来'])test(label+': display followup never searches another scope '+speech,async()=>{
  const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/11/15');
  const selected=f.x.jointMemoryRoleCard(f.c,'上一张'),n=f.x.jointMemoryState(f.c).jobs.length,before=f.calls.length,p=f.x.jointMemoryRoleTake(f.c,'好，我发。\n[筛选记忆候选|重复的记忆]',speech);
  await f.x.jointMemoryRoleRun(p);await new Promise(setImmediate);
  assert.equal(f.x.jointMemoryState(f.c).jobs.length,n);assert.equal(f.calls.length,before);assert.equal(f.messages.at(-1).jointMemoryId,selected.id);
 });
 test(label+': date organize target survives rendering without a running model context',async()=>{
  const f=jointBoundFixture(read(file));jointMemoryDecided(f,'整理2026/11/15那条总结','rewrite');
  const target=f.x.jointMemoryRoleCard(f.c,'上一张');assert.equal(target.status,'targets');f.x.jointMemoryCardHTML(f.c,{jointMemoryId:target.id});assert.equal(target.status,'targets');assert.equal(f.x.jointMemoryConfirmRewrite('r',target.id,true),true);await new Promise(setImmediate);assert.equal(f.x.jointMemoryState(f.c).jobs.at(-1).status,'ready');
 });
 test(label+': manual single rewrite pauses an old scan and is never discarded while busy',async()=>{
  const f=jointRewriteFixture(read(file));f.c.memory=Array.from({length:20},(_,i)=>({id:'m'+i,text:'记忆'+i+'重要约定；重复重复重复重复重复重复重复',ts:100+i}));
  const before=JSON.parse(JSON.stringify(f.c.memory)),run=f.x.chatAPI;let release,reads=0;
  f.x.chatAPI=ms=>{if(ms[0].content.includes('本次只查看')&&++reads===2)return new Promise(resolve=>{release=()=>resolve(run(ms));});return run(ms);};
  const previous=f.x.jointMemoryStart('r','原来的全部查阅',{action:'read'});await new Promise(setImmediate);assert(release);
  const old=f.x.jointMemoryState(f.c).jobs[0],id=f.x.jointMemoryCollect(f.c)[18].id,pending=f.x.jointMemoryManualStart('r','只整理手动选中的这一条，确认整理并覆盖',{ids:[id],action:'rewrite',userApproved:true});
  release();await previous;const j=await pending;assert(j,'手动请求不能在busy时被直接忽略');assert.equal(j.status,'done');assert.equal(j.total,1);assert.equal(j.rows[0].originalId,'m18');assert.equal(j.rewritten,1);assert.equal(old.status,'cancelled');assert.equal(old.read,8);
  for(let i=0;i<20;i++)if(i!==18)assert.equal(JSON.stringify(f.c.memory[i]),JSON.stringify(before[i]));
 });
}

for(const [label,file] of BUNDLES){
 for(const mode of ['selected','all'])test(label+': busy manual queue keeps exactly the selected scope '+mode,async()=>{
  const f=jointRewriteFixture(read(file)),run=f.x.chatAPI;let release,n=0,active=0,peak=0;
  f.x.chatAPI=async(ms,opt)=>{active++;peak=Math.max(peak,active);try{if(++n===1)await new Promise(resolve=>{release=resolve;});return await run(ms,opt);}finally{active--;}};
  const old=f.x.jointMemoryStart('r','先查阅全部',{action:'read'});await new Promise(setImmediate);
  const ids=f.x.jointMemoryCollect(f.c).slice(0,mode==='all'?2:1).map(r=>r.id),pending=f.x.jointMemoryManualStart('r','分别整理选中的记忆并覆盖，保留重要约定',{ids,action:'rewrite',userApproved:true});release();await old;const j=await pending;
  assert(j);assert.equal(j.status,'done');assert.equal(j.total,ids.length);assert.deepEqual(Array.from(j.rows,r=>r.id),Array.from(ids));assert.equal(peak,1);
 });
 for(const invalid of ['account','authorization','edited','cancel','superseded'])test(label+': waiting manual request never replays stale selection '+invalid,async()=>{
  const f=jointRewriteFixture(read(file)),run=f.x.chatAPI;let release,n=0;
  f.x.chatAPI=async(ms,opt)=>{if(++n===1)await new Promise(resolve=>{release=resolve;});return run(ms,opt);};
  f.x.closeModal=()=>{};const old=f.x.jointMemoryStart('r','旧查阅',{action:'read'});await new Promise(setImmediate);const ids=f.x.jointMemoryCollect(f.c).map(r=>r.id),pending=f.x.jointMemoryManualStart('r','整理第一条',{ids:[ids[0]],action:'rewrite',userApproved:true});let next;
  if(invalid==='account')f.setAccount('other');if(invalid==='authorization')f.x.jointMemoryState(f.c).epoch++;if(invalid==='edited')f.c.memory[0].text='这是等待期间的新编辑';if(invalid==='cancel')f.x.jointMemoryCancelManual('r');if(invalid==='superseded')next=f.x.jointMemoryManualStart('r','只整理第二条',{ids:[ids[1]],action:'rewrite',userApproved:true});
  release();await old;assert.equal(await pending,null);if(next){const j=await next;assert(j);assert.equal(j.rows[0].id,ids[1]);assert.equal(j.total,1);}else assert.equal(n,1);assert.equal(f.c.memory.length,2);
 });
 test(label+': manual selection can replace an undecided manual request without two model calls in flight',async()=>{
  const f=jointRewriteFixture(read(file)),run=f.x.chatAPI;let release,n=0,active=0,peak=0;
  f.x.chatAPI=async(ms,opt)=>{active++;peak=Math.max(peak,active);try{if(++n===1)await new Promise(resolve=>{release=resolve;});return await run(ms,opt);}finally{active--;}};
  const ids=f.x.jointMemoryCollect(f.c).map(r=>r.id),old=f.x.jointMemoryManualStart('r','先整理第一条',{ids:[ids[0]],action:'rewrite',userApproved:true});await new Promise(setImmediate);const pending=f.x.jointMemoryManualStart('r','改为只整理第二条',{ids:[ids[1]],action:'rewrite',userApproved:true});release();assert.equal(await old,null);const j=await pending;assert(j);assert.equal(j.rows[0].id,ids[1]);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(peak,1);
 });
 test(label+': a new topic is not replaced by a card display shortcut',async()=>{
  const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/11/15');const n=f.x.jointMemoryState(f.c).jobs.length,p=f.x.jointMemoryRoleTake(f.c,'我找花的记忆。\n[查阅共同记忆|郁金香]','给我看关于郁金香的记忆');await f.x.jointMemoryRoleRun(p);await new Promise(setImmediate);assert.equal(f.x.jointMemoryState(f.c).jobs.length,n+1);assert(f.calls.length>0);
 });
}

// Optional local import; HTTP remains controlled and the original archive is never written.
if(process.env.NORTH_JOINT_ARCHIVE_LOCAL)test('private archive local import: selected partner keeps exact single selected and all scopes',async()=>{
 const original=fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_LOCAL),archive=JSON.parse(original),cid=archive.couple?.cid;assert(archive.contacts.some(c=>c.id===cid));
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{for(const mode of ['single','selected','all']){const {page,errors}=await jointMemoryBrowserFixture(browser,PRIV_DIR+'index.html');
  await page.evaluate(({archive,cid})=>{S=archive;S.me.active='main';S.me.locked=false;S.settings.chat={base:'https://api.jm.test/v1',key:'test-only',model:'test'};S.settings.aux=Object.assign({},S.settings.chat);S.settings.chatRoutes=Array.from({length:4},()=>Object.assign({},S.settings.chat,{aux:Object.assign({},S.settings.aux)}));S.settings.chatRouteActive=0;S.settings.manualReplyScenes=Object.assign({},manualReplyScenes(),{wechat:true});S.settings.manualReply=true;jointMemoryPreviewActive=()=>false;go('chat',{id:cid});},{archive,cid});
  const result=await page.evaluate(async({cid,mode})=>{const c=getC(cid),all=jointMemoryCollect(c),chosen=jointMemoryDateRows(c,'2026/11/15 17:28:53').find(r=>r.kind==='onlineSummary'),ids=mode==='single'?[chosen.id]:mode==='selected'?[chosen.id,all.find(r=>r.kind==='cohab').id]:all.map(r=>r.id),before=new Map(all.map(r=>[r.id,r.fingerprint])),j=await jointMemoryManualStart(cid,'请分别精简选中的总结，保留重要事实，先给我看稿，不覆盖原文。',{ids,action:'rewrite',userApproved:false,modal:true});return{mode,cid,total:all.length,selected:ids.length,status:j?.status,read:j?.read,sameIds:!!j&&JSON.stringify(j.rows.map(r=>r.id))===JSON.stringify(ids),unchanged:jointMemoryCollect(c).every(r=>before.get(r.id)===r.fingerprint),protocolError:j?.protocolError||''};},{cid,mode});
  console.log('ARCHIVE_LOCAL',JSON.stringify(result));assert(result.selected>0);assert.equal(result.sameIds,true);assert.equal(result.read,result.selected);assert.equal(result.unchanged,true);assert(['ready','kept'].includes(result.status));assert.deepEqual(errors,[]);await page.close();
 }}finally{await browser.close();assert(fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_LOCAL).equals(original));}
});

// Opt-in with explicit approval for the original provider; no secrets or archive text in the log.
if(process.env.NORTH_JOINT_ARCHIVE_REAL)test('private archive real route: original selected partner manual single rewrite',async()=>{
 const original=fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_REAL),archive=JSON.parse(original),cid=archive.couple?.cid,c=archive.contacts.find(x=>x.id===cid);assert(c);const route=archive.settings.chatRoutes?.[c.chatRouteIndex]||archive.settings.chat,origin=new URL(route.base).origin;
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,PRIV_DIR+'index.html',{archiveOrigin:origin}),responses=[];page.on('response',async response=>{if(new URL(response.url()).origin!==origin)return;try{const j=await response.json(),m=j.choices?.[0]?.message;responses.push({status:response.status(),finish:j.choices?.[0]?.finish_reason,chars:String(m?.content||'').length,hasJSON:String(m?.content||'').includes('"items"'),hasInspect:String(m?.content||'').includes('"inspect"'),reasoningChars:String(m?.reasoning_content||'').length});}catch(_){responses.push({status:response.status()});}});
 await page.evaluate(({archive,cid})=>{S=archive;S.me.active='main';S.me.locked=false;jointMemoryPreviewActive=()=>false;S.settings.manualReplyScenes=Object.assign({},manualReplyScenes(),{wechat:true});S.settings.manualReply=true;go('chat',{id:cid});},{archive,cid});
 const target=await page.evaluate(cid=>{const c=getC(cid),all=jointMemoryCollect(c),row=jointMemoryDateRows(c,'2026/11/15 17:28:53').find(r=>r.kind==='onlineSummary');if(!row)throw Error('没有可复现的总结');window.archiveOriginalRows=JSON.stringify(all.map(r=>({id:r.id,fingerprint:r.fingerprint})));return{id:row.id,chars:row.text.length,kind:row.kind};},cid);
 const result=await page.evaluate(async({cid,id})=>{const j=await jointMemoryManualStart(cid,'请把手动选中的这一条总结精简一下，保留重要内容，先给我看整理稿，不覆盖其他条目。',{ids:[id],action:'rewrite',userApproved:false,modal:true});return j?{status:j.status,total:j.total,read:j.read,found:j.found,protocolError:j.protocolError||'',error:j.error||'',id:j.rows[0]?.id,verified:j.rows[0]?.verified,decision:j.rows[0]?.decision,originalsUnchanged:archiveOriginalRows===JSON.stringify(jointMemoryCollect(getC(cid)).map(r=>({id:r.id,fingerprint:r.fingerprint})))}:null;},{cid,id:target.id});
 const protocol=await page.evaluate(raws=>raws.map(raw=>{const text=String(raw||''),clean=roleMoodScopeText(roleStripReasoningBlocks(text),{mcpBudget:true});let parsed=false,cleanParsed=false,container='',error='';try{const j=jointMemoryJSON(text);parsed=true;container=Array.isArray(j)?'array':Object.keys(j).join(',');}catch(e){error=String(e.message).slice(0,120);}try{jointMemoryJSON(clean);cleanParsed=true;}catch(_){}let literal=false,literalError='',tags=[];try{jointMemoryLiteralReply(text);literal=true;}catch(e){literalError=String(e.message).slice(0,90);}tags=(text.match(/<\/?(?:memory-receipts|item|reason|replacement|missing|fact)\b[^>]*>/g)||[]).slice(0,12);let strict=false,position=null,ascii=[];const fenced=text.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');try{JSON.parse(fenced);strict=true;}catch(e){position=+(String(e.message).match(/position (\d+)/)||[])[1]||null;if(position)ascii=Array.from(fenced.slice(position-8,position+8),x=>x.charCodeAt(0)<128?x.charCodeAt(0):0);}return{chars:text.length,parsed,literal,literalError,tags,strict,position,ascii,cleanParsed,container,error,stripChanged:clean!==text.trim(),prefix:text.slice(0,12).replace(/[\u4e00-\u9fff]/g,'_')};}),page.archiveResponses||[]);console.log('ARCHIVE_REAL',JSON.stringify({result,responses,protocol}));assert(result,'角色未完成是否查看的决定');assert.equal(result.id,target.id);assert.equal(result.total,1);assert.equal(result.read,1);assert(['ready','kept'].includes(result.status));assert.equal(result.originalsUnchanged,true);if(process.env.NORTH_JOINT_PROOF){await page.setViewportSize({width:390,height:844});if(await page.locator('.jm-modal').isVisible())await page.getByRole('button',{name:'关闭',exact:true}).click();await page.locator('.joint-memory-card').last().screenshot({path:'.codex_tmp/joint-memory-card.png',animations:'disabled'});await page.evaluate(cid=>{const c=getC(cid),j=jointMemoryState(c).jobs.at(-1);jointMemoryDetails(cid,j.id);},cid);await page.locator('.jm-detail-list summary').first().click();await page.locator('.jm-modal').screenshot({path:'.codex_tmp/joint-memory-rewrite-preview.png',animations:'disabled'});const proof=await page.evaluate(cid=>{const j=jointMemoryState(getC(cid)).jobs.at(-1),r=j.rows[0];return{status:j.status,recordTime:r.clock||r.date,originalChars:r.text.length,draftChars:String(r.replacement||'').length,verified:r.verified,previewOnly:!j.userApproved};},cid);console.log('ARCHIVE_CARD_PROOF',JSON.stringify(proof));}assert.deepEqual(errors,[]);
 }finally{await browser.close();assert(fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_REAL).equals(original));}
});

for(const [label,file] of BUNDLES){
 test(label+': literal receipt preserves embedded quotes and keeps strict per-record consent',()=>{
  const f=jointRewriteFixture(read(file)),batch=[{id:'record@0',text:'约定'}],xml='<memory-receipts version="1"><item id="record@0" matched="true" decision="rewrite"><reason><![CDATA[保留"约定"，删掉重复表述]]></reason><replacement><![CDATA[他说"一起看雪"。\n明年继续。]]></replacement></item></memory-receipts>';
  const row=f.x.jointMemoryParse(xml,batch,'rewrite').get('record@0');assert.equal(row.replacement,'他说"一起看雪"。\n明年继续。');assert.equal(row.decision,'rewrite');
  for(const bad of [xml+xml,xml.replace('record@0','wrong'),xml.replace('matched="true"','matched="maybe"'),xml.replace('decision="rewrite"','decision="delete"'),xml.replace('</reason>','</reason><reason><![CDATA[多余决定]]></reason>')])assert.throws(()=>f.x.jointMemoryParse(bad,batch,'rewrite'));
 });
 test(label+': malformed quote response has one literal retry and no guessed rewrite',async()=>{
  const f=jointRewriteFixture(read(file)),run=f.x.chatAPI;let retries=0;
  f.x.chatAPI=async(ms,opt)=>{if(ms[0].content.includes('本次整理重写')){const batch=JSON.parse(ms[1].content);if(ms.length===2)return '{"items":[{"id":"'+batch[0].id+'","replacement":"他说"一起看雪""}]}';retries++;assert(ms.at(-1).content.includes('CDATA'));assert(!ms.at(-1).content.includes('<missing>'));return '<memory-receipts version="1">'+batch.map(p=>'<item id="'+p.id+'" matched="true" decision="keep"><reason><![CDATA[这条我想保留原文。]]></reason></item>').join('')+'</memory-receipts>';}return run(ms,opt);};
  const before=JSON.stringify(f.c.memory),j=await f.x.jointMemoryStart('r','先看整理稿',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'rewrite'});assert.equal(retries,1);assert.equal(j.status,'kept');assert.equal(j.read,1);assert.equal(JSON.stringify(f.c.memory),before);
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])for(const cancel of [false,true])test(entry+': actual manual busy UI keeps selection visible and cancellable '+cancel,async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{const {page,errors}=await jointMemoryBrowserFixture(browser,entry,{holdAtBatch:2});await page.evaluate(()=>{const c=getC(cur().id);c.memory=Array.from({length:20},(_,i)=>({id:'busy-'+i,text:'重要约定'+i+'；重复重复重复重复重复重复重复重复',ts:1700000000000+i}));c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];void jointMemoryStart(c.id,'原来的全部查阅',{action:'read'});});await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.read===8);
 await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();await page.getByRole('button',{name:'下一页',exact:true}).click();await page.locator('#jmSelection input').nth(8).check();await page.getByRole('button',{name:'请Ta整理并覆盖选中记忆',exact:true}).click();await page.locator('#cfmYes').click();await page.getByRole('heading',{name:'已接住这次选择',exact:true}).waitFor();
 assert.match(await page.locator('.jm-modal').innerText(),/选中的 1 条/);for(const width of [320,430]){await page.setViewportSize({width,height:760});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert((await page.locator('.jm-modal').boundingBox()).width<width);}
 if(cancel)await page.getByRole('button',{name:'取消这次等待',exact:true}).click();page.jointMemoryRelease();if(cancel){await page.waitForFunction(()=>!_jointMemoryRuns.size);assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),1);}else{await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).total),1);}
 assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs[0].read),8);assert.equal(await page.evaluate(()=>getC(cur().id).memory.length),20);assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES){
 test(label+': a spoken promise without an action asks the same role once before showing the exact card',async()=>{
  const f=jointBoundFixture(read(file)),run=f.x.chatAPI;f.x.setTimeout=setTimeout;let repairs=0;f.x.chatAPI=async(ms,opt)=>{if(ms[0].content.includes('本轮只补记忆动作')){repairs++;return '[定位记忆|2026/11/15 17:28:53]';}return run(ms,opt);};
  const p=f.x.jointMemoryRoleTake(f.c,'我找到了，给你看。','先生，把2026/11/15 17:28:53那条记忆找出来给我看，不要覆盖');f.messages.push({id:'delivered-promise',role:'assistant',type:'text',content:p.text});assert.equal(f.x.jointMemoryRoleQueue(p,true),true);await new Promise(r=>setTimeout(r,20));const j=f.x.jointMemoryState(f.c).jobs.at(-1);assert.equal(repairs,1);assert(j);assert.equal(j.lookup,true);assert.equal(j.rows[0].originalId,'child');assert.equal(j.action,'read');
 });
 test(label+': missing action recovery still lets the role decline and never scans introductions',async()=>{
  const f=jointBoundFixture(read(file));f.x.setTimeout=setTimeout;let repairs=0;f.x.chatAPI=async()=>{repairs++;return '[暂不处理记忆|我现在想陪你，不翻旧事]';};const p=f.x.jointMemoryRoleTake(f.c,'我先想想。','帮我找11月15日那条记忆');f.messages.push({id:'spoken',role:'assistant',type:'text',content:p.text});f.x.jointMemoryRoleQueue(p,true);await new Promise(r=>setTimeout(r,20));assert.equal(repairs,1);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
  for(const t of ['我做了一个记忆按钮，以后我们一起决定','今天的天气不错','我想知道记忆功能怎么用']){const p=f.x.jointMemoryRoleTake(f.c,'嗯，我在。',t);f.messages.push({id:t,role:'assistant',type:'text',content:p.text});assert.equal(f.x.jointMemoryRoleQueue(p,true),false);}assert.equal(repairs,1);
 });
}

for(const [label,file] of BUNDLES){
 test(label+': an explicit spoken refusal never triggers a second persuasion request',()=>{const f=jointBoundFixture(read(file)),p=f.x.jointMemoryRoleTake(f.c,'这会儿我不想翻旧事，先陪你说话。','帮我找那条记忆');f.messages.push({id:'refused',role:'assistant',type:'text',content:p.text});assert.equal(f.x.jointMemoryRoleQueue(p,true),false);assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);});
 test(label+': a newer user turn cancels a late missing-action decision',async()=>{const f=jointBoundFixture(read(file));f.x.setTimeout=setTimeout;f.messages.push({id:'old-user',role:'user',type:'text',content:'找11月15日的记忆'});let release;f.x.chatAPI=()=>new Promise(r=>{release=r;});const p=f.x.jointMemoryRoleTake(f.c,'我看看。','帮我找11月15日那条记忆');f.messages.push({id:'old-reply',role:'assistant',type:'text',content:p.text});f.x.jointMemoryRoleQueue(p,true);await new Promise(r=>setTimeout(r,10));assert(release);f.messages.push({id:'new-user',role:'user',type:'text',content:'先别找了'});release('[定位记忆|2026/11/15]');await new Promise(r=>setTimeout(r,10));assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);});
}

for(const [label,file] of BUNDLES)for(const decision of [true,false,'true'])test(label+': action decision uses a strict execute boolean '+decision,async()=>{const f=jointBoundFixture(read(file));f.x.setTimeout=setTimeout;f.x.chatAPI=async()=>JSON.stringify({execute:decision,action:'lookup',target:'2026/11/15 17:28:53'});const p=f.x.jointMemoryRoleTake(f.c,'我看看。','帮我找11月15日那条记忆');f.messages.push({id:'spoken',role:'assistant',type:'text',content:p.text});f.x.jointMemoryRoleQueue(p,true);await new Promise(r=>setTimeout(r,20));assert.equal(f.x.jointMemoryState(f.c).jobs.length,decision===true?1:0);});

for(const [label,file] of BUNDLES)test(label+': organization never opens details automatically at start or completion',async()=>{const f=jointRewriteFixture(read(file));let opened=0;f.x.jointMemoryDetails=()=>{opened++;};const j=await f.x.jointMemoryManualStart('r','精简这一条，先给我看稿，不覆盖',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'rewrite',userApproved:false,modal:true});assert.equal(j.status,'ready');assert.equal(opened,0);f.x.jointMemoryDetails('r',j.id);assert.equal(opened,1);});

for(const [label,file] of BUNDLES)test(label+': natural request openings do not turn narration into memory operations',()=>{const f=jointBoundFixture(read(file));for(const t of ['先生，先把11月15日那条记忆找出来','能不能帮我找关于看雪的记忆','可以把这条记忆精简一下吗','我想让你整理我们的记忆','麻烦你看看那条记忆'])assert.equal(f.x.jointMemoryExplicitAction(f.c,t),true,t);for(const t of ['先生，我今天查了记忆，感觉很感慨','我做了一个记忆按钮，以后一起决定','今天聊聊天就好'])assert.equal(f.x.jointMemoryExplicitAction(f.c,t),false,t);});

for(const [label,file] of BUNDLES)test(label+': an existing memory focus cannot turn a photo or message request into memory work',()=>{const f=jointBoundFixture(read(file));f.x.jointMemoryShowLookup(f.c,'2026/11/15');for(const t of ['这张照片帮我保留','把这条消息精简一下','刚才那条新闻整理一下'])assert.equal(f.x.jointMemoryExplicitAction(f.c,t),false,t);assert.equal(f.x.jointMemoryExplicitAction(f.c,'就是刚才这条记忆，整理一下'),true);});


// 真实点击、实际存储和无预览重开；默认模型回包受控，避免把用户存档当测试资料。
// 可选原接口只发送角色人设与下列虚构记忆，不加载真实聊天或真实记忆。
async function jointManualPersistenceScenario(browser,entry,mode,opt={}){
 const {page,errors}=await jointMemoryBrowserFixture(browser,entry,opt);
 try{
  const before=await page.evaluate(opt=>{
   const c=getC(cur().id);
   c.memory=[{id:'snow',text:'每年一起到南山看雪；这一约定在笔记里反复写过，又重复记了一遍，重要的是每年一起去南山看雪。',ts:Date.UTC(2025,11,24,12),imp:5},{id:'keep',text:'保留原文：我不想改这句约定，已经表达得很清楚。',ts:Date.UTC(2026,1,2,9),imp:4}];
   c.summaries=[{id:'book',text:'四月十日一起去青禾书店，约好下次带蓝色雨伞；书店和雨伞的事重复记了很多遍，又记了一遍相同内容。',ts:Date.UTC(2026,3,10,8),custom:'preserve-metadata'}];
   S.cohabitation.homes[c.id].summaries=[{id:'home',text:'一起在家做晚饭，约定周六轮流洗碗；轮流洗碗这个约定写了一次，后来又重复写了相同的话。',ts:Date.UTC(2026,5,12,10),imp:4}];
   S.offline[c.id].memory=[{id:'walk',text:'公园散步后说好八点回家；八点回家的约定反复说了三遍，记录中又重复了一遍相同的意思。',ts:Date.UTC(2026,6,15,10)}];
   S.offline[c.id].history=[];c.aiMemoryImports=[];delete c.summary;
   if(opt.role){c.name=opt.role.name;c.persona=opt.role.persona;c.callme='测试者';c.model=opt.role.model;c.chatRouteIndex=0;S.settings.chat=opt.route;S.settings.aux=opt.route.aux||opt.route;S.settings.chatRoutes=[opt.route];S.settings.chatRouteActive=0;}
   // 关闭预览专用的假保存，Apply必须经过原saveNowAsync；NORTH_PREVIEW只抑制其它自动写入。
   jointMemoryPreviewActive=()=>false;
   jointMemoryManage(c.id);
   return {cid:c.id,rows:jointMemoryCollect(c).map(r=>({id:r.id,kind:r.kind,originalId:r.originalId,text:r.text,ts:r.ts,fingerprint:r.fingerprint}))};
  },{role:opt.role,route:opt.route});
  const chosen=mode==='single'?before.rows.filter(r=>r.originalId==='book'):mode==='selected'?before.rows.filter(r=>['snow','home'].includes(r.originalId)):before.rows;
  if(mode==='all')await page.getByRole('button',{name:'全选当前 5 条',exact:true}).click();
  else for(const row of chosen)await page.locator('.jm-select').filter({hasText:row.text.slice(0,25)}).locator('input[type=checkbox]').check();
  await page.getByRole('button',{name:'请Ta整理并覆盖选中记忆',exact:true}).click();
  await page.locator('#cfmNo').click();
  assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0,'取消确认不能启动整理');
  await page.getByRole('button',{name:'请Ta整理并覆盖选中记忆',exact:true}).click();
  await page.locator('#cfmYes').click();
  await page.waitForFunction(()=>{const j=jointMemoryState(getC(cur().id)).jobs.at(-1);return window.__jointArchiveNetworkFailure||j&&j.status!=='reading'&&j.status!=='applying';},null,{timeout:240000});
  assert.deepEqual(page.archiveNetworkErrors||[],[],'原模型接口连接失败，本次不算整理验证通过');
  const result=await page.evaluate(()=>{
   const c=getC(cur().id),j=jointMemoryState(c).jobs.at(-1);
   return {status:j.status,total:j.total,read:j.read,rewritten:j.rewritten,kept:j.kept,protocolError:j.protocolError||'',closed:!document.querySelector('[data-jm-progress]'),rows:j.rows.map(r=>({id:r.id,kind:r.kind,originalId:r.originalId,ts:r.ts,decision:r.decision,verified:r.verified,replacement:r.replacement||'',text:r.text,result:r.result})),current:jointMemoryCollect(c).map(r=>({id:r.id,kind:r.kind,originalId:r.originalId,ts:r.ts,text:r.text,fingerprint:r.fingerprint}))};
  });
  console.log('MANUAL_PERSIST_RECEIPT',JSON.stringify({mode,realModel:!!opt.archiveOrigin,status:result.status,total:result.total,read:result.read,rewritten:result.rewritten,kept:result.kept,protocolError:result.protocolError,decisions:result.rows.map(r=>({originalId:r.originalId,decision:r.decision,verified:r.verified,result:r.result}))}));
  assert.equal(result.status,'done',JSON.stringify({status:result.status,protocolError:result.protocolError,mode}));
  assert.equal(result.total,chosen.length);assert.equal(result.read,chosen.length);
  assert.equal(result.closed,true,'完成不能自动打开整理详情');
  assert.deepEqual(result.rows.map(r=>r.id),chosen.map(r=>r.id),'操作只包含实际勾选的对象');
  assert(result.rewritten>0,'整理不能只返回空结果或假完成');
  for(const row of before.rows){
   const current=result.current.find(r=>r.kind===row.kind&&r.originalId===row.originalId);assert(current,'保存后仍是同来源同原始ID的记录');assert.equal(current.ts,row.ts);
   const receipt=result.rows.find(r=>r.id===row.id);
   if(receipt?.decision==='rewrite'){assert(receipt.verified);assert.equal(current.text,receipt.replacement);assert.equal(receipt.result,'已整理并覆盖');}
   else assert.equal(current.fingerprint,row.fingerprint,'未选中或角色保留的原文不变');
  }
  if(await page.locator('.jm-modal').isVisible())await page.getByRole('button',{name:'关闭',exact:true}).click();
  await page.locator('.joint-memory-card').last().getByRole('button',{name:'查看共同记忆详情',exact:true}).click();
  assert.equal(await page.locator('.jm-detail-query').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const receiptId=await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).id);
  await page.goto('http://joint-memory.test/'+encodeURI(entry));
  await page.waitForFunction(()=>window.__northBootReady,null,{timeout:60000});
  const reopened=await page.evaluate(({cid,jid})=>{
   const c=getC(cid),j=c&&jointMemoryState(c).jobs.find(j=>j.id===jid);
   if(!c)return null;
   return {status:j?.status,rows:jointMemoryCollect(c).map(r=>({id:r.id,kind:r.kind,originalId:r.originalId,ts:r.ts,text:r.text,fingerprint:r.fingerprint})),rewritten:j?.rewritten,card:msgs(cid).some(m=>m.type==='jointmemory'&&m.jointMemoryId===jid)};
  },{cid:before.cid,jid:receiptId});
  assert(reopened,'重开后能找到同一角色');assert.equal(reopened.status,'done');assert.deepEqual(reopened.rows,result.current);assert.equal(reopened.rewritten,result.rewritten);assert.equal(reopened.card,true,'重开后结果卡仍在聊天中');
  assert.deepEqual(errors,[]);
  console.log('MANUAL_PERSIST',JSON.stringify({entry,mode,realModel:!!opt.archiveOrigin,selected:chosen.length,rewritten:result.rewritten,kept:result.kept,sameScope:true,reopened:true,detailsStayedClosed:result.closed}));
 }finally{await page.close();}
}
for(const entry of ['小手机.html',PRIV_DIR+'index.html'])for(const mode of ['single','selected','all'])test(entry+': manual checkbox organization really saves and reopens '+mode,async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{await jointManualPersistenceScenario(browser,entry,mode);}finally{await browser.close();}
});
if(process.env.NORTH_JOINT_ARCHIVE_FICTION)test('private original role real provider: manual fictional single selected all save and reopen',async()=>{
 const original=fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_FICTION),archive=JSON.parse(original),role=archive.contacts.find(c=>c.id===archive.couple?.cid);assert(role);
 const route=archive.settings.chatRoutes?.[role.chatRouteIndex]||archive.settings.chat,origin=new URL(route.base).origin;
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{for(const mode of ['single','selected','all'])await jointManualPersistenceScenario(browser,PRIV_DIR+'index.html',mode,{archiveOrigin:origin,role:{name:role.name,persona:role.persona,model:role.model},route});}
 finally{await browser.close();assert(fs.readFileSync(process.env.NORTH_JOINT_ARCHIVE_FICTION).equals(original));}
});


for(const [label,file] of BUNDLES){
 test(label+': actual deletion receipt answers the short why did you disagree followup',async()=>{
  const f=jointFixture(read(file));f.c.memory=['重要约定：虚构的冬天雪景'];
  const j=await f.x.jointMemoryStart('r','协商删除这条虚构约定',{action:'review',userApproved:true});
  assert.equal(j.status,'kept');const prompt=f.x.jointMemoryChatPrompt(f.c,'你为啥不同意，');
  assert.match(prompt,/虚构的冬天雪景/);assert.match(prompt,/这个约定我想留下/);assert.match(prompt,/想保留/);
  assert(!f.x.jointMemoryChatPrompt(f.c,'早上好').includes('虚构的冬天雪景'));
 });
 test(label+': autonomous read-only receipt returns actual decisions to the same reply without creating another job',async()=>{
  const f=jointFixture(read(file));const j=await f.x.jointMemoryStart('r','协商删除琐事',{action:'review',userApproved:true});
  const before=JSON.stringify(f.c.memory),calls=f.calls.length;
  const reply=await f.x.jointMemoryUseReceiptTool(f.c,`等我看看。\n[查看记忆卡片|${j.id}]`,'我在这儿。',()=>true,async receipt=>{
   assert.equal(receipt.cardId,j.id);assert.equal(receipt.deleted,1);assert(receipt.rows.some(r=>r.text.includes('午饭')&&r.result==='已删除'&&r.decision==='同意删除'));
   assert(receipt.rows.some(r=>r.reason==='这个约定我想留下'&&r.decision==='想保留'));
   return '午饭那条已经删了，看雪的约定我想留着。';
  });
  assert.match(reply,/午饭那条已经删了/);assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);assert.equal(f.calls.length,calls);assert.equal(JSON.stringify(f.c.memory),before);
 });
 test(label+': same-card delete rejects questions and an ambiguous singular approval',async()=>{
  const f=jointFixture(read(file));f.c.memory=['虚构琐事甲','虚构琐事乙'];const j=await f.x.jointMemoryStart('r','先商量两条记忆',{action:'review'});
  for(const t of ['你也同意删除这些吗？','这条我同意删除','我同意删除这些吗','我还没决定是否同意删除这些']){
   await f.x.jointMemoryRoleRun(f.x.jointMemoryRoleTake(f.c,`我愿意。\n[确认记忆处理|${j.id}]`,t));await new Promise(setImmediate);
   assert.equal(j.status,'ready',t);assert.equal(f.c.memory.length,2,t);
  }
  await f.x.jointMemoryRoleRun(f.x.jointMemoryRoleTake(f.c,`我愿意。\n[确认记忆处理|${j.id}]`,'我同意删除这两条'));await new Promise(setImmediate);
  assert.equal(j.deleted,2);
 });
 test(label+': concurrent confirmation cannot replace the completed deletion count',async()=>{
  const f=jointFixture(read(file));const j=await f.x.jointMemoryStart('r','商量琐事记忆',{action:'review'});const confirms=[],writes=[];
  f.x.uiConfirm=()=>new Promise(done=>confirms.push(done));f.x.saveNowAsync=()=>new Promise(done=>writes.push(done));
  const first=f.x.jointMemoryApply('r',j.id,false),second=f.x.jointMemoryApply('r',j.id,false);confirms[0](true);await new Promise(setImmediate);confirms[1](true);await new Promise(setImmediate);
  writes.forEach(done=>done(true));await Promise.all([first,second]);assert.equal(writes.length,1);assert.equal(j.deleted,1);assert.equal(f.c.memory.length,1);
 });
 test(label+': read-only lookup preserves alternatives already confirmed in the same batch',async()=>{
  const f=jointFixture(read(file));f.c.memory=['虚构记忆甲','虚构记忆乙','虚构记忆丙'];
  f.x.chatAPI=async ms=>JSON.stringify({items:JSON.parse(ms[1].content).map(r=>({id:r.id,matched:true,decision:'keep',reason:'这条与本次主题有关'}))});
  const j=await f.x.jointMemoryStart('r','帮我找那条虚构记忆',{action:'read',searchLimit:1});assert.equal(j.found,3);assert.equal(j.rows.length,3);assert.equal(j.examinedCount,3);
 });
}


for(const [label,file] of BUNDLES){
 test(label+': natural exact deletion lets the role decide in one operation and honors a veto',async()=>{
  for(const [text,keep] of [['琐事：隔离测试买牛奶',false],['重要约定：隔离测试一起看雪',true]]){
   const f=jointFixture(read(file));f.c.memory=[text,'无关内容'];
   const lookup=await f.x.jointMemoryStart('r','先定位候选',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'read'});
   const calls=f.calls.length;
   const reply=await f.x.jointMemoryUseReceiptTool(f.c,'[商量删除记忆|上一张]','把刚才那条删掉',()=>true,async receipt=>{
    assert.notEqual(receipt.cardId,lookup.id);assert.equal(receipt.rows.length,1);assert.equal(receipt.rows[0].text,text);assert.equal(receipt.deleted,keep?0:1);return keep?'这条我想留着。':'这条已经删除。';
   });
   assert.equal(reply,keep?'这条我想留着。':'这条已经删除。');assert.equal(f.calls.length-calls,1,'one separate read-and-decide call');
   assert.deepEqual(f.c.memory,keep?[text,'无关内容']:['无关内容']);
  }
 });
 test(label+': ambiguous natural deletion returns candidates and stale natural deletion cannot write',async()=>{
  const f=jointFixture(read(file));f.c.memory=['隔离测试甲','隔离测试乙'];
  const j=await f.x.jointMemoryStart('r','定位候选',{action:'read'}),calls=f.calls.length;
  await f.x.jointMemoryUseReceiptTool(f.c,'[商量删除记忆|上一张]','把刚才那条删掉',()=>true,async receipt=>{assert.equal(receipt.cardId,j.id);assert.equal(receipt.needsSelection,true);assert.equal(receipt.rows.length,2);return '你是指哪一条？';});
  assert.equal(f.calls.length,calls);assert.equal(f.c.memory.length,2);
  let release;f.x.chatAPI=ms=>new Promise(done=>{release=()=>done(JSON.stringify({items:JSON.parse(ms[1].content).map(r=>({id:r.id,matched:true,decision:'delete',reason:'同意'}))}));});
  f.messages.push({id:'initial',role:'user',type:'text',content:'删除「隔离测试甲」那条记忆'});
  const run=f.x.jointMemoryUseReceiptTool(f.c,'[商量删除记忆|用户说的记录]','删除「隔离测试甲」那条记忆',()=>true,async()=>{assert.fail('stale tool should not respond');});
  f.messages.push({id:'later',role:'user',type:'text',content:'先算了'});release();assert.equal(await run,'');assert.equal(f.c.memory.length,2);
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': role uses a receipt autonomously in real chat and can retain a record without another confirmation',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright'),browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry,{receiptTurn:true});
  const jobId=await page.evaluate(async()=>{const c=getC(cur().id),row=jointMemoryCollect(c).find(r=>r.text.includes('雪'));return (await jointMemoryStart(c.id,'查看这条约定',{ids:[row.id],action:'read'})).id;});
  const initial=apiCalls.length;
  await page.evaluate(()=>jointMemoryPreviewAsk('好，我在听。'));
  await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content==='我找到了这条记忆。'),null,{timeout:15000});
  assert.equal(apiCalls.length-initial,2,'one normal response and one continuation after the role chooses the receipt tool');
  assert.equal(apiCalls.at(-1).receipt.cardId,jobId);assert.equal(apiCalls.at(-1).receipt.rows[0].decision,'仅查阅');
  assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),1);
  await page.evaluate(()=>jointMemoryPreviewAsk('把刚才那条删掉'));
  await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content==='看雪的那条，我想留下。'),null,{timeout:15000});
  const result=apiCalls.at(-1).receipt;assert.equal(result.deleted,0);assert.equal(result.rows[0].decision,'想保留');assert.equal(result.rows[0].reason,'这段对我很珍贵，我想留下');
  assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),13);
  assert.equal(await page.locator('#cfm.show').count(),0);
  await page.evaluate(id=>jointMemoryDetails(cur().id,id),result.cardId);
  const modal=page.locator('.jm-receipt-modal');assert.equal(await modal.locator('footer, .jm-filter').count(),0);
  assert(await modal.getByText('想保留',{exact:true}).isVisible());assert(await modal.getByText('这段对我很珍贵，我想留下',{exact:true}).isVisible());
  await modal.locator('summary').click();assert(await modal.locator('.jm-original').isVisible());assert(!await modal.locator('.jm-excerpt').isVisible());
  for(const width of [320,390,430]){await page.setViewportSize({width,height:844});assert(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1));}
  await modal.getByRole('button',{name:'关闭',exact:true}).click();
  await page.evaluate(()=>{const c=getC(cur().id),row=jointMemoryCollect(c).find(r=>r.text.includes('午饭'));assertLookup(row.clock);function assertLookup(clock){if(!jointMemoryShowLookup(c,clock))throw Error('隔离定位失败');}});
  await page.evaluate(()=>jointMemoryPreviewAsk('把刚才那条删掉'));
  await page.waitForFunction(()=>msgs(cur().id).some(m=>m.role==='assistant'&&m.content==='那条已经删掉了。'),null,{timeout:15000});
  assert.equal(apiCalls.at(-1).receipt.deleted,1);
  assert.equal(await page.evaluate(()=>jointMemoryCollect(getC(cur().id)).length),12);
  assert.equal(await page.locator('#cfm.show').count(),0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const [label,file] of BUNDLES)test(label+': role can fetch the rest of an original and a spoken veto cannot schedule deletion',async()=>{
 const f=jointFixture(read(file)),text='原文'.repeat(1200)+'最后还要一起吃饭';f.c.memory=[text];
 f.x.chatAPI=async ms=>JSON.stringify({items:JSON.parse(ms[1].content).map(r=>({id:r.id,matched:true,decision:'keep',reason:'只查找'}))});
 const j=await f.x.jointMemoryStart('r','查看长原文',{action:'read'}),row=j.rows[0];
 assert.equal(f.x.jointMemoryReceipt(f.c,j.id,true).rows[0].partial,true);
 assert.equal(f.x.jointMemoryReceipt(f.c,j.id+'|'+row.id+'|2',true).rows[0].text,'最后还要一起吃饭');
 const plan=f.x.jointMemoryRoleTake(f.c,'这条我想留着。\n[商量删除记忆|上一张]','把刚才那条删掉');
 assert.equal(plan.items.length,0);assert.equal(plan.recover,false);assert.equal(f.c.memory[0],text);
});


for(const [label,file] of BUNDLES)test(label+': a numbered followup deletes only the selected record',async()=>{
 const f=jointFixture(read(file));f.c.memory=['隔离条目甲','隔离条目乙'];
 await f.x.jointMemoryStart('r','查找', {action:'read'});
 const reply=await f.x.jointMemoryUseReceiptTool(f.c,'[商量删除记忆|上一张]','删第二条',()=>true,async receipt=>{assert.equal(receipt.rows.length,1);assert.equal(receipt.rows[0].text,'隔离条目乙');assert.equal(receipt.deleted,1);return '第二条已经删掉。';});
 assert.equal(reply,'第二条已经删掉。');assert.deepEqual(f.c.memory,['隔离条目甲']);
});

for(const [label,file] of BUNDLES){
 test(label+': the role changes its own search terms, reads an exact record and sends only that record',async()=>{
  const f=jointFixture(read(file));
  f.c.memory=['昨晚整理记忆，接口超时','我们在剧场玩了虚构剧情，角色是侦探','下班路过剧场'];
  const receipts=[];
  const reply=await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|冬天约会]','就是那条关于虚构剧情的',()=>true,async(receipt,earlier)=>{
   receipts.push(structuredClone(receipt));
   if(receipts.length===1){assert.equal(receipt.matches.length,0);return '[搜索共同记忆|虚构剧情]';}
   if(receipts.length===2){
    assert.equal(earlier[0].query,'冬天约会');
    assert.equal(receipt.query,'虚构剧情');
    assert.equal(receipt.matches.length,1);
    assert.equal(f.x.jointMemoryState(f.c).jobs.length,0,'searching alone sends no card');
    return '[读取共同记忆|'+receipt.matches[0].id+']';
   }
   if(receipts.length===3){
    assert.equal(receipt.rows[0].text,f.c.memory[1]);
    return '[发送共同记忆|'+receipt.rows[0].id+']';
   }
   assert.equal(receipt.rows[0].text,f.c.memory[1]);
   assert.equal(receipt.deleted,0);
   assert.equal(receipt.complete,true);
   return '我发的就是剧场里演侦探的那条。';
  });
  assert.equal(reply,'我发的就是剧场里演侦探的那条。');
  assert.equal(receipts.length,4);
  const jobs=f.x.jointMemoryState(f.c).jobs;
  assert.equal(jobs.length,1);
  assert.equal(jobs[0].action,'read');
  assert.equal(jobs[0].rows[0].text,f.c.memory[1]);
  assert.equal(f.messages.filter(m=>m.type==='jointmemory').length,1);
  assert.equal(f.c.memory.length,3);
  assert.equal(f.calls.length,0,'no separate model picks matches');
 });
 test(label+': a model vote is bound to an inspected record and user agreement',async()=>{
  for(const [vote,utterance,result] of [
   ['保留','你能不能把「紫色雨伞」那条记忆删掉？',0],
   ['同意','你同意删除「紫色雨伞」那条记忆吗？',0],
   ['同意','你能不能把「紫色雨伞」那条记忆删掉？',1]
  ]){
   const f=jointFixture(read(file));f.c.memory=['紫色雨伞被风吹翻了','白色长椅'];
   const reply=await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|紫色雨伞]',utterance,()=>true,async receipt=>{
    if(receipt.tool==='搜索共同记忆')return '[读取共同记忆|'+receipt.matches[0].id+']';
    if(receipt.tool==='读取共同记忆')return '[决定共同删除|'+receipt.rows[0].id+'|'+vote+'|这是我自己的决定]';
    assert.equal(receipt.complete,true);
    assert.equal(receipt.rows.length,1);
    assert.equal(receipt.deleted,result);
    assert.equal(receipt.rows[0].reason,'这是我自己的决定');
    assert.equal(receipt.status,result?'done':vote==='保留'?'kept':'ready');
    return '我已经把我的决定发给你。';
   });
   assert.equal(reply,'我已经把我的决定发给你。');
   assert.equal(f.c.memory.length,2-result);
   assert.equal(f.c.memory.at(-1),'白色长椅');
   assert.equal(f.calls.length,0,'the same chat model decides; no second vote');
  }
 });
 test(label+': a role cannot present an unknown or changed record and cannot talk past a stale turn',async()=>{
  const f=jointFixture(read(file));
  f.c.memory=['剧场里演侦探'];
  let step=0;
  const reply=await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|剧场]','找一下剧场那条记忆',()=>true,async receipt=>{
   step++;
   if(step===1)return '[发送共同记忆|forged-id]';
   if(step===2){assert.equal(receipt.available,false);return '[读取共同记忆|'+f.x.jointMemoryCollect(f.c)[0].id+']';}
   if(step===3){f.c.memory[0]='剧场里演画家';return '[发送共同记忆|'+receipt.rows[0].id+']';}
   assert.equal(receipt.available,false);
   return '我还没核对到那条。';
  });
  assert.equal(reply,'我还没核对到那条。');
  assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
  f.messages.push({role:'user',id:'one'});
  const stale=await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|剧场]','找一下剧场那条记忆',()=>true,async receipt=>{
   f.messages.push({role:'user',id:'two'});
   return '[读取共同记忆|'+receipt.matches[0].id+']';
  });
  assert.equal(stale,'');
  assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
 });
}

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': the role sees its actual search, exact original, old card and its own vote in real chat',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  let recordId='',cardId='',voteCard='',openedAnother=false;
  const steps=[];
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const user=messages.filter(m=>m.role==='user').at(-1)?.content||'';
   const system=messages.find(m=>m.role==='system'&&String(m.content).startsWith('【你刚调用的共同记忆工具的真实回执】'));
   const receipt=system&&JSON.parse(system.content.split('\n')[1]);
   let answer;
   if(!receipt){
    if(String(user).includes('删掉')) answer='[打开共同记忆卡片|'+cardId+']';
    else if(String(user).includes('第一张')) answer='[打开共同记忆卡片|'+cardId+']';
    else answer='已经找到了，就是刚才那条。';
   }else{
    steps.push(receipt);
    if(receipt.tool==='尚未调用')answer='[搜索共同记忆|冬天的旅行]';
    else if(receipt.tool==='搜索共同记忆'&&receipt.query==='冬天的旅行'){
     assert.equal(receipt.matches.length,0);
     answer='[搜索共同记忆|虚构剧情]';
    }else if(receipt.tool==='搜索共同记忆'){
     assert(system.content.includes('冬天的旅行'),'real continuation includes the prior query and its result');
     assert.equal(receipt.matches.length,1);
     recordId=receipt.matches[0].id;
     answer='[读取共同记忆|'+recordId+']';
    }else if(receipt.tool==='读取共同记忆'){
     assert.equal(receipt.rows[0].text,'虚构剧情里我演紫伞侦探。');
     answer='[发送共同记忆|'+recordId+']';
    }else if(receipt.tool==='发送共同记忆'){
     cardId=receipt.cardId;
     assert.equal(receipt.operation,'查找并发送原文');
     assert.equal(receipt.rows[0].id,recordId);
     answer='我找到的是虚构剧情里演侦探的那条，卡片发你了。';
    }else if(receipt.tool==='打开共同记忆卡片'){
     assert.equal(receipt.cardId,cardId);
     assert.equal(receipt.action,'read');
     assert.equal(receipt.rows[0].id,recordId);
     assert.equal(receipt.rows[0].text,'虚构剧情里我演紫伞侦探。');
     if(String(user).includes('删掉'))answer='[决定共同删除|'+recordId+'|保留|我想留着那次一起演戏的回忆]';
     else{openedAnother=true;answer='第一张是我找的侦探剧情，另一张是我决定留下它。';}
    }else if(receipt.tool==='决定共同删除'){
     voteCard=receipt.cardId;
     assert.notEqual(voteCard,cardId);
     assert.equal(receipt.action,'review');
     assert.equal(receipt.deleted,0);
     assert.equal(receipt.rows[0].decision,'想保留');
     assert.equal(receipt.rows[0].reason,'我想留着那次一起演戏的回忆');
     answer='那条我想留着，没有删。';
    }else assert.fail(JSON.stringify(receipt));
   }
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(()=>{
   const c=getC(cur().id);
   c.memory=['虚构剧情里我演紫伞侦探。','昨天整理记忆时连接超时。','下班后路过一家书店。'];
   c.summaries=[];
   S.cohabitation.homes[c.id].summaries=[];
   S.offline[c.id].memory=[];
   pushMsg(c.id,{role:'user',type:'text',content:'先生，你能不能把刚才的那条重复的记忆删掉？'});
   jointMemoryPreviewAsk('就是那条关于虚构剧情的，找出来发给我。');
  });
  await page.getByText('我找到的是虚构剧情里演侦探的那条，卡片发你了。',{exact:true}).waitFor({timeout:20000});
  assert.equal(await page.locator('.joint-memory-card').count(),1);
  await page.evaluate(()=>jointMemoryPreviewAsk('你能不能把刚才那条删掉？'));
  await page.getByText('那条我想留着，没有删。',{exact:true}).waitFor({timeout:20000});
  assert.equal(await page.locator('.joint-memory-card').count(),2);
  await page.evaluate(()=>jointMemoryPreviewAsk('你发的第一张记忆卡片里是什么？'));
  await page.getByText('第一张是我找的侦探剧情，另一张是我决定留下它。',{exact:true}).waitFor({timeout:20000});
  assert.equal(openedAnother,true);
  assert.equal(steps.filter(step=>step.complete).length,2);
  assert.equal(steps.filter(step=>step.tool==='尚未调用').length,1);
  assert.equal(await page.getByText('已经找到了，就是刚才那条。',{exact:true}).count(),0);
  assert.equal(await page.locator('.joint-memory-card').count(),2);
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),['虚构剧情里我演紫伞侦探。','昨天整理记忆时连接超时。','下班后路过一家书店。']);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES)test(label+': role-selected drafting returns the exact draft and stays separate from deletion',async()=>{
 const f=jointRewriteFixture(read(file));
 const original=f.c.memory[0].text;
 const run=async user=>f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|每年一起看雪]',user,()=>true,async receipt=>{
  if(receipt.tool==='搜索共同记忆')return '[读取共同记忆|'+receipt.matches[0].id+']';
  if(receipt.tool==='读取共同记忆')return '[整理选中记忆|'+receipt.rows[0].id+']';
  return receipt.available?(assert.equal(receipt.rows[0].text,original),assert.equal(receipt.rows[0].draft,'重要约定：每年一起看雪'),'草稿已经发来，请你先看。'):'这一轮只商量删除。';
 });
 assert.equal(await run('你能不能把「每年一起看雪」那条记忆删掉？'),'这一轮只商量删除。');
 assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
 assert.equal(f.calls.length,0);
 assert.equal(await run('请把看雪约定那条记忆整理一下，先给我看稿。'),'草稿已经发来，请你先看。');
 assert.equal(f.x.jointMemoryState(f.c).jobs.at(-1).status,'ready');
 assert.equal(f.c.memory[0].text,original);
});

for(const [label,file] of BUNDLES)test(label+': spoken veto beats a contradictory tool vote and the corrected result goes back to the role',async()=>{
 const f=jointFixture(read(file));
 f.c.memory=['那天的虚构侦探剧情','另一条原文'];
 let examined='',blocked=false;
 const answer=await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|侦探剧情]','把「虚构侦探剧情」那条删掉',()=>true,async receipt=>{
  if(receipt.tool==='搜索共同记忆')return '[读取共同记忆|'+receipt.matches[0].id+']';
  if(receipt.tool==='读取共同记忆'){
   examined=receipt.rows[0].id;
   return '这条我想留着。\n[决定共同删除|'+examined+'|同意|矛盾的标签]';
  }
  if(!receipt.available){
   blocked=true;
   assert.match(receipt.message,/冲突/);
   assert.equal(f.c.memory.length,2);
   return '[决定共同删除|'+examined+'|保留|这段回忆我喜欢]';
  }
  assert.equal(receipt.deleted,0);
  assert.equal(receipt.rows[0].decision,'想保留');
  return '已经删了。';
 });
 assert.equal(blocked,true);
 assert.equal(answer,'这条我想留下。这段回忆我喜欢');
 assert.equal(f.c.memory.length,2);
});

for(const [label,file] of BUNDLES)test(label+': a manually selected delete never treats that record as a search miss',async()=>{
 for(const [vote,expected,secondMatches] of [['delete','done',true],['keep','kept',true],['delete','kept',false]]){
  const f=jointFixture(read(file));
  f.c.memory=['正是用户选中的原文','完全无关的记录'];
  const selected=f.x.jointMemoryCollect(f.c)[0].id;
  let votes=0;
  f.x.chatAPI=async messages=>{
   if(messages[0].content.includes('本次先决定是否查看'))return JSON.stringify({inspect:true,reply:'我来读你选的原文。'});
   assert.match(messages[0].content,/对方已经明确选中/);
   const rows=JSON.parse(messages[1].content);
   assert.equal(rows.length,1);
   assert.equal(rows[0].text,'正是用户选中的原文');
   assert(rows[0].id.startsWith(selected+'@'));
   return JSON.stringify({items:[{id:rows[0].id,matched:!!votes++&&secondMatches,decision:vote,reason:vote==='keep'?'这条我想留下':'我同意删除选中的这一条'}]});
  };
  const job=await f.x.jointMemoryManualStart('r','我想删除这条选中的记忆，看看你本人的决定。',{ids:[selected],action:'review',userApproved:true});
  assert.equal(votes,2);
  assert.equal(job.status,expected);
  assert.equal(job.found,1);
  assert.equal(job.rows[0].id,selected);
  const receipt=f.x.jointMemoryReceipt(f.c,job.id,true);
  assert.equal(receipt.rows[0].decision,secondMatches?(vote==='delete'?'同意删除':'想保留'):'未明确决定');
  assert.equal(receipt.deleted,expected==='done'?1:0);
  assert.equal(f.c.memory.at(-1),'完全无关的记录');
  if(expected!=='done')assert.equal(f.c.memory[0],'正是用户选中的原文');
  if(!secondMatches)assert.match(f.x.jointMemoryReceiptTitle(job,'kept'),/还没作出明确决定/);
 }
});

for(const [label,file] of BUNDLES){
 test(label+': manual confirmation reuses the exact role vote from chat on the same card',async()=>{
  for(const [vote,expected] of [['同意','done'],['保留','kept']]){
   const f=jointFixture(read(file));
   f.c.memory=['蓝色围巾那天的记忆','另一条原文'];
   let selected,card;
   await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|蓝色围巾]','你同意删除蓝色围巾那条记忆吗？',()=>true,async receipt=>{
    if(receipt.tool==='搜索共同记忆')return '[读取共同记忆|'+receipt.matches[0].id+']';
    if(receipt.tool==='读取共同记忆'){selected=receipt.rows[0].id;return '[决定共同删除|'+selected+'|'+vote+'|我亲自投的票]';}
    card=receipt.cardId;
    return '我把我的决定发给你。';
   });
   let asked=0;
   f.x.chatAPI=async()=>{asked++;throw Error('exact already-recorded vote should not be requested again');};
   const result=await f.x.jointMemoryManualStart('r','在资料与记忆确认这条',{ids:[selected],action:'review',userApproved:true,modal:true});
   assert.equal(asked,0);
   assert.equal(result.id,card);
   assert.equal(result.status,expected);
   assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);
   assert.deepEqual(f.c.memory,expected==='done'?['另一条原文']:['蓝色围巾那天的记忆','另一条原文']);
  }
 });
 test(label+': an ordinary question about the newest card gets the posted card even when internal focus is older',async()=>{
  const f=jointFixture(read(file));f.c.memory=['旧卡原文虚构冬天','最新卡原文白色围巾'];
  const rows=f.x.jointMemoryCollect(f.c);
  const old=await f.x.jointMemoryStart('r','旧的查阅',{ids:[rows[0].id],action:'read'});
  const recent=await f.x.jointMemoryStart('r','最新的查阅',{ids:[rows[1].id],action:'read'});
  f.x.jointMemoryState(f.c).focusCardId=old.id;
  const prompt=f.x.jointMemoryChatPrompt(f.c,'你知道卡片里的内容吗？');
  assert(prompt.includes('最新卡原文白色围巾'));
  assert(prompt.includes('"cardId":"'+recent.id+'"'));
  assert(!prompt.includes('旧卡原文虚构冬天'));
  assert(!f.x.jointMemoryChatPrompt(f.c,'今天早上好').includes('最新卡原文白色围巾'));
 });
}

for(const [label,file] of BUNDLES){
 const source=()=>read(file);
 const fakeRecords=['虚构剧情甲，小公主','虚构剧情乙，小公主','虚构剧情丙，小公主','单独的真实约定'];
 async function showGroup(f,send){
  let receipt;
  await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|小公主]','帮我找小公主的记忆',()=>true,async result=>{
   if(result.tool==='搜索共同记忆'){
    assert.equal(result.matches.length,3);
    const ids=result.matches.map(row=>row.id).join(',');
    return send?'[发送共同记忆|'+ids+']':'[决定共同删除|'+ids+'|同意|这三条是重复剧情]';
   }
   receipt=result;
   return '我把对应的卡片发出来了。';
  });
  return receipt;
 }
 test(label+': a three-record command deletes only the exact group already sent to chat',async()=>{
  const f=jointFixture(source());f.c.memory=fakeRecords.slice();
  const shown=await showGroup(f,true);
  assert.equal(shown.rows.length,3);
  const text='你把这三条虚构的记忆删掉吧';
  assert.equal(f.x.jointMemoryUnsupportedClaim(f.c,text,'我同意删。'),true);
  await f.x.jointMemoryUseReceiptTool(f.c,'[打开共同记忆卡片|'+shown.cardId+']',text,()=>true,async receipt=>{
   if(receipt.tool==='打开共同记忆卡片')return '[决定共同删除|'+receipt.rows.map(row=>row.id).join(',')+'|同意|这三条是重复剧情]';
   assert.equal(receipt.deleted,3);
   assert.equal(receipt.rows.length,3);
   return '已删三条。';
  });
  assert.deepEqual(f.c.memory,['单独的真实约定']);
  assert.equal(f.calls.length,0);
 });
 test(label+': a batch vote marks exact originals and a later hand deletion only confirms the selected subset',async()=>{
  const f=jointFixture(source());f.c.memory=fakeRecords.slice();
  const voted=await showGroup(f,false);
  assert.equal(voted.status,'ready');
  assert.equal(voted.agreed,3);
  const job=f.x.jointMemoryState(f.c).jobs.at(-1);
  job.at-=24*60*60000;
  vm.runInContext('_jointMemoryContexts.clear()',f.x);
  assert.equal(f.x.jointMemoryFindJob(f.c,voted.cardId).status,'cancelled','a reopened card can lose the runtime task, never the saved vote');
  f.x.chatAPI=async()=>assert.fail('a recorded vote must not be requested again');
  const selected=[voted.rows[1].id];
  const result=await f.x.jointMemoryManualStart('r','手动确认同一条',{ids:selected,action:'review',userApproved:true});
  assert.equal(result.deleted,1);
  assert.equal(result.rows[0].id,selected[0]);
  assert(!f.c.memory.includes(voted.rows[1].text));
  assert.equal(f.c.memory.length,3);
  assert.equal(f.x.jointMemoryStoredDecisions(f.c,'main',f.x.jointMemoryCollect(f.c)).size,2);
 });
 test(label+': confirming a pending batch with yes uses the actual vote without a second vote',async()=>{
  const f=jointFixture(source());f.c.memory=fakeRecords.slice();
  const voted=await showGroup(f,false);
  assert.equal(voted.status,'ready');
  f.messages.push({id:'unrelated',role:'user',content:'你吃饭了吗？'},{id:'unrelated-answer',role:'assistant',content:'吃过了。'},{id:'answer',role:'user',content:'yes'});
  assert.equal(f.x.jointMemoryPendingConfirmation(f.c,'yes'),null);
  f.messages.splice(-3);
  const reply=await f.x.jointMemoryUseReceiptTool(f.c,'好。','yes',()=>true,async receipt=>{
   assert.equal(receipt.cardId,voted.cardId);
   assert.equal(receipt.deleted,3);
   return '这三条已删除。';
  });
  assert.equal(reply,'这三条已删除。');
  assert.deepEqual(f.c.memory,['单独的真实约定']);
  assert.equal(f.calls.length,0);
 });
 test(label+': manual mixed selection sends only newly selected records for a vote',async()=>{
  const f=jointFixture(source());f.c.memory=fakeRecords.slice();
  const voted=await showGroup(f,false);
  const fresh=f.x.jointMemoryCollect(f.c).find(row=>row.text==='单独的真实约定');
  let ballots=0;
  f.x.chatAPI=async messages=>{
   const system=messages[0].content;
   if(system.includes('本次先决定是否查看'))return JSON.stringify({inspect:true,reply:'我只看还没决定的。'});
   const batch=JSON.parse(messages[1].content);
   assert.equal(batch.length,1);
   assert.equal(batch[0].text,fresh.text);
   ballots++;
   return JSON.stringify({items:[{id:batch[0].id,matched:true,decision:'keep',reason:'这是我想留下的约定'}]});
  };
  const result=await f.x.jointMemoryManualStart('r','确认手动选中的两条',{ids:[voted.rows[0].id,fresh.id],action:'review',userApproved:true});
  assert.equal(ballots,1);
  assert.equal(result.deleted,1);
  assert(f.c.memory.includes(fresh.text));
  assert.equal(f.c.memory.length,3);
 });
}


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': spoken three-record deletion continues across real chat turns',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const requests=['先生帮我删一下关于纸月公主的那三条记忆吧。','都删了吧。','先生你执行删除一下。'];
  const originals=['纸月公主演练甲','纸月公主演练乙','纸月公主演练丙'];
  const untouched=['纸月王国里的真实约定','旧卡里的纸月公主草稿'];
  const operations=[];
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const user=messages.filter(m=>m.role==='user').at(-1)?.content||'';
   const index=requests.findIndex(request=>String(user).includes(request));
   const system=messages.find(m=>m.role==='system'&&String(m.content).startsWith('【你刚调用的共同记忆工具的真实回执】'));
   const receipt=system&&JSON.parse(system.content.split('\n')[1]);
   let answer;
   if(!receipt){
    answer=index===0?'好，我看到了那三条，都是纸月公主的演练。你确定三条都删掉？':index===1?'好，三条都删。':'我给你办。';
   }else{
    operations.push(receipt);
    if(receipt.tool==='尚未调用'){
     answer=index===0?'[搜索共同记忆|纸月公主演练]':'[打开共同记忆卡片|上一张]';
    }else if(receipt.tool==='搜索共同记忆'){
     answer='[发送共同记忆|'+receipt.matches.filter(row=>originals.includes(row.preview)).map(row=>row.id).join(',')+']';
    }else if(receipt.tool==='发送共同记忆'){
     answer='这是我找到的三条，你确定都删吗？';
    }else if(receipt.tool==='打开共同记忆卡片'){
     answer='[决定共同删除|'+receipt.rows.map(row=>row.id).join(',')+'|同意|这三条是重复演练]';
    }else if(receipt.tool==='决定共同删除'){
     answer='已删除这三条演练。';
    }else{
     answer='已经处理。';
    }
   }
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(({records,first})=>{
   const c=getC(cur().id);
   c.memory=records;
   c.summaries=[];
   S.cohabitation.homes[c.id].summaries=[];
   S.offline[c.id].memory=[];
   jointMemoryPreviewAsk(first);
  },{records:[...originals,...untouched],first:requests[0]});
  await page.getByText('这是我找到的三条，你确定都删吗？',{exact:true}).waitFor({timeout:7000});
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[...originals,...untouched]);
  const shown=operations.find(result=>result.tool==='发送共同记忆');
  assert.equal(shown.rows.length,3);
  await page.evaluate(text=>jointMemoryPreviewAsk(text),requests[1]);
  await page.getByText('已删除这三条演练。',{exact:true}).waitFor({timeout:7000});
  const result=operations.find(receipt=>receipt.tool==='决定共同删除');
  assert.equal(result.deleted,3,JSON.stringify({status:result.status,approved:result.userApproved,stages:operations.map(value=>value.tool),
   exchange:await page.evaluate(({text,cardId})=>{const c=getC(cur().id);return {request:jointMemoryDeleteExchange(c,text,jointMemoryRoleCard(c,cardId)),messages:msgs(c.id).slice(-8).map(m=>({role:m.role,card:m.jointMemoryId,text:m.content}))};},{text:requests[1],cardId:shown.cardId})}));
  assert.deepEqual(result.rows.map(row=>row.id),shown.rows.map(row=>row.id));
  assert.equal(operations.filter(receipt=>receipt.tool==='尚未调用').length,1,'the spoken vote on the displayed group is saved without polling the role again');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),untouched);
  await page.evaluate(text=>jointMemoryPreviewAsk(text),requests[2]);
  await page.getByText('这张卡上的 3 条记忆已经删除了。',{exact:true}).waitFor({timeout:7000});
  assert.equal(operations.filter(receipt=>receipt.tool==='决定共同删除').length,1,'the same exchange cannot launch a new vote');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),untouched);
  const manual=await page.evaluate(async()=>{
   const c=getC(cur().id);
   c.memory.push('琥珀道具演练甲','琥珀道具演练乙');
   let vote;
   await jointMemoryUseReceiptTool(c,'[搜索共同记忆|琥珀道具]','你愿意删两条琥珀道具记忆吗？',()=>true,async result=>{
    if(result.tool==='搜索共同记忆')return '[决定共同删除|'+result.matches.map(row=>row.id).join(',')+'|同意|两条是重复演练]';
    vote=result;
    return '琥珀道具那两条我同意删。';
   });
   const chatAPIBefore=chatAPI;
   let extraCalls=0;
   chatAPI=async()=>{extraCalls++;throw Error('已同意的条目不需要模型');};
   try{
    const result=await jointMemoryManualStart(c.id,'我手动确认删除选中的原文',{ids:[vote.rows[0].id],action:'review',userApproved:true});
    return {voted:vote.status,before:vote.deleted,deleted:result?.deleted,asked:extraCalls,left:c.memory};
   }finally{chatAPI=chatAPIBefore;}
  });
  assert.deepEqual(manual,{voted:'ready',before:0,deleted:1,asked:0,left:[...untouched,'琥珀道具演练乙']});
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': scoped deletion grounds the role in the actual named originals before its spoken vote',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const userRequest='先生你帮我删除有关于锡兵舞会的那三条记忆。';
  const originals=['锡兵舞会的蓝色纸门','锡兵舞会的红色披风','锡兵舞会的纸做烛台'];
  const other='旧卡里与舞会无关的约定';
  const turns=[];
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const systems=messages.filter(m=>m.role==='system').map(m=>String(m.content));
   const memoryScope=systems.map(text=>text.match(/\[local-preview-memory-start\]\n([\s\S]*?)\n\[local-preview-memory-end\]/)).find(Boolean);
   const evidence=(memoryScope?.[1]||'').split('\n').findLast(line=>line.startsWith('{"deletionScope":'));
   const record=evidence&&JSON.parse(evidence).deletionScope;
   const tool=systems.find(s=>s.startsWith('【你刚调用的共同记忆工具的真实回执】'));
   const receipt=tool&&JSON.parse(tool.split('\n')[1]);
   const user=messages.filter(m=>m.role==='user').at(-1)?.content||'';
   turns.push({record,receipt,user});
   let answer;
   if(receipt?.deleted===3)answer='这次三条确实删完了。';
   else if(String(user).includes('删了吧'))answer='好，那三条我同意删。\n[内心|确认是这三条。]';
   else if(receipt?.tool==='尚未调用')answer='这几条我看到了，你确认都删吗？';
   else answer='宝宝，我看了一下，当前这张卡片里只有一条。你是说之前另一张卡片里的三条吗？';
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(async({originals,other,userRequest})=>{
   const c=getC(cur().id);
   c.memory=[...originals,other];
   c.summaries=[];
   S.cohabitation.homes[c.id].summaries=[];
   S.offline[c.id].memory=[];
   const old=jointMemoryCollect(c).find(row=>row.text===other);
   await jointMemoryStart(c.id,'之前不相干的单条卡',{ids:[old.id],action:'read'});
   // The running right-side bridge only forwards this delimited part of the system prompt.
   const originalPrompt=jointMemoryChatPrompt;
   jointMemoryChatPrompt=(role,query)=>'\n[local-preview-memory-start]\n'+originalPrompt(role,query)+'\n[local-preview-memory-end]';
   jointMemoryPreviewAsk(userRequest);
  },{originals,other,userRequest});
  await page.getByText('这几条我看到了，你确认都删吗？',{exact:true}).waitFor({timeout:8000});
  const first=turns.find(turn=>String(turn.user).includes(userRequest));
  assert(first.record,'give the real model the current exact records before it answers');
  assert.deepEqual(first.record.rows.map(row=>row.text).sort(),originals.slice().sort());
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[...originals,other]);
  await page.evaluate(()=>jointMemoryPreviewAsk('删了吧。'));
  await page.getByText('已删除 3 条记忆。',{exact:true}).waitFor({timeout:8000});
  const voted=await page.evaluate(()=>{const c=getC(cur().id);return jointMemoryReceipt(c,jointMemoryState(c).jobs.at(-1).id,true);});
  assert.equal(voted.deleted,3);
  assert.deepEqual(voted.rows.map(row=>row.id).sort(),first.record.rows.map(row=>row.id).sort());
  assert.equal(turns.filter(x=>x.receipt).length,1,'only the inaccurate first reply needed another model request');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[other]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': slow scoped deletion creates no second model wait and gives a visible outcome',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const request='先生你帮我删除有关于银铃灯会的那三条记忆。';
  const originals=['银铃灯会甲','银铃灯会乙','银铃灯会丙'],other='留存的约定';
  const requests=[];
  let firstArrival,releaseFirst;
  const arrived=new Promise(resolve=>{firstArrival=resolve;}),release=new Promise(resolve=>{releaseFirst=resolve;});
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const receipt=messages.find(m=>m.role==='system'&&String(m.content).startsWith('【你刚调用的共同记忆工具的真实回执】'));
   requests.push({postReceipt:Boolean(receipt)});
   if(requests.length===1){
    firstArrival();
    await release;
   }
   const answer=requests.length===1?'我来处理。':receipt?'我来处理。':'好，那三条我同意删。';
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.clock.install();
  await page.evaluate(({originals,other,request})=>{
   const c=getC(cur().id);
   c.memory=[...originals,other];c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   jointMemoryPreviewAsk(request);
  },{originals,other,request});
  await arrived;
  await page.clock.fastForward(127000);
  await page.locator('.wx-title-typing').waitFor({state:'visible',timeout:4000});
  assert.equal(await page.locator('.wx-title-typing').innerText(),'对方正在输入…');
  assert.equal(await page.locator('.wx-title-slow,.wx-title-memory').count(),0,'waiting never replaces typing with technical status');
  await page.evaluate(()=>{document.getElementById('typing').dataset.replyWait='memory';});
  assert(await page.locator('.wx-title-typing').isVisible(),'memory follow-up status keeps the same typing title');
  releaseFirst();
  await page.getByText(/找到.*3 条.*没有记录删除决定/).waitFor({timeout:10000});
  await page.locator('#typing').waitFor({state:'detached'});
  assert(await page.locator('.wx-title-name').isVisible(),'completed reply restores the role name');
  assert(!await page.locator('.wx-title-typing').isVisible(),'typing ends when the actual reply ends');
  assert.deepEqual(requests,[{postReceipt:false}],'after a slow model reply, a repair must not trigger a second long wait');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[...originals,other]);
  await page.evaluate(()=>{
   pushMsg(cur().id,{role:'user',type:'text',content:'先生你在做什么。'});
   jointMemoryPreviewAsk('确定全部删除。');
  });
  await page.getByText('已删除 3 条记忆。',{exact:true}).waitFor({timeout:10000});
  assert.deepEqual(requests,[{postReceipt:false},{postReceipt:false}],'a saved deletion uses its own receipt immediately');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[other]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': search then prepare draft uses the sole result, never the older card',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const original='纸灯公主：约定每年一起看纸灯；这句约定重复记了几次，后来又把这句约定写了一次。';
  const older='旧的看雪约定；之前记了好几次，正文必须留着。';
  const draft='纸灯公主：约定每年一起看纸灯';
  let foundId='',draftReceipt;
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   if(messages.some(m=>/本次只查看|本次整理重写|覆盖前事实核对/.test(String(m.content))&&m.role==='system'&&!String(m.content).includes('【你刚调用的共同记忆工具的真实回执】')))return route.fallback();
   const result=messages.find(m=>m.role==='system'&&String(m.content).startsWith('【你刚调用的共同记忆工具的真实回执】'));
   const receipt=result&&JSON.parse(result.content.split('\n')[1]);
   let answer='[搜索共同记忆|纸灯公主]';
   if(receipt?.tool==='搜索共同记忆'){
    assert.equal(receipt.total,1);
    foundId=receipt.matches[0].id;
    answer='[准备记忆整理稿|上一张]';
   }else if(receipt?.complete){
    draftReceipt=receipt;
    answer='整理稿已发来，你先看。';
   }
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(async({original,older})=>{
   const c=getC(cur().id);
   c.memory=[{id:'target',text:original,ts:1710000000000},{id:'old',text:older,ts:1700000000000}];
   c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   const old=jointMemoryCollect(c).find(row=>row.text===older);
   await jointMemoryStart(c.id,'之前不相干的查阅',{ids:[old.id],action:'read'});
   jointMemoryPreviewAsk('帮我整理一下那条关于纸灯公主的记忆。');
  },{original,older});
  await page.getByText('整理稿已发来，你先看。',{exact:true}).waitFor({timeout:8000});
  assert.equal(draftReceipt.status,'ready');
  assert.equal(draftReceipt.rows[0].id,foundId);
  assert.equal(draftReceipt.rows[0].text,original);
  assert.equal(draftReceipt.rows[0].draft,draft);
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory.map(row=>row.text)),[original,older]);
  await page.getByRole('button',{name:'我同意整理并覆盖这 1 条',exact:true}).click();
  await page.locator('#cfmYes').click();
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory.map(({id,text,ts})=>({id,text,ts}))),[{id:'target',text:draft,ts:1710000000000},{id:'old',text:older,ts:1700000000000}]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});

for(const [label,file] of BUNDLES)test(label+': prepare draft does not invent a selected original after an ambiguous or empty search',async()=>{
 const f=jointRewriteFixture(read(file));
 f.c.memory.push({id:'another',text:'每年一起看雪；另一次的原文'});
 const original=JSON.stringify(f.c.memory);
 for(const query of ['每年一起看雪','不会匹配的稀有文字']){
  let blocked;
  await f.x.jointMemoryUseReceiptTool(f.c,'[搜索共同记忆|'+query+']','请帮我整理这里的那条记忆。',()=>true,async receipt=>{
   if(receipt.tool==='搜索共同记忆')return '[准备记忆整理稿|上一张]';
   blocked=receipt;
   return '我们先确认具体是哪条。';
  });
  assert.equal(blocked?.available,false);
 }
 assert.equal(f.x.jointMemoryState(f.c).jobs.length,0);
 assert.equal(JSON.stringify(f.c.memory),original);
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': named rewrite rejects an explicit unrelated history card and returns the current original',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const original='纸灯还是夜灯：约定每年一起赏灯；后来又重复记了好几遍，随后再次写下。';
  const older='旧看雪约定；这条与灯没有关系。';
  let draft,topic,lookup;
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   if(messages.some(m=>m.role==='system'&&/本次只查看|本次整理重写|覆盖前事实核对/.test(m.content)&&!String(m.content).startsWith('【你刚调用的共同记忆工具的真实回执】')))return route.fallback();
   const systems=messages.filter(m=>m.role==='system').map(m=>String(m.content));
   const memory=systems.map(text=>text.match(/\[local-preview-memory-start\]\n([\s\S]*?)\n\[local-preview-memory-end\]/)).find(Boolean);
   const evidence=(memory?.[1]||'').split('\n').find(line=>line.startsWith('{"topicScope":'));
   if(evidence)topic=JSON.parse(evidence).topicScope;
   const result=systems.find(s=>s.startsWith('【你刚调用的共同记忆工具的真实回执】'));
   const receipt=result&&JSON.parse(result.split('\n')[1]);
   let answer='[查看记忆卡片|'+oldCard+']';
   if(receipt?.tool==='搜索共同记忆'){
    lookup=receipt;
    answer='[整理选中记忆|'+receipt.matches[0].id+']';
   }else if(receipt?.complete&&receipt.action==='rewrite'){
    draft=receipt;
    answer='本轮这条的稿子发给你了。';
   }else if(receipt)answer='这张历史卡里找不到。';
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  const oldCard=await page.evaluate(async({original,older})=>{
   const c=getC(cur().id);
   c.memory=[{id:'target',text:original,ts:1710000000000},{id:'old',text:older,ts:1700000000000}];
   c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   const old=jointMemoryCollect(c).find(row=>row.text===older);
   const job=await jointMemoryStart(c.id,'之前看雪的旧卡',{ids:[old.id],action:'read'});
   const basePrompt=jointMemoryChatPrompt;
   jointMemoryChatPrompt=(role,query)=>'\n[local-preview-memory-start]\n'+basePrompt(role,query)+'\n[local-preview-memory-end]';
   return job.id;
  },{original,older});
  await page.evaluate(()=>jointMemoryPreviewAsk('帮我整理一下那条关于纸灯儿还是夜灯儿的记忆。'));
  await page.getByText('本轮这条的稿子发给你了。',{exact:true}).waitFor({timeout:9000});
  assert.deepEqual(topic.rows.map(row=>row.text),[original]);
  assert.deepEqual(lookup.matches.map(row=>row.preview),[original]);
  assert.equal(draft.rows[0].text,original);
  assert.equal(draft.status,'ready');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory.map(row=>row.text)),[original,older]);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const [label,file] of BUNDLES)test(label+': an empty named search cannot borrow an older card, while an explicit card lookup still works',async()=>{
 const f=jointFixture(read(file));
 const old=await f.x.jointMemoryStart('r','之前的看雪卡片',{ids:[f.x.jointMemoryCollect(f.c)[0].id],action:'read'});
 const request='帮我找那条关于青铜航标的记忆。';
 const topic=f.x.jointMemoryNamedTopic(f.c,request);
 assert.equal(topic.rows.length,0);
 assert.equal(f.x.jointMemoryNamedTopic(f.c,'帮我查看这张卡片里关于看雪的记忆。'),null);
 let scoped,explicit;
 await f.x.jointMemoryUseReceiptTool(f.c,'[查看记忆卡片|'+old.id+']',request,()=>true,async receipt=>{
  scoped=receipt;
  return '这轮还没有找到，可以给我别的线索。';
 },null,null,topic);
 assert.equal(scoped.tool,'搜索共同记忆');
 assert.equal(scoped.total,0);
 assert.equal(scoped.cardId,undefined);
 await f.x.jointMemoryUseReceiptTool(f.c,'[查看记忆卡片|'+old.id+']','打开我之前那张旧卡片。',()=>true,async receipt=>{
  explicit=receipt;
  return '我打开了你指定的旧卡。';
 });
 assert.equal(explicit.cardId,old.id);
 assert.equal(f.x.jointMemoryState(f.c).jobs.length,1);
});


for(const [label,file] of BUNDLES)test(label+': covered card resolves the saved original and never a different same-time record',async()=>{
 const f=jointRewriteFixture(read(file));
 const original='重要约定：每年一起看雪；同一句约定写过好几遍重复重复重复重复。';
 const draft='重要约定：每年一起看雪';
 f.c.memory=[];
 f.c.summaries=[{text:original,ts:1710000000000},{id:'other',text:'同一时间的另一条重要约定',ts:1710000000000}];
 const target=f.x.jointMemoryCollect(f.c).find(row=>row.text===original);
 const j=await f.x.jointMemoryStart(f.c.id,'先出稿让我确认',{ids:[target.id],action:'rewrite',userApproved:false});
 assert.equal(j.status,'ready');
 assert.equal(await f.x.jointMemoryApply(f.c.id,j.id,true),true);
 const current=f.x.jointMemoryCollect(f.c).find(row=>row.text===draft);
 assert.notEqual(current.id,target.id);
 const lookup=()=>f.x.jointMemorySearchCandidates({plan:{role:f.c,aid:'main'},seen:new Map(),opened:new Map(),focus:j},'上一张',1);
 assert.deepEqual(Array.from(lookup().matches,r=>r.id),[current.id]);
 const receipt=f.x.jointMemoryReceipt(f.c,j.id,true);
 assert.equal(receipt.rows[0].text,original);
 assert.equal(receipt.rows[0].current.id,current.id);
 assert.equal(receipt.rows[0].current.text,draft);
 let reread='';
 await f.x.jointMemoryUseReceiptTool(f.c,'[打开共同记忆卡片|'+j.id+']','看看刚才那张卡的当前正文。',()=>true,async result=>{
  if(result.tool==='打开共同记忆卡片')return '[读取共同记忆|'+result.rows[0].current.id+']';
  reread=result.rows[0].text;
  return '读到了已保存的正文。';
 });
 assert.equal(reread,draft);
 f.c.summaries[0].text='后来编辑的不同正文';
 assert.equal(lookup().total,0,'a later unrelated edit cannot be substituted for the recorded successful write');
 assert.equal(f.x.jointMemoryReceipt(f.c,j.id,true).rows[0].current,undefined);
});

for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': the finished rewrite card opens the stored current text separately from the old version',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const before='晚灯约定：每年一起看晚灯；后来又把这句话反复写了一遍，还是相同的意思。';
  const after='晚灯约定：每年一起看晚灯';
  await page.evaluate(async before=>{
   const c=getC(cur().id);
   c.memory=[];c.summaries=[{text:before,ts:1710000000000}];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   const row=jointMemoryCollect(c).find(x=>x.text===before);
   await jointMemoryStart(c.id,'先给我这条的稿',{ids:[row.id],action:'rewrite',userApproved:false});
  },before);
  await page.getByRole('button',{name:'我同意整理并覆盖这 1 条',exact:true}).click();
  await page.locator('#cfmYes').click();
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');
  assert.equal(await page.locator('.jm-modal').isVisible(),false,'confirmation does not auto-open the result');
  await page.getByRole('button',{name:'查看共同记忆详情',exact:true}).last().click();
  const current=page.locator('.jm-modal').getByText('查看当前正文',{exact:true});
  await current.click({timeout:7000});
  assert.equal(await current.locator('..').locator('.jm-original').innerText(),after);
  assert.equal(await page.evaluate(()=>getC(cur().id).summaries[0].text),after);
  assert.equal(await page.locator('.jm-modal').getByText('查看覆盖前原文',{exact:true}).count(),1);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const [label,file] of BUNDLES)test(label+': role drafts a single mixed memory plan and confirmation applies only the chosen rows',async()=>{
 const f=jointRewriteFixture(read(file));
 const original='每年一起看雪是我们的约定；后面把同一句又多写了几遍重复重复。';
 const replacement='每年一起看雪是我们的约定';
 const expired='已经作废的旧临时提醒';
 const kept='必须保留的生日愿望';
 f.c.memory=[{id:'edit',text:original,ts:100,imp:5},{id:'remove',text:expired,ts:101},{id:'keep',text:kept,ts:102}];
 const initial=JSON.stringify(f.c.memory),request='哪些需要整理的整理一下，哪些可以删除的删除一下，你自己看一下记忆。';
 f.x.chatAPI=async messages=>{
  const system=messages[0].content,batch=JSON.parse(messages[1].content);
  const verify=system.includes('覆盖前事实核对');
  return JSON.stringify({items:batch.map(row=>verify?
   {id:row.id,matched:true,decision:'rewrite',replacement:row.candidate,reason:'事实都保留',missing:[],unsafe:false}:
   {id:row.id,matched:true,decision:row.text===original?'rewrite':row.text===expired?'delete':'keep',
    replacement:row.text===original?replacement:'',reason:'我看过并给出自己的决定'})});
 };
 assert.equal(f.x.jointMemoryIntent(request).action,'mixed');
 assert.equal(f.x.jointMemoryIntent('帮我看记忆，哪些整理一下，哪些可以删。').action,'mixed');
 assert.equal(f.x.jointMemoryIntent('帮我整理记忆，不要删除。').action,'rewrite');
 const shortcut=f.x.jointMemoryRoleTake(f.c,'[商量删除记忆|全部]',request);
 assert.equal(shortcut.items.length,0,'a deletion-only command cannot act on a mixed proposal request');
 const plan=f.x.jointMemoryRoleTake(f.c,'我会先把建议列出来。\n[拟共同记忆处理清单|全部]',request);
 assert.equal(await f.x.jointMemoryRoleRun(plan).then(j=>j.status),'ready');
 const j=f.x.jointMemoryState(f.c).jobs.at(-1);
 assert.equal(j.action,'mixed');
 assert.deepEqual(Array.from(j.rows,row=>row.decision),['rewrite','delete','keep']);
 assert.equal(JSON.stringify(f.c.memory),initial,'the role creates a proposal only');
 assert.match(f.x.jointMemoryReceiptActions(f.c.id,j,'ready'),/确认这份清单/);
 assert.equal(f.x.jointMemoryPendingConfirmation(f.c,'你要我现在确认吗？'),null);
 assert.equal(f.x.jointMemoryPendingConfirmation(f.c,'确认这份清单。'),j);
 assert.match(await f.x.jointMemoryUseReceiptTool(f.c,'好。','确认这份清单。',()=>true,async()=>assert.fail('a confirmed plan does not ask for another vote')),/已整理 1 条 · 已删除 1 条/);
 assert.deepEqual(JSON.parse(JSON.stringify(f.c.memory)),[{id:'edit',text:replacement,ts:100,imp:5},{id:'keep',text:kept,ts:102}]);
 assert.equal(j.rewritten,1);assert.equal(j.deleted,1);assert.equal(j.kept,1);
 assert.equal(f.x.jointMemoryReceipt(f.c,j.id,true).rows[0].current.text,replacement);
 assert.equal(await f.x.jointMemoryApply(f.c.id,j.id,true),false,'the same confirmation cannot run twice');

 f.c.memory=JSON.parse(initial);
 const stale=await f.x.jointMemoryStart(f.c.id,request,{action:'mixed'});
 f.c.memory[1].text='已在别处补充的原文';
 const afterEdit=JSON.stringify(f.c.memory);
 assert.equal(await f.x.jointMemoryApply(f.c.id,stale.id,true),false);
 assert.equal(JSON.stringify(f.c.memory),afterEdit,'a changed row blocks the whole original plan');

 f.c.memory=JSON.parse(initial);
 const failed=await f.x.jointMemoryStart(f.c.id,request,{action:'mixed'});
 f.x.saveNowAsync=async()=>{
  f.c.memory.find(row=>row.id==='keep').text='保存期间被另外保留的编辑';
  f.c.memory.push({id:'concurrent',text:'另外增加的新记忆'});
  return false;
 };
 assert.equal(await f.x.jointMemoryApply(f.c.id,failed.id,true),false);
 assert.equal(f.c.memory.find(row=>row.id==='edit').text,original);
 assert.equal(f.c.memory.find(row=>row.id==='remove').text,expired);
 assert.equal(f.c.memory.find(row=>row.id==='keep').text,'保存期间被另外保留的编辑');
 assert.equal(f.c.memory.find(row=>row.id==='concurrent').text,'另外增加的新记忆');
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': natural mixed-memory request presents one confirm button and keeps independent original text',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 let releaseRead;
 try{
  const heldRead=new Promise(resolve=>{releaseRead=resolve;});
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const rewrite='每年一起赏灯；之前反复记录过这个约定，然后又把同一句写了一遍。';
  const expired='早已作废的临时取件提醒';
  const retained='重要的紧急联系人约定';
  const req='看看我们的记忆。适合整理的先给我出稿，你愿意删的就标出来，其余保留。等我看完清单再确认。';
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const system=messages[0]?.content||'';
   let answer='我先列好建议，等你一起看。';
   if(system.includes('本轮只补记忆动作'))answer=JSON.stringify({execute:true,action:'mixed',target:'全部'});
   if(/本次准备共同记忆处理清单|覆盖前事实核对/.test(system)&&messages[1]?.role==='user'){
    if(system.includes('本次准备共同记忆处理清单'))await heldRead;
    const batch=JSON.parse(messages[1].content);
    const verify=system.includes('覆盖前事实核对');
    const items=batch.map(row=>verify?{id:row.id,matched:true,decision:'rewrite',replacement:row.candidate,reason:'重要事实都保留',missing:[],unsafe:false}:
     {id:row.id,matched:true,decision:row.text===rewrite?'rewrite':row.text===expired?'delete':'keep',reason:'这是我自己逐条决定的',replacement:row.text===rewrite?'每年一起赏灯':''});
    answer=JSON.stringify({items});
   }
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(({rewrite,expired,retained,req})=>{
   const c=getC(cur().id);
   c.memory=[{id:'edit',text:rewrite,ts:1710000000000},{id:'remove',text:expired,ts:1710000001000},{id:'keep',text:retained,ts:1710000002000}];
   c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   jointMemoryPreviewAsk(req);
  },{rewrite,expired,retained,req});
  const card=page.locator('.joint-memory-card').last();
  await card.getByText('Ta正在列记忆处理清单',{exact:true}).waitFor({timeout:7000});
  assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).read),0);
  assert.equal(await page.getByText('已请Ta确认是否列清单，尚未开始查阅。',{exact:true}).count(),0);
  releaseRead();
  await card.getByText('建议整理 1 条 · 同意删除 1 条 · 保留 1 条',{exact:true}).waitFor({timeout:14000});
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory.map(row=>row.text)),[rewrite,expired,retained]);
  await card.getByRole('button',{name:'查看共同记忆详情'}).click();
  const details=page.locator('.jm-modal');
  assert.equal(await details.getByRole('button',{name:'确认这份清单',exact:true}).count(),1);
  await details.getByText('查看原文与整理稿',{exact:true}).click();
  assert.equal(await details.getByText('每年一起赏灯',{exact:true}).count(),1);
  await details.getByRole('button',{name:'确认这份清单',exact:true}).click();
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done');
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory.map(row=>row.text)),['每年一起赏灯',retained]);
  assert.equal(await page.locator('#cfmYes').isVisible(),false);
  assert.deepEqual(errors,[]);
 }finally{releaseRead?.();await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': a mixed plan promise shows the real waiting and no-start states',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 let release;
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  let actualReads=0;
  const held=new Promise(resolve=>{release=resolve;});
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const system=messages[0]?.content||'';
   let answer='好，我先看看，重要的都保留。';
   if(system.includes('本轮只补记忆动作')){
    await held;
    answer='好，我会看一下。';
   }
   if(system.includes('本次准备共同记忆处理清单'))actualReads++;
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(()=>jointMemoryPreviewAsk('看看我们的记忆。适合整理的先给我出稿，你愿意删的就标出来，其余保留。等我看完清单再确认。'));
  await page.getByText('已请Ta确认是否列清单，尚未开始查阅。',{exact:true}).waitFor({timeout:7000});
  assert.equal(actualReads,0);
  release();
  await page.getByText('Ta这次没有发起清单，未开始查阅。',{exact:true}).waitFor({timeout:7000});
  assert.equal(actualReads,0);
  assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.length),0);
  assert.deepEqual(errors,[]);
 }finally{release?.();await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': an interrupted draft check distinguishes one completed read and resumes without rereading',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const original='每年一起赏灯是约定。已经把这句话重复记录好几遍了。';
  const replacement='每年一起赏灯是约定。';
  let reads=0,inspectionCalls=0,verified=false;
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const system=messages[0]?.content||'';
   let answer='';
   if(system.includes('本次先决定是否查看')){
    inspectionCalls++;
    answer='上次的稿子我还没核对完。';
   }
   if(system.includes('覆盖前事实核对')){
    const batch=JSON.parse(messages[1].content);
    answer=JSON.stringify({items:verified?batch.map(row=>({id:row.id,matched:true,decision:'rewrite',reason:'重要事实都保留',missing:[],unsafe:false})):[]});
   }else if(system.includes('本次准备共同记忆处理清单')){
    reads++;
    const batch=JSON.parse(messages[1].content);
    answer=JSON.stringify({items:batch.map(row=>({id:row.id,matched:true,decision:'rewrite',replacement,reason:'删去重复'}))});
   }
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(text=>{
   const c=getC(cur().id);
   c.memory=[{id:'one',text,ts:1710000000000}];
   c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   jointMemoryStart(c.id,'请为这条列处理建议',{action:'mixed'});
  },original);
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='failed');
  const card=page.locator('.joint-memory-card').last();
  assert.match(await card.innerText(),/整理稿核对中断/);
  assert.match(await card.innerText(),/1 条原文已全部读完/);
  assert.match(await card.innerText(),/处理结果还不完整/);
  assert.equal(reads,1);
  assert.equal(inspectionCalls,0);
  assert.equal(await page.evaluate(()=>getC(cur().id).memory[0].text),original);
  verified=true;
  await card.getByRole('button',{name:'继续核对整理稿',exact:true}).click();
  await card.getByText('待确认的记忆处理清单',{exact:true}).waitFor({timeout:7000});
  assert.equal(reads,1);
  assert.equal(inspectionCalls,0);
  assert.equal(await page.evaluate(()=>getC(cur().id).memory[0].text),original);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': a manual multi-select deletion keeps the role’s revised single choice across chat turns',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors}=await jointMemoryBrowserFixture(browser,entry);
  const target='晚上两个人窝在沙发上，腻在一起看完电影。那一段是平常的睡前日常。';
  const similar='坐在沙发上商量搬家的重要约定。';
  const unrelated='还有一条没勾选的日常，也是在沙发上腻在一起。';
  const selected=[...Array.from({length:8},(_,i)=>'要留下的独立约定'+i),similar,target];
  const choose='刚才保留的十条里面，选一条你愿意删的。';
  const confirm='把那条在沙发上逆在一起的日常删掉。';
  const scopes=[];
  await page.route('https://api.jm.test/**',async route=>{
   const {messages=[]}=JSON.parse(route.request().postData()||'{}');
   const system=messages[0]?.content||'',user=String(messages.findLast(m=>m.role==='user')?.content||'');
   const evidence=system.split('\n').find(line=>line.startsWith('{"deletionScope":'));
   const scope=evidence&&JSON.parse(evidence).deletionScope;
   if(scope)scopes.push(scope);
   let answer='在听。';
   if(system.includes('本次先决定是否查看'))answer=JSON.stringify({inspect:true,reply:'我看看你勾选的。'});
   else if(system.includes('对方已经明确选中下面的每一条原文')){
    answer=JSON.stringify({items:JSON.parse(user).map(row=>({id:row.id,matched:true,decision:'keep',reason:'我想留下这条'}))});
   }else if(user.includes(choose)){
    const row=scope?.rows.find(r=>r.text===target);
    const hasRecovery=messages.some(message=>message.role==='system'&&message.content.includes('"tool":"尚未调用"'));
    answer=row&&hasRecovery?'我同意删那条沙发上的日常。\n[决定共同删除|'+row.id+'|同意|只是睡前日常]':'我选沙发上的那条日常。';
   }else if(user.includes(confirm))answer='好，我知道你说的是哪条。';
   await route.fulfill({status:200,contentType:'application/json',json:{choices:[{message:{content:answer},finish_reason:'stop'}]}});
  });
  await page.evaluate(async({selected,unrelated})=>{
   const c=getC(cur().id);
   c.memory=[...selected,unrelated];c.summaries=[];S.cohabitation.homes[c.id].summaries=[];S.offline[c.id].memory=[];
   const ids=jointMemoryCollect(c).filter(row=>selected.includes(row.text)).map(row=>row.id);
   await jointMemoryManualStart(c.id,'请决定这十条要不要删除',{ids,action:'review',userApproved:true});
  },{selected,unrelated});
  const originalCard=await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).id);
  assert.equal(await page.evaluate(()=>jointMemoryState(getC(cur().id)).jobs.at(-1).status),'kept');
  await page.evaluate(text=>jointMemoryPreviewAsk(text),choose);
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='ready',null,{timeout:6500});
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[...selected,unrelated]);
  const nomination=scopes.find(scope=>scope.request===choose);
  assert.equal(nomination.cardId,originalCard);
  assert.equal(nomination.rows.length,10);
  assert.deepEqual(await page.evaluate(()=>{
   const scope=jointMemoryNamedDelete(getC(cur().id),'把那条日常删掉。');
   return {approved:scope.approved,recorded:!!scope.recorded};
  }),{approved:false,recorded:false});
  for(const [index,text] of ['我去倒杯水。','我回来了。'].entries()){
   await page.evaluate(value=>jointMemoryPreviewAsk(value),text);
   await page.waitForFunction(count=>msgs(cur().id).filter(item=>item.role==='assistant'&&item.content==='在听。').length===count,index+1);
  }
  await page.evaluate(text=>jointMemoryPreviewAsk(text),confirm);
  await page.waitForFunction(()=>jointMemoryState(getC(cur().id)).jobs.at(-1)?.status==='done',null,{timeout:6500});
  assert.deepEqual(await page.evaluate(()=>getC(cur().id).memory),[...selected.filter(text=>text!==target),unrelated]);
  const applied=scopes.find(scope=>scope.request===confirm);
  assert.deepEqual(applied.rows.map(row=>row.text),[target]);
  assert.equal(scopes.filter(scope=>scope.request===confirm).length,1,'reuse the recorded role decision without asking for a new vote');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});


for(const entry of ['小手机.html',PRIV_DIR+'index.html'])test(entry+': the multi-select list sorts newest first and opens full text without changing a checkbox',async()=>{
 const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
 const browser=await chromium.launch({headless:true,args:['--mute-audio']});
 try{
  const {page,errors,apiCalls}=await jointMemoryBrowserFixture(browser,entry);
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
   S.cohabitation.homes[role.id].summaries=[];S.offline[role.id].memory=[];
  },full);
  const before=await page.evaluate(()=>JSON.stringify(getC(cur().id).memory));
  await page.getByRole('button',{name:'查看演示记忆',exact:true}).click();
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
  assert.equal(apiCalls.length,0);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
});
