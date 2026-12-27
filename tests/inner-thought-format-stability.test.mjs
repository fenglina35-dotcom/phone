import {read,fnSource} from './_helpers.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
function env(){const ctx=vm.createContext({Date,String,wechatNaturalOn:()=>true,roleVisibleEnvelopeText:x=>String(x||'')});for(const n of ['naturalInnerThoughtText','rememberValidInnerThought','setNaturalInnerThought','normalizeHiddenThoughtFormats','stripHiddenThoughtTags','wechatInnerThoughtValue'])vm.runInContext(source.split('\n').find(x=>x.startsWith('function '+n+'(')),ctx);return ctx;}
test('网页补心声只接收当前账号和当前回合的一条有效心声',async()=>{
 const src=read('app.js'),ctx=vm.createContext({S:{settings:{showMoodTag:true}},wechatNaturalOn:()=>true,
  replyStale:()=>false,refreshChatMood:()=>{},save:()=>{},roleVisibleEnvelopeText:String});
 for(const n of ['naturalInnerThoughtText','rememberValidInnerThought','setNaturalInnerThought','wechatReasoningLeak','wechatInnerThoughtOnlyValue','wechatRecoverThought'])
  vm.runInContext(fnSource(src,n),ctx);
 for(const kind of ['valid','off','switch','account','delete','newer','message','recall','invalid','action','empty','error','tool']){
  let finish,account='mine',rows=[{id:'x',role:'assistant',type:kind==='tool'?'image':'voice',content:'晚安'}];
  const role={id:'a',name:'甲',persona:'测试人设',innerThought:'旧',innerThoughtMissingAt:1},calls=[];
  ctx.S.settings.showMoodTag=kind!=='off';
  Object.assign(ctx,{actId:()=>account,getC:()=>role,msgsForAccount:()=>rows,chatAPI:async(m,o)=>{calls.push(o);if(kind==='error')throw Error('离线');return new Promise(r=>finish=r);}});
  const job=ctx.wechatRecoverThought(role,'mine',4,new Set(),'我睡啦',{aux:true,routeIndex:0,mcpContext:{},roleInterceptAudit:{}}).catch(()=>{});
  if(kind==='tool'||kind==='off'){await job;assert.equal(calls.length,0);continue;}
  assert.equal(calls.length,1);assert.equal(calls[0].routeIndex,0);assert(calls[0].aux);assert(calls[0].independentRoleModel);
  assert.equal(calls[0].mcpContext,undefined);assert.equal(calls[0].roleInterceptAudit,undefined);assert.equal(calls[0].complete,false);
  if(kind==='account')account='alt';
  if(kind==='switch')ctx.S.settings.showMoodTag=false;
  if(kind==='delete')role.deleted=true;
  if(kind==='newer')role.innerThoughtMissingAt=0;
  if(kind==='message')rows.push({id:'new',role:'user'});
  if(kind==='recall')rows[0].recalled=true;
  finish?.(({invalid:'[内心|不该显示]\n多出的对白',action:'[内心|[转账|20]]',empty:'[心情|…]'})[kind]||'[心情|想再聊会儿]');
  await job;assert.equal(role.innerThought,kind==='valid'?'想再聊会儿':'旧',kind);
  assert.equal(calls.length,1);
 }
});
test('screenshot canonical inner thought with trailing space is already valid',()=>{const c=env(),raw='[内心|霸王茶姬没选上规格，页面出了问题。不着急，等会儿重新下一单就行，先跟她说一声别让她饿着干等。 ]\n宝宝，刚给你点霸王茶姬，页面没选上规格，没下成单。';assert.match(c.wechatInnerThoughtValue(raw),/^霸王茶姬没选上规格/);assert.equal(c.stripHiddenThoughtTags(raw).trim(),'宝宝，刚给你点霸王茶姬，页面没选上规格，没下成单。');});
test('unambiguous local format variants share one extraction result',()=>{const c=env();for(const raw of ['【心情｜有点想你】','[心情]有点想你','［内心想法：有点想你］','[内心|有点想你]','【内心｜有点想你】','[内心：有点想你]','[内心 有点想你]','[内心有点想你]','[内心]有点想你','[内心|\n有点想你\n]']){assert.equal(c.wechatInnerThoughtValue(raw),'有点想你',raw);assert.equal(c.stripHiddenThoughtTags(raw).trim(),'');}});
test('invalid or missing thought cannot block the original delivery or erase the last thought',()=>{const line=source.split('\n').find(x=>x.includes('if(_missingThought){c.innerThoughtMissingAt='));assert.ok(line);assert.doesNotMatch(line,/chatAPI|wechatRoleChat|await /);const c=env(),role={innerThought:'上一条有效内心',innerThoughtAt:123};assert.equal(c.setNaturalInnerThought(role,'[坏格式'),false);assert.equal(role.innerThought,'上一条有效内心');assert.equal(c.wechatInnerThoughtValue('正常正文，没有内心标签'), '');});
