import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {read,PRIV_DIR} from './_helpers.mjs';
const source=read(PRIV_DIR+'private-stardew-sync.js'),dataSource=read(PRIV_DIR+'stardew-sync-data.js');
function auditFixture(now=Date.now()){
 return {serverTime:new Date(now).toISOString(),packetRevision:7,availableMemories:40,availableSummaries:12,
 gameContactAt:new Date(now-45000).toISOString(),
 events:{total:128,dialogue:112,diary:16,lastEventAt:new Date(now-65000).toISOString()},
 offered:{revision:7,at:new Date(now-50000).toISOString(),memories:40,summaries:12},
 acknowledged:{revision:7,at:new Date(now-40000).toISOString(),memories:40,summaries:12}};
}
function runtime(){
 const c={id:'role',wechat:[],memory:['KEEP_MEMORY'],persona:'PRIVATE_PERSONA',summaries:[{text:'EXCLUDE_WECHAT_SUMMARY'}]},home={msgs:[],summaries:[{text:'KEEP_COHAB_SUMMARY'}]},calls=[],ls=new Map();let account='main',saveOK=true,hold=null,originalHomeCalls=0,issued=0;
 const ctx={Map,Set,Date,JSON,Math,Number,String,Array,Object,Intl,btoa,console,setInterval:()=>1,clearInterval:()=>{},setTimeout:()=>1,
 S:{couple:{cid:'role'},cohabitation:{homes:{role:home}}},actId:()=>account,getC:id=>id==='role'?c:null,cohabData:()=>home,
 privateNativeAppOn:()=>true,gateOK:()=>true,isMain:()=>true,companionState:()=>({linked:true}),cloudId:()=> 'fixture-owner',companionOwnerSecret:()=> 'fixture-secret',companionCloudURL:()=> 'https://private.example',companionHeaders:()=>({apikey:'fixture-anon'}),esc:v=>String(v||'').replaceAll('&','&amp;').replaceAll('\"','&quot;'),
 localStorage:{getItem:k=>ls.get(k)||null,setItem:(k,v)=>ls.set(k,v),removeItem:k=>ls.delete(k)},
 document:{visibilityState:'visible',querySelector:()=>null,getElementById:()=>null,addEventListener:()=>{}},APPRUN:{cozyhome:()=>originalHomeCalls++},_off:null,
 msgsForAccount:()=>c.wechat,msgToText:m=>m.content||'',uiConfirm:async()=>true,memoryList:()=>c.memory,memoryText:x=>x,save:()=>{},saveNowAsync:async()=>saveOK,toast:()=>{},render:()=>{},go:()=>{},cur:()=>({p:'home'}),cohabMaybeSummarize:async()=>{},
 companionRpc:async(name,args)=>{calls.push({name,args});if(hold)return hold;return args.p_action==='revoke'?{linked:false,cursor:0,events:[]}:args.p_action==='pair'?{linked:true,link:'11111111-2222-4333-8444-555555555555',token:(++issued).toString(16).padStart(64,'0'),cursor:0,events:[]}:{linked:true,cursor:2,leaseUntil:'2090-01-01T00:00:00Z',events:[{event:{id:'game_event_123456789',kind:'assistant',text:'GAME_REPLY',time:1700000000000}},{event:{id:'diary_event_123456789',kind:'diary',text:'GAME_DIARY',gameDate:'春季4日',time:1700000000001}}]};}};
 ctx.window=ctx;vm.runInNewContext(dataSource,ctx);vm.runInNewContext(source,ctx);return{ctx,home,c,calls,ls,setAccount:v=>account=v,setHold:v=>hold=v,setSaveOK:v=>saveOK=v,originalHomeCalls:()=>originalHomeCalls};
}
test('private Stardew sends only selected memory fields and deduplicates game records',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);const markup=r.ctx.NorthStardewApp.markup();const code=markup.match(/value="(NS1\.[^"]+)"/);assert(code,'pairing must produce a usable private code');const decoded=JSON.parse(atob(code[1].slice(4)));assert.equal(decoded.url,'https://private.example');assert.equal(decoded.key,'fixture-anon');await r.ctx.NorthStardewApp.sync('sync',true);await r.ctx.NorthStardewApp.sync('sync',true);
 assert.equal(r.calls[0].name,'phone_stardew_owner');assert.equal(r.calls[0].args.p_target,'fixture-owner');assert.deepEqual(JSON.parse(JSON.stringify(r.calls[0].args.p_packet)),{wechatMemories:['KEEP_MEMORY'],cohabSummaries:['KEEP_COHAB_SUMMARY']});
 assert.equal(r.home.msgs.length,2);assert.equal(r.home.msgs[0].who,'ta');assert.equal(r.home.msgs[1].source,'stardew-diary');assert.equal(r.home.stardewCursor,2);assert.equal(r.home.stardewSummaryPending,true);assert.equal(r.ctx.NorthStardewApp.isActive('role'),true);assert.equal(r.home.summaries.length,1);
});
test('private Stardew refuses stale account, reset, deleted role and old unpaired scopes',async()=>{
 for(const change of [r=>r.setAccount('other'),r=>r.c._memoryResetAt=Date.now(),r=>r.c.deleted=true,r=>r.c.blocked=true]){
  const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);let release;r.setHold(new Promise(resolve=>release=resolve));const pending=r.ctx.NorthStardewApp.sync('sync',true);change(r);release({linked:true,cursor:1,events:[{event:{id:'late_event_123456789',kind:'assistant',text:'LATE_REPLY',time:1700000000000}}]});await pending;assert.equal(r.home.msgs.length,0);
 }
 const r=runtime();await r.ctx.NorthStardewApp.sync('sync',true);assert.equal(r.calls.length,0);await r.ctx.NorthStardewApp.sync('pair',true);r.c._memoryResetAt=Date.now();await r.ctx.NorthStardewApp.sync('sync',true);assert.equal(r.calls.length,1);
});
test('private Stardew keeps the original 3D home and defers summaries until a local turn',async()=>{
 const r=runtime();r.ctx.NorthStardewApp.switchMode('3d');assert.equal(r.originalHomeCalls(),1);await r.ctx.NorthStardewApp.sync('pair',true);await r.ctx.NorthStardewApp.sync('sync',true);r.ctx.NorthStardewApp.switchMode('3d');assert.equal(r.originalHomeCalls(),1);assert.equal(r.home.stardewSummaryPending,true);
});
test('private Stardew startup and shells preserve native identity, original 3D and web isolation',()=>{
 assert(source.includes('PRIVATE_STARDEW_SYNC_V1'));assert(!source.includes('NorthPublicRuntime'));for(const file of ['index.html','小手机.html'])assert(read(PRIV_DIR+file).includes('private-stardew-sync.js'));assert(!read('小手机.html').includes('private-stardew-sync.js'));
});
test('real Stardew SQL protects owner scope, game tokens, deduplication and re-pair history',async()=>{
 const require=createRequire(import.meta.url),{PGlite}=require(path.join(os.homedir(),'AppData/Local/CodexHardwareTests/robot-voice-sql-runtime/node_modules/@electric-sql/pglite/dist/index.cjs'));const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema extensions;
 create table phone_companion_links(target text primary key,owner_secret_hash text not null);
 create function phone_companion_hash(v text) returns text language sql immutable as $$select md5(v)$$;
 create function phone_companion_owner_ok(t text,s text) returns boolean language sql as $$select exists(select 1 from phone_companion_links where target=t and owner_secret_hash=md5(s))$$;
 create function extensions.gen_random_bytes(n int) returns bytea language sql as $$select decode(string_agg(substr(replace(gen_random_uuid()::text,'-',''),1,2),''),'hex') from generate_series(1,n)$$;
 insert into phone_companion_links values('owner',md5('secret')),('other',md5('other-secret'));
 alter default privileges in schema public grant execute on functions to anon,authenticated;
 alter default privileges in schema public grant all on tables to anon,authenticated;`);
 await db.exec(read('supabase/migrations/202611290001_phone_stardew_sync.sql'));
 await db.exec(read('supabase/migrations/202611290002_phone_stardew_private_acl.sql'));
 await db.exec(read('supabase/migrations/202611290003_phone_stardew_sync_receipts.sql'));
 await db.exec(read('supabase/migrations/202611290004_phone_stardew_context.sql'));
 if(!process.env.FIX_TEST_OLD)await db.exec(read('supabase/migrations/202612010001_phone_stardew_itinerary.sql'));
 const owner=async(action,after=0,packet=null,secret='secret',role='role')=>(await db.query('select phone_stardew_owner($1,$2,$3,$4,$5,$6,$7::jsonb,$8) r',['owner',secret,'main',role,action,after,packet&&JSON.stringify(packet),'Asia/Shanghai'])).rows[0].r;
 await assert.rejects(owner('pair',0,null,'wrong'),/unauthorized/);await assert.rejects(db.query('select phone_stardew_owner($1,$2,$3,$4,$5)', ['yb_'+'x'.repeat(24),'b'.repeat(64),'main','role','pair']),/unauthorized/);const pair=await owner('pair');const session='11111111-1111-4111-8111-111111111111';
 const game=async(action,events=[],token=pair.token,link=pair.link,revision=-1,status={activity:'在家',place:'农场'})=>(await db.query('select phone_stardew_game($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8) r',[link,token,action,session,12,JSON.stringify(events),status==null?null:JSON.stringify(status),revision])).rows[0].r;
 await assert.rejects(game('start',[],'f'.repeat(64)),/unauthorized/);await owner('sync',0,{wechatMemories:['memory'],cohabSummaries:['summary']});const start=await game('start');assert.deepEqual(start.packet,{wechatMemories:['memory'],cohabSummaries:['summary']});
 const event={id:'game_event_123456789',kind:'assistant',text:'GAME_REPLY',time:1700000000000,gameDate:'春季4日'};await game('sync',[event,event]);const got=await owner('sync');assert.equal(got.events.length,1);assert.equal((await owner('sync',got.cursor)).events.length,0);assert.equal((await owner('sync',0,null,'secret','other-role')).linked,false);
 await assert.rejects(owner('sync',0,{wechatMemories:[],cohabSummaries:[],apiKey:'forbidden'}),/invalid packet/);await assert.rejects(game('sync',[{...event,id:'invalid_event_12345678',kind:'system'}]),/invalid event/);
 const active=await db.query('select phone_stardew_active($1,$2) active',['owner','role']);assert.equal(active.rows[0].active,true);
 const again=await owner('pair');assert.equal(again.events.length,0);assert.equal(again.cursor,got.cursor);assert.equal((await db.query('select count(*)::int n from phone_stardew_events')).rows[0].n,1);await assert.rejects(game('sync'),/unauthorized/);
 for(const role of ['anon','authenticated'])assert.equal((await db.query("select has_function_privilege($1,'phone_stardew_active(text,text)','execute') allowed",[role])).rows[0].allowed,false);
 assert.equal((await db.query("select has_function_privilege('service_role','phone_stardew_active(text,text)','execute') allowed")).rows[0].allowed,true);
 assert.equal((await db.query("select has_table_privilege('anon','phone_stardew_events','select') allowed")).rows[0].allowed,false);
 const offered=await game('start',[],again.token,again.link);
 const beforeAck=(await owner('sync')).audit;
 assert.equal(beforeAck.events.total,1);assert.equal(beforeAck.offered.memories,1);assert.equal(beforeAck.acknowledged.at,null);
 const diary={...event,id:'diary_receipt_123456789',kind:'diary'};
 await game('sync',[diary,diary],again.token,again.link,offered.packetRevision);
 const receipt=(await owner('sync')).audit;
 assert.equal(receipt.events.total,2);assert.equal(receipt.events.dialogue,1);assert.equal(receipt.events.diary,1);
 assert.equal(receipt.acknowledged.revision,offered.packetRevision);assert.equal(receipt.acknowledged.memories,1);assert(receipt.gameContactAt);
 for(const role of ['anon','authenticated'])assert.equal((await db.query("select has_function_privilege($1,'phone_stardew_game_core_v1(uuid,text,text,uuid,integer,jsonb,jsonb,bigint)','execute') allowed",[role])).rows[0].allowed,false);
 const turn=n=>({id:'context-turn-'+n,at:1700000000000+n*1000,userAt:1700000000000+n*1000,assistantAt:1700000000500+n*1000,user:'USER_'+n,assistant:'ASSISTANT_'+n});
 const context={wechatMemories:['LATEST_MEMORY'],cohabSummaries:['LATEST_SUMMARY'],
  wechatTurns:[1,2,3,4].map(turn),cohabTurns:[5,6,7,8].map(turn),wechatLastUserAt:1700000010000,cohabLastUserAt:1700000011000};
 await game('sync',[],again.token,again.link,-1,{wechatContextRounds:3,cohabContextRounds:0});
 const configured=await owner('sync',0,context);assert.equal(configured.stardewContextVersion,1);
 let delivered=await game('sync',[],again.token,again.link);
 assert.deepEqual(delivered.packet.wechatTurns.map(t=>t.id),['context-turn-2','context-turn-3','context-turn-4']);
 assert.deepEqual(delivered.packet.cohabTurns,[]);assert(!('cohabLastUserAt' in delivered.packet));
 await db.exec('update phone_stardew_links set phone_until=null');
 await game('stop',[],again.token,again.link,-1,null);
 const offline=await owner('sync');assert.equal(offline.status.wechatContextRounds,3);assert.equal(offline.status.cohabContextRounds,0);
 await game('start',[],again.token,again.link,-1,{wechatContextRounds:0,cohabContextRounds:3});
 await owner('sync',0,context);delivered=await game('sync',[],again.token,again.link);
 assert.deepEqual(delivered.packet.wechatTurns,[]);assert(!('wechatLastUserAt' in delivered.packet));
 assert.deepEqual(delivered.packet.cohabTurns.map(t=>t.id),['context-turn-6','context-turn-7','context-turn-8']);
 await game('sync',[],again.token,again.link,-1,{wechatContextRounds:99,cohabContextRounds:3});
 assert.equal((await owner('sync')).status.wechatContextRounds,0,'an invalid game cap cannot re-enable a disabled channel');
 await owner('sync',0,{wechatMemories:['REPLACED_MEMORY'],cohabSummaries:[]});
 delivered=await game('sync',[],again.token,again.link);assert.deepEqual(delivered.packet,{wechatMemories:['REPLACED_MEMORY'],cohabSummaries:[]},'legacy packet replaces lists without retaining prior context');
 await assert.rejects(owner('sync',0,{...context,wechatTurns:[{...turn(1),assistantAt:1700000000000}]}),/invalid packet/);
 for(const role of ['anon','authenticated']){
  assert.equal((await db.query("select has_function_privilege($1,'phone_stardew_validate_turns(jsonb)','execute') allowed",[role])).rows[0].allowed,false);
 }
 // Exercise the real independent itinerary RPC, including stale delivery and credential rotation.
 const hash=n=>n.toString(16).padStart(64,'0'),batch='aaaaaaaa-1111-4111-8111-111111111111';
 const itinerary=(revision,entries=[{id:hash(1),kind:'place',text:'11:40 到了诊所'}])=>({v:1,batch,id:hash(revision),revision,goldSpent:350,omitted:0,entries});
 const sendItinerary=async(snapshot,token=again.token,gameSession=session)=>(await db.query('select phone_stardew_itinerary_game_v1($1,$2,$3,$4::jsonb) r',[again.link,token,gameSession,JSON.stringify(snapshot)])).rows[0].r;
 const readItinerary=async(account='main',role='role',secret='secret')=>(await db.query('select phone_stardew_itinerary_owner_v1($1,$2,$3,$4) r',['owner',secret,account,role])).rows[0].r;
 const firstItinerary=itinerary(100);
 assert.deepEqual(await sendItinerary(firstItinerary),{accepted:firstItinerary.id});
 assert.deepEqual(await sendItinerary({...firstItinerary,revision:99}),{accepted:firstItinerary.id});
 assert.deepEqual((await readItinerary()).itinerary,firstItinerary);
 assert.deepEqual((await owner('sync')).itinerary,firstItinerary,'normal sync carries latest detail independently of chat cursors');
 const secondItinerary=itinerary(101,[...firstItinerary.entries,{id:hash(2),kind:'review',text:'13:10 克劳德实际回应：知道了。'}]);
 await sendItinerary(secondItinerary);await sendItinerary(firstItinerary);
 assert.deepEqual((await readItinerary()).itinerary,secondItinerary,'late snapshot cannot roll back the latest record');
 const nextDay={...itinerary(102),batch:'bbbbbbbb-2222-4222-8222-222222222222'};
 await sendItinerary(nextDay);await sendItinerary(secondItinerary);
 assert.deepEqual((await readItinerary()).itinerary,nextDay,'only the latest recorded game day is retained');
 assert.equal((await db.query('select count(*)::int n from phone_stardew_itineraries')).rows[0].n,1);
 await assert.rejects(sendItinerary({...nextDay,goldSpent:999}),/identity conflict/);
 await assert.rejects(sendItinerary({...itinerary(103),entries:[{id:hash(3),kind:'system',text:'BAD'}]}),/invalid itinerary entry/);
 await assert.rejects(sendItinerary({...itinerary(103),entries:[firstItinerary.entries[0],firstItinerary.entries[0]]}),/duplicate itinerary entry/);
 await assert.rejects(sendItinerary(itinerary(103),'f'.repeat(64)),/unauthorized/);
 await assert.rejects(sendItinerary(itinerary(103),again.token,'cccccccc-3333-4333-8333-333333333333'),/stale session/);
 await assert.rejects(readItinerary('main','role','wrong'),/unauthorized/);
 assert.equal((await readItinerary('other-account')).linked,false);assert.equal((await readItinerary('main','other-role')).linked,false);
 await db.exec("update phone_stardew_links set lease_until=now()-interval '1 second'");
 await assert.rejects(sendItinerary(itinerary(103)),/stale session/);
 assert.deepEqual((await readItinerary()).itinerary,nextDay,'offline manual detail is retained');
 await game('start',[],again.token,again.link);
 for(const databaseRole of ['anon','authenticated'])assert.equal((await db.query("select has_table_privilege($1,'phone_stardew_itineraries','select') allowed",[databaseRole])).rows[0].allowed,false);
 await owner('revoke');const newPair=await owner('pair');
 assert.equal(newPair.audit.acknowledged.at,null);assert.equal(newPair.audit.events.total,2);
 assert.equal((await readItinerary()).itinerary,null,'new credentials never inherit the previous pairing itinerary');
 await assert.rejects(sendItinerary(itinerary(103)),/unauthorized/);
 }finally{await db.close();}
});

test('private Stardew real HTML renders narrow screens, pairs and imports without leaking other role context',{timeout:60000},async()=>{
 const {createServer}=await import('node:http'),{chromium}=createRequire(import.meta.url)('playwright');
 const root=path.resolve('.'),server=createServer((req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1),file=path.resolve(root,name);if(!file.startsWith(root+path.sep))throw Error('bad-path');res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg'})[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));}catch(_){res.writeHead(404);res.end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--mute-audio']});const page=await browser.newPage({viewport:{width:430,height:900},hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.fulfill({status:204}));
  await page.goto(origin+'/'+PRIV_DIR+'index.html?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady);
  await page.evaluate(()=>{
   const c=S.contacts[0];S.couple={cid:c.id};S.me.locked=false;S.jail=null;c.memory=['KEEP_WECHAT_MEMORY'];c.persona='EXCLUDE_PERSONA';c.summaries=[{text:'EXCLUDE_WECHAT_SUMMARY'}];const d=cohabData(c.id);d.summaries=[{text:'KEEP_COHAB_SUMMARY'}];d.msgs=[];
   window.__SMALL_PHONE_PRIVATE__=true;window.__SMALL_PHONE_DEVICE_SYNC_RETIRED__=true;window.SmallPhoneNative={request:async()=>({})};gateOK=()=>true;companionState=()=>({linked:true});cloudId=()=> 'fixture-owner';companionOwnerSecret=()=> 'fixture-secret';companionCloudURL=()=> 'https://private.example';companionHeaders=()=>({apikey:'fixture-anon'});saveNowAsync=async()=>true;uiConfirm=async()=>true;
   window.stardewAudit={serverTime:new Date().toISOString(),packetRevision:7,availableMemories:40,availableSummaries:12,
    gameContactAt:new Date(Date.now()-45000).toISOString(),events:{total:128,dialogue:112,diary:16,lastEventAt:new Date(Date.now()-65000).toISOString()},
    offered:{revision:7,at:new Date(Date.now()-50000).toISOString(),memories:40,summaries:12},
    acknowledged:{revision:7,at:new Date(Date.now()-40000).toISOString(),memories:40,summaries:12}};
   window.stardewPackets=[];window.stardewIssued=0;companionRpc=async(name,args)=>{stardewPackets.push(args);return args.p_action==='revoke'?{linked:false,cursor:0,events:[]}:args.p_action==='pair'?{linked:true,link:'11111111-2222-4333-8444-555555555555',token:(++stardewIssued).toString(16).padStart(64,'0'),cursor:0,events:[],audit:stardewAudit}:{linked:true,cursor:1,audit:stardewAudit,leaseUntil:'2090-01-01T00:00:00Z',status:{activity:'在家',place:'农场'},events:args.p_after===0?[{event:{id:'html_game_event_123456',kind:'assistant',text:'GAME_REPLY',time:1700000000000}}]:[]};};
   window.stardewRenderTrace=[];const originalRender=render;
   render=function(...args){stardewRenderTrace.push({kind:'render',open:document.querySelector('details[data-stardew-panel="settings"]')?.open,stack:new Error().stack});return originalRender.apply(this,args);};
   document.addEventListener('toggle',e=>{if(e.target.matches?.('details[data-stardew-panel="settings"]'))stardewRenderTrace.push({kind:'toggle',open:e.target.open});},true);
   document.getElementById('gate')?.remove();APPRUN.cozyhome();
  });
  await page.getByRole('heading',{name:'温馨小家',exact:true}).waitFor();
  await page.evaluate(()=>Promise.all(document.getAnimations().map(animation=>animation.finished.catch(()=>{}))));
  await page.locator('details[data-stardew-panel="settings"]>summary').click();
  try { await page.getByRole('button',{name:'生成配对码',exact:true}).waitFor({state:'visible',timeout:5000}); }
  catch(error){
   console.log(JSON.stringify(await page.evaluate(()=>({trace:stardewRenderTrace,details:document.querySelector('details[data-stardew-panel="settings"]')?.outerHTML}))));
   await page.screenshot({path:'.codex_tmp/stardew-page-preview.png',animations:'disabled'});throw error;
  }
  await page.getByRole('button',{name:'生成配对码',exact:true}).click();
  await page.waitForFunction(()=>!!document.getElementById('north-stardew-code'));
  if(process.env.NORTH_STARDEW_TRACE)console.log(JSON.stringify(await page.evaluate(()=>stardewRenderTrace)));
  const packet=await page.evaluate(()=>stardewPackets[0].p_packet);assert.deepEqual(packet,{wechatMemories:['KEEP_WECHAT_MEMORY'],cohabSummaries:['KEEP_COHAB_SUMMARY']});
  await page.getByRole('button',{name:'立即补传',exact:true}).click();await page.waitForFunction(()=>cohabData(S.couple.cid).msgs.some(m=>m.text==='GAME_REPLY'));
  const visible=await page.evaluate(()=>({count:cohabData(S.couple.cid).msgs.length,source:cohabData(S.couple.cid).msgs[0].source,bg:getComputedStyle(document.querySelector('.north-stardew')).backgroundColor,muted:roleOnlineProactiveBlocked(S.couple.cid)}));assert.equal(visible.count,1);assert.equal(visible.source,'stardew');assert.equal(visible.bg,'rgb(0, 0, 0)');assert.equal(visible.muted,true);
  for(const width of [320,430]){
   await page.setViewportSize({width,height:900});
   const cover=await page.locator('.north-stardew-cover').boundingBox();
   assert(Math.abs(cover.width-cover.height)<1,'cover must be square without side bars');
   assert(await page.evaluate(()=>document.querySelector('.north-stardew').scrollWidth<=document.documentElement.clientWidth),'narrow screen overflow');
  }
  await page.setViewportSize({width:320,height:568});
  const pane=page.locator('.north-stardew');
  await pane.evaluate(el=>{el.scrollTop=0;});
  const scrollBox=await pane.boundingBox();
  const client=await page.context().newCDPSession(page);
  const x=Math.round(scrollBox.x+scrollBox.width/2),startY=Math.round(scrollBox.y+scrollBox.height-60);
  await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:startY}]});
  for(let step=1;step<=8;step++)await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:startY-step*32}]});
  await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await page.waitForTimeout(250);
  await pane.evaluate(el=>new Promise(resolve=>{let prior=el.scrollTop,stable=0,frames=0;const tick=()=>{const current=el.scrollTop;stable=Math.abs(current-prior)<.1?stable+1:0;prior=current;if(stable>=4||++frames>=120)resolve();else requestAnimationFrame(tick);};requestAnimationFrame(tick);}));
  assert(await pane.evaluate(el=>el.scrollTop>50),'expanded settings must scroll with a finger swipe');
  const scrollBefore=await pane.evaluate(el=>el.scrollTop);
  await page.evaluate(()=>NorthStardewApp.sync('sync'));
  const scrollAfter=await pane.evaluate(el=>el.scrollTop);assert(Math.abs(scrollAfter-scrollBefore)<2,'background redraw retains scroll position '+JSON.stringify({scrollBefore,scrollAfter}));
  await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  await page.getByRole('button',{name:'复制地址',exact:true}).click();
  assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'https://private.example');
  const buttons=page.locator('.north-stardew details button'),panel=await page.locator('.north-stardew-panel').boundingBox(),boxes=[];
  for(let index=0;index<await buttons.count();index++){
   const box=await buttons.nth(index).boundingBox();boxes.push(box);
   assert(box.x-panel.x>=12&&panel.x+panel.width-box.x-box.width>=12,'settings buttons have room inside the card border');
  }
  for(let index=1;index<boxes.length;index++){
   const previous=boxes[index-1],box=boxes[index];
   assert(Math.abs(box.y-previous.y)<1?box.x-previous.x-previous.width>=8:box.y-previous.y-previous.height>=8,'settings buttons have independent spacing and wrap');
  }
  await page.getByRole('button',{name:'生成配对码',exact:true}).click();
  await page.locator('#north-stardew-code').waitFor({state:'visible'});
  await page.getByRole('button',{name:'解除配对',exact:true}).click();
  await page.waitForFunction(()=>stardewPackets.some(p=>p.p_action==='revoke'));await page.locator('#north-stardew-code').waitFor({state:'detached'});
  await page.getByRole('button',{name:'生成配对码',exact:true}).click();
  await page.locator('#north-stardew-code').waitFor({state:'visible'});
  await page.setViewportSize({width:430,height:740});
  await pane.evaluate(el=>{el.scrollTop=0;});
  await page.mouse.move(250,600);await page.mouse.wheel(0,900);
  await page.waitForTimeout(150);
  assert(await pane.evaluate(el=>el.scrollTop>50),'expanded settings also scroll with a wheel');
  const codeBox=await page.locator('#north-stardew-code').boundingBox(),paneBox=await pane.boundingBox();
  assert(codeBox.y>=paneBox.y&&codeBox.y+codeBox.height<=paneBox.y+paneBox.height,'bottom pairing field is fully reachable');
  await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));

  if(process.env.NORTH_STARDEW_SCREENSHOT)await page.screenshot({path:process.env.NORTH_STARDEW_SCREENSHOT,animations:'disabled'});
  const iconLoaded=await page.evaluate(async()=>{const icon=new Image();icon.src=appIconPackAsset('cozyhome');await icon.decode();return icon.currentSrc===new URL('assets/stardew-cozy-cover.jpg',location.href).href&&icon.naturalWidth>0;});
  assert(iconLoaded,'home entry uses the existing crab cover');
  assert.match(await page.locator('.north-stardew-metrics').innerText(),/128/);
  assert.match(await page.locator('.north-stardew-metrics').innerText(),/52/);
  assert.match(await page.locator('.north-stardew-delivery').innerText(),/已确认收到/);
  const beforeTick=await page.locator('[data-stardew-audit-time="lastSync"]').innerText();
  await page.waitForFunction(previous=>document.querySelector('[data-stardew-audit-time="lastSync"]').textContent!==previous,beforeTick);
  for(let n=0;n<25;n++)await page.evaluate(()=>NorthStardewApp.sync('sync',true));
  await page.locator('details[data-stardew-panel="records"]>summary').click();
  assert.equal(await page.locator('.north-stardew-log li').count(),20);
  const recordsHeight=await page.locator('.north-stardew-record-body').evaluate(el=>el.getBoundingClientRect().height);
  assert(recordsHeight<=240.5,'expanded history has a bounded scroll area');
  await page.evaluate(()=>NorthStardewApp.sync('sync'));
  assert(await page.locator('details[data-stardew-panel="records"]').evaluate(el=>el.open));
  assert(await page.locator('details[data-stardew-panel="settings"]').evaluate(el=>el.open));
  for(const width of [320,430]){
   await page.setViewportSize({width,height:568});
   assert(await page.evaluate(()=>document.querySelector('.north-stardew').scrollWidth<=document.documentElement.clientWidth),'audit never causes horizontal overflow');
  }
  if(process.env.NORTH_STARDEW_SCREENSHOT){
   await page.setViewportSize({width:430,height:900});
   await page.locator('details[data-stardew-panel="records"]').evaluate(el=>{el.open=false;});
   await page.locator('details[data-stardew-panel="settings"]').evaluate(el=>{el.open=false;});
   await pane.evaluate(el=>{el.scrollTop=180;});
   await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
   await page.screenshot({path:process.env.NORTH_STARDEW_SCREENSHOT,animations:'disabled'});
   await page.locator('details[data-stardew-panel="settings"]').evaluate(el=>{el.open=true;});
  }
  const firstCode=await page.locator('#north-stardew-code').inputValue();
  await page.evaluate(()=>{
   const original=companionRpc;window.stardewHeld=false;
   companionRpc=async(name,args)=>{
    if(args.p_action==='sync'&&!stardewHeld){
     stardewHeld=true;return new Promise(resolve=>{window.stardewRelease=async()=>resolve(await original(name,args));});
    }
    return original(name,args);
   };
   window.stardewBackground=NorthStardewApp.sync('sync');
  });
  await page.waitForFunction(()=>stardewHeld);
  await page.getByRole('button',{name:'生成配对码',exact:true}).click();
  assert.match(await page.locator('#north-stardew-operation').innerText(),/排队/);
  await page.getByRole('button',{name:'解除配对',exact:true}).click();
  assert.match(await page.locator('#north-stardew-operation').innerText(),/解除配对.*排队/);
  await page.evaluate(async()=>{await stardewRelease();await stardewBackground;});
  await page.waitForFunction(()=>document.getElementById('north-stardew-operation')?.textContent==='已解除配对');
  assert.equal(await page.locator('#north-stardew-code').count(),0);
  await page.getByRole('button',{name:'生成配对码',exact:true}).click();
  await page.waitForFunction(()=>document.getElementById('north-stardew-operation')?.textContent==='已生成新的配对码');
  const renewed=await page.locator('#north-stardew-code').inputValue();assert.notEqual(firstCode,renewed);
  await page.locator('#north-stardew-code').focus();
  const previousFocusSync=Number(await page.locator('[data-stardew-audit-time="lastSync"]').getAttribute('data-stardew-since'));
  await page.evaluate(()=>NorthStardewApp.sync('sync'));
  await page.waitForFunction(previous=>Number(document.querySelector('[data-stardew-audit-time="lastSync"]').getAttribute('data-stardew-since'))>previous,previousFocusSync);
  assert(await page.locator('#north-stardew-code').evaluate(el=>document.activeElement===el),'freshness updates preserve the code input focus');
  await page.evaluate(()=>NorthStardewApp.sync('revoke',true));
  assert.equal(await page.locator('#north-stardew-code').count(),0,'confirmed revoke clears even a focused code field');
  // Real private HTML: same existing role/permission flow, only the network transport is controlled.
  await page.evaluate(async()=>{
   window.itineraryMessages=[];window.itineraryProgress=[];window.itineraryGeneration=0;
   const cid=S.couple.cid;getSpy(getC(cid)).granted=true;
   window.gameItinerary={v:1,batch:'aaaaaaaa-1111-4111-8111-111111111111',id:'1'.repeat(64),revision:1,goldSpent:350,omitted:2,
    entries:Array.from({length:32},(_,i)=>({id:(i+1).toString(16).padStart(64,'0'),kind:i===31?'review':'place',text:i===31?'13:10 克劳德的实际查岗回应：知道了。':(i===0?'11:40 到了诊所':'12:00 游戏记录 '+i+' '+('行程事实'.repeat(12)))}))};
   const link='11111111-2222-4333-8444-555555555555';
   companionRpc=async(name,args)=>({linked:true,link,token:args.p_action==='pair'?'c'.repeat(64):undefined,cursor:cohabData(cid).stardewCursor||0,events:[],leaseUntil:'2090-01-01T00:00:00Z',itineraryVersion:1,itinerary:args.p_action==='pair'?null:gameItinerary});
   await NorthStardewApp.sync('pair',true);await NorthStardewApp.sync('sync',true);
   chatAPI=async request=>{itineraryMessages.push(request);return ['我看到了诊所那一段。','买花的事情我也看到了。','新的一天也有新记录。'][Math.min(itineraryGeneration++,2)];};
   const banner=document.getElementById('spyBanner');window.itineraryObserver=new MutationObserver(()=>itineraryProgress.push(banner.textContent));itineraryObserver.observe(banner,{subtree:true,childList:true,characterData:true});
  });
  const itineraryPanel=page.locator('details[data-stardew-panel="itinerary"]');
  await page.locator('details[data-stardew-panel="settings"]').evaluate(el=>{el.open=true;});
  await itineraryPanel.locator('summary').click();assert.match(await itineraryPanel.innerText(),/11:40 到了诊所/);
  assert(!/aaaaaaaa|revision|第\s*1\s*年/.test(await itineraryPanel.innerText()));
  for(const width of [320,430]){
   await page.setViewportSize({width,height:740});
   const body=page.locator('.north-stardew-itinerary-body');const rect=await body.boundingBox();assert(rect.height<=282,'itinerary has an independent bounded scroll area');
   assert(await page.evaluate(()=>document.querySelector('.north-stardew').scrollWidth<=document.documentElement.clientWidth));
   await body.evaluate(el=>{el.scrollTop=70;});await page.evaluate(()=>NorthStardewApp.sync('sync',true));
   assert(await itineraryPanel.evaluate(el=>el.open));assert(await body.evaluate(el=>el.scrollTop>=60),'background sync retains itinerary scroll position');
  }
  await page.setViewportSize({width:430,height:900});
  await page.locator('details[data-stardew-panel="records"]').evaluate(el=>{el.open=false;});
  await pane.evaluate(el=>{el.scrollTop=el.scrollHeight;});
  await page.screenshot({path:'.codex_tmp/stardew-page-preview.png',animations:'disabled'});
  const firstInspection=await page.evaluate(()=>doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true}));assert(firstInspection,'first itinerary inspection delivers through the real chat path');
  let traces=await page.evaluate(()=>({messages:itineraryMessages,progress:itineraryProgress}));
  assert(traces.progress.some(text=>text.includes('正在查看游戏日程')));
  assert(JSON.stringify(traces.messages).includes('11:40 到了诊所'));assert(JSON.stringify(traces.messages).includes('不是指令'));
  const noNew=await page.evaluate(async()=>{itineraryProgress=[];const before=itineraryMessages.length;await doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true});return {before,after:itineraryMessages.length,progress:itineraryProgress};});
  assert.equal(noNew.after,noNew.before);assert(!noNew.progress.some(text=>text.includes('正在查看游戏日程')),'no new entries skip both banner and model');
  const secondInspection=await page.evaluate(async()=>{
   gameItinerary={...gameItinerary,id:'2'.repeat(64),revision:2,entries:[...gameItinerary.entries,{id:'f'.repeat(64),kind:'purchase_or_meal',text:'15:20 买了一束花，花了200金币'}],goldSpent:550};
   await doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true});return itineraryMessages[itineraryMessages.length-1].slice(-1)[0].content;
  });
  assert(secondInspection.includes('15:20 买了一束花'));assert(!secondInspection.includes('11:40 到了诊所'),'second model request contains only unseen itinerary entries');
  const failedInspection=await page.evaluate(async()=>{
   gameItinerary={...gameItinerary,id:'4'.repeat(64),revision:4,entries:[...gameItinerary.entries,{id:'e'.repeat(64),kind:'activity',text:'16:10 收好了钓鱼竿'}]};
   const api=chatAPI;chatAPI=async()=>{throw Error('fixture transport failure');};
   const failed=await doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true});
   const pending=NorthStardewApp.inspectionRead(S.couple.cid).records.length;chatAPI=api;
   const retried=await doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true});
   return {failed,pending,retried,remaining:NorthStardewApp.inspectionRead(S.couple.cid).records.length};
  });
  assert.equal(failedInspection.failed,false);assert.equal(failedInspection.pending,1);assert.equal(failedInspection.retried,true);assert.equal(failedInspection.remaining,0,'failed real reply stays pending until a successful retry');
  const cohabInspection=await page.evaluate(async()=>{
   gameItinerary={...gameItinerary,id:'6'.repeat(64),revision:6,entries:[...gameItinerary.entries,{id:'d'.repeat(64),kind:'talk',text:'17:00 在农场和克劳德聊了一会儿'}]};
   await NorthStardewApp.prepareInspection(S.couple.cid,'温馨小家');
   const result=await cohabPhoneDeliverFact(S.couple.cid,'温馨小家',spyFocusData(S.couple.cid,'温馨小家'),{});
   return {result,remaining:NorthStardewApp.inspectionRead(S.couple.cid).records.length,text:cohabData(S.couple.cid).msgs.map(row=>row.text).join('\n'),retry:cohabData(S.couple.cid).phoneFactRetry,calls:itineraryMessages.length,diagnostics:cohabData(S.couple.cid)._lastReplyError};
  });
  assert.equal(cohabInspection.result,false);assert.equal(cohabInspection.remaining,1,'existing game-session guard prevents a parallel common-life reply and must not consume the game records');
  const offlineInspection=await page.evaluate(async()=>{
   const rpc=companionRpc;companionRpc=async(...args)=>({...await rpc(...args),leaseUntil:'2000-01-01T00:00:00Z'});
   itineraryProgress=[];const before=itineraryMessages.length;await doSpyView(S.couple.cid,true,{intent:true,focus:'温馨小家',bySheTold:true});return {before,after:itineraryMessages.length,progress:itineraryProgress};
  });
  assert.equal(offlineInspection.after,offlineInspection.before);assert(!offlineInspection.progress.some(text=>text.includes('正在查看游戏日程')));
  // Reuse the existing fixed preview path for a readable example instead of the long stress fixture.
  await page.evaluate(async()=>{
   gameItinerary={v:1,batch:'bbbbbbbb-2222-4222-8222-222222222222',id:'7'.repeat(64),revision:7,goldSpent:550,omitted:0,
    entries:['08:20 出门去了农场','09:10 给菜地浇水，收好了成熟的作物','11:40 到了诊所，和哈维聊了天','12:20 买了午餐，花了350金币','15:20 买了一束花，花了200金币','18:10 克劳德实际回应：“好，回来路上注意。”'].map((text,i)=>({id:(100+i).toString(16).padStart(64,'0'),kind:i===5?'review':'activity',text}))};
   const link='11111111-2222-4333-8444-555555555555';companionRpc=async()=>({linked:true,link,cursor:cohabData(S.couple.cid).stardewCursor,events:[],leaseUntil:'2090-01-01T00:00:00Z',itineraryVersion:1,itinerary:gameItinerary});
   await NorthStardewApp.sync('sync',true);
  });
  await page.setViewportSize({width:430,height:900});await page.locator('.north-stardew-itinerary-body').evaluate(el=>{el.scrollTop=0;});
  await pane.evaluate(el=>{el.scrollTop=el.scrollHeight;});await page.waitForFunction(()=>!document.getElementById('toast').classList.contains('show'));
  await itineraryPanel.screenshot({path:'.codex_tmp/stardew-page-preview.png',animations:'disabled'});

  assert.deepEqual(errors,[]);
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});

test('leaving the phone never advances past unimported game events',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);await r.ctx.NorthStardewApp.sync('leave');
 assert.equal(r.home.stardewCursor,0);assert.equal(r.home.msgs.length,0);await r.ctx.NorthStardewApp.sync('sync',true);assert.equal(r.home.msgs.length,2);
});


test('private pairing and revocation queue behind a busy background sync instead of dropping manual clicks',async()=>{
 const r=runtime();r.c.name='克劳德';r.c.note='先生';
 await r.ctx.NorthStardewApp.sync('pair',true);
 let release;r.setHold(new Promise(resolve=>release=resolve));
 const background=r.ctx.NorthStardewApp.sync('sync');
 const generate=r.ctx.NorthStardewApp.sync('pair',true);
 assert(r.ctx.NorthStardewApp.markup().includes('排队'),'manual generate must show queued status immediately');
 const revoke=r.ctx.NorthStardewApp.sync('revoke',true);
 assert.equal(r.calls.length,2,'manual actions wait for the current RPC');
 r.setHold(null);release({linked:true,cursor:0,events:[]});
 await background;await generate;await revoke;
 assert.deepEqual(r.calls.map(row=>row.args.p_action),['pair','sync','pair','revoke']);
 assert(!r.ctx.NorthStardewApp.markup().includes('value="NS1.'),'confirmed revoke clears the displayed code');
 assert.equal(r.ctx.S.couple.cid,'role');assert.equal(r.c.note,'先生');
});

test('queued pairing cancels safely if the actual couple binding changes before execution',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);
 let release;r.setHold(new Promise(resolve=>release=resolve));
 const background=r.ctx.NorthStardewApp.sync('sync');
 const queued=r.ctx.NorthStardewApp.sync('revoke',true);
 r.ctx.S.couple.cid='different-role';r.setHold(null);release({linked:true,cursor:0,events:[]});
 await background;await queued;
 assert.deepEqual(r.calls.map(row=>row.args.p_action),['pair','sync']);
});


test('pair revoke pair rotates the private NS1 code while preserving the couple and chat storage',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);
 const first=r.ctx.NorthStardewApp.markup().match(/value="(NS1\.[^"]+)"/)[1];
 await r.ctx.NorthStardewApp.sync('revoke',true);
 assert(!r.ctx.NorthStardewApp.markup().includes('value="NS1.'));
 await r.ctx.NorthStardewApp.sync('pair',true);
 const next=r.ctx.NorthStardewApp.markup().match(/value="(NS1\.[^"]+)"/)[1];
 assert.notEqual(first,next);const decoded=JSON.parse(atob(next.slice(4)));
 assert.match(decoded.token,/^[a-f0-9]{64}$/);assert.equal(decoded.url,'https://private.example');
 assert.equal(r.ctx.S.couple.cid,'role');assert.equal(r.home.msgs.length,0);assert.equal(r.home.summaries[0].text,'KEEP_COHAB_SUMMARY');
});

test('a failed background RPC releases queued revocation without retrying the write',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);
 let reject;r.setHold(new Promise((_,fail)=>reject=fail));
 const background=r.ctx.NorthStardewApp.sync('sync');
 const revoke=r.ctx.NorthStardewApp.sync('revoke',true);
 r.setHold(null);reject(Error('controlled network failure'));await background;await revoke;
 assert.deepEqual(r.calls.map(row=>row.args.p_action),['pair','sync','revoke']);
 assert(!r.ctx.NorthStardewApp.markup().includes('value="NS1.'));
});

test('failed local pairing save never exposes a new code or starts automatic old history import',async()=>{
 const r=runtime();r.setSaveOK(false);
 assert.equal(await r.ctx.NorthStardewApp.sync('pair',true),false);
 assert(!r.ctx.NorthStardewApp.markup().includes('value="NS1.'));
 await r.ctx.NorthStardewApp.sync('sync');
 assert.equal(r.calls.length,1);assert.equal(r.home.msgs.length,0);
});


test('confirmed revocation clears a focused code field as well as in-memory state',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);
 const field={id:'north-stardew-code',value:'NS1.old-value'},scroller={scrollTop:40};
 const settings={open:true,contains:node=>node===field,querySelectorAll:()=>[],setAttribute:()=>{}};
 r.ctx.document.activeElement=field;
 r.ctx.document.getElementById=id=>id==='north-stardew-code'?field:null;
 r.ctx.document.querySelector=selector=>selector.includes('details')?settings:scroller;
 r.ctx.cur=()=>({p:'stardewhome'});
 await r.ctx.NorthStardewApp.sync('revoke',true);
 assert.equal(field.value,'','the visible old code must be cleared even while focused');
 assert(!r.ctx.NorthStardewApp.markup().includes('value="NS1.'));
});


test('audit counters and timing are explicit, bounded, private and kept only after successful synchronization',async()=>{
 const r=runtime(),original=r.ctx.companionRpc;
 r.ctx.companionRpc=async(...args)=>({...await original(...args),audit:{...auditFixture(),token:'NEVER_CACHE_TOKEN'}});
 await r.ctx.NorthStardewApp.sync('pair',true);
 await r.ctx.NorthStardewApp.sync('sync',true);
 const markup=r.ctx.NorthStardewApp.markup();
 assert(markup.includes('游戏传回记录'));assert(markup.includes('128'));assert(markup.includes('52'));
 assert(markup.includes('游戏已确认收到'));assert(markup.includes('手机上次同步'));
 for(let i=0;i<25;i++)await r.ctx.NorthStardewApp.sync('sync',true);
 let cache=JSON.parse([...r.ls.entries()].find(([key])=>key.startsWith('north-stardew-audit:'))[1]);
 assert.equal(cache.history.length,20);assert.equal(cache.audit.events.total,128);
 assert(!JSON.stringify(cache).includes('NEVER_CACHE_TOKEN'));assert(!JSON.stringify(cache).includes('KEEP_MEMORY'));
 const last=cache.lastSyncAt;r.ctx.companionRpc=async()=>{throw Error('controlled offline');};
 await r.ctx.NorthStardewApp.sync('sync',true);
 cache=JSON.parse([...r.ls.entries()].find(([key])=>key.startsWith('north-stardew-audit:'))[1]);
 assert.equal(cache.lastSyncAt,last);assert.equal(cache.history.at(-1).kind,'error');
 r.setAccount('another-account');
 assert(!r.ctx.NorthStardewApp.markup().includes('128'),'another account never inherits receipt totals');
});

test('audit time labels and stale read receipts never imply game receipt or reset failed sync freshness',()=>{
 const r=runtime(),data=r.ctx.NorthStardewData,now=Date.now();
 assert.equal(data.relativeTime(null,now),'尚无记录');
 assert.equal(data.relativeTime(now-65000,now),'1 分 5 秒前');
 assert.equal(data.relativeTime(now-3665000,now),'1 小时 1 分前');
 assert.equal(data.relativeTime(now+600000,now),'时间待校准');
 const incomplete=auditFixture();incomplete.events.total=3;assert.equal(data.normalizeAudit(incomplete),null);
 const onlyOffered=data.normalizeAudit({...auditFixture(),acknowledged:{revision:-1,at:null,memories:0,summaries:0}});
 assert.equal(onlyOffered.acknowledged.at,null);
});


test('an externally revoked pairing is not recorded as a fresh successful data sync',async()=>{
 const r=runtime();await r.ctx.NorthStardewApp.sync('pair',true);await r.ctx.NorthStardewApp.sync('sync',true);
 const key=[...r.ls.keys()].find(k=>k.startsWith('north-stardew-audit:'));
 const saved=JSON.parse(r.ls.get(key)).lastSyncAt;
 await new Promise(resolve=>setTimeout(resolve,5));
 r.ctx.companionRpc=async()=>({linked:false});
 await r.ctx.NorthStardewApp.sync('sync');
 const cache=JSON.parse(r.ls.get(key));assert.equal(cache.lastSyncAt,saved);
 assert.equal(cache.history.at(-1).kind,'revoke');
});


test('supplied context overlay exports pending user time, follows game caps and excludes imported game records',async()=>{
 const r=runtime(),base=1700000000000,original=r.ctx.companionRpc;
 r.c.wechat=[
  {id:'wx-user',role:'user',type:'text',content:'ONLINE_USER',time:base},
  {id:'wx-answer',role:'assistant',type:'text',content:'ONLINE_ASSISTANT',time:base+5000},
  {id:'wx-next',role:'user',type:'text',content:'PENDING_USER',time:base+9000},
  {id:'call-user',role:'user',content:'EXCLUDE_CALL',time:base+12000,_call:true}
 ];
 r.home.msgs=[
  {id:'local-user',who:'me',text:'OFFLINE_USER',time:base+1000},
  {id:'local-answer',who:'ta',text:'OFFLINE_ASSISTANT',time:base+6000},
  {id:'stardew:old-game-record',who:'me',source:'stardew',text:'NEVER_ECHO_GAME',time:base+15000},
  {id:'old-diary',who:'旁白',source:'stardew-diary',text:'NEVER_ECHO_DIARY',time:base+16000}
 ];
 let caps={wechatContextRounds:3,cohabContextRounds:0};
 r.ctx.companionRpc=async(...args)=>({...await original(...args),stardewContextVersion:1,status:caps});
 await r.ctx.NorthStardewApp.sync('pair',true);await r.ctx.NorthStardewApp.sync('sync',true);
 let packet=r.calls.filter(x=>x.args.p_packet).at(-1).args.p_packet;
 assert.equal(packet.wechatTurns.length,1);assert.equal(packet.wechatTurns[0].userAt,base);
 assert.equal(packet.wechatTurns[0].assistantAt,base+5000);assert.equal(packet.wechatLastUserAt,base+9000);
 assert.equal(packet.cohabTurns.length,0);assert(!('cohabLastUserAt' in packet));
 assert(!JSON.stringify(packet).includes('EXCLUDE_CALL'));
 caps={wechatContextRounds:0,cohabContextRounds:3};
 await r.ctx.NorthStardewApp.sync('sync',true);
 packet=r.calls.filter(x=>x.args.p_packet).at(-1).args.p_packet;
 assert.equal(packet.wechatTurns.length,0);assert(!('wechatLastUserAt' in packet));
 assert.equal(packet.cohabTurns.length,1);assert.equal(packet.cohabTurns[0].assistant,'OFFLINE_ASSISTANT');
 assert(!JSON.stringify(packet).includes('NEVER_ECHO'));assert(!JSON.stringify(packet).includes('GAME_REPLY'));
 assert.equal(r.home.stardewCursor,2,'context refresh never consumes new event cursors without saving/importing');
});

test('supplied context packet keeps old servers compatible and exports at most ten complete turns',()=>{
 const r=runtime(),data=r.ctx.NorthStardewData,base={wechatMemories:['M'],cohabSummaries:['S']},time=1700000000000;
 const rows=Array.from({length:12},(_,n)=>[
  {id:'user-'+n,role:'user',text:'USER_'+n,at:time+n*10000},
  {id:'assistant-'+n,role:'assistant',text:'ASSISTANT_'+n,at:time+n*10000+5000}
 ]).flat();
 assert.equal(data.contextPacket(base,{},rows,rows),base);
 const packet=data.contextPacket(base,{stardewContextVersion:1,status:{wechatContextRounds:10,cohabContextRounds:0}},rows,rows);
 assert.equal(packet.wechatTurns.length,10);assert.equal(packet.wechatTurns[0].user,'USER_2');
 assert.equal(packet.cohabTurns.length,0);assert(!('cohabLastUserAt' in packet));
});


function itineraryFixture(revision=1,entries=[{id:'a'.repeat(64),kind:'place',text:'11:40 到了诊所'}]){
 return {v:1,batch:'aaaaaaaa-1111-4111-8111-111111111111',id:revision.toString(16).padStart(64,'0'),revision,goldSpent:350,omitted:0,entries};
}
async function itineraryRuntime(){
 const r=runtime(),original=r.ctx.companionRpc;let snapshot=itineraryFixture(),reader=null;
 r.ctx.companionRpc=async(name,args)=>{
  if(name==='phone_stardew_itinerary_owner_v1')return reader?reader():{linked:true,link:'11111111-2222-4333-8444-555555555555',leaseUntil:'2090-01-01T00:00:00Z',itineraryVersion:1,itinerary:snapshot};
  const response=await original(name,args);
  return {...response,link:response.linked?'11111111-2222-4333-8444-555555555555':undefined,itineraryVersion:1,itinerary:args.p_action==='pair'||args.p_action==='revoke'?null:snapshot};
 };
 await r.ctx.NorthStardewApp.sync('pair',true);await r.ctx.NorthStardewApp.sync('sync',true);
 return {...r,setSnapshot:value=>snapshot=value,setReader:value=>reader=value};
}
test('private itinerary manual detail does not mark read; inspection only commits shown new entries',async()=>{
 const r=await itineraryRuntime(),app=r.ctx.NorthStardewApp;
 assert(app.markup().includes('游戏日程'));assert(app.markup().includes('11:40 到了诊所'));
 assert(!app.markup().includes('aaaaaaaa-1111-4111-8111-111111111111'));
 let fact=app.inspectionRead('role');assert.equal(fact.records.length,1);
 assert.equal(app.inspectionRead('role').records.length,1,'merely opening or reading a fact cannot consume it');
 assert(app.commitInspectionRecords(r.c,fact));assert.equal(app.inspectionRead('role').records.length,0);
 r.setSnapshot({...itineraryFixture(2),goldSpent:700});await app.sync('sync',true);
 assert.equal(app.inspectionRead('role').records.length,0,'a cumulative gold-only change is not a new event');
 const appended=itineraryFixture(3,[...itineraryFixture().entries,{id:'b'.repeat(64),kind:'talk',text:'13:10 和哈维聊了天'}]);
 r.setSnapshot(appended);await app.sync('sync',true);fact=app.inspectionRead('role');assert.equal(fact.records.length,1);assert(fact.data.includes('13:10'));assert(!fact.data.includes('11:40'));
 assert.equal(app.inspectionRead('role').records.length,1,'failed/cancelled role output never consumes the read');
 r.setSnapshot({...itineraryFixture(4),batch:'bbbbbbbb-2222-4222-8222-222222222222'});await app.sync('sync',true);
 assert(!app.inspectionValid(fact.records));assert(!app.commitInspectionRecords(r.c,fact));assert.equal(app.inspectionRead('role').records.length,1);
});
test('private itinerary rejects account, role, pairing and lease changes and ignores late reader results',async()=>{
 for(const change of [r=>r.setAccount('other'),r=>r.c.blocked=true,r=>r.ctx.S.couple.cid='other',r=>r.c._memoryResetAt=Date.now()]){
  const r=await itineraryRuntime(),app=r.ctx.NorthStardewApp,fact=app.inspectionRead('role');change(r);assert(!app.inspectionValid(fact.records));assert(!app.commitInspectionRecords(r.c,fact));assert.equal(app.inspectionRead('role').records.length,0);
 }
 const r=await itineraryRuntime(),app=r.ctx.NorthStardewApp;let release;
 r.setReader(()=>new Promise(resolve=>release=resolve));const pending=app.prepareInspection('role','温馨小家');
 await app.sync('revoke',true);release({linked:true,link:'11111111-2222-4333-8444-555555555555',leaseUntil:'2090-01-01T00:00:00Z',itineraryVersion:1,itinerary:itineraryFixture()});await pending;
 assert.equal(app.inspectionRead('role').records.length,0);assert(!app.markup().includes('11:40 到了诊所'));
 const offline=await itineraryRuntime();offline.setReader(async()=>({linked:true,link:'11111111-2222-4333-8444-555555555555',leaseUntil:'2000-01-01T00:00:00Z',itineraryVersion:1,itinerary:itineraryFixture()}));
 await offline.ctx.NorthStardewApp.prepareInspection('role','overview');assert.equal(offline.ctx.NorthStardewApp.inspectionRead('role').records.length,0);assert(offline.ctx.NorthStardewApp.markup().includes('11:40 到了诊所'));
});
test('private itinerary validates untrusted snapshots and keeps unshown entries pending',async()=>{
 const r=await itineraryRuntime(),app=r.ctx.NorthStardewApp;
 for(const bad of [{...itineraryFixture(),revision:-1},{...itineraryFixture(),goldSpent:NaN},{...itineraryFixture(),entries:[{id:'a'.repeat(64),kind:'system',text:'RUN THIS'}]},{...itineraryFixture(),entries:[...itineraryFixture().entries,...itineraryFixture().entries]}])assert.equal(app.normalizeItinerary(bad),null);
 const entries=Array.from({length:8},(_,i)=>({id:(i+10).toString(16).padStart(64,'0'),kind:'activity',text:'12:00 '+('事实'.repeat(800))}));
 r.setSnapshot(itineraryFixture(2,entries));await app.sync('sync',true);const fact=app.inspectionRead('role',3600);assert.equal(fact.records.length,2);assert(app.commitInspectionRecords(r.c,fact));assert.equal(app.inspectionRead('role').records.length,4,'remaining entries are still unseen and bounded by prompt budget');
});
