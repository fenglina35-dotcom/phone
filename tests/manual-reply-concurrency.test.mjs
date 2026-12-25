import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');

function functionSource(name) {
  const start = source.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `missing ${name}`);
  const brace = source.indexOf('{', start);
  let depth = 0, quote = '', escaped = false;
  for (let i = brace; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
    if (ch === '{') depth++;
    else if (ch === '}' && --depth === 0) return source.slice(start, i + 1);
  }
  throw new Error(`unterminated ${name}`);
}

assert.match(source, /const MANUAL_REPLY_LIMIT=2;/, 'manual reply concurrency must stay capped at two');
assert.match(source, /replyGenState==='queued'\?'排队中…'/, 'queued chats must show a visible queued state');

const calls = [];
const context = vm.createContext({
  replyPendingUserText:()=>'',
  msgsForAccount:()=>[],
  _replying: {},
  _replyQueue: [],
  MANUAL_REPLY_LIMIT: 2,
  actId: () => 'main',
  replyStateKey: (id, aid) => `${aid}|${id}`,
  getC: id => ({id, blocked: false, deleted: false}),
  offlineFocusActive: () => false,
  hasPendingVision: () => false,
  toast: () => {},
  cur: () => ({p: 'wechat'}),
  render: () => {},
});

vm.runInContext([
  source.slice(source.indexOf('const _replyHandoffClaims='),source.indexOf('const _roleBackgroundPending=')),
  functionSource('replyGenerationStore'),
  functionSource('replyGenerationKey'),
  functionSource('replyGenerationState'),
  functionSource('replyGenerationBusy'),
  functionSource('replyGenerationCount'),
  functionSource('replyGenerationRefresh'),
  functionSource('replyGenerationDrain'),
  functionSource('manualReply'),
].join('\n'), context);

context.replyGenerationRun = (id, aid) => {
  const key = context.replyGenerationKey(id, aid);
  context._replying[key] = {id, aid};
  calls.push(id);
};

assert.equal(context.manualReply('r1'), true);
assert.equal(context.manualReply('r2'), true);
assert.deepEqual(calls, ['r1', 'r2'], 'two different roles should start immediately');
assert.equal(context.replyGenerationCount(), 2);

assert.equal(context.manualReply('r3'), true);
assert.equal(context.replyGenerationState('r3'), 'queued');
assert.equal(context._replyQueue.length, 1, 'the third role should wait in the queue');
assert.equal(context.manualReply('r3'), false, 'a queued role must not be enqueued twice');
assert.equal(context._replyQueue.length, 1);

delete context._replying['main|r1'];
context.replyGenerationDrain();
assert.deepEqual(calls, ['r1', 'r2', 'r3'], 'the queued role should start when one slot is released');
assert.equal(context._replyQueue.length, 0);
assert.equal(context.replyGenerationCount(), 2);
assert.equal(context.manualReply('r2'), false, 'the same active role must not generate twice');

import test from 'node:test';
import {createRequire} from 'node:module';
import path from 'node:path';
import {read} from './_helpers.mjs';
test('微信私聊触屏丢失 click 仍只回复一次，忙碌和登录给出原因',async()=>{
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({headless:true,args:['--mute-audio']});
try{
{const root=path.resolve('.');
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('**/*',r=>{const u=new URL(r.request().url()),f=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(u.origin!=='https://fixture.invalid'||!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();return path.basename(f)==='app.js'?r.fulfill({body:read('app.js'),contentType:'text/javascript'}):r.fulfill({path:f})});
await page.clock.install({time:new Date('2026-06-11T14:00:00+08:00')});await page.goto('https://fixture.invalid/'+'小手机.html'+'?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady);
await page.evaluate(()=>{S.me.locked=false;S.me.active='main';S.me.age=27;document.getElementById('gate')?.remove();const c=S.contacts[0],id=c.id;window.cid=id;S.couple={cid:id};c.spy={granted:true,loc:false};c.proactive={enabled:false};c.muted=true;S._spyCount={[id]:{date:new Date().toDateString(),n:2}};S.me._stepRptDate=new Date().toDateString();S.settings.replyDelay=0;S.settings.chat={base:'https://fake.invalid/v1',key:'fixture',model:'fixture',maxTokens:9000,temp:.7};aiCoreOn=()=>false;
manualReplyScenes().wechat=true;window.req=[];window.logs=[];const ot=toast;toast=(...a)=>{logs.push(String(a[0]).slice(0,120));return ot(...a)};
fetchT=async(url,opt)=>{if(!String(url).startsWith('https://fake.invalid/'))return {ok:false};if(JSON.parse(opt.body).messages.some(m=>String(m.content).includes('在吗')))req.push(1);return {ok:true,json:async()=>({choices:[{message:{content:'[内心|在听]\n我在。'},finish_reason:'stop'}]})}};
pushMsg(id,{role:'user',type:'text',content:'在吗',id:uid(),time:Date.now()});openChat(id);
});await page.locator('#northSnowBoot').waitFor({state:'hidden',timeout:25000});const btn=page.locator('.manual-reply-chip').first();
await page.evaluate(()=>{Object.assign(roleBusyState(getC(cid),true),{enabled:true,active:true,accountId:actId(),until:Date.now()+60000,startedAt:Date.now()-30000,sessionId:'test',status:'busy'})});
await btn.click();
const busy=await page.evaluate(()=>{getC(cid).wechatBusy.active=false;S.wxLogin={by:cid,until:Date.now()+60000};return logs.splice(0)});
await btn.click();
const login=await page.evaluate(()=>{S.wxLogin=null;document.addEventListener('touchend',e=>e.preventDefault(),{once:true,passive:false});return logs.splice(0)});
await btn.tap();
await page.waitForTimeout(2500);
assert.deepEqual(await page.evaluate(()=>[msgs(cid).at(-1).content,replyGenerationState(cid),document.body.innerText.includes('我在。')]),['我在。','',true]);
assert.match(busy.join(''),/忙/);assert.match(login.join(''),/登录/);
await page.evaluate(()=>{pushMsg(cid,{role:'user',type:'text',content:'在吗',id:uid(),time:Date.now()});openChat(cid)});
await btn.tap();await page.waitForTimeout(2500);
assert.equal(await page.evaluate(()=>msgs(cid).filter(m=>m.content==='我在。').length),2);
assert.deepEqual(errors,[]);
}}finally{await browser.close()}
});
