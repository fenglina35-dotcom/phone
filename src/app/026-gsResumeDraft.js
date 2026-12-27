function gsResumeDraft(index){return gsOpenDraft(gsDraftList()[Math.max(0,+index||0)]);}
function openGameSpace(kind,cid,intro,title){const c=getC(cid);if(!c)return;
  if(_gs){clearInterval(_gs._tm);gsSaveDraft(_gs);}const old=gsLoadDraft(kind,cid);if(old)return gsOpenDraft(old);
  _gs={cid,kind,title:title||'游戏',intro,msgs:[],t:30*60,busy:false,_tm:null};
  gsSaveDraft(_gs);go('gs');gsTimer();gsKick();}
function gsSystem(){const c=getC(_gs.cid);
  return buildSystem(c,{worldbookScope:'games'})+'\n\n# 现在你在和'+S.me.name+'玩游戏：'+_gs.title+'\n你们在一个【独立的小游戏空间】里玩，这不是日常微信聊天。\n- 用中文，轻松口语，沉浸在游戏里当好玩伴/主持人。\n- 游戏规则：'+_gs.intro+'\n- 系统会带入最近 '+gameContextRounds()+' 个完整回合。出题、提问或推进前必须检查已有游戏记录；已经问过、答过或完成过的内容不要重复，除非'+S.me.name+'明确要求重来。\n- 别发[转账][红包][语音]这类卡片/标签，专心玩。\n- 当'+S.me.name+'说"游戏结束/不玩了/结束/退出"时，温柔地收个尾、道个别即可。';}
function gsAbsorb(r){if(!_gs)return;splitBubbles(r).forEach(l=>{l=normTag(l);if(LEAKRE.test(l))return;l=l.replace(/\[[^\]]*\]/g,'').trim();if(l)splitActions(l).forEach(p=>{if(p.trim())_gs.msgs.push({id:uid(),who:'ta',text:p.trim()});});});}
async function gsKick(){if(!_gs)return;const g=_gs;g.busy=true;gsRender();
//@@ web
  try{const r=await chatAPI([{role:'system',content:gsSystem()},{role:'user',content:'[游戏开始，请你作为主持人/玩伴先开场。]'}],gameModelOptions(getC(g.cid)));if(_gs!==g)return;gsAbsorb(r);}
//@@ private
  try{const r=await chatAPI([{role:'system',content:gsSystem()},{role:'user',content:'[游戏开始，请你作为主持人/玩伴先开场。]'}],{aux:true});if(_gs!==g)return;gsAbsorb(r);}
//@@ end
  catch(e){if(_gs===g)g.msgs.push({id:uid(),who:'ta',text:'（信号好像不太好…再戳我一下？）'});}
  if(_gs===g){g.busy=false;gsSaveDraft(g);}gsRender();}
async function gsReply(){if(!_gs)return;const g=_gs;g.busy=true;gsRender();
  try{const hist=gameContextRows(g.msgs).map(m=>({role:m.who==='me'?'user':'assistant',content:m.text}));
//@@ web
    const r=await chatAPI([{role:'system',content:gsSystem()},...hist],gameModelOptions(getC(g.cid)));if(_gs!==g)return;gsAbsorb(r);}
//@@ private
    const r=await chatAPI([{role:'system',content:gsSystem()},...hist],{aux:true});if(_gs!==g)return;gsAbsorb(r);}
//@@ end
  catch(e){if(_gs===g)g.msgs.push({id:uid(),who:'ta',text:'（…信号断了一下，再说一遍？）'});}
  if(_gs===g){g.busy=false;gsSaveDraft(g);}gsRender();}
function gsSend(){if(!_gs||_gs.busy)return;const ta=$('#gs_in');if(!ta)return;const v=(ta.value||'').trim();if(!v)return;ta.value='';
  _gs.msgs.push({id:uid(),who:'me',text:v});gsSaveDraft(_gs);if(manualReplySceneOn('games'))gsRender();else gsReply();}
function gsDice(){if(!_gs||_gs.busy)return;const v=1+Math.floor(Math.random()*6);_gs.msgs.push({id:uid(),who:'me',text:'我掷出了 '+v+' 点'});gsSaveDraft(_gs);if(manualReplySceneOn('games'))gsRender();else gsReply();}
function gsManualReply(){if(!_gs||_gs.busy)return;gsReply();}
function gsMsgMenu(mid){if(!_gs)return;const m=(_gs.msgs||[]).find(x=>x.id===mid);if(!m)return;gameHubModal(`<h3>编辑 / 删除</h3><div class="field"><textarea id="gs_e" rows="3">${esc(m.text)}</textarea></div><div class="btns"><button class="btn d" onclick="gsDelMsg('${mid}')">删除</button><button class="btn p" onclick="gsEditMsg('${mid}')">保存</button></div><button class="btn g" style="margin-top:8px" onclick="closeModal()">取消</button>`);}
function gsEditMsg(mid){if(!_gs)return;const m=(_gs.msgs||[]).find(x=>x.id===mid),v=(($('#gs_e')||{}).value||'').trim();if(!m||!v)return;m.text=v;gsSaveDraft(_gs);closeModal();gsRender();}
function gsDelMsg(mid){if(!_gs)return;_gs.msgs=(_gs.msgs||[]).filter(x=>x.id!==mid);gsSaveDraft(_gs);closeModal();gsRender();}
function gsFmt(){const t=Math.max(0,_gs?_gs.t:0);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
function gsTimer(){if(!_gs)return;clearInterval(_gs._tm);const tm=setInterval(()=>{if(!_gs||cur().p!=='gs'){clearInterval(tm);return;}_gs.t--;const e=document.getElementById('gstime');if(e)e.textContent=gsFmt();if(_gs.t<=0){clearInterval(tm);toast('时间到啦～想继续玩也行，不玩就点结束');}},1000);_gs._tm=tm;}
function gsRender(){if(cur().p==='gs')render();}
function gameRoomMeta(kind){return {soup:['推理解谜','每次提问都在靠近真相','输入你的推理或问题'],escape:['密室逃脱','观察线索，做出下一步行动','描述你要调查或执行的动作'],wordguess:['词语竞猜','不能直接说出答案中的字','输入猜测或新的描述'],tod:['真心挑战','掷骰子决定这一轮的挑战','输入回答、真心话或大冒险'],quiz:['默契考验','轮流提出关于彼此的问题','输入你的答案或下一道题'],drama:['即兴剧场','接住对方的台词继续演下去','输入角色台词或动作'],quick:['快速回合','凭第一反应回答，不要犹豫','输入你的第一反应']}[kind]||['游戏进行中','和TA一起完成这一局','输入消息'];}
function renderGS(){if(!_gs)return '';const c=getC(_gs.cid),meta=gameRoomMeta(_gs.kind),turns=(_gs.msgs||[]).filter(m=>m.who==='me').length;(_gs.msgs||[]).forEach(m=>{if(!m.id)m.id=uid();});
  const body=_gs.msgs.map(m=>m.who==='me'
    ?`<div class="msg me gs-message" data-chat-motion-row="${esc(naturalMotionRowKey(m))}" onclick="gsMsgMenu('${m.id}')"><div class="col"><div class="bubble">${esc(m.text)}</div></div></div>`
    :`<div class="msg them gs-message" data-chat-motion-row="${esc(naturalMotionRowKey(m))}" onclick="gsMsgMenu('${m.id}')">${av(c?c.avatar:'')}<div class="col"><div class="bubble">${esc(m.text)}</div></div></div>`).join('')
    +(_gs.busy?`<div class="msg them gs-message">${av(c?c.avatar:'')}<div class="col"><div class="bubble typing"><span></span><span></span><span></span></div></div></div>`:'');
  return `<div class="gs-room gs-theme-${esc(_gs.kind)}"><div class="nav gs-nav"><span class="l" onclick="gsExit()">‹ 退出</span><span class="t"><i>${gameLineIcon(_gs.kind)}</i><b>${esc(_gs.title)}</b><small>${esc(meta[0])}</small></span><span class="r" onclick="gsEnd()">结束</span></div><div class="gs-score"><span>回合 <b>${turns}</b></span><span>${esc(meta[1])}</span><time id="gstime">${gsFmt()}</time></div>
    <div class="scroll gs-playfield" id="gsbg"><div class="gs-intro"><i>${gameLineIcon(_gs.kind)}</i><div><b>${esc(meta[0])}</b><small>${esc(meta[1])}</small></div></div>${body||'<div class="gs-opening"><i></i><span>正在准备开场</span></div>'}</div>
    ${manualReplySceneOn('games')?`<div class="manual-reply-row gs-manual"><button class="manual-reply-chip" ${_gs.busy?'disabled':''} onclick="gsManualReply()">${_gs.busy?'回应中…':'让TA回应'}</button></div>`:''}
    <div class="gs-tools"><button onclick="gsClear()">${svgIc('trash',14,'currentColor')}<span>清空本局</span></button><small>点按气泡可编辑记录</small></div>
    <div class="gs-compose">${_gs.kind==='tod'?`<button class="gs-dice" onclick="gsDice()" title="掷骰子">${gameLineIcon('tod')}<span>掷骰</span></button>`:''}<textarea id="gs_in" rows="1" placeholder="${esc(meta[2])}" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();gsSend();}"></textarea><button class="gs-send" onclick="gsSend()" aria-label="发送">${svgIc('forward',19,'#fff')}</button></div></div>`;}
function gsExit(){const g=_gs;if(g){clearInterval(g._tm);g.busy=false;gsSaveDraft(g);}_gs=null;home();}
function gsEnd(){const g=_gs;if(g){clearInterval(g._tm);gameSetHandoff(g.cid,g.title,g.msgs);gsDropDraft(g);}_gs=null;home();}
async function gsClear(){if(!_gs)return;if(_gs.busy){toast('等这条回复完成后再清空');return;}if(!(_gs.msgs||[]).length){toast('没有游戏记录');return;}if(!await uiConfirm('清空这局游戏的全部聊天记录？\n游戏不会结束，可以继续玩。'))return;_gs.msgs=[];gsSaveDraft(_gs);gsRender();toast('游戏记录已清空');}
function gsQuit(){gsExit();}
/* ===== 谁是卧底 ===== */
let _uc=null;
const UC_BOTS=['小鹿','阿白','团子','西西','阿七','麦麦','楠楠','糖糖','可可','豆豆'];
const UC_TRAITS=['毒舌爱抬杠','话痨爱跑题','高冷惜字如金','逗比爱开玩笑','谨慎多疑','迷糊常跑偏','自信爱断言','阴阳怪气','软萌可爱','老练沉稳','急性子直球','喜欢卖关子绕弯子'];
const UC_WORDS={
 美食:[['可乐','雪碧'],['汉堡','三明治'],['包子','饺子'],['蛋糕','面包'],['咖啡','奶茶'],['西瓜','哈密瓜'],['薯条','薯片'],['火锅','麻辣烫'],['牛奶','酸奶'],['草莓','车厘子'],['拉面','米线'],['月饼','蛋黄酥'],['冰淇淋','棒冰'],['橙子','橘子'],['饺子','馄饨'],['豆浆','米汤']],
 日常:[['牙刷','牙膏'],['毛巾','浴巾'],['雨伞','雨衣'],['钢笔','铅笔'],['沙发','床'],['空调','风扇'],['镜子','窗户'],['枕头','抱枕'],['钱包','卡包'],['口红','唇膏'],['耳机','音响'],['手表','手环'],['眼镜','墨镜'],['充电器','充电宝'],['闹钟','手表'],['拖鞋','凉鞋']],
 动物:[['老虎','豹子'],['青蛙','蟾蜍'],['乌龟','甲鱼'],['兔子','仓鼠'],['蝴蝶','飞蛾'],['鲸鱼','海豚'],['企鹅','鸭子'],['马','驴'],['蜜蜂','蚂蚁'],['鹦鹉','八哥'],['金鱼','锦鲤'],['狼','哈士奇'],['熊猫','浣熊'],['蜗牛','蜘蛛']],
 地点:[['学校','幼儿园'],['医院','药店'],['电影院','剧院'],['超市','便利店'],['游泳池','澡堂'],['机场','火车站'],['公园','植物园'],['图书馆','书店'],['酒吧','咖啡厅'],['健身房','操场'],['酒店','民宿'],['银行','邮局']],
 职业:[['医生','护士'],['老师','教授'],['警察','保安'],['演员','主播'],['歌手','rapper'],['作家','记者'],['厨师','服务员'],['司机','快递员'],['程序员','设计师'],['律师','法官'],['理发师','化妆师']],
 抽象:[['梦想','理想'],['爱情','友情'],['回忆','想象'],['谎言','秘密'],['时间','年龄'],['影子','倒影'],['运气','缘分'],['寂寞','孤独'],['后悔','遗憾'],['希望','期待'],['自由','放纵'],['温柔','善良'],['勇气','冲动']]
};
function ucConfig(cid){closeModal();const cs=S.contacts.filter(c=>!c.deleted);
  gameHubModal(`<h3>谁是卧底</h3>
   <div class="hint">勾选要拉进来一起玩的角色（可多选），人数不够用匿名AI玩家补。每人拿到一个词，卧底的词不一样。</div>
   <div class="field"><label>拉谁进来玩（可多选）</label><div class="section">${cs.length?cs.map(c=>`<label class="avline" style="font-weight:400">${esc(c.remark||c.name)}<span class="sw ${c.id===cid?'on':''}" data-uc="${c.id}" onclick="this.classList.toggle('on')"></span></label>`).join(''):'<div style="font-size:12px;color:#999;padding:8px">还没有角色，会全用匿名AI玩家</div>'}</div></div>
   <div class="field"><label>再加几个匿名AI玩家</label><select id="uc_bots"><option>0</option><option>1</option><option selected>2</option><option>3</option><option>4</option></select></div>
   <div class="field"><label>词库类别</label><select id="uc_cat"><option value="ai">AI随机出题（无限不重复）</option><option value="美食">美食</option><option value="日常">日常用品</option><option value="动物">动物</option><option value="地点">地点</option><option value="职业">人物职业</option><option value="抽象">抽象脑洞</option></select></div>
   <div class="field"><label>卧底人数</label><select id="uc_u"><option selected>1</option><option>2</option></select></div>
   <div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="ucStart()">开始</button></div>`);}
async function ucStart(){const sel=[...document.querySelectorAll('[data-uc].on')].map(e=>e.getAttribute('data-uc'));
  const nbots=+($('#uc_bots')?$('#uc_bots').value:0)||0;let U=+($('#uc_u')?$('#uc_u').value:1)||1;
  const cat=$('#uc_cat')?$('#uc_cat').value:'ai';
  const chars=sel.map(id=>getC(id)).filter(Boolean);const total=1+chars.length+nbots;
  if(total<4){toast('至少要4个玩家(含你)，多拉角色或加几个AI玩家');return;}
  closeModal();U=Math.min(U,Math.max(1,Math.floor((total-1)/2)));
  const traits=[...UC_TRAITS].sort(()=>Math.random()-.5);
  const players=[{id:'me',name:S.me.name,isMe:true,avatar:S.me.avatar,bot:false,alive:true,role:'civ',word:'',desc:'',_said:false,vote:null}];
  chars.forEach(c=>players.push({id:'p_'+c.id,name:c.remark||c.name,avatar:c.avatar,isMe:false,bot:false,alive:true,role:'civ',word:'',desc:'',_said:false,vote:null}));
  let bi=0;for(let i=0;i<nbots;i++)players.push({id:'bot'+i,name:UC_BOTS[bi++%UC_BOTS.length],avatar:'',isMe:false,bot:true,trait:traits[i%traits.length],alive:true,role:'civ',word:'',desc:'',_said:false,vote:null});
  const N=players.length;
  const ridx=[...Array(N).keys()].sort(()=>Math.random()-.5).slice(0,U);ridx.forEach(i=>players[i].role='undercover');
//@@ web
  _uc={cid:chars.length?chars[0].id:'',players,N,U,phase:'loading',round:1,turn:0,order:[],civWord:'',ucWord:'',busy:true,lastOut:null,win:null,_botDescDone:false};
//@@ private
  _uc={cid,players,N,U,phase:'loading',round:1,turn:0,order:[],civWord:'',ucWord:'',busy:true,lastOut:null,win:null,_botDescDone:false};
//@@ end
  go('uc');render();
  let pair=null;
  if(cat!=='ai'&&UC_WORDS[cat]){const list=UC_WORDS[cat];pair=list[Math.floor(Math.random()*list.length)];if(window._ucLast===pair.join()&&list.length>1){pair=list[(list.indexOf(pair)+1)%list.length];}window._ucLast=pair.join();if(Math.random()<.5)pair=[pair[1],pair[0]];}
  if(pair){_uc.civWord=pair[0];_uc.ucWord=pair[1];}
//@@ web
  else{try{const r=await chatAPI([{role:'system',content:'给一对"谁是卧底"游戏用的词：两个相近但不同的具体名词，能描述也容易混淆。只输出一行，格式：平民词:::卧底词。例如 可乐:::雪碧 或 老虎:::豹子'},{role:'user',content:'出一对词'}],gameModelOptions(chars[0],{max:40}));
//@@ private
  else{try{const r=await chatAPI([{role:'system',content:'给一对"谁是卧底"游戏用的词：两个相近但不同的具体名词，能描述也容易混淆。只输出一行，格式：平民词:::卧底词。例如 可乐:::雪碧 或 老虎:::豹子'},{role:'user',content:'出一对词'}],{max:40,aux:true});
//@@ end
    const p=(r||'').split(/:::|：：：/).map(x=>x.trim()).filter(Boolean);_uc.civWord=p[0]||'苹果';_uc.ucWord=p[1]||'梨';}
  catch(e){_uc.civWord='苹果';_uc.ucWord='梨';}}
  if(!_uc)return;_uc.players.forEach(p=>p.word=p.role==='undercover'?_uc.ucWord:_uc.civWord);
  _uc.order=[...Array(N).keys()].sort(()=>Math.random()-.5);_uc.turn=0;_uc.phase='desc';_uc.busy=false;ucStep();}
function ucAlive(){return _uc.players.filter(p=>p.alive);}
function ucStep(){if(!_uc)return;
  // 先把所有 bot 的描述一次性批量生成（省调用）；真正的角色单独调
  const bots=_uc.players.filter(p=>p.alive&&p.bot&&!p._said);
  if(bots.length&&!_uc._botDescDone){_uc._botDescDone=true;_uc.busy=true;render();ucBotDescs(bots);return;}
  while(_uc.turn<_uc.order.length){const p=_uc.players[_uc.order[_uc.turn]];
    if(p&&p.alive&&!p._said){
      if(p.isMe){_uc.phase='desc';render();return;}
      if(p.bot){_uc.turn++;continue;}
      _uc.busy=true;render();ucAIDesc(p);return;}
    _uc.turn++;}
  ucVotePhase();}
function ucFallbackDesc(){return ['不太好说…','你们先猜猜','跟楼上差不多','嗯…挺常见的','有点难形容'][Math.floor(Math.random()*5)];}
async function ucBotDescs(bots){if(!_uc)return;
  const prev=ucAlive().filter(x=>x._said).map(x=>x.name+'：'+x.desc).join('\n')||'(还没人描述)';
  const lines=bots.map(b=>b.name+'（词：'+b.word+'，性格：'+(b.trait||'普通')+'）').join('\n');
//@@ web
  try{const r=await chatAPI([{role:'system',content:'你在主持"谁是卧底"，替下面几个电脑玩家各写一句对"自己词"的描述。规则：每句【不能出现该玩家自己的词或其中的字】，自然像真人；【每个人都要按自己的"性格"用不同的语气和风格说话，别写得千篇一律】；谁的词跟多数人明显不同(可能是卧底)就描述得更含糊别暴露。已有描述：\n'+prev+'\n这几个玩家、各自的词和性格：\n'+lines+'\n严格每行一个、按这个顺序，格式：玩家名:::描述（8到22字，体现各自性格）。只输出这些行，别的不要。'},{role:'user',content:'给出他们的描述'}],gameModelOptions(getC(_uc.cid),{max:400}));
//@@ private
  try{const r=await chatAPI([{role:'system',content:'你在主持"谁是卧底"，替下面几个电脑玩家各写一句对"自己词"的描述。规则：每句【不能出现该玩家自己的词或其中的字】，自然像真人；【每个人都要按自己的"性格"用不同的语气和风格说话，别写得千篇一律】；谁的词跟多数人明显不同(可能是卧底)就描述得更含糊别暴露。已有描述：\n'+prev+'\n这几个玩家、各自的词和性格：\n'+lines+'\n严格每行一个、按这个顺序，格式：玩家名:::描述（8到22字，体现各自性格）。只输出这些行，别的不要。'},{role:'user',content:'给出他们的描述'}],{max:400,aux:true});
//@@ end
    const map={};(r||'').split('\n').forEach(line=>{const m=line.split(/:::|：：：/);if(m.length>=2&&m[0].trim())map[m[0].trim()]=m[1].trim();});
    bots.forEach(b=>{b.desc=((map[b.name]||'').replace(/^["「『]+|["」』]+$/g,'').slice(0,40))||ucFallbackDesc();b._said=true;});}
  catch(e){bots.forEach(b=>{b.desc=ucFallbackDesc();b._said=true;});}
  if(!_uc)return;_uc.busy=false;ucStep();}
async function ucAIDesc(p){if(!_uc)return;const prev=ucAlive().filter(x=>x._said).map(x=>x.name+'：'+x.desc).join('\n')||'(你是第一个说的)';
  const cc=getC(p.id.slice(2));const base=cc?buildSystem(cc)+'\n\n':'';
//@@ web
  try{const r=await chatAPI([{role:'system',content:base+'你在玩"谁是卧底"，你拿到的词是「'+p.word+'」。用一句话描述这个词（可以带点你自己的说话风格），【绝不能说出这个词本身或它包含的字】，要自然、像真人。如果你发现自己的词好像和别人描述的对不上，你可能是少数派(卧底)，那就说得更模糊、更含糊地跟着大家，别暴露自己。本轮已有的描述：\n'+prev+'\n只输出你的一句话描述（8到22字，不要引号、不要带名字、不要解释）。'},{role:'user',content:'轮到你描述了'}],gameModelOptions(cc,{max:60}));
//@@ private
  try{const r=await chatAPI([{role:'system',content:base+'你在玩"谁是卧底"，你拿到的词是「'+p.word+'」。用一句话描述这个词（可以带点你自己的说话风格），【绝不能说出这个词本身或它包含的字】，要自然、像真人。如果你发现自己的词好像和别人描述的对不上，你可能是少数派(卧底)，那就说得更模糊、更含糊地跟着大家，别暴露自己。本轮已有的描述：\n'+prev+'\n只输出你的一句话描述（8到22字，不要引号、不要带名字、不要解释）。'},{role:'user',content:'轮到你描述了'}],{max:60,aux:true});
//@@ end
    p.desc=(cleanReply(r)||'').replace(/^["「『]+|["」』]+$/g,'').replace(/\n/g,' ').slice(0,40)||'…(想不出词)';}
  catch(e){p.desc='…(没说话)';}
  p._said=true;_uc.turn++;_uc.busy=false;ucStep();}
function ucDesc(){if(!_uc)return;const ta=$('#uc_in');const v=(ta&&ta.value||'').trim();if(!v){toast('描述一下你的词吧～');return;}
  const me=_uc.players.find(p=>p.isMe);me.desc=v.slice(0,40);me._said=true;_uc.turn++;ucStep();}
async function ucVotePhase(){if(!_uc)return;_uc.phase='vote';_uc.busy=true;_uc.players.forEach(p=>p.vote=null);render();
  const alive=ucAlive();const summary=alive.map(p=>p.name+'：'+(p.desc||'(没说)')).join('\n');
  // 角色单独投（带各自人设）
  for(const p of alive){if(p.isMe||p.bot)continue;
    const others=alive.filter(x=>x.id!==p.id);const cc=getC(p.id.slice(2));const base=cc?buildSystem(cc)+'\n\n':'';
//@@ web
    try{const r=await chatAPI([{role:'system',content:base+'你在玩"谁是卧底"。你自己的词是「'+p.word+'」。下面是每个人的描述：\n'+summary+'\n请你【独立】判断：谁的描述放到你的词「'+p.word+'」上最不贴切、最不像在说你这个词，谁就最可能是卧底——按你自己的想法投，别管别人怎么想。从这些人里投一个（不能投自己）：'+others.map(x=>x.name).join('、')+'。只回答一个名字，不要解释。'},{role:'user',content:'你投谁？'}],gameModelOptions(cc,{max:20}));
//@@ private
    try{const r=await chatAPI([{role:'system',content:base+'你在玩"谁是卧底"。你自己的词是「'+p.word+'」。下面是每个人的描述：\n'+summary+'\n请你【独立】判断：谁的描述放到你的词「'+p.word+'」上最不贴切、最不像在说你这个词，谁就最可能是卧底——按你自己的想法投，别管别人怎么想。从这些人里投一个（不能投自己）：'+others.map(x=>x.name).join('、')+'。只回答一个名字，不要解释。'},{role:'user',content:'你投谁？'}],{max:20,aux:true});
//@@ end
      const nm=(r||'').trim();let t=others.find(x=>nm.includes(x.name));if(!t)t=others[Math.floor(Math.random()*others.length)];p.vote=t?t.id:null;}
    catch(e){p.vote=others.length?others[Math.floor(Math.random()*others.length)].id:null;}}
  // bot 批量投（一次调用）
  const bots=alive.filter(p=>p.bot);
  if(bots.length){
//@@ web
    try{const r=await chatAPI([{role:'system',content:'你在主持"谁是卧底"投票。大家的描述：\n'+summary+'\n下面每个电脑玩家有【自己的词】和【性格】，请站在各自的角度【独立】判断：对该玩家来说，谁的描述跟「他自己的词」最不搭、最可疑，就投谁；多疑的更爱投人、迷糊的可能投错、阴阳怪气的可能乱投——按性格来。每个人的词不同，投票很可能【各不相同】，不要全投同一个人（除非极其明显）。不能投自己。玩家、词和性格：\n'+bots.map(b=>b.name+'（词：'+b.word+'，性格：'+(b.trait||'普通')+'）').join('\n')+'\n可投的人：'+alive.map(x=>x.name).join('、')+'。严格每行一个，格式：玩家名:::要投的人名。只输出这些行。'},{role:'user',content:'给出各自的投票'}],gameModelOptions(getC(_uc.cid),{max:200}));
//@@ private
    try{const r=await chatAPI([{role:'system',content:'你在主持"谁是卧底"投票。大家的描述：\n'+summary+'\n下面每个电脑玩家有【自己的词】和【性格】，请站在各自的角度【独立】判断：对该玩家来说，谁的描述跟「他自己的词」最不搭、最可疑，就投谁；多疑的更爱投人、迷糊的可能投错、阴阳怪气的可能乱投——按性格来。每个人的词不同，投票很可能【各不相同】，不要全投同一个人（除非极其明显）。不能投自己。玩家、词和性格：\n'+bots.map(b=>b.name+'（词：'+b.word+'，性格：'+(b.trait||'普通')+'）').join('\n')+'\n可投的人：'+alive.map(x=>x.name).join('、')+'。严格每行一个，格式：玩家名:::要投的人名。只输出这些行。'},{role:'user',content:'给出各自的投票'}],{max:200,aux:true});
//@@ end
      const map={};(r||'').split('\n').forEach(line=>{const m=line.split(/:::|：：：/);if(m.length>=2)map[m[0].trim()]=m[1].trim();});
      bots.forEach(b=>{const others=alive.filter(x=>x.id!==b.id);const nm=map[b.name]||'';let t=others.find(x=>nm.includes(x.name));if(!t)t=others[Math.floor(Math.random()*others.length)];b.vote=t?t.id:null;});}
    catch(e){bots.forEach(b=>{const others=alive.filter(x=>x.id!==b.id);b.vote=others.length?others[Math.floor(Math.random()*others.length)].id:null;});}}
  if(!_uc)return;_uc.busy=false;render();}
function ucVote(id){if(!_uc||_uc.busy)return;const me=_uc.players.find(p=>p.isMe);if(!me.alive){ucTally();return;}me.vote=id;ucTally();}
function ucTally(){if(!_uc)return;const alive=ucAlive();const tally={};
  alive.forEach(p=>{if(p.vote){tally[p.vote]=(tally[p.vote]||0)+1;}});
  let max=0,top=[];Object.keys(tally).forEach(id=>{if(tally[id]>max){max=tally[id];top=[id];}else if(tally[id]===max)top.push(id);});
  let outId,tie=false;
  if(!top.length)outId=alive[Math.floor(Math.random()*alive.length)].id;
  else if(top.length>1){tie=true;outId=top[Math.floor(Math.random()*top.length)];}
  else outId=top[0];
  const out=_uc.players.find(p=>p.id===outId);out.alive=false;
  const votes=alive.filter(p=>p.vote).map(p=>p.name+'→'+(_uc.players.find(x=>x.id===p.vote)||{}).name).join('，');
  _uc.lastOut={name:out.name,role:out.role,tie,votes,wasMe:out.isMe};
  const aliveU=_uc.players.filter(p=>p.alive&&p.role==='undercover').length;
  const aliveC=_uc.players.filter(p=>p.alive&&p.role==='civ').length;
  if(aliveU===0){_uc.phase='over';_uc.win='civ';}
  else if(aliveU>=aliveC){_uc.phase='over';_uc.win='under';}
  else _uc.phase='result';
  render();}
function ucNextRound(){if(!_uc)return;_uc.round++;_uc.players.forEach(p=>{p._said=false;p.desc='';p.vote=null;});
  _uc.order=_uc.players.map((p,i)=>i).filter(i=>_uc.players[i].alive).sort(()=>Math.random()-.5);
  _uc.turn=0;_uc.phase='desc';_uc.lastOut=null;_uc._botDescDone=false;render();ucStep();}
function ucMsgMenu(pid){if(!_uc)return;const p=(_uc.players||[]).find(x=>x.id===pid);if(!p||!p.desc)return;openModal(`<h3>编辑 / 删除</h3><div class="field"><textarea id="uc_e" rows="3">${esc(p.desc)}</textarea></div><div class="btns"><button class="btn d" onclick="ucDelMsg('${pid}')">删除</button><button class="btn p" onclick="ucEditMsg('${pid}')">保存</button></div><button class="btn g" style="margin-top:8px" onclick="closeModal()">取消</button>`);}
function ucEditMsg(pid){if(!_uc)return;const p=(_uc.players||[]).find(x=>x.id===pid),v=(($('#uc_e')||{}).value||'').trim();if(!p||!v)return;p.desc=v.slice(0,80);closeModal();render();}
function ucDelMsg(pid){if(!_uc)return;const p=(_uc.players||[]).find(x=>x.id===pid);if(!p)return;p.desc='';closeModal();render();}
function ucPill(p){const me=_uc.players.find(x=>x.isMe);const dead=!p.alive;
  return `<div class="uc-player${dead?' dead':''}" ${p.desc?`onclick="ucMsgMenu('${p.id}')"`:''}>${av(p.avatar,'sm')}<div><b>${esc(p.name)}${p.isMe?' <small>你</small>':''}</b>${p.desc?`<span>${esc(p.desc)}</span>`:'<span class="waiting">等待描述</span>'}</div>${dead?`<em>${p.role==='undercover'?'卧底':'平民'} · 已出局</em>`:'<i></i>'}</div>`;}
function renderUC(){if(!_uc)return '';const me=_uc.players.find(p=>p.isMe);
  let panel='';
  if(_uc.phase==='loading')panel='<div class="uc-status"><i></i><span>正在分配词卡</span></div>';
  else if(_uc.phase==='desc'){const cur_=_uc.players[_uc.order[_uc.turn]];
    if(cur_&&cur_.isMe&&cur_.alive&&!cur_._said&&!_uc.busy)panel=`<div class="uc-action"><b>轮到你描述</b><small>用一句话描述，但不要直接说出词卡</small><div><textarea id="uc_in" rows="1" placeholder="输入一句描述" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();ucDesc();}"></textarea><button onclick="ucDesc()">发送</button></div></div>`;
    else panel=`<div class="uc-status"><i></i><span>${esc((cur_&&cur_.name)||'玩家')}正在描述</span></div>`;}
  else if(_uc.phase==='vote'){
    if(_uc.busy)panel='<div class="uc-status"><i></i><span>其他玩家正在投票</span></div>';
    else if(me.alive)panel=`<div class="uc-vote"><b>选出你认为的卧底</b><div>${ucAlive().filter(p=>!p.isMe).map(p=>`<button onclick="ucVote('${p.id}')">${esc(p.name)}</button>`).join('')}</div></div>`;
    else panel=`<div class="uc-vote"><b>你已出局 · 旁观模式</b><div><button onclick="ucVote('')">查看投票结果</button></div></div>`;}
  else if(_uc.phase==='result'){const o=_uc.lastOut;
    panel=`<div class="uc-result">${o.tie?'<small>本轮平票 · 随机裁定</small>':''}<b>${esc(o.name)} 被票出局</b><strong>${o.role==='undercover'?'身份：卧底':'身份：平民'}</strong><p>${esc(o.votes||'')}</p><button onclick="ucNextRound()">进入下一轮</button></div>`;}
  else if(_uc.phase==='over'){const o=_uc.lastOut;const meUnder=me.role==='undercover';const win=_uc.win;
    const iWon=(win==='under')===meUnder;
    panel=`<div class="uc-result final"><small>GAME OVER</small><b>${win==='under'?'卧底阵营获胜':'平民阵营获胜'}</b><strong class="${iWon?'win':'lose'}">你是${meUnder?'卧底':'平民'} · ${iWon?'本局获胜':'本局落败'}</strong><p>平民词：${esc(_uc.civWord)}<br>卧底词：${esc(_uc.ucWord)}</p><div>${_uc.players.map(p=>esc(p.name)+' · '+(p.role==='undercover'?'卧底':'平民')).join('　')}</div><footer><button onclick="ucReplay()">再来一局</button><button onclick="ucQuit()">退出游戏</button></footer></div>`;}
  const show=!!_uc.showWord;
  const wordBox=`<button class="uc-word" onclick="ucToggleWord()"><small>你的词卡 · 点按${show?'隐藏':'查看'}</small><b class="${show?'show':''}">${show?esc(me.word||'…'):'••••'}</b><span>第 ${_uc.round} 轮 · 根据描述判断自己的阵营</span></button>`;
  return `<div class="uc-room"><div class="nav uc-nav"><span class="l" onclick="ucQuit()">‹ 退出</span><span class="t"><i>${gameLineIcon('undercover')}</i><b>谁是卧底</b><small>DEDUCTION ROOM</small></span><span class="r" onclick="ucQuit()">结束</span></div><div class="scroll uc-scroll">${wordBox}<div class="uc-list">${_uc.players.map(ucPill).join('')}</div><div class="uc-panel">${panel}</div><div style="height:20px"></div></div></div>`;}
function ucSetHandoff(){if(!_uc)return;const rows=(_uc.players||[]).filter(p=>p.desc).map(p=>({who:p.isMe?'me':'ta',name:p.name,text:p.desc}));if(_uc.lastOut)rows.push({who:'sys',text:_uc.lastOut.name+'被票出局'});gameSetHandoff(_uc.cid,'谁是卧底',rows);}
function ucReplay(){const lead=_uc.players.find(p=>!p.isMe&&p.id.indexOf('p_')===0);const cid=_uc.cid||(lead?lead.id.slice(2):(S.contacts.filter(c=>!c.deleted)[0]||{}).id);ucSetHandoff();_uc=null;if(cid)ucConfig(cid);else home();}
function ucToggleWord(){if(!_uc)return;_uc.showWord=!_uc.showWord;render();}
function ucQuit(){ucSetHandoff();_uc=null;home();}
/* CALL_LATENCY_DIAGNOSTICS_V1: local, per-account timing metadata only. */
const callDiagStorage='north.call-latency.v1',callDiagSessionLimit=30,callDiagTurnLimit=200;
let callDiagCache=null,callDiagTimer=0;
function callDiagSessions(){
  if(callDiagCache)return callDiagCache;
  try{
    const stored=JSON.parse(localStorage.getItem(callDiagStorage)||'[]');
    if(Array.isArray(stored)){
      return callDiagCache=stored.filter(entry=>entry&&Array.isArray(entry.turns)).map(entry=>{
        entry.turns=entry.turns.filter(turn=>turn&&Array.isArray(turn.models)&&Array.isArray(turn.audio));
        for(const turn of entry.turns)if(turn.state==='运行中')turn.state='上次运行中断';
        return entry;
      });
    }
  }catch(_){}
  return callDiagCache=[];
}
function callDiagPersist(){
  if(callDiagTimer)return;
  callDiagTimer=setTimeout(()=>{
    callDiagTimer=0;
    const sessions=callDiagSessions();
    while(sessions.length){
      try{localStorage.setItem(callDiagStorage,JSON.stringify(sessions));return;}catch(_){}
      if(sessions.length>1)sessions.pop();else return;
    }
  },250);
}
function callDiagLabel(value){
  const text=String(value||'').trim();
  if(/https?:|bearer\s|(?:sk|pk|rk)[-_][\w-]{8,}|[?&](?:key|token)=/i.test(text))return '';
  return text.replace(/[\u0000-\u001f]/g,'').slice(0,110);
}
function callDiagBegin(call){
  if(!call||!call.session)return null;
  const sessions=callDiagSessions(),account=String(actId()),id=String(call.session);
  let session=sessions.find(entry=>entry.account===account&&entry.id===id);
  if(!session){
    session={account,id,role:String(call.id),type:call.cohab?'共同生活语音':call.kind==='video'?'视频通话':'语音通话',at:Date.now(),version:typeof APP_VER==='string'?APP_VER:'',count:0,turns:[]};
    sessions.unshift(session);
    sessions.length=Math.min(sessions.length,callDiagSessionLimit);
  }
  const turn={number:++session.count,at:Date.now(),state:'运行中',models:[],audio:[],audioCount:0};
  session.turns.push(turn);
  if(session.turns.length>callDiagTurnLimit)session.turns.shift();
  callDiagPersist();
  return turn;
}
function callDiagModelRows(operation){
  if(typeof NorthRequestDiagnostics==='undefined')return [];
  try{return NorthRequestDiagnostics.listAll().filter(row=>row.operationId===operation&&row.kind==='request').reverse().map(row=>({
    attempt:row.attempt,route:row.routeIndex==null?null:row.routeIndex+1,slot:callDiagLabel(row.slot),
    requested:callDiagLabel(row.model),returned:callDiagLabel(row.responseModel),state:callDiagLabel(row.state),
    http:row.status||null,ms:row.duration==null?null:row.duration,waitingMs:row.duration==null?callDiagDelta(Date.now(),row.at):null,timeout:!!row.timedOut,
    inputTokens:row.inputTokens==null?null:row.inputTokens,outputTokens:row.outputTokens==null?null:row.outputTokens
  }));}catch(_){return [];}
}
function callDiagAudio(turn){
  const item={number:++turn.audioCount,queuedAt:Date.now(),attempts:[]};
  if(turn.audio.length<24)turn.audio.push(item);
  return item;
}
function callDiagAudioError(error){
  const value=String(error||'');
  const phase=/^Fish 下载|^Fish 音频下载/.test(value)?'音频下载':/^Fish 合成/.test(value)?'语音合成':/^Fish 认证/.test(value)?'Fish 认证':'';
  if(/timeout|timed out|超时|中止|abort/i.test(value))return phase?phase+'超时或中止':'超时或中止';
  const http=value.match(/\b(?:HTTP\s*)?([45]\d{2})\b/i);
  if(http)return 'HTTP '+http[1];
  if(/network|load failed|fetch|网络/i.test(value))return phase?phase+'网络错误':'网络错误';
  return '语音服务未返回可用音频';
}
function callDiagVisibleSessions(role){
  return callDiagSessions().filter(entry=>entry.account===String(actId())&&entry.role===String(role));
}
function callDiagTime(value){return value?northLocaleDate(value,{hour12:false}):'—';}
function callDiagDelta(end,start){return end&&start?Math.max(0,end-start):null;}
function callDiagReport(session){
  return {
    通话类型:session.type,开始:callDiagTime(session.at),软件版本:session.version||'',
    总轮数:session.count,保留轮数:session.turns.length,
    各轮:session.turns.map(turn=>{const first=turn.audio[0]||{};return {
      轮次:turn.number,时间:callDiagTime(turn.at),状态:turn.state,
      排队毫秒:callDiagDelta(turn.at,turn.inputAt),模型总耗时毫秒:callDiagDelta(turn.modelDoneAt,turn.modelAt),
      首段音频就绪毫秒:callDiagDelta(first.readyAt,first.queuedAt),
      首段音频当前已等毫秒:turn.state==='运行中'&&!first.readyAt?callDiagDelta(Date.now(),first.queuedAt):null,
      到实际开始播放毫秒:callDiagDelta(turn.playAt,turn.inputAt||turn.at),
      到发起播放毫秒:callDiagDelta(turn.playRequestedAt,turn.inputAt||turn.at),
      模型请求:turn.models.flatMap(entry=>entry.requests||callDiagModelRows(entry.operation)),
      播报句数:turn.audioCount,语音合成:turn.audio.map(item=>({
        句次:item.number,平台:item.provider||'',配置模型:item.model||'',音色:item.voice||'',超时毫秒:item.timeoutMs==null?null:item.timeoutMs,
        合成及解码毫秒:callDiagDelta(item.readyAt,item.startedAt),恢复:item.recovery,解码结果:item.decode||'',
        播放等待毫秒:callDiagDelta(item.playAt,item.readyAt),音频已就绪:!!item.readyAt,确认开口:!!item.playAt,尝试:item.attempts.map(attempt=>({
          毫秒:attempt.毫秒,结果:attempt.结果,
          Fish分段:attempt.fish?{
            ...(attempt.fish.limit?{本次上限毫秒:attempt.fish.limit}:{}),HTTP:attempt.fish.status,流式读取:attempt.fish.stream,
            发起合成毫秒:callDiagDelta(attempt.fish.sent,attempt.at),
            等响应头毫秒:callDiagDelta(attempt.fish.headers,attempt.fish.sent),
            收到首块毫秒:callDiagDelta(attempt.fish.firstByte,attempt.fish.sent),
            读完结果毫秒:callDiagDelta(attempt.fish.received,attempt.fish.sent),
            开始下载毫秒:callDiagDelta(attempt.fish.download,attempt.at)
          }:undefined,
          当前已等毫秒:turn.state==='运行中'&&attempt.毫秒==null?callDiagDelta(Date.now(),attempt.at):null
        }))
      }))
    };})
  };
}
function callDiagOpen(role,sessionId){
  const previous=document.getElementById('callLatencyDialog');if(previous)previous.remove();
  const dialog=document.createElement('dialog');dialog.id='callLatencyDialog';dialog.setAttribute('aria-label','通话诊断');
  dialog.style.cssText='width:min(94vw,560px);max-height:85dvh;box-sizing:border-box;margin:auto;padding:16px;border:1px solid #414148;border-radius:16px;background:#111;color:#f4f4f5;color-scheme:dark';
  dialog.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px"><h3 style="margin:0">通话诊断</h3><button type="button" class="minibtn" aria-label="关闭" style="border-radius:50%;width:32px;height:32px;padding:0">×</button></div><div class="hint">仅保存在这台设备，最多 30 通、每通 200 轮。</div><select aria-label="选择通话" style="width:100%;margin:8px 0;padding:7px 9px;background:#202024;color:#f4f4f5;border:1px solid #414148;border-radius:8px"></select><div data-diagnostics-list tabindex="0" style="max-height:49dvh;overflow:auto;overflow-wrap:anywhere"></div><textarea readonly hidden aria-label="诊断纯文本" style="width:100%;height:30dvh"></textarea><div class="btns"><button type="button" class="btn g">刷新</button><button type="button" class="btn" style="background:#0a84ff;color:#fff">复制本通</button></div>';
  const select=dialog.querySelector('select'),output=dialog.querySelector('[data-diagnostics-list]'),fallback=dialog.querySelector('textarea'),[close,refresh,copy]=dialog.querySelectorAll('button');
  let selected=String(sessionId||''),report=null;
  const duration=ms=>ms==null?'—':ms<1000?ms+' 毫秒':(ms/1000).toFixed(2)+' 秒';
  const stage=(parent,name,value)=>{
    const line=document.createElement('div');line.textContent=name+'　'+value;parent.appendChild(line);
  };
  function renderReport(){
    const sessions=callDiagVisibleSessions(role);
    if(!sessions.some(entry=>entry.id===selected))selected=sessions.length?sessions[0].id:'';
    select.replaceChildren(...sessions.map(entry=>new Option(callDiagTime(entry.at)+' · '+entry.type,entry.id)));
    select.value=selected;
    const session=sessions.find(entry=>entry.id===selected);
    report=session?callDiagReport(session):null;
    fallback.hidden=true;
    output.replaceChildren();
    copy.disabled=!report;
    if(!report){output.textContent='暂无通话诊断。新版通话产生的记录会显示在这里。';return;}
    stage(output,'已记录',report.保留轮数+' / '+report.总轮数+' 轮');
    report.各轮.slice().reverse().forEach((turn,index)=>{
      const card=document.createElement('details'),title=document.createElement('summary');
      card.style.cssText='margin:8px 0;padding:8px;border:1px solid #414148;border-radius:9px;font-size:13px';
      title.textContent='第 '+turn.轮次+' 轮 · '+turn.状态+' · '+turn.时间;title.style.cursor='pointer';
      card.appendChild(title);card.open=index===0;
      stage(card,'模型耗时',duration(turn.模型总耗时毫秒));
      stage(card,'首段语音就绪',duration(turn.首段音频就绪毫秒));
      if(turn.首段音频当前已等毫秒!=null)stage(card,'首段语音仍在等待',duration(turn.首段音频当前已等毫秒));
      stage(card,'确认开始播放',duration(turn.到实际开始播放毫秒));
      if(turn.到发起播放毫秒!=null)stage(card,'已请求播放',duration(turn.到发起播放毫秒));
      turn.模型请求.forEach(row=>stage(card,'模型请求 '+row.attempt,
        [row.route==null?'未记录线路':'线路 '+row.route,row.slot,row.requested||'未记录请求模型',
          row.returned?'实际 '+row.returned:'未返回模型名',row.ms==null&&row.waitingMs!=null?'已等 '+duration(row.waitingMs):duration(row.ms),row.http?'HTTP '+row.http:'',row.timeout?'超时':''].filter(Boolean).join(' · ')));
      turn.语音合成.forEach(item=>stage(card,'声音第 '+item.句次+' 句',
        [item.平台||'尚未请求',item.配置模型||'未记录模型',item.音色,duration(item.合成及解码毫秒),
          item.恢复,item.解码结果,item.尝试.map(attempt=>attempt.结果+' '+duration(attempt.毫秒==null?attempt.当前已等毫秒:attempt.毫秒)).join(' / ')].filter(Boolean).join(' · ')));
      output.appendChild(card);
    });
  }
  select.onchange=()=>{selected=select.value;renderReport();};
  refresh.onclick=renderReport;
  copy.onclick=async()=>{
    renderReport();
    if(!report)return;
    const text=JSON.stringify(report,null,2);
    fallback.value=text;
    if(await copyTextCompat(text))toast('已复制本通诊断');
    else{fallback.hidden=false;fallback.focus();fallback.select();toast('请长按复制诊断');}
  };
  close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  document.body.appendChild(dialog);
  renderReport();
  dialog.showModal();
}

/* ===== 通话记录（可删改）===== */
let _clTab='all',_clOpen={};
let _callReplay=null,_callReplayExporting=false,_callReplayOutput=null;
let _callReplayRevoiceBusy=false;
function callReplayAudioKey(m){const x=m&&String(m.callAudio||'').match(/^idb-audio:(.+)$/i);return x?x[1]:'';}
function callReplayClearAudio(m){if(!m)return;const k=callReplayAudioKey(m);if(k)imgDel('__audio_'+k);delete m.callAudio;delete m.callAudioTs;}
async function callReplayStoreAudio(m,ab,dur){if(!m||!m._call||!ab||!['voice','video'].includes(m._ck||'voice'))return '';const du=audioBufToDataUrl(ab,'audio/mpeg');if(!du)return '';const k='call_'+String(m.id||uid()).replace(/[^a-zA-Z0-9_-]/g,'');try{await imgPut('__audio_'+k,du);m.callAudio='idb-audio:'+k;m.callAudioTs=Date.now();m.callAudioDur=Math.max(0,+dur||0);save();return m.callAudio;}catch(_){return '';}}
async function callReplayReplaceAudio(m,ab,dur){if(!m||!m._call||!ab||!['voice','video'].includes(m._ck||'voice'))return '';const du=audioBufToDataUrl(ab,'audio/mpeg');if(!du)return '';const old={audio:m.callAudio||'',ts:m.callAudioTs,dur:m.callAudioDur,key:callReplayAudioKey(m)},k='call_'+String(m.id||uid()).replace(/[^a-zA-Z0-9_-]/g,'')+'_redo_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7);try{await imgPut('__audio_'+k,du);m.callAudio='idb-audio:'+k;m.callAudioTs=Date.now();m.callAudioDur=Math.max(0,+dur||0);save();if(old.key&&old.key!==k)await imgDel('__audio_'+old.key);return m.callAudio;}catch(_){if(old.audio)m.callAudio=old.audio;else delete m.callAudio;if(old.ts!==undefined)m.callAudioTs=old.ts;else delete m.callAudioTs;if(old.dur!==undefined)m.callAudioDur=old.dur;else delete m.callAudioDur;await imgDel('__audio_'+k);return '';}}
function callReplayCue(m,prev,c){if(m&&m._callVoiceCue)return m._callVoiceCue;const a=prev&&callIsActionLine(prev.content)?String(prev.content||''):'';if(/大笑|笑出声|放声笑/.test(a))return'大笑';if(/轻笑|低笑|笑了|笑一下|笑起来|勾起.{0,3}笑/.test(a))return'轻笑';if(/叹气|叹了/.test(a))return'叹气';if(/哭|抽泣|哽咽/.test(a))return'哭泣';if(/亲|吻|啵/.test(a))return'亲亲';return ttsRequestedCue(a)||ttsAutoCue(a+' '+String(m&&m.content||''),c)||'';}
//@@ web
function callReplayRows(id,cs){const c=getC(id);if(!c)return[];const raw=msgs(id).filter(m=>m&&m._call&&['voice','video'].includes(m._ck||'voice')&&callReplaySessionMatches(m,cs)&&!m._callTranslationOf),out=[];raw.forEach((m,i)=>{const text=String(m.content||'').trim(),legacyTrans=m.role==='assistant'&&/^[（(][^）)]*[）)]$/.test(text)&&hasCN(text);if(legacyTrans&&out.length&&out[out.length-1].role==='assistant'&&!out[out.length-1].action){if(!out[out.length-1].trans)out[out.length-1].trans=text;return;}const trans=String(m._callTrans||'').trim(),audio=m.role==='assistant'?m.callAudio:(m.type==='voice'?m.audio:'');out.push({id:m.id||uid(),role:m.role,roleSong:!!m.roleSong,text,trans,audio:audio||'',action:callIsActionLine(text),cue:callReplayCue(m,raw[i-1],c),interjection:m._callVoiceInterjection!==false,time:m.time||0,kind:m._ck||'voice'});});return out.filter(x=>x.text||x.audio);}
//@@ private
function callStoredLineParts(m,c){const raw=String(m&&m.content||'').trim(),inline=callInlineTranslationParts(raw,ttsContentLang(c));let text=inline.orig||raw,trans=inline.trans||String(m&&m._callTrans||'').trim();if(trans)trans=callNormalizeCnTranslationLine(trans);if(text===trans)text='';return{text,trans};}
function callReplayRows(id,cs){const c=getC(id);if(!c)return[];const raw=msgs(id).filter(m=>m&&m._call&&['voice','video'].includes(m._ck||'voice')&&callReplaySessionMatches(m,cs)&&!m._callTranslationOf),out=[];raw.forEach((m,i)=>{const visible=callStoredLineParts(m,c),text=visible.text,legacyTrans=m.role==='assistant'&&/^[（(][^）)]*[）)]$/.test(text)&&hasCN(text);if(legacyTrans&&out.length&&out[out.length-1].role==='assistant'&&!out[out.length-1].action){if(!out[out.length-1].trans)out[out.length-1].trans=text;return;}const trans=visible.trans,audio=m.role==='assistant'?m.callAudio:(m.type==='voice'?m.audio:'');out.push({id:m.id||uid(),role:m.role,roleSong:!!m.roleSong,text,trans,audio:audio||'',action:callIsActionLine(text),cue:callReplayCue(m,raw[i-1],c),interjection:m._callVoiceInterjection!==false,time:m.time||0,kind:m._ck||'voice'});});return out.filter(x=>x.text||x.audio);}
//@@ end
/* VOICE_CALL_REPLAY_V1 */
function callReplaySessionMatches(m,cs){if(String(cs).startsWith('legacy:'))return !m._cs&&String(m.time||0)===String(cs).slice(7);return !!cs&&(m._cs||'')===cs;}
function callReplayKind(id,cs){const m=msgs(id).find(m=>m&&m._call&&callReplaySessionMatches(m,cs));return m&&m._ck==='video'?'video':'voice';}
function callReplayChecked(){return Array.from(document.querySelectorAll('.call-replay-pick:checked')).map(x=>x.value);}
function clReplayChoose(all){document.querySelectorAll('.call-replay-pick').forEach(x=>x.checked=!!all);}
function clReplayPicker(id,cs){const rows=callReplayRows(id,cs);if(!rows.length){toast('这通没有可回放的内容');return;}const sound=rows.filter(x=>x.audio).length,revoiceable=rows.filter(x=>x.role==='assistant'&&!x.roleSong&&!x.action&&pickSpoken(x.text,ttsContentLang(getC(id)))).length;
  openModal(`<h3>${callReplayKind(id,cs)==='video'?'视频通话':'电话'}回放</h3><div class="hint" style="line-height:1.7">选择想保留的时间点。🔊 表示保存了当时的真实声音；“仅字幕”不会自动生成语音。旧通话没有声音时，可选中TA说话的时间点重新生成后再导出。</div>
  <div style="display:flex;gap:8px;margin:9px 0"><button class="minibtn" onclick="clReplayChoose(true)">全选</button><button class="minibtn" onclick="clReplayChoose(false)">全不选</button><span style="margin-left:auto;color:${sound?'#6fd49a':'#fa7777'};font-size:12px;align-self:center">${sound?'已有 '+sound+' 个时间点保存声音':'旧记录没有保存声音'}</span></div>
  <div style="max-height:48vh;overflow:auto;border:1px solid #303036;border-radius:12px;padding:3px 10px">${rows.map((r,i)=>`<label style="display:flex;gap:9px;align-items:flex-start;padding:9px 0;border-bottom:.5px solid #29292d"><input class="call-replay-pick" type="checkbox" value="${esc(r.id)}" checked style="margin-top:4px"><span style="min-width:23px;color:${r.audio?'#70d99b':'#888'}">${r.audio?'🔊':'◻'}</span><span style="flex:1;font-size:13px;line-height:1.55;color:#ddd"><b style="color:${r.role==='user'?'#ffd6e8':'#9ec5fe'}">${r.role==='user'?'我':'TA'} · ${r.time?hm(r.time):('第'+(i+1)+'条')}</b><br>${esc(r.text)}${r.trans?'<br><span style="color:#999">'+esc(r.trans)+'</span>':''}${!r.audio?'<br><span style="color:#777">仅字幕</span>':''}</span></label>`).join('')}</div>
  ${revoiceable?`<button class="btn g" style="margin-top:10px;color:#ffb36b" onclick="clReplayRevoice('${id}','${cs}')">重新生成所选时间点的声音（成功会扣点）</button>`:''}<div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn g" onclick="clReplayStart('${id}','${cs}')">播放回放</button><button class="btn p" onclick="clReplayExport('${id}','${cs}')">生成有声视频</button></div>`);}
function callReplayPickRows(id,cs){const ids=callReplayChecked();if(!ids.length){toast('请至少选择一个时间点');return[];}const set=new Set(ids);return callReplayRows(id,cs).filter(x=>set.has(String(x.id)));}
async function clReplayRevoice(id,cs){if(_callReplayRevoiceBusy){toast('正在重新配音，请稍等');return;}const c=getC(id),rows=callReplayPickRows(id,cs);if(!c||!rows.length)return;if(!ttsApiOn(c)){toast('请先在角色语音设置中配置并开启外置语音');return;}const lang=ttsContentLang(c),targets=rows.filter(x=>x.role==='assistant'&&!x.roleSong&&!x.action&&pickSpoken(x.text,lang));if(!targets.length){toast('请选择TA说话的时间点');return;}let points=0;targets.forEach(x=>{const t=ttsPerformanceText(pickSpoken(x.text,lang),c,ttsCfg(c),{cue:x.cue,interjection:x.interjection});points+=typeof aiTtsPointCost==='function'?aiTtsPointCost([...t].length):Math.max(1,Math.ceil([...t].length/50));});const note=ttsUseRelay(c)?'预计扣除约 '+points+' 点；每句成功才扣，失败不扣。':'使用这个角色选择的外置语音路线，不扣内置AI点数。';if(!await uiConfirm('将重新生成所选的 '+targets.length+' 个时间点声音。\n'+note+'\n已有声音仅在新声音成功保存后替换；失败会保留原声音。'))return;_callReplayRevoiceBusy=true;closeModal();audioUnlock();toast('正在按原台词和情绪重新生成声音…');let ok=0,fail=0;for(const row of targets){const m=msgs(id).find(x=>String(x.id)===String(row.id));if(!m)continue;let ab=null;try{const spoken=pickSpoken(m.content,lang);ab=await ttsArr(spoken,c,{cue:row.cue,interjection:row.interjection});const buf=await decodeBuf(ab);if(buf){const stored=await callReplayReplaceAudio(m,ab,buf.duration);if(stored){m._callVoiceCue=row.cue||'';m._callVoiceInterjection=row.interjection;ok++;}else{if(ab)await ttsRefundAudio(ab,'call-revoice-store-failed');fail++;}}else{if(ab)await ttsRefundAudio(ab,'call-revoice-decode-failed');fail++;}}catch(_){if(ab)await ttsRefundAudio(ab,'call-revoice-exception');fail++;}}_callReplayRevoiceBusy=false;save();if(typeof aiAccountRefresh==='function')setTimeout(()=>aiAccountRefresh(true,true),500);const ids=new Set(rows.map(x=>String(x.id))),fresh=callReplayRows(id,cs).filter(x=>ids.has(String(x.id)));toast(ok?'已重新生成 '+ok+' 个时间点'+(fail?'，'+fail+'个失败未替换':''):'重新生成失败，原声音已保留');if(ok)clReplayStartRows(id,cs,fresh);}
function callReplayPlayFull(buf){ensureAudio();return new Promise(res=>{if(!_audio||!buf){res();return;}try{if(_audio.state==='suspended'||_audio.state==='interrupted')_audio.resume();stopBufSource('replaced-by-call-replay');const src=_audio.createBufferSource(),gain=_audio.createGain();src.buffer=buf;gain.gain.value=volMul();src.connect(gain);gain.connect(_audio.destination);let done=false;const end=()=>{if(done)return;done=true;res();};src.onended=end;src.start();_curSrc=src;setTimeout(end,buf.duration*1000+1200);}catch(_){res();}});}
async function callReplayPlayRow(row){if(row.audio){try{const ab=await audioDataToBuf(row.audio),buf=await decodeBuf(ab);if(buf){await callReplayPlayFull(buf);return;}}catch(_){}}await sleep(Math.min(4200,Math.max(1000,(row.text||'').length*115)));}
function updateCallReplaySub(){const box=$('#callSub');if(!box||!_callReplay)return;const s=_callReplay.sub;box.innerHTML=s?`<div class="csline ${s.who==='me'?'me':''}">${esc(s.text).replace(/\n/g,'<br>')}</div>`:'';if(s)naturalMotionTransient(box.querySelector('.csline'),s);const st=$('#callStat'),row=_callReplay.rows[_callReplay.index],point=row&&row.time?hm(row.time):('第'+Math.min(_callReplay.index+1,_callReplay.rows.length)+'条');if(st)st.textContent=_callReplay.done?'回放结束':'时间点 '+point+' · '+Math.min(_callReplay.index+1,_callReplay.rows.length)+' / '+_callReplay.rows.length;}
function renderCallReplay(){const L=$('#callLayer'),r=_callReplay;if(!L||!r)return;const c=getC(r.id);if(!c){stopCallReplay();return;}L.style.left=L.style.top=L.style.right=L.style.bottom='';L.className='callscreen show '+(callReplayKind(r.id,r.cs)==='video'?'video ':'')+'active';callApplyBackdrop(L,c);
  L.innerHTML=`<div onclick="stopCallReplay()" title="关闭回放" style="position:absolute;left:16px;top:50px;font-size:25px;cursor:pointer;z-index:3">‹</div><div style="position:absolute;right:16px;top:53px;padding:5px 10px;border-radius:14px;background:rgba(0,0,0,.42);font-size:12px">回放</div><div class="cav">${callAvatarHTML(c)}</div><div class="cname">${esc(c.remark||c.name)}</div><div class="cstat"><span id="callStat"></span></div><div class="callsub" id="callSub"></div><div class="callbtns"><div class="cbtncol"><div class="cbtn red" onclick="stopCallReplay()">${svgIc('hangup',24,'#fff')}</div>结束回放</div>${r.done?`<div class="cbtncol"><div class="cbtn gray" onclick="restartCallReplay()">↻</div>重新播放</div>`:''}</div>`;callWarmStoredImage(c.avatar);scheduleVisibleStoredImages(true);updateCallReplaySub();}
async function clReplayStart(id,cs){const rows=callReplayPickRows(id,cs);if(!rows.length)return;if(!rows.some(x=>x.audio)){toast('这段没有保存声音，不能有声回放');return;}closeModal();_callReplay={id,cs,rows,index:0,sub:null,done:false,token:uid()};const token=_callReplay.token;renderCall();for(let i=0;i<rows.length;i++){if(!_callReplay||_callReplay.token!==token)return;_callReplay.index=i;_callReplay.sub={who:rows[i].role==='user'?'me':'them',text:rows[i].text+(rows[i].trans?'\n'+rows[i].trans:'')};updateCallReplaySub();await callReplayPlayRow(rows[i]);await sleep(220);}if(_callReplay&&_callReplay.token===token){_callReplay.done=true;_callReplay.sub=null;renderCall();}}
function restartCallReplay(){if(!_callReplay)return;const r=_callReplay;_callReplay=null;clReplayStartRows(r.id,r.cs,r.rows);}
async function clReplayStartRows(id,cs,rows){_callReplay={id,cs,rows,index:0,sub:null,done:false,token:uid()};const token=_callReplay.token;renderCall();for(let i=0;i<rows.length;i++){if(!_callReplay||_callReplay.token!==token)return;_callReplay.index=i;_callReplay.sub={who:rows[i].role==='user'?'me':'them',text:rows[i].text+(rows[i].trans?'\n'+rows[i].trans:'')};updateCallReplaySub();await callReplayPlayRow(rows[i]);await sleep(220);}if(_callReplay&&_callReplay.token===token){_callReplay.done=true;_callReplay.sub=null;renderCall();}}
function stopCallReplay(){stopBufSource('call-replay-stopped');if(_curAudio)try{_curAudio.pause();}catch(_){}_callReplay=null;renderCall();}
async function callReplayCanvasImage(src){if(isStoredImgRef(src)){try{src=await imgGet(String(src).slice(4));}catch(_){src='';}}if(!src||!isImg(src))return null;return new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src;});}
function callReplayCover(ctx,img,x,y,w,h){if(!img)return;const ir=img.width/img.height,rr=w/h;let sx=0,sy=0,sw=img.width,sh=img.height;if(ir>rr){sw=img.height*rr;sx=(img.width-sw)/2;}else{sh=img.width/rr;sy=(img.height-sh)/2;}ctx.drawImage(img,sx,sy,sw,sh,x,y,w,h);}
function callReplayRound(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);}
function callReplayWrap(ctx,text,max){const out=[];String(text||'').split('\n').forEach(part=>{let line='';Array.from(part).forEach(ch=>{const next=line+ch;if(line&&ctx.measureText(next).width>max){out.push(line);line=ch;}else line=next;});out.push(line);});return out.filter((x,i,a)=>x||a.length===1||i<a.length-1);}
function callReplayDraw(ctx,canvas,c,row,index,total,bg,avt){const w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);const g=ctx.createRadialGradient(w*.5,h*.28,20,w*.5,h*.35,h*.8);g.addColorStop(0,'#293a49');g.addColorStop(1,'#090a10');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);if(bg){callReplayCover(ctx,bg,0,0,w,h);ctx.fillStyle='rgba(0,0,0,.46)';ctx.fillRect(0,0,w,h);}ctx.fillStyle='rgba(0,0,0,.42)';ctx.beginPath();callReplayRound(ctx,w-128,42,92,40,20);ctx.fill();ctx.fillStyle='#fff';ctx.font='22px system-ui';ctx.textAlign='center';ctx.fillText('回放',w-82,69);
  ctx.save();ctx.beginPath();callReplayRound(ctx,w-188,102,150,210,18);ctx.clip();if(avt)callReplayCover(ctx,avt,w-188,102,150,210);else{ctx.fillStyle='#444';ctx.fillRect(w-188,102,150,210);ctx.fillStyle='#fff';ctx.font='64px system-ui';ctx.fillText(isStoredImgRef(c.avatar)?'🙂':String(c.avatar||'🙂').slice(0,2),w-113,226);}ctx.restore();ctx.fillStyle='#fff';ctx.font='bold 38px system-ui';ctx.fillText(c.remark||c.name,w/2,110);ctx.fillStyle='#d3d3d8';ctx.font='23px system-ui';ctx.fillText((row&&row.kind==='voice'?'电话回放 · ':'视频通话回放 · ')+(row&&row.time?hm(row.time):((index+1)+' / '+total)),w/2,152);
  const main=(row&&row.text)||'',trans=(row&&row.trans)||'';ctx.font='31px system-ui';const lines=callReplayWrap(ctx,main,w-100),tl=trans?callReplayWrap(ctx,trans,w-120):[];const all=lines.concat(tl);let y=h-350-(all.length-1)*22;ctx.fillStyle=row&&row.role==='user'?'#ffd6e8':'#fff';lines.forEach(x=>{ctx.fillText(x,w/2,y);y+=46;});if(tl.length){ctx.fillStyle='#d1d1d6';ctx.font='25px system-ui';y+=5;tl.forEach(x=>{ctx.fillText(x,w/2,y);y+=38;});}ctx.fillStyle='#fa3b3b';ctx.beginPath();ctx.arc(w/2,h-100,50,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=7;ctx.beginPath();ctx.arc(w/2,h-100,20,.25,2.9);ctx.stroke();}
function callReplayMime(){const a=['video/mp4;codecs=h264,aac','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'];return a.find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x))||'';}
function callReplayDeliver(blob,mime,kind){if(_callReplayOutput&&_callReplayOutput.url)try{URL.revokeObjectURL(_callReplayOutput.url);}catch(_){}const ext=/mp4/i.test(mime)?'mp4':'webm',name=(kind==='voice'?'电话回放':'视频通话回放')+'-'+Date.now()+'.'+ext,url=URL.createObjectURL(blob);let file=null;try{file=new File([blob],name,{type:mime||blob.type});}catch(_){}_callReplayOutput={blob,mime: mime||blob.type,ext,name,url,file};const canShare=!!(file&&navigator.share&&navigator.canShare&&navigator.canShare({files:[file]}));openModal(`<h3>有声回放已生成</h3><video src="${url}" controls playsinline style="width:100%;max-height:52vh;background:#000;border-radius:12px"></video><div class="hint" style="line-height:1.75;margin-top:9px">视频已经包含当时保存的声音。${ext==='mp4'?'iPhone 点下面按钮，在系统面板里选择“存储视频”，即可保存到相册。':'当前浏览器只能生成 WebM，可先下载到“文件”；如需直接进相册，建议换 Safari 再生成。'}</div><div class="btns"><button class="btn g" onclick="closeModal()">稍后处理</button><button class="btn p" onclick="${canShare?'callReplayShareLast()':'callReplayDownloadLast()'}">${canShare?'分享/存储视频':'下载视频'}</button></div>`);toast('有声视频已生成');}
async function callReplayShareLast(){const o=_callReplayOutput;if(!o||!o.file)return;if(!(navigator.share&&navigator.canShare&&navigator.canShare({files:[o.file]}))){callReplayDownloadLast();return;}try{await navigator.share({files:[o.file],title:o.name});toast('请选择“存储视频”即可进相册');}catch(e){if(!e||e.name!=='AbortError')toast('系统分享没有打开，可点下载视频');}}
function callReplayDownloadLast(){const o=_callReplayOutput;if(!o)return;const a=document.createElement('a');a.href=o.url;a.download=o.name;document.body.appendChild(a);a.click();a.remove();toast('视频已开始下载');}
async function clReplayExport(id,cs){if(_callReplayExporting){toast('正在生成，请稍等');return;}const rows=callReplayPickRows(id,cs);if(!rows.length)return;if(rows.length>100){toast('一次最多选择100个时间点');return;}if(rows.length>50&&!await uiConfirm('这次选择了 '+rows.length+' 个时间点，生成时间会比较久。\n请保持小手机在前台，是否继续？'))return;if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream){toast('当前浏览器暂不支持生成视频');return;}_callReplayExporting=true;closeModal();toast('正在生成有声视频，请不要切到后台');let ac=null,stream=null,timer=null;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw new Error('no-audio-context');ac=new AC();await ac.resume();const prepared=rows.map(row=>({row,dur:Math.min(4.2,Math.max(1,(row.text||'').length*.115))}));let firstAudio=null;for(let i=0;i<prepared.length&&!firstAudio;i++){if(!prepared[i].row.audio)continue;try{const ab=await audioDataToBuf(prepared[i].row.audio),buf=ab&&await ac.decodeAudioData(ab.slice(0));if(buf)firstAudio={i,buf};}catch(_){}}if(!firstAudio){toast('这些时间点没有可用声音，不能导出静音视频');return;}const c=getC(id),canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;const ctx=canvas.getContext('2d'),bg=await callReplayCanvasImage(S.me.callBg),avt=await callReplayCanvasImage(c.avatar);stream=canvas.captureStream(30);const dest=ac.createMediaStreamDestination();dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t));const mime=callReplayMime(),opts={videoBitsPerSecond:rows.length>50?1800000:3500000,audioBitsPerSecond:128000};if(mime)opts.mimeType=mime;const rec=new MediaRecorder(stream,opts),chunks=[];rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};let active=0;callReplayDraw(ctx,canvas,c,prepared[0].row,0,prepared.length,bg,avt);timer=setInterval(()=>callReplayDraw(ctx,canvas,c,prepared[active].row,active,prepared.length,bg,avt),1000/24);const stopped=new Promise((res,rej)=>{rec.onstop=res;rec.onerror=e=>rej(e.error||e);});rec.start(500);for(let i=0;i<prepared.length;i++){active=i;callReplayDraw(ctx,canvas,c,prepared[i].row,i,prepared.length,bg,avt);let buf=firstAudio&&firstAudio.i===i?firstAudio.buf:null;if(!buf&&prepared[i].row.audio)try{const ab=await audioDataToBuf(prepared[i].row.audio);if(ab)buf=await ac.decodeAudioData(ab.slice(0));}catch(_){}const dur=buf?Math.max(.7,buf.duration):prepared[i].dur;if(buf){await new Promise(res=>{const src=ac.createBufferSource();src.buffer=buf;src.connect(dest);src.onended=res;src.start();setTimeout(res,dur*1000+700);});}else await sleep(dur*1000);buf=null;await sleep(220);}clearInterval(timer);timer=null;rec.stop();await stopped;const type=rec.mimeType||mime||'video/webm',blob=new Blob(chunks,{type});if(!blob.size)throw new Error('empty-video');await callReplayDeliver(blob,type,callReplayKind(id,cs));}catch(e){toast('生成失败：当前浏览器不支持这次导出');}finally{if(timer)clearInterval(timer);if(stream)stream.getTracks().forEach(t=>t.stop());if(ac)try{await ac.close();}catch(_){}_callReplayExporting=false;}}
function renderCallLog(id){const c=getC(id);if(!c)return '';
//@@ web
  let list=msgs(id).filter(m=>m._call);
//@@ private
  let list=msgs(id).filter(m=>m._call&&!m._callTranslationOf);
//@@ end
  if(_clTab==='voice')list=list.filter(m=>(m._ck||'voice')==='voice');
  else if(_clTab==='video')list=list.filter(m=>m._ck==='video');
  // 按"每通通话"(session)分组
  const groups=[],map={};
  list.forEach(m=>{const k=m._cs||('_'+(m.time||0));if(!map[k]){map[k]={cs:m._cs||'',ck:m._ck,msgs:[]};groups.push(map[k]);}map[k].msgs.push(m);});
  const html=groups.map((g,gi)=>{const first=g.msgs[0],last=g.msgs[g.msgs.length-1],groupKey=id+'|'+(g.cs||('_'+(first.time||0)));
    const kind=g.ck==='video'?'📹 视频通话':'📞 语音通话';
    const dateStr=first.time?fmtDate(first.time):'';const st=first.time?hm(first.time):'';const et=last.time?hm(last.time):'';
//@@ web
    const inner=g.msgs.map(m=>{const who=m.role==='user'?S.me.name:(c.remark||c.name);const txt=m.type==='voice'?('🎙️ '+(m.content||'语音')):(typeof NorthVoiceExpressive!=='undefined'&&NorthVoiceExpressive.stripTags?NorthVoiceExpressive.stripTags(m.content||''):(m.content||''));
//@@ private
    const inner=g.msgs.map(m=>{const who=m.role==='user'?S.me.name:(c.remark||c.name),visible=callStoredLineParts(m,c),body=(typeof NorthVoiceExpressive!=='undefined'&&NorthVoiceExpressive.stripTags?NorthVoiceExpressive.stripTags(visible.text):visible.text)+(visible.trans?'\n'+(typeof NorthVoiceExpressive!=='undefined'&&NorthVoiceExpressive.stripTags?NorthVoiceExpressive.stripTags(visible.trans):visible.trans):'');const txt=m.type==='voice'?('🎙️ '+(body||'语音')):body;
//@@ end
      return `<div style="padding:6px 0;border-top:.5px solid #242428"><div style="font-size:11px;color:#888;display:flex;justify-content:space-between"><span>${esc(who)}</span><span><span onclick="clEdit('${id}','${m.id}')" style="color:#54a0ff;cursor:pointer">✎改</span><span onclick="clDel('${id}','${m.id}')" style="color:#fa5151;cursor:pointer;margin-left:14px">✕删</span></span></div><div style="color:#ddd;white-space:pre-wrap;font-size:14px;margin-top:2px">${esc(txt)}</div></div>`;}).join('');
    return `<details data-cl-key="${esc(groupKey)}" ${_clOpen[groupKey]?'open':''} ontoggle="clToggle(this)" style="margin:10px;border:1px solid #2a2a2c;border-radius:14px;overflow:hidden;background:#141416">
      <summary style="list-style-position:inside;background:#1e1e22;padding:9px 12px;cursor:pointer"><div style="display:inline-flex;width:calc(100% - 22px);justify-content:space-between;align-items:flex-start;gap:8px;vertical-align:top"><div style="min-width:0"><div style="font-size:13px;color:#9ec5fe;font-weight:600">${kind} · 第${gi+1}通</div><div style="font-size:11px;color:#888;margin-top:2px">${dateStr}　开始 ${st} — 结束 ${et}</div><div style="font-size:10px;color:#777;margin-top:4px">内容默认折叠 · 点标题展开</div></div><div style="display:flex;gap:10px;align-items:center">${`<span onclick="event.preventDefault();event.stopPropagation();clReplayPicker('${id}','${g.cs||('legacy:'+(first.time||0))}')" style="color:#70d99b;font-size:12px;cursor:pointer;white-space:nowrap">回放/导出</span>`}<span onclick="event.preventDefault();event.stopPropagation();clDelSession('${id}','${g.cs}')" style="color:#fa5151;font-size:12px;cursor:pointer;white-space:nowrap">删这通</span></div></div></summary>
      <div style="padding:2px 12px 10px">${inner}</div></details>`;}).join('');
  const tab=(k,l)=>`<span onclick="_clTab='${k}';render()" style="padding:4px 14px;border-radius:14px;cursor:pointer;${_clTab===k?'background:#07c160;color:#fff':'color:#999'}">${l}</span>`;
  return `<div class="nav"><span class="l" onclick="back()">‹</span><span class="t">通话记录</span><span class="r" onclick="clClear('${id}')" style="color:#fa5151;font-size:13px">清空</span></div>
   <div style="padding:8px;background:#1c1c1e;display:flex;gap:8px;justify-content:center;border-bottom:.5px solid #2a2a2c">${tab('all','全部')}${tab('voice','语音')}${tab('video','视频')}</div>
   <div style="padding:6px 10px;text-align:right;background:#111"><button class="minibtn" data-call-role="${esc(id)}" onclick="callDiagOpen(this.dataset.callRole)">通话诊断</button> <button class="minibtn" onclick="clClearOld('${id}')">删掉一天前的${_clTab==='voice'?'语音':_clTab==='video'?'视频':''}</button></div>
   <div class="scroll" id="cllog" style="background:#000">
   <div class="hint">每通电话单独一框，内容默认折叠，点标题展开。点「回放/导出」可按时间点选择内容；已有声音直接回放且不重复扣点。旧记录没有声音时，也可以选择TA说话的时间点重新生成。</div>
   ${html||'<div class="empty" style="padding:40px">还没有通话记录</div>'}<div style="height:20px"></div></div>`;}
function clEdit(id,mid){const m=msgs(id).find(x=>x.id===mid);if(!m)return;
  openModal(`<h3>编辑这句</h3><div class="field"><textarea id="cl_t" rows="3">${esc(m.content||'')}</textarea></div>
   <div class="hint">编辑后原声音与文字不再一致，因此会移除这一句的回放声音，避免声音和字幕对不上。</div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="clSaveEdit('${id}','${mid}')">保存</button></div>`);}
function clSaveEdit(id,mid){const m=msgs(id).find(x=>x.id===mid),v=$('#cl_t');if(m&&v&&m.content!==v.value){m.content=v.value;if(m._callTranslationOf){const p=msgs(id).find(x=>x.id===m._callTranslationOf);if(p)p._callTrans=v.value;}else callReplayClearAudio(m);}save();closeModal();clKeep(()=>{});}
function clToggle(el){const key=el&&el.dataset&&el.dataset.clKey;if(key)_clOpen[key]=!!el.open;}
function clKeep(fn){const e=$('#cllog');if(e)e.querySelectorAll('details[data-cl-key]').forEach(x=>clToggle(x));const top=e?e.scrollTop:0,bottom=e?Math.max(0,e.scrollHeight-e.scrollTop-e.clientHeight):0,atBottom=!!(e&&bottom<80);fn();render();const restore=()=>{const el=$('#cllog');if(!el)return;el.scrollTop=atBottom?Math.max(0,el.scrollHeight-el.clientHeight-bottom):Math.min(top,Math.max(0,el.scrollHeight-el.clientHeight));};restore();requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});}
//@@ web
function clDel(id,mid){const arr=msgs(id);const i=arr.findIndex(x=>x.id===mid);if(i<0)return;clKeep(()=>{callReplayClearAudio(arr[i]);if(arr[i]&&arr[i]._call&&arr[i].audio)clearVoiceAudio(arr[i]);arr.splice(i,1);save();});}
//@@ private
function clDel(id,mid){const arr=msgs(id),target=arr.find(x=>x.id===mid);if(!target)return;clKeep(()=>{const parentId=target._callTranslationOf||target.id;for(let i=arr.length-1;i>=0;i--){const m=arr[i],linked=m===target||m&&m._callTranslationOf===parentId;if(!linked)continue;callReplayClearAudio(m);if(m&&m._call&&m.audio)clearVoiceAudio(m);arr.splice(i,1);}save();});}
//@@ end
async function clDelSession(id,cs){if(!await uiConfirm('删除这一整通通话记录？'))return;clKeep(()=>{S.messages[mkey(id)]=msgs(id).filter(m=>{const del=m._call&&(m._cs||'')===cs;if(del){callReplayClearAudio(m);if(m.audio)clearVoiceAudio(m);}return !del;});save();});toast('已删这通');}
async function clClear(id){const sc=_clTab==='voice'?'语音':_clTab==='video'?'视频':'全部';if(!await uiConfirm('清空和ta的'+sc+'通话记录？\n（只删这一类的通话内容，不动文字聊天和记忆）'))return;
  S.messages[mkey(id)]=msgs(id).filter(m=>{if(!m._call)return true;const k=m._ck==='video'?'video':'voice',del=_clTab==='all'||k===_clTab;if(del){callReplayClearAudio(m);if(m.audio)clearVoiceAudio(m);}return !del;});save();render();toast(sc+'通话记录已清空');}
async function clClearOld(id){const sc=_clTab==='voice'?'语音':_clTab==='video'?'视频':'';const cut=Date.now()-86400000;
  if(!await uiConfirm('删掉一天前的'+sc+'通话记录？（只删这类、且超过24小时的）'))return;
  let n=0;S.messages[mkey(id)]=msgs(id).filter(m=>{if(!m._call)return true;if(m.time&&m.time>=cut)return true;if(_clTab!=='all'){const k=m._ck==='video'?'video':'voice';if(k!==_clTab)return true;}callReplayClearAudio(m);if(m.audio)clearVoiceAudio(m);n++;return false;});
  save();render();toast(n?'已删掉'+n+'条一天前的记录':'没有一天前的记录');}
/* ===== 线下约会（独立空间，与微信隔离）===== */
let _off=null;
/* ===== 线下外观 =====
   她说「线下也想要短信里那种透明磨砂高光气泡，圆润的，可以换背景，
   还能设置气泡和字体的颜色」。颜色存在角色身上（不是某一场约会上），
   所以换了场次、进共同生活也还是她挑的那一套。
   背景走和微信聊天背景同一个 compressChatBackground——2600px、质量 .93，
   她说过「换聊天背景不要压画质」。 */
/* OFF_ME_LIKE_TA_V1（2026-10-18 她说「我自己的那个气泡颜色也改成跟角色一样的颜色，默认颜色」）：我的气泡默认和 ta 的一样 */
const OFF_THEME_DEF={me:'#26262a',meInk:'#ffffff',them:'#26262a',themInk:'#ffffff',nar:'#c9c2b6'};
const OFF_THEME_WARM_ME='#d2c9ba';
/* OFF_BLACK_BG_V1：没换背景时用一张纯黑的图当背景（她说「默认是黑色背景图，纯黑的」）——液态玻璃要有背景图才画得出来，以前没背景时玻璃整个不出现，材质就变了 */
const OFF_BLACK_BG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAgCAIAAACU62+bAAAAFUlEQVR42mNgGAWjYBSMglEwCjABAAYgAAHw0JvSAAAAAElFTkSuQmCC';
const OFF_THEME_OLD_ME='#0a84ff';
function offColorOk(v,def){v=String(v||'').trim();return /^#[0-9a-fA-F]{6}$/.test(v)?v.toLowerCase():def;}
function offTheme(c){if(!c)return Object.assign({bg:'',skin:'glass'},OFF_THEME_DEF);
  const t=c.offTheme&&typeof c.offTheme==='object'&&!Array.isArray(c.offTheme)?c.offTheme:(c.offTheme={});
  t.bg=typeof t.bg==='string'?t.bg:'';
  /* OFF_GLASS_ONLY_V1（2026-10-18 她说「把原来的黑色文学风那个风格删掉，默认是这个磨砂玻璃」）：只剩玻璃，以前选过「原来的」也回到玻璃；没换背景时是纯黑 */
  t.skin='glass';
  for(const k in OFF_THEME_DEF)t[k]=offColorOk(t[k],OFF_THEME_DEF[k]);
  /* 我的气泡默认从那个蓝换回浅黄；只迁一次，自己挑过颜色的不动 */
  if(!t._meWarmV1){if(t.me===OFF_THEME_OLD_ME){t.me=OFF_THEME_DEF.me;t.meInk=OFF_THEME_DEF.meInk;}t._meWarmV1=1;}
  /* 还是以前默认浅黄（没自己挑过）的，换成新的默认（和 ta 一样）；只迁一次，自己挑过颜色的不动 */
  if(!t._meLikeTaV1){if(t.me===OFF_THEME_WARM_ME&&t.meInk==='#181614'){t.me=OFF_THEME_DEF.me;t.meInk=OFF_THEME_DEF.meInk;}t._meLikeTaV1=1;}
  return t;}
/* 线下和共同生活都只画最近这些条，其余留在存档里，点「看更早」再多放一段出来。
   一万条的时候整页重画要 90ms，每点一下按钮都要重画一次，就是她说的「点按钮很慢」。 */
const OFF_WINDOW_STEP=300;
let _offWindow={key:'',n:OFF_WINDOW_STEP};
function offWindowKey(id){return (_off&&_off.mode==='cohab'?'cohab:':'date:')+id;}
function offWindowSize(id){const k=offWindowKey(id);if(_offWindow.key!==k)_offWindow={key:k,n:OFF_WINDOW_STEP};return _offWindow.n;}
function offWindowRows(id,rows){rows=Array.isArray(rows)?rows.filter(m=>!m||m.role==='user'||m.who==='me'||m.source==='me'||!roleInternalControlLine(m.text||m.content)):[];const n=offWindowSize(id),hidden=Math.max(0,rows.length-n);
  return {rows:hidden?rows.slice(-n):rows,hidden,
    more:hidden?`<button type="button" class="off-more" onclick="offShowMore('${id}')">看更早的 ${hidden} 条</button>`:''};}
function offShowMore(id){const k=offWindowKey(id);_offWindow={key:k,n:(_offWindow.key===k?_offWindow.n:OFF_WINDOW_STEP)+OFF_WINDOW_STEP};
  // 往上加内容会把视线顶走，所以保住「离底部多远」而不是 scrollTop
  const b=$('#offbg'),keep=b?b.scrollHeight-b.scrollTop:null;render();
  const g=$('#offbg');if(g&&keep!=null)g.scrollTop=Math.max(0,g.scrollHeight-keep);}
function offRgba(hex,a){const h=String(hex||'').replace('#','');if(!/^[0-9a-fA-F]{6}$/.test(h))return '';
  const n=parseInt(h,16);return 'rgba('+((n>>16)&255)+','+((n>>8)&255)+','+(n&255)+','+a+')';}
function offStageAttrs(c){const t=offTheme(c),classic=t.skin==='classic',bg=(!classic&&t.bg)?storedImageDisplaySource(t.bg):(!classic?OFF_BLACK_BG:'');
  return {cls:(classic?' off-classic':'')+(bg?' hasbg':''),
    style:`--offc-me:${t.me};--offc-me-ink:${t.meInk};--offc-them:${t.them};--offc-them-ink:${t.themInk};--offc-nar:${t.nar};`+`--offc-me-soft:${offRgba(t.me,.62)};--offc-them-soft:${offRgba(t.them,.52)};`
      +(bg?`background-image:url(${bg});`:'')};}
function offSkinSet(id,skin){const c=getC(id);if(!c)return;
  offTheme(c).skin=skin==='classic'?'classic':'glass';save();closeModal();render();
  setTimeout(()=>offAppearance(id),60);}
function offFieldHTML(placeholder,scene){const story=scene==='roleplay',p=story?(_rp&&_rp.narrateMode?'输入第三人称动作 / 场景旁白…':placeholder):typeof offInputPlaceholder==='function'?offInputPlaceholder(placeholder):placeholder;return `<div class="off-field"><textarea id="off_in" rows="1" placeholder="${esc(p)}" oninput="offInputAutoSize(this)" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();${story?'rpSay':'offSay'}();}"></textarea></div>`;}
function offAppearance(id,scene){const story=scene==='roleplay',action=story?'rp':'off',c=story?rpThemeContact(id):getC(id);if(!c)return;const t=offTheme(c);
  const row=(k,label,hint)=>`<div class="field"><label>${label}${hint?`<small style="display:block;color:#888">${hint}</small>`:''}</label>`
    +`<div class="avline"><input type="color" value="${t[k]}" oninput="${action}ThemeSet('${id}','${k}',this.value)" style="width:56px;height:34px;padding:0;border:1px solid #38383a;border-radius:8px;background:#2c2c2e">`
    +`<span style="color:#8a8a8f;font-size:12px">${t[k]}</span></div></div>`;
  const glass=t.skin!=='classic';
  openModal(`<h3>${story?'角色扮演外观':'线下外观'}</h3>
   ${glass?`<div class="hint">和信息页同一套玻璃：气泡是磨砂的，边上那条高光会跟着背景的颜色走。颜色改完立刻就能看见。</div>
   <div class="field"><label>聊天背景<small style="display:block;color:#888">按原图质量存（2600px），不会压糊</small></label>
     <div class="avline"><button class="btn imblue" style="flex:1" onclick="${action}BgPick('${id}')">选图片</button>
     ${t.bg?`<button class="btn g" style="flex:1;margin-left:8px" onclick="${action}BgClear('${id}')">恢复默认</button>`:''}</div></div>
   ${row('me','我的气泡')}
   ${row('meInk','我的字')}
   ${row('them','ta的气泡')}
   ${row('themInk','ta的字')}
   ${row('nar','旁白的字','就是中间那些动作描写')}`
   :`<div class="hint">「原来的」就是改之前那一套，样子是固定的：黑底、方一点的气泡、宋体旁白。背景和配色只对「玻璃」生效，切回玻璃就能接着调。</div>`}
   <div class="btns"><button class="btn g" onclick="${action}ThemeReset('${id}')">配色恢复默认</button><button class="btn p" onclick="closeModal()">好了</button></div>`);}
function offThemeSet(id,key,val,scene){const c=scene==='roleplay'?rpThemeContact(id):getC(id);if(!c||!(key in OFF_THEME_DEF))return;
  const t=offTheme(c);t[key]=offColorOk(val,OFF_THEME_DEF[key]);save();
  /* 不重画整页：直接改舞台上那个变量，弹窗不会被关掉，她能一边调一边看 */
  const st=document.querySelector('.offstage');if(st){st.style.setProperty('--offc-'+({me:'me',meInk:'me-ink',them:'them',themInk:'them-ink',nar:'nar'})[key],t[key]);if(key==='me'||key==='them')st.style.setProperty('--offc-'+key+'-soft',offRgba(t[key],key==='me'?.62:.52));}}
function offThemeReset(id,scene){const c=scene==='roleplay'?rpThemeContact(id):getC(id);if(!c)return;const t=offTheme(c);
  for(const k in OFF_THEME_DEF)t[k]=OFF_THEME_DEF[k];save();closeModal();render();toast('配色恢复默认了');}
function offBgPick(id,scene){const c=scene==='roleplay'?rpThemeContact(id):getC(id);if(!c)return;
  pickFile('image/*',async f=>{let src='';try{src=await compressChatBackground(f);}catch(_){}
    if(!src){toast('这张图读不出来，换一张');return;}
    offTheme(c).bg=src;save();closeModal();render();toast('线下背景换好了');});}
function offBgClear(id,scene){const c=scene==='roleplay'?rpThemeContact(id):getC(id);if(!c)return;offTheme(c).bg='';save();closeModal();render();toast('已恢复默认背景');}
function offData(id){S.offline=S.offline&&typeof S.offline==='object'&&!Array.isArray(S.offline)?S.offline:{};let o=S.offline[id];if(!o||typeof o!=='object'||Array.isArray(o))o=S.offline[id]={};o.loc=typeof o.loc==='string'?o.loc:'';o.when=typeof o.when==='string'?o.when:'';o.msgs=Array.isArray(o.msgs)?o.msgs:[];o.memory=Array.isArray(o.memory)?o.memory:[];o.history=Array.isArray(o.history)?o.history:[];o.started=!!o.started;o.daypart=typeof o.daypart==='string'?o.daypart:'';return o;}
function cohabRoot(){S.cohabitation=S.cohabitation&&typeof S.cohabitation==='object'&&!Array.isArray(S.cohabitation)?S.cohabitation:{};const r=S.cohabitation;r.homes=r.homes&&typeof r.homes==='object'&&!Array.isArray(r.homes)?r.homes:{};if(typeof r.enabled!=='boolean')r.enabled=false;if(typeof r.paused!=='boolean')r.paused=!r.enabled;return r;}
function cohabDefaultCid(){const r=cohabRoot(),valid=id=>id&&getC(id)&&!getC(id).deleted;if(valid(r.cid))return r.cid;const couple=S.couple&&valid(S.couple.cid)&&S.couple.cid,first=(S.contacts||[]).find(c=>c&&!c.deleted&&!c.blocked);r.cid=couple||first&&first.id||'';return r.cid;}
function cohabRepairRows(rows,kind,base){if(!Array.isArray(rows))return[];return rows.map((row,index)=>{if(typeof row==='string'||typeof row==='number')row={text:String(row)};if(!row||typeof row!=='object'||Array.isArray(row))return null;row.text=String(row.text==null?'':row.text).trim();if(!row.text)return null;if(!row.id)row.id=uid();if(!Number.isFinite(+row.time)||+row.time<=0)row.time=base+index;if(kind==='message'&&!['me','ta','旁白','日期'].includes(row.who))row.who=row.role==='user'?'me':row.role==='assistant'?'ta':'旁白';if(kind==='summary'){row.ts=Math.max(1,+row.ts||+row.time||base+index);row.imp=Math.max(1,Math.min(5,+row.imp||3));row.rounds=Math.max(1,+row.rounds||1);row.mode=row.mode==='split'?'split':'single';}return row;}).filter(Boolean);}
function cohabData(id){const r=cohabRoot();id=id||cohabDefaultCid();if(!id)return null;let d=r.homes[id];if(!d||typeof d!=='object'||Array.isArray(d))d=r.homes[id]={};const legacyBase=Math.max(1,+d.startedAt||+d.phaseAt||Date.now()-Math.max(1000,(Array.isArray(d.msgs)?d.msgs.length:0)+100));d.msgs=cohabRepairRows(d.msgs,'message',legacyBase);d.notices=cohabRepairRows(d.notices,'notice',legacyBase);d.summaries=cohabRepairRows(d.summaries,'summary',legacyBase);d.summarySeq=Math.max(0,+d.summarySeq||0);d.summaryRetryAt=Math.max(0,+d.summaryRetryAt||0);d.msgSeq=Math.max(0,+d.msgSeq||0);d.msgs.forEach((m,index)=>{if(!(+m.cohabSeq>0))m.cohabSeq=++d.msgSeq;else d.msgSeq=Math.max(d.msgSeq,+m.cohabSeq);if(!Number.isFinite(+m.time)||+m.time<=0)m.time=legacyBase+index;});d.phase=['home','work','returning','away','together-away'].includes(d.phase)?d.phase:'home';d.activity=cohabActivityClean(d.activity)||cohabPhaseDefaultActivity(d.phase);d.place=cohabPlaceClean(d.place)||(d.phase==='home'&&/^在/.test(d.activity)?cohabPlaceClean(d.activity):'');d.placeAt=Math.max(0,+d.placeAt||0);d.phaseAt=+d.phaseAt||Date.now();d.startedAt=+d.startedAt||Date.now();d.nextAt=+d.nextAt||0;d.nextPhase=['home','work','returning','away','together-away'].includes(d.nextPhase)?d.nextPhase:'';d.unreadReturn=!!d.unreadReturn;d.returnedAt=+d.returnedAt||0;d.phoneInspectDueAt=Math.max(0,+d.phoneInspectDueAt||0);if(d.phoneInspection&&Date.now()-(+d.phoneInspection.at||0)>120000)d.phoneInspection=null;if(d.pendingArrival&&typeof d.pendingArrival!=='object')d.pendingArrival=null;cohabSettings(d);return d;}
function cohabSettings(d){d=d&&typeof d==='object'?d:{};const x=d.settings&&typeof d.settings==='object'&&!Array.isArray(d.settings)?d.settings:d.settings={},apiRoutes=['follow','0','1','2','3'];x.contextLimit=Math.max(10,Math.min(80,Math.round(+x.contextLimit||+(S.settings&&S.settings.offHist)||30)));x.summaryRounds=x.summaryRounds===0?0:Math.max(1,Math.min(40,Math.round(+x.summaryRounds||6)));x.summaryMemoryLimit=Math.max(1,Math.min(20,Math.round(+x.summaryMemoryLimit||8)));x.memoryCap=x.memoryCap===0?0:Math.max(20,Math.min(2000,Math.round(+x.memoryCap||200)));x.summaryMode=['single','split'].includes(x.summaryMode)?x.summaryMode:(S.settings&&S.settings.offSummaryMode==='single'?'single':'split');x.replyModel=['role','main','aux'].includes(x.replyModel)?x.replyModel:(['role','main','aux'].includes(x.replyRoute)?x.replyRoute:'role');x.replyApiRoute=apiRoutes.includes(String(x.replyApiRoute))?String(x.replyApiRoute):'follow';x.summaryModel=['reply','main','aux'].includes(x.summaryModel)?x.summaryModel:(['reply','main','aux'].includes(x.summaryRoute)?x.summaryRoute:(S.settings&&S.settings.offSummaryModel==='aux'?'aux':'main'));x.summaryApiRoute=['reply',...apiRoutes].includes(String(x.summaryApiRoute))?String(x.summaryApiRoute):'reply';x.tapAdvance=x.tapAdvance===true;/* COHAB_AUTO_INSPECT_LIMIT_V1 */x.autoInspect=x.autoInspect!==false;x.autoInspectGap=Math.max(5,Math.min(180,Math.round(+x.autoInspectGap||30)));x.autoInspectMax=Math.max(0,Math.min(100,Math.round(+x.autoInspectMax||0)));return x;}
function cohabContextLimit(d){return cohabSettings(d).contextLimit;}
function cohabMemoryCap(d){return cohabSettings(d).memoryCap;}
function cohabSummaryRoundLimit(d){return cohabSettings(d).summaryRounds;}
function cohabSummaryMemoryLimit(d){return cohabSettings(d).summaryMemoryLimit;}
function cohabSummaryMode(d){return cohabSettings(d).summaryMode;}
function cohabModelLabel(model){return({role:'跟随角色模型',reply:'跟随对话模型',main:'主模型',aux:'副模型'})[model]||'跟随角色模型';}
function cohabApiRouteLabel(route){if(route==='reply')return'跟随对话路线';if(route==='follow')return'跟随微信路线';const i=parseInt(route,10);return Number.isInteger(i)&&CHAT_ROUTE_NAMES[i]?CHAT_ROUTE_NAMES[i]:'跟随微信路线';}
function cohabReplyAux(c,d){const model=cohabSettings(d).replyModel;return model==='aux'||model==='role'&&c.model==='aux';}
function cohabReplyRouteIndex(d){const route=cohabSettings(d).replyApiRoute;return route==='follow'?null:parseInt(route,10);}
function cohabSummaryAux(c,d){const model=cohabSettings(d).summaryModel;if(model==='reply')return cohabReplyAux(c,d);return model==='aux';}
function cohabSummaryRouteIndex(d){const x=cohabSettings(d),route=x.summaryApiRoute;if(route==='reply')return cohabReplyRouteIndex(d);return route==='follow'?null:parseInt(route,10);}
function cohabSettingsBrief(d){const x=cohabSettings(d);return x.contextLimit+'轮 · '+(x.summaryRounds?x.summaryRounds+'轮总结':'总结关闭')+' · '+cohabModelLabel(x.replyModel)+' / '+cohabApiRouteLabel(x.replyApiRoute);}
function cohabSettingSet(id,key,value,el){const d=cohabData(id);if(!d)return;const x=cohabSettings(d);if(key==='contextLimit')x.contextLimit=Math.max(10,Math.min(80,Math.round(+value||30)));else if(key==='summaryRounds')x.summaryRounds=Math.max(0,Math.min(40,Math.round(+value||0)));else if(key==='summaryMemoryLimit')x.summaryMemoryLimit=Math.max(1,Math.min(20,Math.round(+value||8)));else if(key==='memoryCap')x.memoryCap=(String(value).trim()==='0')?0:Math.max(20,Math.min(2000,Math.round(+value||200)));else if(key==='summaryMode'&&['single','split'].includes(value))x.summaryMode=value;else if(key==='replyModel'&&['role','main','aux'].includes(value))x.replyModel=value;else if(key==='replyApiRoute'&&['follow','0','1','2','3'].includes(String(value)))x.replyApiRoute=String(value);else if(key==='summaryModel'&&['reply','main','aux'].includes(value))x.summaryModel=value;else if(key==='summaryApiRoute'&&['reply','follow','0','1','2','3'].includes(String(value)))x.summaryApiRoute=String(value);else if(key==='autoInspect')x.autoInspect=String(value)==='1'||value===true;else if(key==='autoInspectGap')x.autoInspectGap=Math.max(5,Math.min(180,Math.round(+value||30)));else if(key==='autoInspectMax')x.autoInspectMax=Math.max(0,Math.min(100,Math.round(+value||0)));else if(key==='tapAdvance'){x.tapAdvance=String(value)==='1'||value===true;if(!x.tapAdvance)cohabTapRelease();}else return;if(el&&/Limit|Rounds|Gap|Max/.test(key))el.value=x[key];const brief=document.getElementById('cohab-settings-brief');if(brief)brief.textContent=cohabSettingsBrief(d);save();}
function cohabMemoryKey(x){return encodeURIComponent([x&&x.id||'',+((x&&x.ts)||0),String(x&&x.text||'').slice(0,80)].join('|'));}
function cohabMemoryEnsureIds(d){let changed=false;(d&&d.summaries||[]).forEach(x=>{if(x&&typeof x==='object'&&!x.id){x.id=uid();changed=true;}});return changed;}
function cohabMemoryFindIndex(d,key){key=String(key||'');return(d&&d.summaries||[]).findIndex(x=>String(x&&x.id||'')===key||cohabMemoryKey(x)===key);}
/* COHAB_MEMORY_LIST_SCROLL_V1：实际滚动容器是内层记忆列表。 */
function cohabMemoryScrollTop(){const list=$('[data-cohab-memory-list]');return list?list.scrollTop:0;}
function cohabMemoryRestoreScroll(top){top=Math.max(0,+top||0);const list=$('[data-cohab-memory-list]');const restore=()=>{if(list&&list.isConnected)list.scrollTop=Math.min(top,Math.max(0,list.scrollHeight-list.clientHeight));};restore();requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});}
function cohabMemorySetImp(id,key,n){const d=cohabData(id),i=cohabMemoryFindIndex(d,key);if(!d||i<0)return;n=Math.max(1,Math.min(5,parseInt(n,10)||3));const top=cohabMemoryScrollTop();d.summaries[i].imp=n;save();cohabMemoryOpen(id,{scrollTop:top});toast('已设为 '+n+' 星');}
function cohabMemoryPrune(d,cap){if(typeof jointMemoryProtectRows==='function'&&d&&jointMemoryProtectRows(d.summaries))return d.summaries;if(+cap===0)return;/* 0 表示不限，交给用户自己清理 */cap=Math.max(1,+cap||200);const rows=d&&d.summaries||[];while(rows.length>cap){const i=rows.findIndex(x=>(+x.imp||3)<5);if(i<0)break;rows.splice(i,1);}return rows;}
async function cohabMemoryDelete(id,key){if(typeof jointMemoryGate==='function'&&jointMemoryGate(id,'cohab',key))return;const d=cohabData(id);if(!d||cohabMemoryFindIndex(d,key)<0)return;const top=cohabMemoryScrollTop();if(!await uiConfirm('删除这条共同生活记忆？\n\n只删除这条总结，不会删除共同生活原聊天。'))return;const i=cohabMemoryFindIndex(d,key);if(i<0){toast('这条记忆已经不存在');return;}d.summaries.splice(i,1);save();cohabMemoryOpen(id,{scrollTop:top});toast('共同生活记忆已删除');}
async function cohabMemoryClear(id){if(typeof jointMemoryGate==='function'&&jointMemoryGate(id,'cohab',null))return;const d=cohabData(id);if(!d||!d.summaries||!d.summaries.length)return;if(!await uiConfirm('清空全部共同生活记忆？\n\n只清空共同生活总结，不会删除原聊天、微信或单次线下约会。'))return;d.summaries=[];save();cohabMemoryOpen(id);toast('共同生活记忆已清空');}
function cohabMemoryOpen(id,opt){const d=cohabData(id),c=getC(id);if(!d||!c)return;if(cohabMemoryEnsureIds(d))save(0);const items=(d.summaries||[]).slice().sort((a,b)=>(+b.ts||0)-(+a.ts||0)),stars=(x,key)=>{const n=Math.max(1,Math.min(5,+x.imp||3));return `<div role="group" aria-label="共同生活记忆重要度" style="display:flex;gap:2px;margin:0 0 5px">${[1,2,3,4,5].map(v=>`<button type="button" aria-label="设为${v}星" title="设为${v}星" data-cid="${esc(id)}" data-mid="${esc(key)}" onclick="cohabMemorySetImp(this.dataset.cid,this.dataset.mid,${v})" style="padding:0 1px;border:0;background:transparent;color:${v<=n?'#f5b301':'#777'};font-size:16px;line-height:1;cursor:pointer">${v<=n?'★':'☆'}</button>`).join('')}</div>`;};openModal(`<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 12px"><h3 style="margin:0">共同生活记忆</h3>${isMain()?memoryExportButton(id,'cohab'):''}</div>${jointMemoryToolbar(id,'cohab')}${memorySearchBox('搜索共同生活记忆')}${summaryProgressView(cohabSummaryCompletedRounds(cohabSummaryRows(d)),cohabSummaryRoundLimit(d))}<div class="hint" style="line-height:1.75">这里只有共同生活自己的总结，不会复制到微信记忆列表，也不会写入原来的单次线下约会。开启线上/线下同步时，微信与共同生活里的${esc(c.remark||c.name)}只会按当前话题临时读取这里的相关记忆。点星星可设 1–5 星；高星记忆会优先参与回忆，5 星不会被容量清理。</div><div class="cohab-memory-list" data-cohab-memory-list>${items.length?items.map(x=>{const key=String(x.id);return `<article data-memory-row data-cohab-memory-id="${esc(key)}"><div style="display:flex;align-items:flex-start;gap:8px"><div style="flex:1;min-width:0">${stars(x,key)}<time>${esc(offDateTime(x.ts))} · ${Math.max(1,+x.rounds||1)}轮 · ${x.mode==='split'?'分段':'整段'}</time><p>${esc(x.text||'')}</p></div><button type="button" aria-label="删除共同生活记忆" data-cid="${esc(id)}" data-mid="${esc(key)}" onclick="cohabMemoryDelete(this.dataset.cid,this.dataset.mid)" style="width:34px;height:34px;flex:none;border-radius:10px;border:1px solid rgba(250,81,81,.28);background:rgba(250,81,81,.09);color:#ff7474;cursor:pointer;font-size:18px">×</button></div></article>`;}).join(''):'<div class="empty" style="padding:28px 8px">还没有生成共同生活记忆</div>'}</div>${items.length?`<div class="it" style="margin-top:10px"><span>清理低星<br><small style="color:#888">立刻清掉不重要的；5星永远保留</small></span><span class="v"><button class="minibtn" data-cid="${esc(id)}" onclick="cohabMemoryPruneLowStars(this.dataset.cid,1)">清1星</button> <button class="minibtn" data-cid="${esc(id)}" onclick="cohabMemoryPruneLowStars(this.dataset.cid,2)">清2星及以下</button> <button class="minibtn" data-cid="${esc(id)}" onclick="cohabMemoryPruneLowStars(this.dataset.cid,3)">清3星及以下</button> <button class="minibtn" data-cid="${esc(id)}" onclick="cohabMemoryPruneLowStars(this.dataset.cid,4,true)">只清4星</button></span></div>`:''}<div class="btns" style="margin-top:12px"><button class="btn g" onclick="closeModal()">关闭</button>${items.length?`<button class="btn d" data-cid="${esc(id)}" onclick="cohabMemoryClear(this.dataset.cid)">清空记忆</button>`:''}<button class="btn p" data-cid="${esc(id)}" onclick="closeModal();cohabSummarizeNow(this.dataset.cid)">立即总结</button></div>`);if(opt&&Number.isFinite(+opt.scrollTop))cohabMemoryRestoreScroll(opt.scrollTop);}
function cohabPushMessage(d,m){if(!d||!m)return m;d.msgSeq=Math.max(0,+d.msgSeq||0)+1;m.cohabSeq=d.msgSeq;if(!Number.isFinite(+m.time))m.time=Date.now();d.msgs.push(m);lifeNoteCommitItem(m);const root=S.cohabitation&&S.cohabitation.homes||{},id=Object.keys(root).find(k=>root[k]===d);if(id&&m.who!=='日期')roleServerPushTouchSoon(id,m.time);return m;}
function cohabPushNotice(d,text,opt){if(!d||!String(text||'').trim())return null;opt=opt||{};d.notices=Array.isArray(d.notices)?d.notices:[];const key=String(opt.key||''),old=key&&d.notices.find(x=>x&&x.key===key);if(old)return old;const item={id:uid(),kind:opt.kind||'system',key,time:Number.isFinite(+opt.time)?+opt.time:Date.now(),text:String(text).replace(/\s+/g,' ').trim().slice(0,260),tripId:String(opt.tripId||'')};d.notices.push(item);d.notices=d.notices.slice(-60);return item;}
function cohabTripRows(c){return(S.travel&&Array.isArray(S.travel.trips)?S.travel.trips:[]).filter(x=>x&&x.cohab&&x.cid===c.id).sort((a,b)=>(+a.departAt||+a.ts||0)-(+b.departAt||+b.ts||0));}
function cohabTripContext(c,d){if(!c)return'';const rows=cohabTripRows(c).slice(-8);if(!rows.length)return'';const now=Date.now(),lines=rows.map(tr=>{const when=fmtDT(+tr.departAt||+tr.ts||now),route=(tr.from||'共同住处')+'→'+(tr.to||'目的地'),flight=tr.no?('，航班 '+tr.no):'';if(tr.status==='upcoming')return '· 已订双人行程：'+route+'，'+when+'出发'+flight+'。还没有出发。';if(tr.status==='traveling')return '· 双人行程进行中：已于 '+when+' 从'+(tr.from||'共同住处')+'出发前往'+tr.to+flight+'。';if(tr.status==='done')return '· 已完成的双人旅行：'+when+'从'+(tr.from||'共同住处')+'出发，去过「'+tr.to+'」'+flight+'。';return '· 已取消的双人行程：'+route+'，原定 '+when+flight+'。';});return '\n\n# 共同生活双人行程（小鱼旅行后台真实订单）\n'+lines.join('\n')+'\n这些订单没有发到微信，也不是角色气泡；但你本人知道订了什么、何时出发、去过哪里。未到出发时间绝不能说已经出发，到点后必须承认状态已经推进。';}
function cohabTripDateAt(dateRaw,timeRaw,now){now=+now||Date.now();const raw=String(dateRaw||'').trim(),tm=String(timeRaw||'').trim().match(/^([01]\d|2[0-3]):([0-5]\d)$/);if(!tm)return null;let y,m,d,explicitYear=false,hit=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(hit){explicitYear=true;y=+hit[1];m=+hit[2];d=+hit[3];}else{hit=raw.match(/^(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/);if(!hit)return null;const base=new Date(now);y=base.getFullYear();m=+hit[1];d=+hit[2];}const make=year=>new Date(year,m-1,d,+tm[1],+tm[2],0,0),valid=x=>x.getFullYear()===y&&x.getMonth()===m-1&&x.getDate()===d;let at=make(y);if(!valid(at))return null;if(!explicitYear&&at.getTime()<now-60000){y++;at=make(y);if(!valid(at))return null;}const value=at.getTime();if(value<now-60000||value>now+366*86400000)return null;return{date:y+'-'+tvP2(m)+'-'+tvP2(d),dep:tm[1]+':'+tm[2],departAt:value};}
function cohabTripPlan(c,to,dateRaw,timeRaw,now){to=String(to||'').replace(/[\[\]【】|｜]/g,'').trim().slice(0,40);if(!c||!to)return{error:'目的地不完整'};if(S.settings&&S.settings.timeAware===false)return{error:'时间感知已关闭，不能创建准点行程'};const from=meHomeCity()||charHomeCity(c)||'苏州';if(tvSameCity(from,to))return{error:'出发地和目的地相同'};const dt=cohabTripDateAt(dateRaw,timeRaw,now);if(!dt)return{error:'日期或出发时间无效'};const seed=(dt.date+'|'+dt.dep+'|'+from+'|'+to+'|'+c.id).split('').reduce((s,ch)=>s+ch.charCodeAt(0),0),intl=tvCity(from).i||tvCity(to).i,durationHours=intl?8+Math.abs(seed)%7:1+Math.abs(seed)%3,price=tvPrice(from,to,'economy')*2;return{from,to,date:dt.date,dep:dt.dep,departAt:dt.departAt,arriveAt:dt.departAt+durationHours*3600000,durationHours,no:tvFlightNo(seed),price};}
//@@ web
function cohabExtractTravelTags(text,c,opt){opt=opt||{};let out=String(text||''),plans=[],errors=[],matched=0,blocked=0,consume=(to,date,time)=>{matched++;if(!opt.allow){blocked++;return'';}const plan=cohabTripPlan(c,to,date,time,opt.now||Date.now());if(plan.error)errors.push(plan.error);else plans.push(plan);return'';};out=out.replace(/\[(?:共同生活|同居)(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,to,date,time)=>consume(to,date,time));out=out.replace(/\[(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,to,date,time)=>consume(to,date,time));out=out.replace(/\[(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,()=>{matched++;if(opt.allow)errors.push('缺少准确出发时间');else blocked++;return'';});return{text:out.replace(/\n{3,}/g,'\n\n').trim(),plans,errors,matched,blocked};}
//@@ private
function cohabExtractTravelTags(text,c,opt){opt=opt||{};let out=String(text||''),plans=[],errors=[],consume=(to,date,time)=>{if(!opt.allow)return'';const plan=cohabTripPlan(c,to,date,time,opt.now||Date.now());if(plan.error)errors.push(plan.error);else plans.push(plan);return'';};out=out.replace(/\[(?:共同生活|同居)(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,to,date,time)=>consume(to,date,time));out=out.replace(/\[(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,to,date,time)=>consume(to,date,time));out=out.replace(/\[(?:双人)?订票\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜]\s*([^\]】]+)[\]】]/g,()=>{if(opt.allow)errors.push('缺少准确出发时间');return'';});return{text:out.replace(/\n{3,}/g,'\n\n').trim(),plans,errors};}
//@@ end
function cohabCommitTripPlans(c,plans){if(!c||!plans||!plans.length)return[];tvInit();const made=[];for(const plan of plans){const duplicate=S.travel.trips.find(x=>x&&x.cohab&&x.cid===c.id&&x.to===plan.to&&+x.departAt===+plan.departAt&&/^(?:upcoming|traveling)$/.test(x.status||''));if(duplicate)continue;const trip={id:uid(),cid:c.id,from:plan.from,to:plan.to,date:plan.date,ret:'',cls:'economy',pax:2,by:'ta',meet:true,flier:'both',payer:'ta',no:plan.no,dep:plan.dep,arr:hm(plan.arriveAt),price:plan.price,status:'upcoming',ts:Date.now(),cohab:true,departAt:plan.departAt,arriveAt:plan.arriveAt};if(c.wallet!=null)c.wallet=Math.max(0,(+c.wallet||0)-plan.price);S.travel.trips.push(trip);made.push(trip);}if(made.length)save();return made;}
function cohabTripBookedNotice(tr){return '已购买 '+tr.no+' '+tr.from+'→'+tr.to+' 双人机票 · '+fmtDT(tr.departAt)+' 出发';}
function cohabTravelAdvance(id,d,now){const root=S.cohabitation;if(!root||!root.enabled||root.paused||root.cid!==id)return false;d=d||cohabData(id);now=+now||Date.now();if(!d||!S.travel||!Array.isArray(S.travel.trips))return false;let changed=false;for(const tr of S.travel.trips){if(!tr||!tr.cohab||tr.cid!==id||!['upcoming','traveling'].includes(tr.status))continue;if(tr.status==='upcoming'&&+tr.departAt<=now){tr.status='traveling';tr.departedAt=+tr.departAt||now;d.phase='together-away';d.activity='搭乘 '+tr.no+' 前往'+tr.to;d.place=(tr.from?tr.from+'→':'')+tr.to+'途中';d.placeAt=tr.departedAt;d.phaseAt=tr.departedAt;d.stateSource='cohab-trip';d.nextAt=0;d.nextPhase='';cohabPushNotice(d,'已到出发时间 · 已搭乘 '+tr.no+' 从'+tr.from+'出发前往'+tr.to,{kind:'trip-departure',key:'trip-departure:'+tr.id,time:tr.departedAt,tripId:tr.id});changed=true;}if(tr.status==='traveling'&&+tr.arriveAt<=now){tr.status='done';tr.arrivedAt=+tr.arriveAt||now;d.phase='together-away';d.activity='在'+tr.to+'旅行';d.place=tr.to;d.placeAt=tr.arrivedAt;d.phaseAt=tr.arrivedAt;d.stateSource='cohab-trip';tvAddStamp(S.travel,tr.to,tr.cid,tr.date);cohabPushNotice(d,tr.no+' 已抵达 '+tr.to+' · 双人旅行开始',{kind:'trip-arrival',key:'trip-arrival:'+tr.id,time:tr.arrivedAt,tripId:tr.id});changed=true;}}return changed;}
const _cohabSummaryBusy=new Set();
function cohabSummaryRows(d){return(d&&d.msgs||[]).filter(m=>m&&+m.cohabSeq>(+d.summarySeq||0)&&m.who!=='日期'&&String(m.text||'').trim());}
//@@ web
function cohabSummaryCompletedRounds(rows){let waiting=false,n=0;(rows||[]).forEach(m=>{if(m.source==='stardew-diary')return;const mine=m.who==='me'||m.who==='旁白'&&m.source==='me',theirs=m.who==='ta'||m.who==='旁白'&&m.source!=='me';if(mine)waiting=true;else if(theirs&&waiting){n++;waiting=false;}});return n;}
//@@ private
function cohabSummaryCompletedRounds(rows){let waiting=false,n=0;(rows||[]).forEach(m=>{const mine=m.who==='me'||m.who==='旁白'&&m.source==='me',theirs=m.who==='ta'||m.who==='旁白'&&m.source!=='me';if(mine)waiting=true;else if(theirs&&waiting){n++;waiting=false;}});return n;}
//@@ end
function cohabSummaryTranscript(rows,c){const call=offSummaryUserCall(c);return(rows||[]).map(m=>{const who=m.who==='me'?call:m.who==='旁白'?'现场旁白（只供理解，不得照抄成记忆）':'我';return who+'：'+String(m.text||'').replace(/\s+/g,' ').trim();}).join('\n');}
function cohabSummaryValid(text){text=String(text||'');return Array.from(text).length>=40&&text.includes('我')&&!/[【】]/.test(text)&&!/旁白|剧本|动作描写|镜头/.test(text);}
function cohabSummaryItems(raw,mode){if(mode==='single'){const text=trimSentence(cleanReply(raw),420);return cohabSummaryValid(text)?[{text,imp:4}]:[];}let data=null,s=String(raw||'');try{const object=s.match(/\{[\s\S]*\}/),array=s.match(/\[[\s\S]*\]/);data=JSON.parse(object?object[0]:array?array[0]:'null');}catch(_){}const list=Array.isArray(data)?data:Array.isArray(data&&data.items)?data.items:[];return list.map(x=>({text:trimSentence(cleanReply(x&&x.text||''),260),imp:Math.max(1,Math.min(5,+x.imp||+x.importance||3))})).filter(x=>cohabSummaryValid(x.text)).slice(0,8);}
/* 共同生活关掉/暂停后，整段 cohabWechatPrompt 都不进提示词，连带那些一起生活的记忆也一并消失，
   角色会彻底失忆。现场原文确实不该再留（那是正在发生的东西），但一起经历过的事应当记得住。 */
function cohabMemoryAfterPrompt(c){if(!c||(typeof cohabWechatState==='function'&&cohabWechatState(c)))return'';const r=S.cohabitation,d=r&&r.homes&&r.homes[c.id];if(!d||!(d.summaries||[]).length)return'';const body=cohabMemoryPrompt(d,(msgs(c.id)||[]).slice(-cohabContextLimit(d)).map(msgToText).join('\n'));if(!body)return'';return body.replace('# 共同生活已经自动整理的旧记忆','# 你们一起生活过的那段时间留下的记忆')+'\n现在共同生活已经结束或暂停，你们不再处于同居状态；这些只是真实发生过的往事，可以自然提起、回忆、想念，但不要说成此刻正在一起。';}
//@@ web
function cohabMemoryPrompt(d,query){
  const source=d&&d.summaries||[],now=Date.now();
  const rows=typeof promptCompact==='function'&&promptCompact('cleanRecall')&&typeof promptUniqueFacts==='function'?promptUniqueFacts(source.filter(x=>x&&(!x.expiresAt||x.expiresAt>=now)),x=>x.text):source;
  const limit=cohabSummaryMemoryLimit(d),picked=offlinePickRelevant(rows,query,Math.min(3,limit),limit,x=>x&&x.text||'').sort((a,b)=>(+b.imp||3)-(+a.imp||3)||(+a.ts||0)-(+b.ts||0));return picked.length?'\n\n# 共同生活已经自动整理的旧记忆（角色第一人称，只是过去背景；星级越高越重要）\n'+picked.map(x=>'· '+Math.max(1,Math.min(5,+x.imp||3))+'星｜'+x.text).join('\n')+'\n这些是过去几轮的生活记忆，不是当前仍在发生的动作或台词；当前现场只接下面的新消息。':'';}
//@@ private
function cohabMemoryPrompt(d,query){const limit=cohabSummaryMemoryLimit(d),picked=offlinePickRelevant(d&&d.summaries||[],query,Math.min(3,limit),limit,x=>x&&x.text||'').sort((a,b)=>(+b.imp||3)-(+a.imp||3)||(+a.ts||0)-(+b.ts||0));return picked.length?'\n\n# 共同生活已经自动整理的旧记忆（角色第一人称，只是过去背景；星级越高越重要）\n'+picked.map(x=>'· '+Math.max(1,Math.min(5,+x.imp||3))+'星｜'+x.text).join('\n')+'\n这些是过去几轮的生活记忆，不是当前仍在发生的动作或台词；当前现场只接下面的新消息。':'';}
//@@ end
async function cohabSummarize(id,d,opt){d=d||cohabData(id);opt=opt||{};const c=getC(id),rows=cohabSummaryRows(d),roundLimit=cohabSummaryRoundLimit(d),rounds=cohabSummaryCompletedRounds(rows);if(!d||!c||!rows.length||_cohabSummaryBusy.has(id)||!opt.force&&(!roundLimit||Date.now()<d.summaryRetryAt||rounds<roundLimit))return 0;const targetSeq=Math.max(...rows.map(m=>+m.cohabSeq||0)),transcript=cohabSummaryTranscript(rows,c),rule=offSummaryPerspectiveRule(c),aux=cohabSummaryAux(c,d),routeIndex=cohabSummaryRouteIndex(d),mode=cohabSummaryMode(d),split=mode==='split',format=split?'按不同的重要事件拆成1到8条独立记忆；内容少时宁可只有1条，也不重复、不凑数。每条60到180个中文字。只输出JSON对象：{"items":[{"text":"第一人称记忆","importance":1到5}]}，不要Markdown或解释。':'写成一整段80到300个中文字，只输出正文，不要标题、列表、括号或格式说明。',messages=[{role:'system',content:'你就是「'+(c.remark||c.name)+'」本人。把下面共同生活的新内容整理成可长期记住的生活记忆。只记录真正新增的重要事实、双方说清楚的话、约定、情绪或关系变化；普通起身、走路、坐下、拿东西、环境和姿势等动作描写不要写进记忆。'+rule+format},{role:'user',content:transcript}];_cohabSummaryBusy.add(id);try{let raw=await chatAPI(messages,{aux,routeIndex,max:split?1500:620,temp:.2,complete:true,allowSessionModel:true}),items=cohabSummaryItems(raw,mode);if(!items.length){raw=await chatAPI([...messages,{role:'assistant',content:raw||''},{role:'user',content:split?'上一版JSON、视角或内容不合格。严格按指定JSON返回1到8条角色第一人称记忆；内容少就只写1条，删除第三人称旁白、普通动作流水账和原文没有的事。':'上一版视角或格式不合格。严格改成角色第一人称“我”的一整段生活记忆，删除第三人称旁白、普通动作流水账和原文没有的事。'}],{aux,routeIndex,max:split?1500:620,temp:.08,complete:true,allowSessionModel:true});items=cohabSummaryItems(raw,mode);}if(!items.length)throw new Error('共同生活总结格式不合格');const batchId=uid(),now=Date.now();items.forEach(x=>d.summaries.push({id:uid(),batchId,ts:now,fromSeq:+rows[0].cohabSeq||0,toSeq:targetSeq,rounds:Math.max(1,rounds),mode,text:x.text,imp:x.imp}));cohabMemoryPrune(d,cohabMemoryCap(d));d.summarySeq=targetSeq;d.summaryRetryAt=0;await saveNowAsync();return items.length;}catch(_){d.summaryRetryAt=Date.now()+5*60000;save();return 0;}finally{_cohabSummaryBusy.delete(id);}}
//@@ web
function cohabMaybeSummarize(id,d){if(d&&d.stardewSummaryPending)return Promise.resolve(0);return cohabSummarize(id,d,{force:false});}
//@@ private
function cohabMaybeSummarize(id,d){return cohabSummarize(id,d,{force:false});}
//@@ end
async function cohabSummarizeNow(id){const d=cohabData(id);if(!d)return;if(_cohabSummaryBusy.has(id)){toast('共同生活正在总结，请稍等');return;}if(!cohabSummaryRows(d).length){toast('上次总结后还没有新的共同生活内容');return;}toast(cohabSummaryMode(d)==='split'?'正在拆分共同生活重点…':'正在整理共同生活整段记忆…');const n=await cohabSummarize(id,d,{force:true});if(n){toast('共同生活记忆已保存');cohabMemoryOpen(id);}else toast('总结暂时没有生成，原聊天没有丢失');}
function cohabSceneActive(){return !!(_off&&_off.mode==='cohab'&&typeof cur==='function'&&cur().p==='off');}
function offSceneData(id){return _off&&_off.mode==='cohab'?cohabData(id):offData(id);}
function cohabPhaseLabel(phase){return({home:'在家',work:'上班中',returning:'回家路上',away:'外出中','together-away':'一起外出'})[phase]||'在家';}
function cohabPhaseDefaultActivity(phase){return({home:'在家',work:'上班中',returning:'回家路上',away:'外出中','together-away':'一起外出'})[phase]||'在家';}
function cohabActivityClean(value){return String(value||'').replace(/[\[\]【】|｜\r\n]/g,'').replace(/\s+/g,' ').trim().slice(0,12);}
function cohabPlaceClean(value){return String(value||'').replace(/[\[\]【】|｜\r\n]/g,'').replace(/^(?:一起)?(?:回到|回|去到|去|走进|进入|来到|到了?|待在|留在|在)\s*/,'').replace(/(?:里面|里|内)$/,'').replace(/\s+/g,' ').trim().slice(0,12);}
function cohabHomeRoom(value){return /^(?:家|玄关|客厅|卧室|主卧|次卧|书房|厨房|阳台|浴室|卫生间|洗手间|餐厅|衣帽间|花园|院子|车库)$/.test(cohabPlaceClean(value));}
function cohabTogetherScene(d){return !!(d&&(d.phase==='home'||d.phase==='together-away'));}
function cohabSetPlace(id,place,opt){const d=cohabData(id);place=cohabPlaceClean(place);if(!d||!place||!cohabTogetherScene(d))return false;opt=opt||{};if(d.place===place)return false;d.place=place;d.placeAt=Date.now();d.placeSource=opt.source||'role';if(d.phase==='home')d.activity='在'+place;else if(d.phase==='together-away')d.activity=place;save();if(!opt.silent&&cohabSceneActive())render();return true;}
//@@ web
function cohabStatusLabel(d){if(!d)return'在家';const gameStatus=typeof NorthStardewApp==='undefined'?'':NorthStardewApp.statusForHome(d);if(gameStatus)return gameStatus;const phase=cohabPhaseLabel(d.phase),place=cohabPlaceClean(d.place),activity=cohabActivityClean(d.activity);
//@@ private
function cohabStatusLabel(d){if(!d)return'在家';const phase=cohabPhaseLabel(d.phase),place=cohabPlaceClean(d.place),activity=cohabActivityClean(d.activity);
//@@ end
  /* 「正在做什么」原来只在外出时才显示：在家和一起外出这两档只看地点，所以她手动改了活动，
     上面那行一个字都不变，看着就像没保存。现在三档都把活动带上（和地点重复的不重复写）。 */
  const extra=activity&&activity!==phase&&activity!==cohabPhaseDefaultActivity(d.phase)&&activity!==place&&activity!=='在'+place?activity:'';
  if(d.phase==='home')return ['在家',place?'在'+place:'',extra].filter(Boolean).join(' · ');
  if(d.phase==='together-away')return ['一起外出',place,extra].filter(Boolean).join(' · ');
  return extra?phase+' · '+extra:phase;}
function cohabPhaseFact(d){return d&&d.phase==='work'?'角色现在在外上班，你们暂时不在同一空间；可以通过微信联系。':d&&d.phase==='returning'?'角色正在回家路上，尚未到家；可以通过微信联系。':d&&d.phase==='away'?'角色现在单独外出，你们暂时不在同一空间；可以通过微信联系。':d&&d.phase==='together-away'?'你们正在一起外出，仍处于同一个面对面共同生活现场，不要切回微信冒充分开。':'角色现在已经在家，进入共同生活页面后按面对面相处。';}
//@@ web
function cohabOnlineQuiet(id){if(typeof NorthStardewApp!=='undefined'&&NorthStardewApp.isActive(id))return true;const r=cohabRoot();if(!r.enabled||r.paused||r.cid!==id)return false;const d=cohabAdvance(id);return cohabTogetherScene(d);}
//@@ private
function cohabOnlineQuiet(id){const r=cohabRoot();if(!r.enabled||r.paused||r.cid!==id)return false;const d=cohabAdvance(id);return cohabTogetherScene(d);}
//@@ end
function roleOnlineProactiveBlocked(id,opt){const c=id&&typeof getC==='function'?getC(id):null,offline=!!(c&&typeof offlineWechatLiveState==='function'&&offlineWechatLiveState(c)),together=!!(typeof cohabOnlineQuiet==='function'&&cohabOnlineQuiet(id)),busy=!(opt&&opt.ignoreBusy)&&!!(c&&typeof roleBusyActive==='function'&&roleBusyActive(c));return !!(offline||together||busy||(typeof offlineFocusActive==='function'&&offlineFocusActive())||(typeof _call!=='undefined'&&_call));}
function roleServerPushDeliveryBlocked(id){const c=id&&typeof getC==='function'?getC(id):null,offline=!!(c&&typeof offlineWechatLiveState==='function'&&offlineWechatLiveState(c)),busy=!!(c&&typeof roleBusyActive==='function'&&roleBusyActive(c)),focus=!!(typeof offlineFocusActive==='function'&&offlineFocusActive()),cohabFocus=!!(typeof cohabSceneActive==='function'&&cohabSceneActive());return !!(offline||busy||(focus&&!cohabFocus)||(typeof _call!=='undefined'&&_call));}
function explicitIncomingCallRequest(text){let t=String(text||'').replace(/[\s，。！？!?、；;：“”"']/g,'');if(!t)return false;t=t.replace(/^(?:好吧|那|行|可以|嗯|好)+/,'').replace(/^先生(?=我|想|要|快|能|过来|打|我们)/,'');
  t=t.replace(/^(?:老公|老婆|先生)?来(?=打)/,'');
  // Treat a current invitation, question or request as explicit. The complaint is allowed only after an invitation.
  if(/^(?:(?:我)?(?:想要?|要)(?:(?:和|跟)你)?|要不要|想不想|能不能|可不可以|快点?|过来)(?:打(?:个|一个|一通)?(?:(?:语音|视频)?电话|语音|视频)(?:过来)?)(?:你(?:怎么|为什么)不(?:给我)?打(?:个|一个|一通)?电话过来)?(?:吧|吗|呗|好不好|行不行)?$/.test(t))return true;
  if(/^(?:(?:我(?:想|想要|要)|你|我们|咱们)(?:现在|马上)?|(?:现在|马上))?(?:一起)?(?:(?:用)?(?:打电话|电话|语音(?:电话)?|视频(?:电话)?)(?:里)?聊(?:一会儿?|一下)?|打(?:个|一个|一通)?(?:语音|视频)(?:电话|通话)?|打(?:个|一个|一通)?电话|开(?:个|一个)?(?:语音|视频)(?:通话)?)(?:吧|吗|呗|好不好|行不行)?$/.test(t))return true;return /^(?:(?:我(?:想|要|现在想)?(?:让|叫)你|请你|你))?(?:现在|马上|一会儿|等下|待会儿)?(?:可以|能不能|可不可以)?(?:给我(?:打|拨|发起|开)(?:个|一个|一通)?(?:语音|视频)?(?:电话|通话)|给我(?:打|拨)(?:个|一个|一通)?(?:(?:语音|视频)?电话|语音|视频)?过来|(?:打|拨)(?:个|一个|一通)?(?:语音|视频)?(?:电话|通话)?给我|(?:打|拨)(?:个|一个|一通)?(?:(?:语音|视频)?电话|语音|视频)?过来|给我来(?:个|一个|一通)?(?:语音|视频)?电话)(?:吧|吗|好不好)?$/.test(t);}
function roleOnlineLiveStateText(c){if(!c)return'';const name=c.remark||c.name||'角色',user=S.me&&S.me.name||'用户',o=offlineWechatLiveState(c),d=cohabWechatState(c);if(o)return '【实时状态】'+user+'和'+name+'正在同一场线下约会现场，普通微信主动消息必须静默，语音和视频来电由你自主决定；若'+user+'主动从微信发来消息，只能理解为约会间隙拿起手机，不代表分开或许久未联系。地点'+(S.settings.timeAware?'/时间：'+[o.loc,o.when,o.daypart].filter(Boolean).join(' · '):'：'+String(o.loc||'当前约会地点'));if(d){const together=cohabTogetherScene(d),fact=cohabPhaseFact(d);return '【实时状态】共同生活已开启且未暂停，'+user+'和'+name+'当前为持续同居/共同生活；当前状态【'+cohabStatusLabel(d)+'】。'+(typeof companionRealAwayFact==='function'?companionRealAwayFact(c):'')+fact+(together?' 现在两人面对面在一起；伴生后台生成的普通文字消息仍可照常送到线上微信，但必须理解这是共同生活中的线上消息，绝不能催回复、假装异地、分居、等待落地或很久没见。':' 这是同居中的短暂分开，可以自然发消息；不能说恢复异地或分居。')+' 任何场景都可以主动发起语音或视频来电，无需等对方提出。按本人性格、情绪和电话频率决定是否输出来电动作，不打也可以。';}return'';}
const _roleServerTouchTimers={};
function roleServerPushTouchSoon(id,activityAt,delay){id=String(id||'');if(!id)return;const at=+activityAt||Date.now(),old=_roleServerTouchTimers[id];if(old)clearTimeout(old.timer);_roleServerTouchTimers[id]={at:Math.max(at,old&&old.at||0),timer:setTimeout(()=>{const row=_roleServerTouchTimers[id];delete _roleServerTouchTimers[id];if(row&&typeof roleServerPushTouchActivity==='function')roleServerPushTouchActivity(id,row.at,true);},delay>0?delay:260)};}
/* SEND_TOUCH_DEFER_V1：她发消息时，通知服务器「刚聊过」要整理一遍最近聊天（情侣角色在手机上要几百毫秒），以前在发送那一刻同步做，手机来不及画，旧气泡会空一下。
   现在等发送和滚动做完再通知（同一角色连发合并成一次）；App 进后台或关页面时立刻把还没发的通知补上，服务器不会漏掉。 */
function roleServerPushTouchFlush(){Object.keys(_roleServerTouchTimers).forEach(id=>{const row=_roleServerTouchTimers[id];if(!row)return;clearTimeout(row.timer);delete _roleServerTouchTimers[id];if(typeof roleServerPushTouchActivity==='function')roleServerPushTouchActivity(id,row.at,true);});}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>{if(document.hidden)roleServerPushTouchFlush();});addEventListener('pagehide',roleServerPushTouchFlush);}
const _roleServerPushSoonTimers={};
function roleServerPushSyncSoon(id){const c=getC(id);if(!c||!c.proactive||!c.proactive.serverPush||typeof roleServerPushSync!=='function')return;const key=String(id);clearTimeout(_roleServerPushSoonTimers[key]);_roleServerPushSoonTimers[key]=setTimeout(()=>{delete _roleServerPushSoonTimers[key];roleServerPushSync(c,true);},200);}
function cohabPhoneLimitApps(st){if(!st||!st.roleAccess||!st.permissions||!st.permissions.limits)return[];const grant=S.couple&&S.couple.grant||{},names=[];for(const binding of st.bindings||[]){const app=binding&&companionExternalById(st,binding.externalAppId),internalId=binding&&binding.internalAppId;if(app&&app.name&&LOCKABLE[internalId]&&grant[internalId])names.push(app.name);}return[...new Set(names)];}
function cohabPhoneTargets(c){const out=['抖音','微信聊天','朋友圈','电话短信','浏览器','钱包账单','X动态','小鱼旅行行程与酒店','美团购买与店铺顾客订单'],st=privateNativeAppOn()&&S.couple&&c&&S.couple.cid===c.id?companionState():null,per=st&&st.permissions||{};if(st&&st.roleAccess&&per.health)out.push('iPhone睡眠与步数','iPhone心率','iPhone心电与HRV');if(st&&st.roleAccess&&per.screenTime)out.push('iPhone屏幕使用时间');if(st&&st.roleAccess&&per.battery)out.push('iPhone电量');if(st&&st.roleAccess&&per.location)out.push('iPhone定位');if(st&&st.roleAccess)out.unshift('iPhone全部数据');if(S.couple&&c&&S.couple.cid===c.id&&S.couple.wxLoginAuth&&!wxRealLoginEnabled(c.id))out.push('登录微信');return out;}
function cohabPhoneTarget(raw,c){const t=String(raw||'').replace(/\s+/g,'');if(/登录.*微信|微信.*登录/.test(t))return'登录微信';if(/屏幕|逐App|应用时长|软件时长|使用时长|使用时间/.test(t))return t;if(/(?:查看|看看|查|读取|获取)?(?:全部|所有|完整)(?:iPhone|手机|外置|伴生)?(?:数据|信息|内容)?|一键(?:查看|查|读取|获取)/.test(t))return'iPhone全部数据';if(/心电|ECG|HRV/i.test(t))return'iPhone心电与HRV';if(/睡眠|睡了多久|几点睡|睡觉时间|步数|走了多少步/.test(t))return'iPhone睡眠与步数';if(/心率|心跳/.test(t))return'iPhone心率';if(/屏幕|使用时长|使用时间|逐App|应用时长|软件时长/.test(t))return t;if(/电量|充电/.test(t))return'iPhone电量';if(/定位|位置/.test(t))return'iPhone定位';if(/抖音/.test(t))return'抖音';if(/朋友圈/.test(t))return'朋友圈';if(/微信|聊天|联系人/.test(t))return'微信聊天';if(/电话|短信|通话|通讯录|来电/.test(t))return'电话短信';if(/浏览|百度|网页/.test(t))return'浏览器';if(/美团|梅团|外卖|店铺订单|顾客订单|我的订单/.test(t))return'美团购买与店铺顾客订单';if(/钱包|账单|消费|花钱/.test(t))return'钱包账单';if(/推特|微博|^x$/i.test(t))return'X动态';if(/云程|机票|旅行|行程|酒店|住宿|订房/.test(t))return'小鱼旅行行程与酒店';return'';}
//@@ web
function cohabPhonePrompt(c){const native=privateNativeAppOn(),targets=cohabPhoneTargets(c),st=native&&S.couple&&c&&S.couple.cid===c.id?companionState():null,real=!!(st&&st.roleAccess),apps=real&&st.permissions&&st.permissions.appControl?(st.apps||[]).map(x=>x.name).filter(Boolean):[],limitApps=cohabPhoneLimitApps(st),wx=targets.includes('登录微信');return '\n\n# 共同生活里的小手机能力（隐藏动作协议）\n'+(typeof promptCompact==='function'&&promptCompact('homeTools')?'- 隐藏动作单独一行，勿解释。除必查项外按本人意愿查看，不限次数，只认真实结果。\n':'- 共同生活的第三人称【动作/旁白】和正常台词照常写；下面标签只是动作引擎，必须另起一行，用户看不见，绝不能解释标签或系统。\n- 你可以完全按自己的人设、当下动机和判断，自主决定何时查看、查看什么、是否不看；不限每天次数。真正查看前不得声称看到了具体内容。\n')+(real?'- 每天必须各查看一次“iPhone睡眠与步数”和“iPhone屏幕使用时间（总时长及全部逐 App 时长）”，只在用户设置的必查时段内执行；心率、电量、位置和其他内容都不是必查项。线上与共同生活共用当天完成标记，当前共同生活接管时只能从这里查看和发言，不能线上线下各说一次。\n':'- 当前环境没有真实 iPhone 伴生读取能力；只能查看小手机网页内部原本已有的内容，绝不能从缓存配置声称看到了真实 iPhone 的屏幕时间、健康、电量、位置或足迹。\n')+'- 可只读查看：'+targets.filter(x=>x!=='登录微信').join('、')+'。需要查看时写 [共同生活查看|准确项目]。查看过程会显示在共同生活顶部，完成后系统只把本次真实结果交给你。\n- 查看结束后的主动发言必须只针对刚看到的真实内容；不能分享普通线上日常，不能编造记录。相同事实即使再次查看也不会重复让你说，只有真实内容变化后才会再次触发反应。\n'+(apps.length?'- 允许控制的真实 iPhone App：'+apps.join('、')+'。锁定写 [共同生活锁定|准确App名|到07:00]，锁定时必须在标签最后加解锁时间；修改时间仍用相同的共同生活锁定标签和新时间，口头承诺不会执行，真实手机回执未成功前不得说已修改。（到07:00、3小时、2天、明晚10点都可以，最长7天；不写就锁到下一个早上7点），到点会自动解开，也可以随时提前写 [共同生活解锁|准确App名]。只能说“正在发起/等真实回执”，不能把排队或推送冒充已锁成功。\n':real?'- 当前没有可用的真实 iPhone App 控制授权，不得声称锁定或解锁成功。\n':'')+(limitApps.length?'- 允许修改每日限额的已关联 App：'+limitApps.join('、')+'。修改时写 [共同生活限额|准确App名|1到720的分钟数]；限额只有一份并同步到内置 App 与真实 iPhone，两边各自计时。命令提交后必须等待真实设备回执。\n':real?'- 当前没有同时完成关联与授权的 App，不得输出伴生限额标签或声称已修改真实限额。\n':'')+(wx?'- 你拥有微信登录权，真要进入完整微信时写 [共同生活登录微信]；登录期间只有共同生活这一边可以承接结果，不能同时在微信聊天里另发一遍。\n':'- 当前没有微信登录权，不得输出登录标签。\n')+'- 这里只允许查看当前环境实际提供的内容，以及执行当前环境确实授权的动作；不得删除、发布、代发或操控其他小手机软件。';}
//@@ private
function cohabPhonePrompt(c){const native=privateNativeAppOn(),targets=cohabPhoneTargets(c),st=native&&S.couple&&c&&S.couple.cid===c.id?companionState():null,real=!!(st&&st.roleAccess),apps=real&&st.permissions&&st.permissions.appControl?(st.apps||[]).map(x=>x.name).filter(Boolean):[],limitApps=cohabPhoneLimitApps(st),wx=targets.includes('登录微信');return '\n\n# 共同生活里的小手机能力（隐藏动作协议）\n- 共同生活的第三人称【动作/旁白】和正常台词照常写；下面标签只是动作引擎，必须另起一行，用户看不见，绝不能解释标签或系统。\n- 你可以完全按自己的人设、当下动机和判断，自主决定何时查看、查看什么、是否不看；不限每天次数。真正查看前不得声称看到了具体内容。\n'+(real?'- 每天必须各查看一次“iPhone睡眠与步数”和“iPhone屏幕使用时间（总时长及全部逐 App 时长）”，只在用户设置的必查时段内执行；心率、电量、位置和其他内容都不是必查项。线上与共同生活共用当天完成标记，当前共同生活接管时只能从这里查看和发言，不能线上线下各说一次。\n':'- 当前环境没有真实 iPhone 伴生读取能力；只能查看小手机网页内部原本已有的内容，绝不能从缓存配置声称看到了真实 iPhone 的屏幕时间、健康、电量、位置或足迹。\n')+'- 可只读查看：'+targets.filter(x=>x!=='登录微信').join('、')+'。需要查看时写 [共同生活查看|准确项目]。查看过程会显示在共同生活顶部，完成后系统只把本次真实结果交给你。\n- 查看结束后的主动发言必须只针对刚看到的真实内容；不能分享普通线上日常，不能编造记录。相同事实即使再次查看也不会重复让你说，只有真实内容变化后才会再次触发反应。\n'+(apps.length?'- 允许控制的真实 iPhone App：'+apps.join('、')+'。锁定写 [共同生活锁定|准确App名|到07:00]，锁定时必须在标签最后加解锁时间；修改时间仍用相同的共同生活锁定标签和新时间，口头承诺不会执行，真实手机回执未成功前不得说已修改。（到07:00、3小时、2天、明晚10点都可以，最长7天；不写就锁到下一个早上7点），到点会自动解开，也可以随时提前写 [共同生活解锁|准确App名]。只能说“正在发起/等真实回执”，不能把排队或推送冒充已锁成功。\n':real?'- 当前没有可用的真实 iPhone App 控制授权，不得声称锁定或解锁成功。\n':'')+(limitApps.length?'- 允许修改每日限额的已关联 App：'+limitApps.join('、')+'。修改时写 [共同生活限额|准确App名|1到720的分钟数]；限额只有一份并同步到内置 App 与真实 iPhone，两边各自计时。命令提交后必须等待真实设备回执。\n':real?'- 当前没有同时完成关联与授权的 App，不得输出伴生限额标签或声称已修改真实限额。\n':'')+(wx?'- 你拥有微信登录权，真要进入完整微信时写 [共同生活登录微信]；登录期间只有共同生活这一边可以承接结果，不能同时在微信聊天里另发一遍。\n':'- 当前没有微信登录权，不得输出登录标签。\n')+'- 这里只允许查看当前环境实际提供的内容，以及执行当前环境确实授权的动作；不得删除、发布、代发或操控其他小手机软件。';}
//@@ end
function cohabPhoneProgress(id,label,stage,done){const d=cohabData(id);if(!d)return;d.phoneInspection=stage?{label:String(label||'手机').slice(0,40),stage:String(stage).slice(0,40),done:!!done,at:Date.now()}:null;if(typeof CohabVoice!=='undefined'&&CohabVoice.active(id))CohabVoice.refresh(false);const B=typeof document!=='undefined'&&document.getElementById('spyBanner'),c=getC(id);if(B){if(stage){B.className='spybanner show cohab-phone-view'+(done?' done':'');B.innerHTML=`<span class="spy-monitor-dot${done?' done':''}" aria-hidden="true"></span><span class="spy-monitor-text"><b>${esc(c&&c.remark||c&&c.name||'TA')}</b> ${esc(stage)}</span>${done?'':'<span class="spydot" aria-hidden="true">…</span>'}`;}else{B.className='spybanner';B.innerHTML='';}}}
function cohabPhoneProgressHTML(d,c){const x=d&&d.phoneInspection;if(!x)return'';return `<div class="cohab-inspection-banner${x.done?' done':''}" role="status"><i></i><span><b>${esc(c.remark||c.name)}</b> ${esc(x.stage)}</span>${x.done?'':'<em>…</em>'}</div>`;}
function cohabPhonePlaybackItems(items){const out=[];(items||[]).forEach(item=>{if(!item||item.who!=='ta'){if(item)out.push(item);return;}const parts=[];String(item.text||'').split(/\n+/).forEach(line=>{const found=line.trim().match(/[^。！？!?…]+(?:[。！？!?]+|…{1,2})?/g);(found||[]).map(x=>x.trim()).filter(Boolean).forEach(x=>parts.push(x));});if(parts.length<=1){out.push(item);return;}parts.forEach(text=>{const part=Object.assign({},item,{id:uid(),text});lifeNoteAttachReply([part],item._lifeNoteDraft);out.push(part);});});return out;}
const _cohabPhoneFactRetryBusy=new Set();
function cohabPhoneFactRetrySchedule(id,focus,fd,opt){const d=cohabData(id);if(!d)return;const prior=d.phoneFactRetry&&d.phoneFactRetry.focus===focus&&d.phoneFactRetry.data===String(fd&&fd.data||'')?d.phoneFactRetry:null,attempts=Math.max(1,+((prior&&prior.attempts)||0)+1);d.phoneFactRetry={focus:String(focus||'手机').slice(0,80),label:String(fd&&fd.label||focus||'手机').slice(0,100),data:String(fd&&fd.data||'').slice(0,6000),dailyKind:String(opt&&opt.dailyKind||''),dailyDay:String(opt&&opt.dailyDay||''),dailyAt:+(opt&&opt.dailyAt)||Date.now(),attempts,status:'manual'};save(500);}
function cohabPhoneFactRetryClear(d){if(d&&d.phoneFactRetry){d.phoneFactRetry=null;save(500);}}
//@@ web
async function cohabPhoneDeliverFact(id,focus,fd,opt){
  opt=opt||{};const _rawOutput=modelOutputUnfiltered(),c=getC(id),d=cohabData(id);if(!c||!d)return false;
  const fact=rolePhoneInspectionSignature(c,focus,fd),dailyDay=opt.dailyKind?String(opt.dailyDay||companionAutomationDay(opt.dailyAt||Date.now())):'',old=c._phoneInspectionFacts&&c._phoneInspectionFacts[fact.key];
  if(opt.dailyKind?old&&old.hash===fact.hash&&old.dailyKind===opt.dailyKind&&old.dailyDay===dailyDay:!fact.localRecords&&!opt.forceResult&&rolePhoneInspectionUnchanged(c,fact)){cohabPhoneFactRetryClear(d);return false;}
  const label=fd&&fd.label||focus||'手机',data=String(fd&&fd.data||'').trim(),novel=rolePhoneInspectionNovelText(c,fact),truth=fact.localRecords?novel:old&&fact.key==='wechat'?(novel||'本次与上次已查看记录相比没有新增或变化'):data?data:'本次没有查到任何记录',viewed=fact.localRecords||old&&fact.key==='wechat'?'\n【已查看标记】上面只保留本次尚未查看的内容。旧人旧事已经处理过，绝不能再次当成第一次发现、重新质问或重复汇报。':'',turn='[当前必须回应｜共同生活真实查看完成]\n你刚才在共同生活现场亲自查看了'+S.me.name+'的小手机【'+label+'】。真实结果只有下面这些：\n'+truth+viewed+'\n\n只根据这些真实内容，以你本人此刻真实会有的反应继续现场。回复形式、句数和是否分开发送由你自己决定：可以一段，也可以几句；可以提醒、追问、吃醋、调侃、关心、不满或暂时只抓住你最在意的部分，但不能编造。不要逐条念报告，不要说系统、权限、读取编号、设备采集或 HealthKit，不要分享与查看无关的线上日常；不要把结果发到微信或电话；这轮不要再次输出查看/登录标签。';
  /* COHAB_VOICE_PHONE_ACTIONS_V1: reuse the real call output/TTS path, never silently append results behind the reader. */
//@@ private
async function cohabPhoneDeliverFact(id,focus,fd,opt){opt=opt||{};const _rawOutput=modelOutputUnfiltered(),c=getC(id),d=cohabData(id);if(!c||!d)return false;const fact=rolePhoneInspectionSignature(c,focus,fd),dailyDay=opt.dailyKind?String(opt.dailyDay||companionAutomationDay(opt.dailyAt||Date.now())):'',old=c._phoneInspectionFacts&&c._phoneInspectionFacts[fact.key];if(opt.dailyKind?old&&old.hash===fact.hash&&old.dailyKind===opt.dailyKind&&old.dailyDay===dailyDay:!fact.localRecords&&!opt.forceResult&&rolePhoneInspectionUnchanged(c,fact)){cohabPhoneFactRetryClear(d);return false;}const label=fd&&fd.label||focus||'手机',data=String(fd&&fd.data||'').trim(),novel=rolePhoneInspectionNovelText(c,fact),truth=fact.localRecords?novel:old&&fact.key==='wechat'?(novel||'本次与上次已查看记录相比没有新增或变化'):data?data:'本次没有查到任何记录',viewed=fact.localRecords||old&&fact.key==='wechat'?'\n【已查看标记】上面只保留本次尚未查看的内容。旧人旧事已经处理过，绝不能再次当成第一次发现、重新质问或重复汇报。':'',turn='[当前必须回应｜共同生活真实查看完成]\n你刚才在共同生活现场亲自查看了'+S.me.name+'的小手机【'+label+'】。真实结果只有下面这些：\n'+truth+viewed+'\n\n只根据这些真实内容，以你本人此刻真实会有的反应继续现场。回复形式、句数和是否分开发送由你自己决定：可以一段，也可以几句；可以提醒、追问、吃醋、调侃、关心、不满或暂时只抓住你最在意的部分，但不能编造。不要逐条念报告，不要说系统、权限、读取编号、设备采集或 HealthKit，不要分享与查看无关的线上日常；不要把结果发到微信或电话；这轮不要再次输出查看/登录标签。';  /* COHAB_VOICE_PHONE_ACTIONS_V1: reuse the real call output/TTS path, never silently append results behind the reader. */
//@@ end
  if(typeof CohabVoice!=='undefined'&&CohabVoice.active(id)){const delivered=await CohabVoice.inspection(turn,fd,focus);if(!delivered){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}cohabPhoneFactRetryClear(d);rolePhoneInspectionCommit(c,fact,'cohab');if(opt.dailyKind&&c._phoneInspectionFacts&&c._phoneInspectionFacts[fact.key])Object.assign(c._phoneInspectionFacts[fact.key],{dailyKind:opt.dailyKind,dailyDay});save();return true;}
//@@ web
  const audit=roleInterceptDiagnosticTurn(c,'cohab',null,'共同生活真实查看');let playback=[],result=null,delivered=false;
  try{
    result=await cohabReplyCore(c,d,turn,truth,offlineReplyBudget(truth,c),{audit});playback=_rawOutput?result.items:cohabPhonePlaybackItems(result.items);
    for(let retry=0;!_rawOutput&&retry<2&&companionRoleExternalFocus(focus)&&!rolePhoneInspectionReplyNatural(playback.map(x=>x&&x.text||'').join('\n'),fd,focus);retry++){
      const repair=turn+'\n\n[重新组织本轮现场反应]\n上一版没有形成可安全发送的角色话术。请仍由你本人重新说，不能使用固定汇报模板；只使用上面的真实事实，数字必须原样，回复是一段还是多句由你自己决定。';
      result=await cohabReplyCore(c,d,repair,truth,offlineReplyBudget(truth,c),{audit});playback=_rawOutput?result.items:cohabPhonePlaybackItems(result.items);
    }
    if(!_rawOutput&&companionRoleExternalFocus(focus)&&!rolePhoneInspectionReplyNatural(playback.map(x=>x&&x.text||'').join('\n'),fd,focus)){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}
    if(!playback.length){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}
    if(fact.localRecords&&String(actId())!==fact.account)return false;
    const active=cohabSceneActive()&&_off&&_off.id===id;
    for(let pi=0;pi<playback.length;pi++){const item=playback[pi];if(active&&_off&&_off.id===id){const timing=offRevealTiming(item);Object.defineProperties(item,{_reveal:{value:true,writable:true,configurable:true},_revealStep:{value:timing.step,writable:true,configurable:true}});cohabPushMessage(d,item);save();offRender();await new Promise(res=>{if(pi<playback.length-1&&cohabTapOn(d))cohabTapWait(id,item,timing).then(res);else setTimeout(res,timing.total);});item._reveal=false;}else cohabPushMessage(d,item);}
    delivered=true;cohabPhoneFactRetryClear(d);rolePhoneInspectionCommit(c,fact,'cohab');if(opt.dailyKind&&c._phoneInspectionFacts&&c._phoneInspectionFacts[fact.key])Object.assign(c._phoneInspectionFacts[fact.key],{dailyKind:opt.dailyKind,dailyDay});save();cohabMaybeSummarize(id,d);if(active)offRender();else if(typeof cur==='function'&&cur().p==='chat'&&cur().id===id)toast((c.remark||c.name)+'已在共同生活里回应，进入共同生活可查看');return true;
  }catch(_){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}
  finally{cohabReplyAuditFinish(result,delivered||!!(result&&result._interceptActionHandled),!delivered&&!!(result&&result.items&&result.items.length));}
}
//@@ private
let playback=[];try{let result=await cohabReplyCore(c,d,turn,truth,offlineReplyBudget(truth,c));playback=_rawOutput?result.items:cohabPhonePlaybackItems(result.items);for(let retry=0;!_rawOutput&&retry<2&&companionRoleExternalFocus(focus)&&!rolePhoneInspectionReplyNatural(playback.map(x=>x&&x.text||'').join('\n'),fd,focus);retry++){const repair=turn+'\n\n[重新组织本轮现场反应]\n上一版没有形成可安全发送的角色话术。请仍由你本人重新说，不能使用固定汇报模板；只使用上面的真实事实，数字必须原样，回复是一段还是多句由你自己决定。';result=await cohabReplyCore(c,d,repair,truth,offlineReplyBudget(truth,c));playback=_rawOutput?result.items:cohabPhonePlaybackItems(result.items);}}catch(_){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}if(!_rawOutput&&companionRoleExternalFocus(focus)&&!rolePhoneInspectionReplyNatural(playback.map(x=>x&&x.text||'').join('\n'),fd,focus)){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}if(!playback.length){cohabPhoneFactRetrySchedule(id,focus,fd,opt);return false;}if(fact.localRecords&&String(actId())!==fact.account)return false;const active=cohabSceneActive()&&_off&&_off.id===id;for(let pi=0;pi<playback.length;pi++){const item=playback[pi];if(active&&_off&&_off.id===id){const timing=offRevealTiming(item);Object.defineProperties(item,{_reveal:{value:true,writable:true,configurable:true},_revealStep:{value:timing.step,writable:true,configurable:true}});cohabPushMessage(d,item);save();offRender();await new Promise(res=>{if(pi<playback.length-1&&cohabTapOn(d))cohabTapWait(id,item,timing).then(res);else setTimeout(res,timing.total);});item._reveal=false;}else cohabPushMessage(d,item);}cohabPhoneFactRetryClear(d);rolePhoneInspectionCommit(c,fact,'cohab');if(opt.dailyKind&&c._phoneInspectionFacts&&c._phoneInspectionFacts[fact.key])Object.assign(c._phoneInspectionFacts[fact.key],{dailyKind:opt.dailyKind,dailyDay});save();cohabMaybeSummarize(id,d);if(active)offRender();else if(typeof cur==='function'&&cur().p==='chat'&&cur().id===id)toast((c.remark||c.name)+'已在共同生活里回应，进入共同生活可查看');return true;}
//@@ end
async function cohabPhoneFactRetryMaybe(id){const d=cohabData(id),p=d&&d.phoneFactRetry;if(!p)return false;if(p.retryAt||p.status!=='manual'){delete p.retryAt;p.status='manual';save(500);}return false;}
async function cohabPhoneLoginFinished(wl,c,current,did,unchanged){try{const continuity=unchanged?'本次内容与上次相比没有新增变化。仍要用角色本人身份对眼前的用户说一句新的此刻反应，但禁止复述旧人旧事。':'只针对本次新出现或变化的内容反应，禁止重演上次已经说过的话。',detail=[current,(did||[]).length?'本次实际操作：'+did.join('；'):'本次只查看，没有执行其他操作',continuity,'即使改了备注或执行了其他操作，也不能只汇报操作；还要直接对用户表达至少一句本次登录后的真实想法或态度。'].filter(Boolean).join('\n');await cohabPhoneDeliverFact(c.id,'微信聊天',{label:'完整微信',data:detail},{source:'wechat-login',forceResult:true});}finally{rolePhoneInspectionRelease(wl&&wl.laneToken);}}
//@@ web
async function cohabRunPhoneInspection(id,focus,opt){opt=opt||{};opt._roleActionExecuted=false;opt._roleActionFailed=false;const r=cohabRoot(),c=getC(id),d=cohabData(id),target=cohabPhoneTarget(focus,c);if(!r.enabled||r.paused||r.cid!==id||!c||!d||!cohabTogetherScene(d)||!target){opt._roleActionFailed=true;return false;}if(target==='登录微信'){if(!(S.couple&&S.couple.cid===id&&S.couple.wxLoginAuth&&!wxRealLoginEnabled(id))){opt._roleActionFailed=true;return false;}wxDoLogin(id,{channel:'cohab'});opt._roleActionExecuted=true;return true;}const token=rolePhoneInspectionAcquire('cohab',id,target);if(!token){opt._roleActionFailed=true;return false;}try{const initial=companionRoleProgressSteps(target,companionState());let shown=0,pump=0;if(companionRoleExternalFocus(target)){const show=()=>{if(shown>=initial.length)return;cohabPhoneProgress(id,target,initial[shown++],false);};show();pump=setInterval(show,850);const ok=await companionRolePullLatest(target);clearInterval(pump);if(!ok){opt._roleActionFailed=true;cohabPhoneProgress(id,target,'本次读取失败：'+(_companionRoleReadError||'没有取得新数据'),true);await sleep(900);return false;}}const stages=companionRoleProgressSteps(target,companionRoleDataState());for(const stage of stages.slice(shown)){cohabPhoneProgress(id,target,stage,false);await sleep(companionRoleAllFocus(target)?320:650);}if(rolePhoneLocalScope(target)==='food'&&typeof NorthMarketBusiness!=='undefined')await NorthMarketBusiness.prepareInspection(c);const fd=spyFocusData(id,target);opt._roleActionExecuted=true;cohabPhoneProgress(id,target,'读取完成',true);await sleep(450);cohabPhoneProgress(id,'','',false);const latestChannel=typeof CohabVoice!=='undefined'&&CohabVoice.active(id)?'cohab':roleLatestUserChannel(c,'cohab'),delivered=latestChannel==='online'?await doSpyViewCore(id,true,{intent:true,focus:target,bySheTold:opt.source==='direct-user',forceResult:opt.forceResult===true,readProgress:{shown:stages.length},routeByLatest:false}):await cohabPhoneDeliverFact(id,target,fd,opt);if(!delivered&&d.phoneFactRetry&&!opt.retrying&&!['direct-user','reply-tag'].includes(opt.source))toast('真实数据已读取，未生成回复，结果已保留');return delivered;}catch(_){if(!opt._roleActionExecuted)opt._roleActionFailed=true;return false;}finally{cohabPhoneProgress(id,'','',false);rolePhoneInspectionRelease(token);}}
//@@ private
async function cohabRunPhoneInspection(id,focus,opt){opt=opt||{};const r=cohabRoot(),c=getC(id),d=cohabData(id),target=cohabPhoneTarget(focus,c);if(!r.enabled||r.paused||r.cid!==id||!c||!d||!cohabTogetherScene(d)||!target)return false;if(target==='登录微信'){if(!(S.couple&&S.couple.cid===id&&S.couple.wxLoginAuth&&!wxRealLoginEnabled(id)))return false;wxDoLogin(id,{channel:'cohab'});return true;}const token=rolePhoneInspectionAcquire('cohab',id,target);if(!token)return false;try{const initial=companionRoleProgressSteps(target,companionState());let shown=0,pump=0;if(companionRoleExternalFocus(target)){const show=()=>{if(shown>=initial.length)return;cohabPhoneProgress(id,target,initial[shown++],false);};show();pump=setInterval(show,850);const ok=await companionRolePullLatest(target);clearInterval(pump);if(!ok){cohabPhoneProgress(id,target,'本次读取失败：'+(_companionRoleReadError||'没有取得新数据'),true);await sleep(900);return false;}}const stages=companionRoleProgressSteps(target,companionRoleDataState());for(const stage of stages.slice(shown)){cohabPhoneProgress(id,target,stage,false);await sleep(companionRoleAllFocus(target)?320:650);}if(rolePhoneLocalScope(target)==='food'&&typeof NorthMarketBusiness!=='undefined')await NorthMarketBusiness.prepareInspection(c);const fd=spyFocusData(id,target);cohabPhoneProgress(id,target,'读取完成',true);await sleep(450);cohabPhoneProgress(id,'','',false);const latestChannel=typeof CohabVoice!=='undefined'&&CohabVoice.active(id)?'cohab':roleLatestUserChannel(c,'cohab'),delivered=latestChannel==='online'?await doSpyViewCore(id,true,{intent:true,focus:target,bySheTold:opt.source==='direct-user',forceResult:opt.forceResult===true,readProgress:{shown:stages.length},routeByLatest:false}):await cohabPhoneDeliverFact(id,target,fd,opt);if(!delivered&&d.phoneFactRetry&&!opt.retrying&&!['direct-user','reply-tag'].includes(opt.source))toast('真实数据已读取，未生成回复，结果已保留');return delivered;}catch(_){return false;}finally{cohabPhoneProgress(id,'','',false);rolePhoneInspectionRelease(token);}}
//@@ end
function cohabOnlineMessageTargets(c){const targets=[];S.groups.filter(g=>!c||g.members.includes(c.id)).forEach(g=>targets.push({type:'ai-group',id:g.id,name:g.name||'AI群聊'}));return targets;}
function cohabResolveOnlineMessageTarget(raw,c){const target=String(raw||'').replace(/[「」『』“”"']/g,'').trim(),groups=cohabOnlineMessageTargets(c),compact=target.replace(/\s+/g,'');if(!target||/^(?:微信|手机|给我|我|本人|私聊)$/.test(compact))return{type:'role',id:c.id,name:c.remark||c.name};const exact=groups.filter(x=>x.name===target||String(x.name||'').replace(/\s+/g,'')===compact);if(exact.length===1)return exact[0];if(/^(?:群聊|群里|群)$/.test(compact)&&groups.length===1)return groups[0];return null;}
function cohabDeliverOnlineMessage(c,target,text){text=String(text||'').replace(/\s+/g,' ').trim().slice(0,500);if(!target||!text)return false;const actor=c.remark||c.name,stamp={_cohabOnline:true,_cohabOnlineBy:c.id,_cohabOnlineByName:actor};if(target.type==='role'){const m=Object.assign({role:'assistant',type:'text',content:text,time:Date.now(),id:uid()},stamp);msgs(c.id).push(m);notifyIncoming(c,m);save();if(cur().p==='chat'&&cur().id===c.id)refreshChatMessages(c.id);return true;}if(target.type==='ai-group'){const g=S.groups.find(x=>x.id===target.id);if(!g||!g.members.includes(c.id))return false;const m=Object.assign({senderId:c.id,role:'assistant',type:'text',content:text,time:Date.now(),id:uid()},stamp);g.msgs.push(m);save();gNotify(g,c);if(cur().p==='group'&&cur().id===g.id)render();return true;}return false;}
//@@ web
function cohabApplyOnlineMessageTags(text,c,outcome){let out=String(text||''),delivered=0;out=out.replace(/\[(?:共同生活发消息|线下发消息)\s*[|｜:：]\s*([^\]|｜】]*)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,rawTarget,body)=>{const target=cohabResolveOnlineMessageTarget(rawTarget,c),ok=!!(target&&cohabDeliverOnlineMessage(c,target,body));if(ok)delivered++;roleInterceptDiagnosticAction(outcome,ok);return'';});return{text:out.replace(/\n{3,}/g,'\n\n').trim(),delivered};}
function cohabApplyPhoneTags(text,c,o,opt){
  opt=opt||{};const scheduled=opt.schedule!==false;let out=String(text||''),inspect='';
  /* COHAB_LOCK_UNTIL_V1（2026-10-21 她发现共同生活里锁的 App 没有解锁时间）：共同生活 / 线下的锁定标签也带解锁时间，和聊天同一套 ROLE_LOCK_UNTIL_V1（标签→角色的话→后台问一句→下一个早上7点）。 */const _cohabLockItems=[],_cohabLockBefore=typeof lockUntilSnapshot==='function'?lockUntilSnapshot():null;
  const chooseInspect=found=>{const chosen=!!found&&!inspect;if(chosen)inspect=found;if(!found||!chosen)roleInterceptDiagnosticAction(opt.audit,false);else if(scheduled)roleInterceptDiagnosticAction(opt.audit,true);return chosen;};
  out=out.replace(/\[(?:共同生活查看|线下查看)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,target)=>{chooseInspect(cohabPhoneTarget(target,c));return'';});
  out=out.replace(/\[(?:共同生活锁定|线下锁定)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,arg)=>{const _cl=typeof lockUntilPrepare==='function'?lockUntilPrepare('[锁定|'+arg+']'):null,target=_cl&&_cl.items[0]?_cl.items[0].target:arg;if(_cl&&_cl.items[0])_cohabLockItems.push(_cl.items[0]);roleInterceptDiagnosticAction(opt.audit,companionDispatchRoleByText('lock',target,{scope:'external',actor:c.remark||c.name}));return'';});
  if(_cohabLockItems.length&&_cohabLockBefore&&typeof lockUntilCommit==='function')lockUntilCommit({content:'',items:_cohabLockItems},_cohabLockBefore,c,String(text||''));
  out=out.replace(/\[(?:共同生活解锁|线下解锁)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,target)=>{roleInterceptDiagnosticAction(opt.audit,companionDispatchRoleByText('unlock',target,{scope:'external',actor:c.remark||c.name}));return'';});
  out=out.replace(/\[(?:共同生活限额|线下限额)\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜:：]\s*(\d{1,3})(?:\s*分钟)?\s*[\]】]/g,(_,target,value)=>{const minutes=parseInt(value,10),ok=minutes>=1&&minutes<=720&&companionDispatchRoleByText('limit',target,{minutes,scope:'both',actor:c.remark||c.name});roleInterceptDiagnosticAction(opt.audit,!!ok);return'';});
  out=out.replace(/\[(?:共同生活登录微信|线下登录微信)\s*[\]】]/g,()=>{chooseInspect('登录微信');return'';});
  if(inspect&&scheduled)setTimeout(async()=>{const runOpt={source:'reply-tag'};try{await cohabRunPhoneInspection(c.id,inspect,runOpt);}catch(_){}if(!runOpt._roleActionExecuted)roleInterceptDiagnosticTurnRememberFailure(opt.turn,'共同生活查看或登录动作没有实际执行','动作标签已隐藏，但真实查看或登录被当前状态、权限或读取失败阻止');},700);
  return{text:out.replace(/\n{3,}/g,'\n\n').trim(),inspect};
}
//@@ private
function cohabApplyOnlineMessageTags(text,c){let out=String(text||''),delivered=0;out=out.replace(/\[(?:共同生活发消息|线下发消息)\s*[|｜:：]\s*([^\]|｜】]*)\s*[|｜]\s*([^\]】]+)[\]】]/g,(_,rawTarget,body)=>{const target=cohabResolveOnlineMessageTarget(rawTarget,c);if(target&&cohabDeliverOnlineMessage(c,target,body))delivered++;return'';});return{text:out.replace(/\n{3,}/g,'\n\n').trim(),delivered};}
function cohabApplyPhoneTags(text,c,o,opt){opt=opt||{};let out=String(text||''),inspect='';/* COHAB_LOCK_UNTIL_V1（2026-10-21 她发现共同生活里锁的 App 没有解锁时间）：共同生活 / 线下的锁定标签也带解锁时间，和聊天同一套 ROLE_LOCK_UNTIL_V1（标签→角色的话→后台问一句→下一个早上7点）。 */const _cohabLockItems=[],_cohabLockBefore=typeof lockUntilSnapshot==='function'?lockUntilSnapshot():null;out=out.replace(/\[(?:共同生活查看|线下查看)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,target)=>{if(!inspect)inspect=cohabPhoneTarget(target,c);return'';});out=out.replace(/\[(?:共同生活锁定|线下锁定)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,arg)=>{const _cl=typeof lockUntilPrepare==='function'?lockUntilPrepare('[锁定|'+arg+']'):null,target=_cl&&_cl.items[0]?_cl.items[0].target:arg;if(_cl&&_cl.items[0])_cohabLockItems.push(_cl.items[0]);companionDispatchRoleByText('lock',target,{scope:'external',actor:c.remark||c.name});return'';});if(_cohabLockItems.length&&_cohabLockBefore&&typeof lockUntilCommit==='function')lockUntilCommit({content:'',items:_cohabLockItems},_cohabLockBefore,c,String(text||''));out=out.replace(/\[(?:共同生活解锁|线下解锁)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(_,target)=>{companionDispatchRoleByText('unlock',target,{scope:'external',actor:c.remark||c.name});return'';});out=out.replace(/\[(?:共同生活限额|线下限额)\s*[|｜:：]\s*([^\]|｜】]+)\s*[|｜:：]\s*(\d{1,3})(?:\s*分钟)?\s*[\]】]/g,(_,target,value)=>{const minutes=parseInt(value,10);if(minutes>=1&&minutes<=720)companionDispatchRoleByText('limit',target,{minutes,scope:'both',actor:c.remark||c.name});return'';});out=out.replace(/\[(?:共同生活登录微信|线下登录微信)\s*[\]】]/g,()=>{if(!inspect)inspect='登录微信';return'';});if(inspect&&opt.schedule!==false)setTimeout(()=>cohabRunPhoneInspection(c.id,inspect,{source:'reply-tag'}),700);return{text:out.replace(/\n{3,}/g,'\n\n').trim(),inspect};}
//@@ end
