import {fnSource,read} from './_helpers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const source=read('app.js');

function functionSource(name){
  const asyncStart=source.indexOf(`async function ${name}`);
  const start=asyncStart>=0?asyncStart:source.indexOf(`function ${name}`);
  assert.ok(start>=0,`missing ${name}`);
  const brace=source.indexOf('{',start);
  let depth=0,quote='',escaped=false;
  for(let i=brace;i<source.length;i++){
    const ch=source[i];
    if(quote){if(escaped)escaped=false;else if(ch==='\\')escaped=true;else if(ch===quote)quote='';continue;}
    if(ch==="'"||ch==='"'||ch==='`'){quote=ch;continue;}
    if(ch==='{')depth++;else if(ch==='}'&&--depth===0)return source.slice(start,i+1);
  }
  throw new Error(`unterminated ${name}`);
}

const sessionPages=functionSource('chatRouteSessionPage');
for(const page of ['off','rp','gs','mgroom','uc','wg','dread','tale']){
  assert.match(sessionPages,new RegExp(`'${page}'`),`${page} must use the selected in-session route`);
}

const gamePages=functionSource('gameModelSessionPage');
for(const page of ['gameshub','gs','drawguess','mgroom','uc','wg']){
  assert.match(gamePages,new RegExp(`'${page}'`),`${page} must follow the game-hall model selection`);
}

const chatApiSource=[functionSource('roleMoodScopeMessages'),functionSource('chatRequestDiagnostic'),functionSource('chatReadDiagnosticResponse'),functionSource('chatCompletionBody'),functionSource('chatAPI')].join('\n');
assert.match(chatApiSource,/!opt\.independentRoleModel&&chatRouteSessionPage\(\)&&!gameModelSessionPage\(\)&&!opt\.allowSessionModel/);
assert.doesNotMatch(chatApiSource,/opt\.aux\s*=\s*gameModelUseAux\(/,'a visible game cannot retarget unrelated requests');
assert.match(functionSource('chatRouteQuickOpen'),/新路线从下一次回复开始生效/);
assert.match(functionSource('chatRouteQuickButton'),/data-chat-route-quick="1"/);
assert.match(functionSource('chatRouteQuickButton'),/\$\{i\+1\}/);

const gameHub=functionSource('renderGameHub');
assert.match(gameHub,/gamehub-settings[\s\S]*gameHubSettings\(\)/);
assert.doesNotMatch(gameHub,/gamehub-model|gameModelToggle\(\)/,'the selector lives inside the settings sheet');

const mount=functionSource('chatRouteMount');
assert.match(mount,/\.nav \.r/);
assert.match(mount,/#dreadwrap/);
assert.match(mount,/#talewrap/);
assert.match(mount,/\.offstage/);
assert.match(source,/const _isWxPage=_wxGlassPages\.includes\(c\.p\);/);
assert.match(source,/const _wxG='';/);
assert.match(source,/const _wxStandalonePremium=\[[^\]]*'wxprofile'[^\]]*'wxsupport'[^\]]*\]\.includes\(c\.p\);\s*const _wxP=\(c\.p==='wechat'\|\|_wxStandalonePremium\)\?' wx-premium':\['chat','accountchat','pfchat','pfgroup','group'\]\.includes\(c\.p\)\?' wx-chat-premium':'';/);
const renderedPage=fnSource(source,'render');
assert.match(renderedPage,/const _pageClass='page'\+_glass\+_wxG\+_setG\+_wxL\+_wxP\+_wxSection\+_wxFont;/,'all existing page appearance classes must still be applied');
assert.match(renderedPage,/chatComposerPatchPage\(c,app,html,_pageClass,_composerState\)/,'the preserved page must receive the same appearance classes');
assert.match(renderedPage,/app\.innerHTML='<div class="'\+_pageClass\+'">'\+html\+'<\/div>';/,'fallback rendering must use the same wrapper and appearance classes');
assert(renderedPage.indexOf('chatRouteMount(c);')>renderedPage.indexOf('app.innerHTML='),'model route controls must still mount after the page is rendered');

const calls=[];
const context=vm.createContext({
  S:{settings:{chat:{base:'https://primary.example/v1',key:'primary-key',model:'primary-model',temp:.7,maxTokens:700},aux:{base:'https://aux.example/v1',key:'aux-key',model:'aux-model'},gameUseAux:false}},
  cur:()=>({p:'off'}),CHAT_ROUTE_NAMES:['路线一','路线二','路线三','路线四'],
  aiCoreOn:()=>false,
  chatRequestRoute:()=>null,
  chatMainCopy:x=>({...x}),
  fetchT:async(url,opt)=>{calls.push({url,body:JSON.parse(opt.body)});return{ok:true,json:async()=>({choices:[{message:{content:'ok'}}]})};},
  chatResultText:async(_messages,_opt,data)=>data.choices[0].message.content,
  roleInterceptDiagnosticTurnCandidate:(_audit,value)=>value,
  apiCaughtCN:e=>String(e),
  apiErrorCN:(status,msg)=>`${status}:${msg}`,
});
vm.runInContext(sessionPages,context);
vm.runInContext(gamePages,context);
for(const name of ['chatAuxCopy','chatRouteCopy','chatRoutesInit','roleChatRouteOwnIndex','roleChatRouteIndex','gameFollowWechat','gameRouteIndex','gameModelUseAux','gameModelOptions']){
  vm.runInContext(fnSource(source,name),context);
}
vm.runInContext(functionSource('chatModelIsTtsOnly'),context);
vm.runInContext(functionSource('chatModelTypeError'),context);
vm.runInContext(functionSource('chatModelAssertText'),context);
vm.runInContext([functionSource('roleMoodScopeMessages'),functionSource('chatRequestDiagnostic'),functionSource('chatReadDiagnosticResponse'),functionSource('chatCompletionBody'),functionSource('chatAPI')].join('\n'),context);
await context.chatAPI([],{aux:true});
assert.equal(calls[0].url,'https://primary.example/v1/chat/completions');
assert.equal(calls[0].body.model,'primary-model','an in-session reply must use the currently selected primary route');

context.cur=()=>({p:'gs'});
assert.equal(context.gameFollowWechat(),false,'an existing manual model choice stays independent');
await context.chatAPI([],context.gameModelOptions({model:'aux'}));
assert.equal(calls[1].url,'https://primary.example/v1/chat/completions');
assert.equal(calls[1].body.model,'primary-model','games must use the main model when the hall selects main');

context.S.settings.gameUseAux=true;
await context.chatAPI([],context.gameModelOptions({model:'main'}));
assert.equal(calls[2].url,'https://aux.example/v1/chat/completions');
assert.equal(calls[2].body.model,'aux-model','games must use the auxiliary model when the hall selects auxiliary');

context.cur=()=>({p:'chat'});
await context.chatAPI([],{aux:true});
assert.equal(calls[3].url,'https://aux.example/v1/chat/completions');
assert.equal(calls[3].body.model,'aux-model','other auxiliary tasks must keep their existing routing');

console.log('in-session api route tests passed');

// Exercise real request construction; no external model calls.
context.cur=()=>({p:'chat'});
assert.equal(calls[0].body.reasoning_effort,undefined,'legacy requests omit opt-in parameter');
for(const effort of ['low','high','max']){
 context.S.settings.chat.reasoningEnabled=true;context.S.settings.chat.reasoningEffort=effort;
 for(const aux of [false,true]){
  await context.chatAPI([{role:'user',content:'测试'}],{aux,independentRoleModel:true});
  assert.equal(calls.at(-1).body.reasoning_effort,effort);
  assert.equal(calls.at(-1).body.max_tokens,700);
 }
}
context.S.settings.chat.reasoningEnabled=false;
await context.chatAPI([],{aux:true});assert.equal(calls.at(-1).body.reasoning_effort,undefined);
context.chatRequestRoute=()=>({base:'https://fixed.example/v1',key:'fixture',model:'fixed',maxTokens:8192,reasoningEnabled:true,reasoningEffort:'low',aux:{model:'fixed-aux'}});
await context.chatAPI([],{routeIndex:1,aux:true});assert.equal(calls.at(-1).body.reasoning_effort,'low');assert.equal(calls.at(-1).body.model,'fixed-aux');assert.equal(calls.at(-1).body.max_tokens,8192);

const fixed=context.chatRequestRoute();
context.chatRequestRoute=()=>fixed;
Object.assign(fixed.aux,{reasoningEnabled:false,reasoningEffort:'max'});
await context.chatAPI([],{routeIndex:1,aux:true,independentRoleModel:true});
assert.equal(calls.at(-1).body.reasoning_effort,undefined);
fixed.aux.reasoningEnabled=true;
await context.chatAPI([],{routeIndex:1,aux:true,independentRoleModel:true});
assert.equal(calls.at(-1).body.reasoning_effort,'max');
await context.chatAPI([],{routeIndex:1,aux:false,independentRoleModel:true});
assert.equal(calls.at(-1).body.reasoning_effort,'low');
fixed.aux.model='';
await context.chatAPI([],{routeIndex:1,aux:true,independentRoleModel:true});
assert.equal(calls.at(-1).body.model,'fixed');
assert.equal(calls.at(-1).body.reasoning_effort,'low');

test('网页游戏设置独立选路，角色切换和后台微信彼此隔离',async()=>{
 const js=source,calls=[],routes=[0,1,2,3].map(i=>({base:'https://route'+i+'.invalid',key:'key',model:'main'+i,aux:{model:'aux'+i}}));
 const settings={chat:routes[3],aux:routes[3].aux,chatRoutes:routes,chatRouteActive:3,gameUseAux:false,gameFollowWechat:false,gameRouteIndex:0};
 const c={id:'r',model:'aux',chatRouteIndex:2};
 let markup='';
 const ctx=vm.createContext({S:{settings},cur:()=>({p:'gs'}),CHAT_ROUTE_NAMES:['路线一','路线二','路线三','路线四'],getC:()=>c,
  gameHubModal:h=>markup=h,gameSettingsPreview(){},esc:String,gameContextRounds:()=>9,aiCoreOn:()=>false,fetchT:async(url,o)=>{calls.push([url,JSON.parse(o.body).model]);return {ok:true,json:async()=>({choices:[{message:{content:'ok'}}]})}},
  chatResultText:async()=> 'ok',roleInterceptDiagnosticTurnCandidate(){},apiCaughtCN:String,apiErrorCN:String});
 for(const n of ['chatMainCopy','chatAuxCopy','chatRouteCopy','chatRoutesInit','roleChatRouteOwnIndex','roleChatRouteIndex','chatRequestRoute','chatRouteSessionPage','gameModelSessionPage','gameModelUseAux','chatModelIsTtsOnly','chatModelTypeError','chatModelAssertText','roleMoodScopeMessages','chatRequestDiagnostic','chatReadDiagnosticResponse','chatCompletionBody','chatAPI','gameHubSettings','gameFollowWechat','gameRouteIndex','gameModelOptions','gameModelFields']){
  if(js.includes('function '+n+'('))vm.runInContext(fnSource(js,n),ctx);
 }
 ctx.gameHubSettings();
 for(const id of ['game_hist','game_follow','game_route','game_model'])assert.ok(markup.includes('id="'+id+'"'),id);
 assert.match(markup,/跟随微信/);assert.match(markup,/路线四/);assert.match(markup,/副模型/);
 const request=async(owner)=>{
   const options=ctx.gameModelOptions(owner,{max:40});
   assert.equal(options.independentRoleModel,true);assert.equal(options.max,40);assert.equal(options.diagnosticChannel,'game');
   await ctx.chatAPI([],options);return calls.at(-1)[1];
 };
 assert.equal(await request(c),'main0');
 settings.gameUseAux=true;
 assert.equal(await request(c),'aux0');
 settings.gameFollowWechat=true;
 assert.equal(await request(c),'aux2');
 c.chatRouteIndex=1;c.model='main';assert.equal(await request(c),'main1');
 assert.equal(await request(null),'main3');
 settings.gameFollowWechat=false;ctx.cur=()=>({p:'chat'});
 assert.equal(await request(c),'aux0');
 settings.chatRoutes[0].aux.model='';assert.equal(await request(c),'main0');
 ctx.cur=()=>({p:'gameshub'});await ctx.chatAPI([],{routeIndex:2,aux:false,diagnosticFeatureKey:'wechat'});
 assert.equal(calls.at(-1)[1],'main2');
 assert.deepEqual(calls.map(x=>x[0]),[0,0,2,1,3,0,0,2].map(i=>'https://route'+i+'.invalid/chat/completions'));
 assert.equal(settings.chatRouteActive,3);assert.equal(c.chatRouteIndex,1);assert.equal(c.model,'main');
 delete settings.gameFollowWechat;delete settings.gameUseAux;delete settings.gameRouteIndex;
 assert.equal(ctx.gameFollowWechat(),true,'new saves follow the role in WeChat');
 const second={id:'r2',model:'aux',chatRouteIndex:0};
 assert.equal(await request(second),'main0','missing auxiliary uses its own route main model');
 second.chatRouteIndex=2;assert.equal(await request(second),'aux2');
 assert.equal(await request(c),'main1','each participant keeps a distinct route and slot');

 // Two participants in the same room must not inherit the first player's route or the foreground page.
 const players=[c,second].map(role=>({id:'p_'+role.id,name:role.id,alive:true,word:'杯子'}));
 Object.assign(ctx,{_uc:{cid:c.id,players,turn:0},getC:id=>[c,second].find(role=>role.id===id),
   buildSystem:role=>role.id,cleanReply:String,render(){},ucStep(){}});
 for(const name of ['ucAlive','ucAIDesc','ucVotePhase'])vm.runInContext(fnSource(js,name),ctx);
 const start=calls.length;
 await ctx.ucAIDesc(players[0]);await ctx.ucAIDesc(players[1]);await ctx.ucVotePhase();
 assert.deepEqual(calls.slice(start).map(row=>row[1]),['main1','aux2','main1','aux2']);
 settings.gameFollowWechat=false;settings.gameRouteIndex=0;settings.gameUseAux=false;
 await ctx.ucVotePhase();
 assert.deepEqual(calls.slice(start+4).map(row=>row[1]),['main0','main0']);

 for(const page of ['gameshub','gs','mgroom','uc','wg','dread','tale','drawguess','heartquiz','gomoku','beadstudio']){
   ctx.cur=()=>({p:page});settings.gameFollowWechat=false;settings.gameUseAux=false;
   await ctx.chatAPI([],{routeIndex:1,aux:true,diagnosticFeatureKey:'wechat'});
   assert.equal(calls.at(-1)[1],'aux1',page+' must not force a WeChat auxiliary reply onto the primary model');
   settings.gameUseAux=true;
   await ctx.chatAPI([],{routeIndex:2,aux:false,diagnosticFeatureKey:'wechat'});
   assert.equal(calls.at(-1)[1],'main2',page+' must not hijack a WeChat primary reply');
 }
});
