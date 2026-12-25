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
});
test('五子棋：角色自行选点，非法坐标等待重试，过时回复作废',async()=>{
 const moves=[],req=[],callbacks=[];
 const g=vm.createContext({getC:()=>({persona:'角色人设'}),actId:()=>'a',cur:()=>({p:'gomoku'}),render(){},gameModelUseAux:()=>false,roleChatRouteIndex:()=>2,
  chatAPI:(rows,opt)=>{req.push({rows,opt});return new Promise(r=>callbacks.push(r))},gomokuMove:(i,who)=>moves.push([i,who])});
 for(const n of ['gomokuPosition','gomokuParseMove','gomokuLive','gomokuThink'])vm.runInContext(functionSource(n),g);
 const game=g._gomoku={aid:'a',cid:'r',phase:'play',turn:2,round:1,board:Array(121).fill(0)};
 game.board[60]=1;game.moves=[60];
 const first=g.gomokuThink(game);await g.gomokuThink(game);assert.equal(req.length,1);
 assert.equal(req[0].opt.routeIndex,2);assert.equal(req[0].opt.aux,false);assert.match(req[0].rows[1].content,/执白[\s\S]*对方刚下：F6/);
 callbacks.shift()('F6');await first;assert.ok(game.moveError);assert.equal(moves.length,0);
 const retry=g.gomokuThink(game);callbacks.shift()('K11');await retry;assert.deepEqual(moves,[[120,2]]);
 const old=g.gomokuThink(game);g._gomoku=null;callbacks.shift()('B4');await old;assert.equal(moves.length,1);
});
test('五子棋：结算只带人设和本次胜负，旧局回复不能串进新局',async()=>{
 const requests=[],callbacks=[],c={id:'r',persona:'【人设样例】',memory:['不应发送的记忆']};
 const quote={};
 const g=vm.createContext({document:{querySelector:()=>quote},esc:x=>x,getC:()=>c,actId:()=>'a',cur:()=>({p:'gomoku'}),render(){assert.fail('台词不应重绘结算页')},gameModelUseAux:()=>false,roleChatRouteIndex:()=>0,
  chatAPI:async rows=>{requests.push(rows);return new Promise(r=>callbacks.push(r))}});
 for(const n of ['gomokuQuote','updateGomokuQuote','gomokuScore','gomokuLine','gomokuLive'])vm.runInContext(functionSource(n),g);
 const old=g._gomoku={cid:'r',aid:'a',round:1,wins:[0,1,0],winner:1,phase:'result'};
 const first=g.gomokuLine(old);
 const current=g._gomoku={...old,busy:false,round:2,wins:[0,1,1],winner:2};
 const second=g.gomokuLine(current);
 assert.equal(requests[0][0].content,c.persona);assert.equal(requests[0].length,2);
 assert.match(requests[0][1].content,/第1局.*你输了/);
 assert.match(requests[1][1].content,/第2局.*你赢了.*你赢1局.*输1局/);
 assert.ok(!JSON.stringify(requests).includes(c.memory[0]));
 callbacks[1]('下局见。');await second;callbacks[0]('过时。');await first;
 assert.equal(current.line,'下局见。');assert.equal(quote.innerHTML,current.line);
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
 game.phase='result';g.gomokuAgain();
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
 g._gomoku={cid:'r',aid:'a',mid:'m',phase:'play',wins:[0,1,0]};
 await g.gomokuExit();assert.equal(sent.length,0);
 g.uiConfirm=async()=>true;await g.gomokuExit();await g.gomokuExit();
 assert.equal(sent.length,1);assert.equal(card.status,'finished');assert.equal(g._gomoku,null);
 assert.match(sent[0][1],/功能事件即时反应｜五子棋结束[\s\S]*你赢0局、输1局.*中途退出.*微信私聊/);
});
