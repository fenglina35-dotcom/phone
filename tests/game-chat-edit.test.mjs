import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import vm from 'node:vm';
import {fnSource} from './_helpers.mjs';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const app=readFileSync(join(root,'app.js'),'utf8');

function functionSource(name){return fnSource(app,name);}

function loadGameModel(ctx,settings={}){
  ctx.S={settings:{gameFollowWechat:true,gameUseAux:false,chatRouteActive:0,...settings}};
  ctx.CHAT_ROUTE_NAMES=['路线一','路线二','路线三','路线四'];
  for(const name of ['chatMainCopy','chatAuxCopy','chatRouteCopy','chatRoutesInit','gameFollowWechat','gameRouteIndex','gameModelUseAux','gameModelOptions']){
    vm.runInContext(functionSource(name),ctx);
  }
}

test('solo game bubbles from both sides open the same edit/delete menu',()=>{
  assert.match(functionSource('renderGS'),/onclick="gsMsgMenu\('\$\{m\.id\}'\)"/);
  assert.match(functionSource('gsAbsorb'),/id:uid\(\),who:'ta'/);
  assert.match(functionSource('gsSend'),/id:uid\(\),who:'me'/);

  const fields={gs_e:{value:'修改后的台词'}};
  const context=vm.createContext({
    _gs:{msgs:[{id:'mine',who:'me',text:'原来的话'},{id:'role',who:'ta',text:'角色原话'}]},
    $:s=>fields[String(s).replace(/^#/,'')]||null,
    gsSaveDraft:()=>{context.saved=(context.saved||0)+1;},
    closeModal:()=>{context.closed=(context.closed||0)+1;},
    gsRender:()=>{context.rendered=(context.rendered||0)+1;},
  });
  vm.runInContext(functionSource('gsEditMsg'),context);
  vm.runInContext(functionSource('gsDelMsg'),context);
  context.gsEditMsg('role');
  assert.equal(context._gs.msgs[1].text,'修改后的台词');
  context.gsDelMsg('mine');
  assert.deepEqual(context._gs.msgs.map(x=>x.id),['role']);
});

test('multiplayer game room messages are edited and deleted in the saved room',()=>{
  assert.match(functionSource('renderMGRoom'),/onclick="mgrMsgMenu\('\$\{id\}','\$\{m\.id\}'\)"/);
  const room={msgs:[{id:'sys',kind:'sys',text:'开始'},{id:'me',kind:'me',text:'我说'},{id:'role',kind:'role',text:'角色说'}]};
  const fields={mgr_e:{value:'角色改过的话'}};
  const context=vm.createContext({
    mgrRoom:()=>room,
    $:s=>fields[String(s).replace(/^#/,'')]||null,
    save:()=>{context.saved=(context.saved||0)+1;},
    closeModal:()=>{},render:()=>{},
  });
  vm.runInContext(functionSource('mgrEditMsg'),context);
  vm.runInContext(functionSource('mgrDelMsg'),context);
  context.mgrEditMsg('room','role');
  assert.equal(room.msgs[2].text,'角色改过的话');
  context.mgrDelMsg('room','me');
  assert.deepEqual(room.msgs.map(x=>x.id),['sys','role']);
  context.mgrDelMsg('room','sys');
  assert.deepEqual(room.msgs.map(x=>x.id),['sys','role'],'system room events are protected');
});

test('roleplay already supports editing and deleting both sides',()=>{
  assert.match(functionSource('renderRP'),/renderDateScene\(id,rpData\(id\),true\)/);assert.match(functionSource('renderDateScene'),/\$\{action\}MsgMenu/);
  assert.match(functionSource('rpEditMsg'),/mm\.text=v/);
  assert.match(functionSource('rpDelMsg'),/filter\(x=>x\.id!==mid\)/);
});

test('special game dialogue cards also expose edit/delete',()=>{
  assert.match(functionSource('ucPill'),/ucMsgMenu\('\$\{p\.id\}'\)/);
  assert.match(functionSource('ucEditMsg'),/p\.desc=v\.slice/);
  assert.match(functionSource('ucDelMsg'),/p\.desc=''/);
  assert.match(functionSource('renderWG'),/wgMsgMenu\('desc','desc'\)/);
  assert.match(functionSource('renderWG'),/wgMsgMenu\('mydesc','mydesc'\)/);
  assert.match(functionSource('renderWG'),/wgMsgMenu\('guess'/);
});

test('memory and summary actions use separated larger hit targets',()=>{
  assert.match(functionSource('editMemory'),/gap:12px/);
  assert.match(functionSource('editMemory'),/width:36px;height:36px/);
  assert.match(functionSource('editSummary'),/aria-label="编辑对话总结"/);
  assert.match(functionSource('editSummary'),/aria-label="删除对话总结"/);
});

test('game context uses independently configurable complete rounds and hands off invisibly to WeChat',()=>{
  assert.match(functionSource('gameContextRounds'),/gameHistRounds/);
  assert.match(functionSource('gameContextRounds'),/Math\.min\(100,n\)/);
  assert.doesNotMatch(functionSource('gameContextRounds'),/offlineContextLimit|offHist/);
  assert.match(functionSource('gsReply'),/gameContextRows\(g\.msgs\)/);
  assert.match(functionSource('mgrRoleTurn'),/gameContextRows\(r\.msgs\|\|\[\]\)/);
  assert.match(functionSource('openGames'),/gameshub/);
  assert.match(functionSource('gameHubSettings'),/游戏上下文回合数/);
  assert.match(functionSource('gameHubSettings'),/id="game_hist"/);

  const context=vm.createContext({S:{settings:{gameHistRounds:2}}});
  vm.runInContext(functionSource('gameContextRounds')+functionSource('gameContextRows'),context);
  const rows=[
    {who:'ta',text:'开场'},
    {who:'me',text:'第一轮第一句'},{who:'me',text:'第一轮补充'},
    {who:'ta',text:'第一轮回答一'},{who:'ta',text:'第一轮回答二'},
    {who:'me',text:'第二轮'},{who:'ta',text:'第二轮回答'},
    {who:'me',text:'第三轮'},{who:'ta',text:'第三轮回答'},
  ];
  assert.deepEqual(Array.from(context.gameContextRows(rows),x=>x.text),['第二轮','第二轮回答','第三轮','第三轮回答']);
  assert.match(functionSource('gsEnd'),/gameSetHandoff\(g\.cid,g\.title,g\.msgs\)/);
  assert.match(functionSource('gameWechatHandoffPrompt'),/不属于长期记忆或对话总结/);
  assert.match(functionSource('gameWechatHandoffPrompt'),/不要把它写成新的长期记忆/);
  assert.doesNotMatch(functionSource('gameSetHandoff'),/summaries|memoryList|rememberForChar/);
});

test('solo game exit preserves the draft while end clears it',()=>{
  const render=functionSource('renderGS');
  assert.match(render,/onclick="gsExit\(\)"/);
  assert.match(render,/onclick="gsEnd\(\)"/);
  assert.match(render,/onclick="gsClear\(\)"/);
  assert.match(functionSource('renderGameHub'),/继续游戏/);
  assert.match(functionSource('gsReply'),/const g=_gs/);
  assert.match(functionSource('gsReply'),/if\(_gs!==g\)return/,'a late reply from an exited game must not enter a newly opened game');

  const draft={cid:'c1',kind:'quiz',title:'默契考验',msgs:[{id:'m1',who:'me',text:'第一句'}],_tm:7,busy:true};
  const exitContext=vm.createContext({
    _gs:draft,
    clearInterval:()=>{exitContext.cleared=true;},
    gsSaveDraft:g=>{exitContext.saved=g;},
    home:()=>{exitContext.homed=true;},
  });
  vm.runInContext(functionSource('gsExit'),exitContext);
  exitContext.gsExit();
  assert.equal(exitContext.saved,draft,'exit must save the current game draft');
  assert.equal(exitContext._gs,null);
  assert.equal(exitContext.homed,true);

  const ending={cid:'c1',kind:'quiz',title:'默契考验',msgs:[{id:'m1',who:'me',text:'第一句'}],_tm:8};
  const endContext=vm.createContext({
    _gs:ending,
    clearInterval:()=>{},
    gameSetHandoff:()=>{endContext.handoff=true;},
    gsDropDraft:g=>{endContext.dropped=g;},
    home:()=>{endContext.homed=true;},
  });
  vm.runInContext(functionSource('gsEnd'),endContext);
  endContext.gsEnd();
  assert.equal(endContext.dropped,ending,'end must delete the saved draft');
  assert.equal(endContext.handoff,true);
  assert.equal(endContext._gs,null);
});

test('五子棋：四个方向包含最后一手，长连只亮五颗，边界不串行',()=>{
 const g=vm.createContext({Math});
 for(const n of ['gomokuFive','gomokuParseMove'])vm.runInContext(functionSource(n),g);
 for(const d of [1,11,10,12]){
  const b=Array(121).fill(0),a=d===10?9:1;
  for(let j=0;j<6;j++)b[a+j*d]=1;
  const run=g.gomokuFive(b,a+5*d);
  assert.deepEqual(Array.from(run),[1,2,3,4,5].map(i=>a+i*d));
 }
 const b=Array(121).fill(0);for(let i=8;i<13;i++)b[i]=2;
 assert.equal(g.gomokuFive(b,12).length,0);
 for(const bad of ['B2','A0','L1','A12','A1 B1',''])assert.equal(g.gomokuParseMove(bad,b),-1);
 assert.equal(g.gomokuParseMove('k11',b),120);
 for(const value of ['**Ｄ６**','我选择 D6。','坐标：D6','(D,6)','`D6`','{"move":"D6"}','<think>F6</think> D6'])assert.equal(g.gomokuParseMove(value,b),58,value);
 for(const value of ['不要下 D6','D6 或 F6','D6不可用','A100','D1*1','AD6','<think>D6','E6 → D6'])assert.equal(g.gomokuParseMove(value,b),-1,value);
});
test('五子棋：角色自行选点，非法坐标等待重试，过时回复作废',async()=>{
 const moves=[],req=[],callbacks=[];
 const g=vm.createContext({AbortController,setTimeout,clearTimeout,getC:()=>({persona:'角色人设'}),actId:()=>'a',cur:()=>({p:'gomoku'}),render(){},roleChatRouteIndex:()=>2,
  chatAPI:(rows,opt)=>{req.push({rows,opt});return new Promise(r=>callbacks.push(r))},gomokuMove:(i,who)=>moves.push([i,who])});
 loadGameModel(g);
 for(const n of ['gomokuPosition','gomokuParseMove','gomokuLive','gomokuThink'])vm.runInContext(functionSource(n),g);
 const game=g._gomoku={aid:'a',cid:'r',phase:'play',turn:2,round:1,board:Array(121).fill(0)};
 game.board[60]=1;game.moves=[60];
 const first=g.gomokuThink(game);await g.gomokuThink(game);assert.equal(req.length,1);
 assert.equal(req[0].opt.routeIndex,2);assert.equal(req[0].opt.aux,false);assert.equal(req[0].rows.length,1);
 assert.equal(req[0].rows[0].role,'user');assert.equal(req[0].rows[0].content,g.gomokuPosition(game));
 assert.match(req[0].rows[0].content,/执白[\s\S]*对方刚下：F6/);
 callbacks.shift()('F6');await first;assert.ok(game.moveError);assert.equal(moves.length,0);
 const retry=g.gomokuThink(game);assert.equal(req[1].rows.length,1);
 assert.ok(req[1].rows[0].content.startsWith(g.gomokuPosition(game)));
 assert.match(req[1].rows[0].content,/F6 已有棋子/);
 const free=req[1].rows[0].content.split('可选空位：').pop().split(' ');
 assert.equal(free.length,120);assert(!free.includes('F6'));assert(free.includes('K11'));
 callbacks.shift()('**K11**');await retry;assert.deepEqual(moves,[[120,2]]);
 const old=g.gomokuThink(game);g._gomoku=null;callbacks.shift()('B4');await old;assert.equal(moves.length,1);
});
test('五子棋：结算只带人设和本次胜负，旧局回复不能串进新局',async()=>{
 const requests=[],callbacks=[],c={id:'r',persona:'【人设样例】',memory:['不应发送的记忆']};
 const quote={};
 const g=vm.createContext({document:{querySelector:()=>quote},esc:x=>x,getC:()=>c,actId:()=>'a',cur:()=>({p:'gomoku'}),render(){assert.fail('台词不应重绘结算页')},roleChatRouteIndex:()=>0,
  chatAPI:async rows=>{requests.push(rows);return new Promise(r=>callbacks.push(r))}});
 loadGameModel(g);
 for(const n of ['gomokuQuote','updateGomokuQuote','gomokuScore','gomokuLine','gomokuLive'])vm.runInContext(functionSource(n),g);
 const old=g._gomoku={cid:'r',aid:'a',round:1,wins:[0,1,0],winner:1,phase:'result'};
 const first=g.gomokuLine(old);
 const current=g._gomoku={...old,busy:false,round:2,wins:[0,1,1],winner:2};
 const second=g.gomokuLine(current);
 assert.equal(requests[0][0].content,c.persona);assert.equal(requests[0].length,2);
 assert.match(requests[0][1].content,/第1局.*你输了/);
 assert.match(requests[1][1].content,/第2局.*你赢了.*你赢1局.*输1局/);
 assert.ok(!JSON.stringify(requests).includes(c.memory[0]));
 const reply='……\r\n这局我赢了。\n\n再来吗？';
 callbacks[1]('<think>隐藏内容</think>'+reply);await second;callbacks[0]('过时。');await first;
 assert.equal(current.line,reply);assert.equal(quote.innerHTML,current.line);
 assert.equal(requests[1][1].content,'五子棋第2局结束，你赢了。本次共你赢1局、输1局，对方赢1局、输1局。');
});

test('五子棋：赛后私聊补发保留原话，不再次发布朋友圈',()=>{
 const g=vm.createContext({});
 vm.runInContext(functionSource('gomokuRetryText'),g);
 assert.equal(g.gomokuRetryText('【发朋友圈｜一比一】\n再下一局吗？'),'再下一局吗？');
 assert.equal(g.gomokuRetryText('[发朋友圈]今天平手。'),'');
 assert.equal(g.gomokuRetryText('我看到了你的朋友圈。'),'我看到了你的朋友圈。');
});

test('五子棋：完整棋谱按实落顺序递增，保留首手和刚下坐标，换局清空',()=>{
 const g=vm.createContext({render(){},gomokuThink(){},gomokuLive:()=>true});
 for(const n of ['gomokuMove','gomokuFive','gomokuPosition','gomokuAgain'])vm.runInContext(functionSource(n),g);
 const game=g._gomoku={moves:[],board:Array(121).fill(0),turn:1,round:1,wins:[0,0,0],phase:'play'};
 for(const i of [120,60,120,0,47,108])g.gomokuMove(i,game.turn);
 const text=g.gomokuPosition(game);
 assert.match(text,/1\.对方黑K11 2\.你白F6 3\.对方黑A1 4\.你白D5 5\.对方黑J10/);
 assert.match(text,/对方刚下：J10/);assert.ok(text.includes('11 ..........X'));
 game.phase='result';game.undoCount=2;g.gomokuAgain();assert.equal(g._gomoku.undoCount,2);
 assert.deepEqual(Array.from(g._gomoku.moves),[]);assert.match(g.gomokuPosition(g._gomoku),/你执黑[\s\S]*尚未落子/);
 const many={round:2,board:Array(121).fill(0),moves:[]};
 for(let i=0;i<119;i++){many.board[i]=i%2?1:2;many.moves.push(i);}
 assert.match(g.gomokuPosition(many),/1\.你黑A1[\s\S]*119\.你黑I11/);
});

test('五子棋：中途确认退出也按微信事件回复，取消不发送，未下完不计胜负',async()=>{
 const card={id:'m',game:'gomoku',status:'accepted'},sent=[];
 const g=vm.createContext({stack:[{p:'chat'},{p:'gomoku'}],actId:()=>'a',cur:()=>({p:'gomoku'}),getC:()=>({}),msgs:()=>[card],
  render(){},save(){},clearTimeout(){},uiConfirm:async()=>false,scheduleReply:(...args)=>sent.push(args)});
 for(const n of ['gomokuLive','gomokuScore','gomokuExit'])vm.runInContext(functionSource(n),g);
 g._gomoku={cid:'r',aid:'a',mid:'m',phase:'play',undoCount:2,wins:[0,1,0]};
 await g.gomokuExit();assert.equal(sent.length,0);
 g.uiConfirm=async()=>true;await g.gomokuExit();await g.gomokuExit();
 assert.equal(sent.length,1);assert.equal(card.status,'finished');assert.equal(g._gomoku,null);
 assert.match(sent[0][1],/功能事件即时反应｜五子棋结束[\s\S]*你赢0局、输1局.*悔棋2次.*中途退出.*微信私聊/);
});

test('五子棋：落子和结算不发送输出上限，微信原有长度和思考预算不变',async()=>{
 const calls=[];
 const g=vm.createContext({AbortController,setTimeout,clearTimeout,URL,document:{querySelector:()=>null},render(){},getC:()=>({persona:'棋友'}),gomokuLive:()=>true,
  roleChatRouteIndex:()=>3,gomokuMove(){},chatAPI:async(rows,opt)=>{calls.push(opt);return 'F6'}});
 loadGameModel(g,{gameFollowWechat:false,gameRouteIndex:1,gameUseAux:true});
 for(const n of ['gomokuThink','gomokuPosition','gomokuParseMove','gomokuLine','gomokuScore','updateGomokuQuote','chatCompletionBody'])vm.runInContext(functionSource(n),g);
 const state={phase:'play',turn:2,round:1,moves:[],board:Array(121).fill(0),wins:[0,1,0]};
 await g.gomokuThink(state);await g.gomokuLine({...state,phase:'result',winner:1});
 assert.equal(calls.length,2);
 for(const opt of calls){
  assert.equal(opt.routeIndex,1);assert.equal(opt.aux,true);assert.equal(opt.independentRoleModel,true);assert.equal(opt.max,undefined);assert.equal(opt.timeout,opt===calls[0]?90000:undefined);
  for(const maxTokens of [2048,4096,8192]){
   const route={maxTokens,model:'fixture',base:'https://fixture.invalid'};
   const deep={...route,base:'https://api.deepseek.com/v1',model:'deepseek-flash',reasoningEnabled:true,reasoningEffort:'high'};
   for(const stream of [false,true]){
    for(const cfg of [route,deep]){
     const custom={...cfg,temp:1.23};
     for(const mode of [opt,{}, {temp:0.55}])assert.equal('temperature' in g.chatCompletionBody([],mode,{...custom,tempEnabled:false},stream),false);
     const body=g.chatCompletionBody([],opt,custom,stream);
     if(opt===calls[0])assert.equal('temperature' in body,false);
     else assert.equal(body.temperature,1.23);
     assert.equal(g.chatCompletionBody([],{},custom,stream).temperature,1.23);
     assert.equal('max_tokens' in body,false);
     assert.equal('max_completion_tokens' in body,false);
     assert.equal('max_output_tokens' in body,false);
     if(cfg===deep)assert.equal(body.thinking.type,'enabled');
    }
    assert.equal(g.chatCompletionBody([],{},route,stream).max_tokens,maxTokens);
    assert.equal(g.chatCompletionBody([],{},deep,stream).max_tokens,maxTokens+8192);
   }
  }
 }
});

test('五子棋落子固定 low，明确拒绝只回退一次，换局沿用，换模型或新会话重新尝试',async()=>{
 const g=vm.createContext({URL,render(){},gomokuLive:()=>true,gomokuThink(){}});
 vm.runInContext(functionSource('chatCompletionBody'),g);
 const cfg={base:'https://api.deepseek.com/v1',model:'deepseek-flash',reasoningEnabled:false,reasoningEffort:'max'};
 const refused=new Set(),opts=()=>({gomokuMove:true,gomokuResult:true,routeIndex:1,aux:true,gmRefused:refused,gmActive:()=>true});
 assert.equal(g.chatCompletionBody([],opts(),cfg,false).reasoning_effort,'low');
 for(const n of ['gomokuRequest','gomokuAgain'])vm.runInContext(functionSource(n),g);
 const seen=[],denied={res:{status:400},d:{error:{message:'Unsupported parameter: reasoning_effort'}}},ok={res:{status:200},d:{choices:[{}]}};
 async function run(a,opt,reply){
  return g.gomokuRequest(opt,a,async()=>{const body=g.chatCompletionBody([],opt,a,true);seen.push(body);return body.reasoning_effort?reply:ok});
 }
 assert.equal(await run(cfg,opts(),denied),ok);
 assert.equal(seen.length,2);assert.equal(seen[0].thinking.type,'enabled');
 assert(!('thinking' in seen[1]));assert(!('reasoning_effort' in seen[1]));
 assert.equal(await run(cfg,opts(),denied),ok);assert.equal(seen.length,3);
 g._gomoku={round:1,phase:'result',wins:[0,0,1],gmRefused:refused};g.gomokuAgain();assert.equal(g._gomoku.gmRefused,refused);
 const alt={...cfg,model:'other',reasoningEnabled:true};
 await run(alt,opts(),ok);assert.equal(seen.at(-1).reasoning_effort,'low');
 for(const status of [401,429,503]){
  const fail={res:{status},d:denied.d};assert.equal(await run(alt,opts(),fail),fail);
 }
 const invalid={res:{status:400},d:{error:{message:'invalid api key'}}};
 assert.equal(await run(alt,opts(),invalid),invalid);
 assert.equal(await run(alt,{...opts(),gmActive:()=>false},denied),denied);
 await run(cfg,{...opts(),gmRefused:new Set()},ok);assert.equal(seen.at(-1).reasoning_effort,'low');
 assert.equal(g.chatCompletionBody([],{gomokuResult:true},cfg,false).thinking.type,'disabled');
 assert.equal(g.chatCompletionBody([],{},alt,false).reasoning_effort,'max');
 assert.equal(cfg.reasoningEnabled,false);assert.equal(refused.size,1);
});

test('五子棋超时兜底：攻守、断点、双威胁和边界',()=>{
 const ctx=vm.createContext({});
 vm.runInContext(functionSource('gomokuFallback'),ctx);
 const index=s=>(Number(s.slice(1))-1)*11+s.charCodeAt(0)-65;
 for(const [ours,theirs,targets] of [
  ['','','F6'],['A1','D6 E6 F6','C6 G6'],['A1 B1','D6 E6 G6','F6'],
  ['F2 A1','F3 F4 F5 F6','F7'],['A1 J9','C3 D4 F6 G7','E5'],
  ['H3 G4 E6 D7','A1 B1 C1 D1','F5'],['A11 B11 C11 D11','B2','E11'],
  ['D6 E6 G6 E5 E7','A1 B1','F6'],['E6 G6 F5 F7','A2 C4 I4','F6'],
  ['B2 K9','E6 G6 F5 F7','F6']
 ]){
  const b=Array(121).fill(0);
  for(const v of ours.split(' ').filter(Boolean))b[index(v)]=2;
  for(const v of theirs.split(' ').filter(Boolean))b[index(v)]=1;
  const before=b.slice(),pick=ctx.gomokuFallback(b);
  assert(targets.split(' ').map(index).includes(pick),ours+' / '+theirs+' got '+pick);
  assert.deepEqual(b,before);
 }
});
test('五子棋：九十秒总时限只落一次，过期回复、鉴权和退出不代下',async()=>{
 let expire,resolve,options;
 const moves=[],ctx=vm.createContext({AbortController,setTimeout(fn,ms){assert.equal(ms,90000);expire=fn;return 1},clearTimeout(){},
  render(){},getC:()=>({}),roleChatRouteIndex:()=>0,gomokuLive:g=>!g.gone,
  gomokuMove:(i,who)=>moves.push([i,who]),chatAPI:(rows,opt)=>{options=opt;return new Promise(r=>resolve=r)}});
 loadGameModel(ctx);
 for(const n of ['gomokuThink','gomokuPosition','gomokuParseMove','gomokuFallback'])vm.runInContext(functionSource(n),ctx);
 const state=()=>({turn:2,round:1,phase:'play',moves:[0,12,1,17,2,24,3],board:[1,1,1,1,...Array(117).fill(0)]});
 const game=state(),job=ctx.gomokuThink(game);expire();await job;
 assert(options.gmController.signal.aborted);assert.deepEqual(moves,[[4,2]]);
 resolve('K11');await Promise.resolve();assert.equal(moves.length,1);
 const old=state(),later=ctx.gomokuThink(old);old.gone=true;expire();await later;assert.equal(moves.length,1);
 for(const status of [401,429,504]){
  ctx.chatAPI=async()=>{throw Object.assign(Error('请求失败'),{status})};
  await ctx.gomokuThink(state());assert.equal(moves.length,status===504?2:1);
 }
});

test('五子棋悔棋只发人设和请求，等待时不重复，获准回到本人落子前，拒绝与过期不改棋谱',async()=>{
 const replies=[],requests=[];
 const ctx=vm.createContext({AbortController,setTimeout,clearTimeout,render(){},gomokuLive:g=>g===ctx._gomoku,
  roleChatRouteIndex:()=>0,getC:()=>({persona:'棋手原人设',memory:['禁止发送']}),gomokuThink(){},
  chatAPI:(rows,opt)=>{requests.push({rows,opt});return new Promise(r=>replies.push(r))}});
 loadGameModel(ctx,{gameFollowWechat:false,gameRouteIndex:2,gameUseAux:true});
 for(const n of ['gomokuUndo','gomokuMove','gomokuFive'])vm.runInContext(functionSource(n),ctx);
 const state=()=>{const b=Array(121).fill(0);b[60]=1;b[61]=2;b[62]=1;b[63]=2;
  return ctx._gomoku={moves:[60,61,62,63],board:b,turn:1,last:63,phase:'play',wins:[0,1,2]}};
 const g=state(),first=ctx.gomokuUndo(g);await ctx.gomokuUndo(g);ctx.gomokuMove(54,1);
 assert.equal(requests.length,1);assert.equal(requests[0].rows.length,2);assert.equal(requests[0].rows[0].content,'棋手原人设');
 assert.match(requests[0].rows[1].content,/悔棋/);assert.equal(requests[0].opt.routeIndex,2);assert(requests[0].opt.aux);
 assert(!JSON.stringify(requests[0].rows).includes('禁止发送'));
 replies.shift()('同意。');await first;
 assert.deepEqual(g.moves,[60,61]);assert.equal(g.last,61);assert.equal(g.turn,1);assert.equal(g.board[62]+g.board[63],0);assert.deepEqual(g.wins,[0,1,2]);assert.equal(g.undoNote,'已同意');assert.equal(g.undoCount,1);
 for(const answer of ['拒绝','我没看清']){
  const cur=state(),p=ctx.gomokuUndo(cur);replies.shift()(answer);await p;
  assert.equal(cur.undoNote,answer==='拒绝'?'对方已拒绝':'未收到答复');assert.equal(cur.moves.length,4);assert.equal(cur.undoCount||0,0);
 }
 for(const answer of ['同意','拒绝']){
  const cur=state();cur.moves.pop();cur.board[63]=0;cur.last=62;cur.turn=2;
  const p=ctx.gomokuUndo(cur);ctx.gomokuMove(64,2);assert.equal(cur.moves.length,3);replies.shift()(answer);await p;
  assert.equal(cur.turn,1);assert.equal(cur.moves.length,answer==='同意'?2:4);assert.equal(cur.board[64],answer==='同意'?0:2);
 }
 vm.runInContext(functionSource('gomokuResign'),ctx);
 const active=state(),pending=ctx.gomokuUndo(active);let lines=0;
 ctx.gomokuLine=()=>lines++;active.moveController=new AbortController();
 const controller=active.undoController;
 ctx.gomokuResign(active);ctx.gomokuResign(active);
 assert(controller.signal.aborted);assert.equal(lines,1);
 replies.shift()('同意');await pending;
 assert.equal(active.phase,'result');assert(active.resigned);assert.equal(active.winner,2);
 assert.deepEqual(active.wins,[0,1,3]);assert.equal(active.moves.length,4);
 const stale=state(),p=ctx.gomokuUndo(stale);state();replies.shift()('同意');await p;assert.equal(stale.moves.length,4);
});
