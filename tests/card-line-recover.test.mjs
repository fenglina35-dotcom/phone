// CARD_LINE_RECOVER_V1 与 SEARCH_MODEL_FALLBACK_V1。
// 设 FIX_TEST_OLD=1 时读取 HEAD 里的旧代码，用来确认这些测试在修复前会失败。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { read, fnSource, PRIV_DIR } from './_helpers.mjs';

const PRIV = PRIV_DIR;
for (const [label, file] of [['web', 'app.js'], ['private', PRIV + 'app.js']]) {
  const src = read(file);

  test(label + ' a transfer written with ¥ or 元 keeps its amount instead of becoming 0', () => {
    const ctx = vm.createContext({});
    vm.runInContext(fnSource(src, 'parsePayCardLine') + ';this.p=parsePayCardLine;', ctx);
    for (const line of ['[转账|¥520|爱你]', '[转账|520元|爱你]', '[红包|￥88|早点睡]', '[转账|520|爱你]']) {
      const r = ctx.p(line);
      assert.ok(r, line);
      assert.equal(r.amount, line.includes('88') ? 88 : 520, line);
    }
  });

  test(label + ' raw replies: a bare [骰子] rolls a die and a card sharing a line with words is split, not shown as text', () => {
    const made = [];
    const ctx = vm.createContext({
      normTag: (s) => s, privateSmartLockStripTags: (s) => s,
      lineToMsgs: (line) => { made.push(line); return /^\[骰子/.test(line) ? [{ type: 'dice' }] : /^\[转账/.test(line) ? [{ type: 'transfer' }] : [{ type: 'text', content: line }]; },
    });
    vm.runInContext(fnSource(src, 'modelUnfilteredMessages') + ';this.m=modelUnfilteredMessages;', ctx);
    assert.deepEqual(Array.from(ctx.m('[骰子]', {})).map((x) => x.type), ['dice']);
    assert.deepEqual(Array.from(ctx.m('[转账|520|爱你] 收着', {})).map((x) => x.type + (x.content ? ':' + x.content : '')), ['transfer', 'text:收着']);
    assert.deepEqual(Array.from(ctx.m('收着 [转账|520|爱你]', {})).map((x) => x.type + (x.content ? ':' + x.content : '')), ['text:收着', 'transfer']);
    assert.deepEqual(Array.from(ctx.m('今天好累', {})).map((x) => x.type + ':' + x.content), ['text:今天好累'], '普通话原样不动');
  });

  test(label + ' web search falls back to the chat model when jina cannot be reached', async () => {
    const calls = [];
    const ctx = vm.createContext({
      S: { settings: { search: { mode: 'jina', base: 'https://s.jina.ai' }, chat: { base: 'https://api.test/v1', key: 'k', model: 'm' } } },
      encodeURIComponent, JSON, String, Promise,
      fetchT: async (url) => { calls.push(url); if (url.includes('jina')) { const e = new Error('Fetch is aborted'); e.name = 'AbortError'; throw e; } return { ok: true, json: async () => ({ choices: [{ message: { content: '今天北京晴，12 到 20 度' } }] }) }; },
    });
    const helper = src.includes('async function webSearchModelFallback(') ? fnSource(src, 'webSearchModelFallback') : '';
    vm.runInContext(helper + fnSource(src, 'webSearch') + ';this.ws=webSearch;', ctx);
    const out = await ctx.ws('北京天气');
    assert.match(out, /^（jina 连不上，以下由聊天模型回答，可能不是最新）今天北京晴/);
    assert.ok(calls.some((u) => u.includes('/chat/completions')));
  });
}

// 2026-12-05：角色会复述历史卡片的文字格式；仅明确完整的整条描述可还原。
for (const [label, file] of [['web', 'app.js'], ['private', PRIV + 'app.js']]) {
 const src=read(file);
 test(label+' transfer history descriptions keep exact amount and quoted note',()=>{
  const ctx=vm.createContext({});vm.runInContext(fnSource(src,'parsePayCardLine')+';this.p=parsePayCardLine',ctx);
  for(const [line,amount,note] of [
   ['[我给你转了 ¥52000.00，备注「52000，我爱你两千遍」]',52000,'52000，我爱你两千遍'],
   ['[我给你转了 ¥88.50]',88.5,''],
   ['[转账|￥520元|爱你]',520,'爱你']]){
   const r=ctx.p(line);assert.ok(r,line);assert.equal(r.amount,amount);assert.equal(r.note,note);
  }
  for(const line of ['我给你转了 ¥52000.00','[我想给你转了 ¥52000.00]','[我给你转了 ¥52000.00吗]','[你给我转了 ¥52000.00]','[我给你转了 ¥-1]','[我给你转了 ¥52000.001]'])assert.equal(ctx.p(line),null,line);
 });
 test(label+' raw output routes explicit transfer descriptions to cards only',()=>{
  const ctx=vm.createContext({privateSmartLockStripTags:s=>s,normTag:s=>s,lineToMsgs:line=>[{type:'transfer',content:line}]});
  vm.runInContext(fnSource(src,'parsePayCardLine')+fnSource(src,'modelUnfilteredMessages')+';this.m=modelUnfilteredMessages',ctx);
  assert.equal(ctx.m('[我给你转了 ¥52000.00，备注「给你」]',{})[0].type,'transfer');
  assert.equal(ctx.m('我想给你转52000，你愿意吗？',{})[0].type,'text');
 });
 test(label+' role initiated invite keeps its place after archive merge',()=>{
  const rows=[{id:'before',role:'user',type:'text',content:'开一局',time:Date.now()-5000}],d={title:'测试剧情',myRole:'旅人',hisRole:'守塔人'};
  const ctx=vm.createContext({S:{me:{name:'测试者'}},getC:()=>({name:'守塔人'}),rpData:()=>d,rpWhenText:()=>'',uid:()=> 'invite',msgs:()=>rows,save:()=>{},cur:()=>({p:'home'}),notifyIncoming:()=>{},render:()=>{},refreshChatMessages:()=>{}});
  vm.runInContext(fnSource(src,'rpPushInviteMsg')+fnSource(src,'mergeBootMessages')+';this.make=rpPushInviteMsg;this.merge=mergeBootMessages',ctx);
  const card=ctx.make('role','assistant');assert.ok(card.time>rows[0].time,'invite must have its actual creation time');
  const restored=JSON.parse(JSON.stringify({role:rows}));const merged=ctx.merge(restored,{role:[{id:'after',time:Date.now()+5000}]});
  assert.deepEqual(Array.from(merged.role,m=>m.id),['before','invite','after']);assert.equal(d.inviteMid,'invite');
 });
}
