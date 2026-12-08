import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const files={
  web:fs.readFileSync(new URL('../app.js',import.meta.url),'utf8'),
  private:fs.readFileSync(new URL('../native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js',import.meta.url),'utf8'),
};
function fnSource(source,name){
  const start=source.indexOf(`function ${name}(`);assert.ok(start>=0,`missing ${name}`);
  const brace=source.indexOf('{',start);let depth=0,quote='',escape=false;
  for(let i=brace;i<source.length;i++){const ch=source[i];
    if(quote){if(escape)escape=false;else if(ch==='\\')escape=true;else if(ch===quote)quote='';continue;}
    if(ch==='"'||ch==="'"||ch==='`'){quote=ch;continue;}
    if(ch==='{')depth++;else if(ch==='}'&&--depth===0)return source.slice(start,i+1);}
  throw new Error(`unterminated ${name}`);
}
const NAMES=['toMin','weekdayCN','roleWorkday','scheduleDateKey','scheduleDateParse','scheduleLeaveDays','scheduleLeaves','roleLeaveOn','roleHolidayTables','roleHolidaysOn','roleHolidayAt','roleHolidayOn','roleMakeupWorkday','roleDayOff','roleUpcomingHolidays','activityHash','activityPick','whereNow','activitySpec','roleScheduleBrief','scheduleLeaveLabel','scheduleLeaveKinds','scheduleLeaveKind','roleSchedulePrompt'];
function box(source){
  const sb={Date,Math,String,Object,Array,S:{settings:{timeAware:true},me:{name:'忆北'},cohabitation:null},roleClockDate:t=>new Date(t||sb.NOW||Date.now()),NOW:0,roleTimeParts:t=>({weekday:new Date(t).getDay()})};
  vm.runInNewContext(NAMES.map(n=>fnSource(source,n)).join('\n')+';globalThis.api={'+NAMES.join(',')+'};',sb);
  return sb;
}
const role=(extra)=>({id:'r1',name:'先生',sched:Object.assign({on:true,work:'公司',home:'家',amS:'09:00',amE:'12:00',pmS:'13:30',pmE:'18:00',leaves:[]},extra||{})});

for(const [label,source] of Object.entries(files)){
  test(`${label}: national day and valentine-style days are days off, makeup Saturdays are workdays`,()=>{
    const {api}=box(source),c=role();
    assert.equal(api.roleDayOff(c,new Date(2026,9,2,10)).kind,'holiday');           // 国庆 周五
    assert.match(api.roleDayOff(c,new Date(2026,9,5,10)).label,/国庆节/);
    assert.equal(api.roleDayOff(c,new Date(2026,9,8,10)),null);                       // 假期结束 周四
    assert.equal(api.roleDayOff(c,new Date(2026,9,10,10)),null);                      // 调休 周六上班
    assert.equal(api.roleDayOff(c,new Date(2026,8,20,10)),null);                      // 调休 周日上班
    assert.equal(api.roleDayOff(c,new Date(2026,9,11,10)).kind,'weekend');
    assert.equal(api.roleDayOff(c,new Date(2026,7,19,10)).holiday.name,'七夕');       // 周三
    assert.equal(api.roleDayOff(c,new Date(2026,4,20,10)).holiday.name,'520');
    assert.equal(api.roleDayOff(c,new Date(2026,1,14,10)).holiday.name,'情人节');     // 补班日也放情人节
    assert.equal(api.roleDayOff(c,new Date(2026,11,25,10)).holiday.name,'圣诞节');
    assert.match(api.whereNow(c,new Date(2026,9,2,10,30)),/国庆节假期/);
    assert.equal(api.activitySpec(c,new Date(2026,9,2,10,30)).key,'holiday-free-am');
    assert.equal(api.activitySpec(c,new Date(2026,9,10,10,30)).key,'work-am');
  });
  test(`${label}: holidays can be switched off per role`,()=>{
    const {api}=box(source),c=role({holidays:false});
    assert.equal(api.roleDayOff(c,new Date(2026,9,2,10)),null);
    assert.equal(api.roleDayOff(c,new Date(2026,9,10,10)).kind,'weekend');
    assert.equal(api.activitySpec(c,new Date(2026,9,2,10,30)).key,'work-am');
  });
  test(`${label}: leave I give the role wins and the prompt says I gave it`,()=>{
    const sb=box(source),{api}=sb,c=role({leaves:[{start:'2026-10-12',end:'2026-10-13',reason:'陪我',source:'me'}]});
    assert.equal(api.roleDayOff(c,new Date(2026,9,12,10)).kind,'leave');
    sb.NOW=+new Date(2026,9,12,10);
    const p=api.roleSchedulePrompt(c);
    assert.match(p,/忆北亲自给你请的/);assert.match(p,/陪我/);
    sb.NOW=+new Date(2026,9,2,10);
    assert.match(api.roleSchedulePrompt(c),/国庆节法定假期（2026-10-01 至 2026-10-07），放假不上班/);
    sb.NOW=+new Date(2026,9,10,10);
    assert.match(api.roleSchedulePrompt(c),/调休的补班日/);
    sb.NOW=+new Date(2026,7,10,10);
    assert.match(api.roleSchedulePrompt(c),/近期节假日（到时放假）：七夕 2026-08-19/);
  });
  test(`${label}: schedule modal has a holiday switch and a manual leave form`,()=>{
    const set=fnSource(source,'schedSet'),add=fnSource(source,'schedAddLeave'),saved=fnSource(source,'saveSched');
    assert.match(set,/id="sc_hol"/);assert.match(set,/给ta请假/);assert.match(set,/id="sc_lvS"/);assert.match(set,/我请的/);
    assert.match(add,/source:'me'/);assert.match(add,/on:true/);assert.match(add,/cohabAdvance\(id\)/);
    assert.match(saved,/holidays:\$\('#sc_hol'\)/);
    assert.match(fnSource(source,'roleServerScheduleConfig'),/roleUpcomingHolidays/);
  });
}

for(const entry of ['小手机.html','native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/index.html']){
 test(entry+': leave form counts a date range and the role can choose a different categorized leave in chat',async()=>{
  const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)('playwright');
  const path=(await import('node:path')).default,{fileURLToPath}=await import('node:url');
  const root=fileURLToPath(new URL('../',import.meta.url));
  const browser=await chromium.launch({headless:true,args:['--mute-audio']});
  try{
   const page=await browser.newPage({viewport:{width:320,height:830},isMobile:true,hasTouch:true});
   const errors=[],modelPrompts=[];
   let dates;
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='api.leave.test'){
     const {messages=[]}=JSON.parse(route.request().postData()||'{}');
     modelPrompts.push(messages.filter(m=>m.role==='system').map(m=>m.content).join('\n'));
     return route.fulfill({json:{choices:[{message:{content:'我想请五天假，去海边走走。\n[共同生活请假|'+dates.roleStart+'|'+dates.roleEnd+'|旅游|去海边走走]'},finish_reason:'stop'}]}});
    }
    if(u.hostname!=='local.leave.test')return route.abort();
    const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
    if(!file.startsWith(root)||!fs.existsSync(file)||!fs.statSync(file).isFile())return route.fulfill({status:404,body:''});
    return route.fulfill({path:file,contentType:file.endsWith('.js')?'text/javascript':file.endsWith('.html')?'text/html':undefined});
   });
   if(entry.endsWith('index.html'))await page.addInitScript(()=>{
    window.__SMALL_PHONE_PRIVATE__=true;
    window.__SMALL_PHONE_DEVICE_SYNC_RETIRED__=true;
    window.SmallPhoneNative={request:async()=>({ok:false,error:'fixture-native-unavailable'})};
   });
   await page.goto('http://local.leave.test/'+encodeURI(entry)+'?northPreview=black-home');
   await page.waitForFunction(()=>window.__northBootReady);
   dates=await page.evaluate(()=>{
    const role=S.contacts.find(c=>c&&!c.deleted);
    const day=offset=>{const now=roleClockDate();return scheduleDateKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset));};
    go('contactInfo',{id:role.id});
    deskPetLeaves(role.id);
    return {id:role.id,start:day(3),end:day(8),roleStart:day(14),roleEnd:day(18)};
   });
   const form=page.locator('#modal');
   await form.getByLabel('开始日期').fill(dates.start);
   await form.getByLabel('结束日期').fill(dates.end);
   await form.getByText('共 6 天',{exact:true}).waitFor();
   assert.equal(await form.getByLabel('结束日期').getAttribute('min'),dates.start);
   await form.getByLabel('假别').selectOption('婚假');
   await form.getByLabel('原因（可不填）').fill('婚礼和休息');
   await form.getByRole('button',{name:'给ta请假',exact:true}).click();
   await form.getByText('婚礼和休息',{exact:false}).waitFor();
   assert.equal(await form.getByText('我请的',{exact:true}).count(),1);
   assert(await form.evaluate(node=>node.scrollWidth<=node.clientWidth+1));
   assert.deepEqual(await page.evaluate(id=>scheduleLeaves(getC(id)).map(({kind,reason})=>[kind,reason]),dates.id),[['婚假','婚礼和休息']]);

   await page.evaluate(id=>{
    closeModal();
    const role=getC(id);
    role.proactive={enabled:false};
    Object.assign(cohabRoot(),{cid:id,paused:false,enabled:true});
    cohabData(id);
    Object.assign(S.settings,{manualReply:false,timeAware:true,chat:{base:'https://api.leave.test/v1',model:'fixture',key:'local-test'}});
    S.settings.chatRoutes=[];
    S.settings.manualReplyScenes=Object.assign({},manualReplyScenes(),{wechat:false});
    openChat(id);
    document.getElementById('cinput').value='接下来请几天假由你决定，选好假别和日期就登记吧。';
    sendText(id);
   },dates.id);
   try{
   await page.waitForFunction(({id,roleStart})=>scheduleLeaves(getC(id)).some(row=>row.start===roleStart&&row.kind==='旅游'),dates,{timeout:12000});
   }catch(error){
    const state=await page.evaluate(id=>({messages:msgs(id).slice(-4).map(item=>[item.role,item.type,item.content]),active:!!cohabWechatState(getC(id)),notices:document.querySelector('#toast')?.textContent}),dates.id);
    throw new Error(JSON.stringify({error:error.message,modelCalls:modelPrompts.length,errors,state}));
   }
   assert(modelPrompts.some(prompt=>prompt.includes('[共同生活请假|开始日期YYYY-MM-DD|结束日期YYYY-MM-DD|假别|简短原因]')));
   assert.deepEqual(await page.evaluate(({id,roleStart,roleEnd})=>{
    const role=getC(id);
    const entry=scheduleLeaves(role).find(row=>row.start===roleStart);
    return {reason:entry.reason,source:entry.source,days:scheduleLeaveDays(entry.start,entry.end),endStillLeave:roleLeaveOn(role,scheduleDateParse(roleEnd)).id===entry.id};
   },dates),{reason:'去海边走走',source:'wechat',days:5,endStillLeave:true});
   await page.evaluate(id=>deskPetLeaves(id),dates.id);
   await form.getByText('Ta 自己请的',{exact:true}).waitFor();
   assert.deepEqual(errors,[]);
  }finally{await browser.close();}
 });
}
