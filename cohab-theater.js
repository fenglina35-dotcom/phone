(function(){
'use strict';
if(window.__NORTH_COHAB_THEATER__)return;
window.__NORTH_COHAB_THEATER__='v1274-web-cohab-guests-1';

const _guestSummaryBusy=new Set();
const _guestWechatBusy=new Set();
const _guestSummaryRetryTimers=new Map();
const _theaterHostLead=new Map();
const _theaterTurnTargets=new Map();
const _theaterFreeTurns=new Set();
const baseRepairRows=cohabRepairRows;
const baseCohabData=cohabData;
const basePushMessage=cohabPushMessage;
const baseCohabSystem=cohabSystem;
const baseCurrentTurnPrompt=cohabCurrentTurnPrompt;
const baseOffAI=offAI;
const baseOffSay=offSay;
const baseOffReply=offReply;
const baseRenderCohab=renderCohab;
const baseCohabSettingsPanel=cohabSettingsPanel;
const baseOfflineMsgContent=offlineMsgContent;
const baseOfflineSceneTimelineRows=offlineSceneTimelineRows;
const baseRoleInteractionRows=roleInteractionRows;
const baseRoleReplyGapFact=roleReplyGapFact;
const baseRoleReplyTimelinePin=roleReplyTimelinePin;
const baseRoleReplyContinuityPin=roleReplyContinuityPin;
const baseRoleReplyCrossChannelHandoffPrompt=roleReplyCrossChannelHandoffPrompt;
const baseRoleServerPushRecentContext=roleServerPushRecentContext;
const baseRoleDiaryRecentFacts=roleDiaryRecentFacts;

function theaterText(value,max){return String(value==null?'':value).replace(/[\[\]【】|｜\r\n]/g,' ').replace(/\s+/g,' ').trim().slice(0,max||80);}
function theaterActorKind(m){if(!m)return'';if(m.who==='me'||m.actorType==='me')return'me';if(/^(guest|guest2)$/.test(m.who)||/^(guest|guest2)$/.test(m.actorType))return m.who==='guest2'||m.actorType==='guest2'?'guest2':'guest';if(m.who==='extra'||m.actorType==='extra')return'extra';if(m.who==='ta'||m.actorType==='host')return'host';if(m.who==='旁白')return /^(guest|guest2|extra)$/.test(m.actorType||'')?m.actorType:(m.source==='me'?'me':'host');return'';}
function theaterGuestName(g){const c=g&&getC(g.contactId);return theaterText(g&&g.displayName||(c&&(c.remark||c.name))||'微信来客',40);}
function theaterGuestKind(kind){return kind==='guest'||kind==='guest2';}
function theaterGuestEntry(t,kind){return t&&(kind==='guest2'?t.guest2:t.guest);}
function theaterState(d){
  if(!d||typeof d!=='object')return null;
  let t=d.theater;
  if(!t||typeof t!=='object'||Array.isArray(t))t=d.theater={};
  if(typeof t.enabled!=='boolean')t.enabled=false;
  t.hostRelationToUser=theaterText(t.hostRelationToUser,80);
  t.addressTo=['host','guest','guest2','extra','all'].includes(t.addressTo)?t.addressTo:'host';
  t.turn=Math.max(0,+t.turn||0);
  t.hostSupportTurns=Math.max(0,+t.hostSupportTurns||0);
  t.supportBubbleLimit=Math.max(1,Math.min(6,Math.round(+t.supportBubbleLimit||2)));
  if(!t.presence||typeof t.presence!=='object'||Array.isArray(t.presence))t.presence={};
  for(const kind of ['me','host','guest','guest2','extra'])if(typeof t.presence[kind]!=='boolean')t.presence[kind]=true;
  if(Array.isArray(t.guestHistory)){const valid=t.guestHistory.filter(x=>x&&typeof x==='object'),pending=valid.filter(x=>x.status==='pending'),settled=valid.filter(x=>x.status!=='pending').slice(-20);t.guestHistory=[...pending,...settled].slice(-40);}else t.guestHistory=[];
  for(const kind of ['guest','guest2']){const g=t[kind];if(g&&(!g.contactId||!getC(g.contactId)||g.contactId===((S.cohabitation||{}).cid||'')||(kind==='guest2'&&t.guest&&g.contactId===t.guest.contactId)))t[kind]=null;if(t[kind]){t[kind].displayName=theaterGuestName(t[kind]);t[kind].relationToUser=theaterText(t[kind].relationToUser,80);t[kind].relationToHost=theaterText(t[kind].relationToHost,80);t[kind].joinedSeq=Math.max(0,+t[kind].joinedSeq||0);}}
  if(t.extra){
    t.extra.name=theaterText(t.extra.name,30)||'路人A';
    t.extra.persona=theaterText(t.extra.persona,240);
    t.extra.relationToUser=theaterText(t.extra.relationToUser,80);
    t.extra.relationToHost=theaterText(t.extra.relationToHost,80);
    t.extra.joinedSeq=Math.max(0,+t.extra.joinedSeq||0);
  }
  if(t.addressTo==='guest'&&!t.guest)t.addressTo='host';
  if(t.addressTo==='guest2'&&!t.guest2)t.addressTo='host';
  if(t.addressTo==='extra'&&!t.extra)t.addressTo='host';
  return t;
}
function theaterPresent(t,kind){if(!t||!t.enabled)return false;if(theaterGuestKind(kind)&&!theaterGuestEntry(t,kind)||kind==='extra'&&!t.extra)return false;return !t.presence||t.presence[kind]!==false;}
function theaterSupportKinds(t){return['guest','guest2','extra'].filter(kind=>theaterPresent(t,kind));}
function theaterMemberName(id,t,kind){const c=getC(id);if(kind==='me')return S.me&&S.me.name||'我';if(kind==='host')return c&&(c.remark||c.name)||'主角';if(theaterGuestKind(kind)){const g=theaterGuestEntry(t,kind);return g?theaterGuestName(g):'微信来客';}if(kind==='extra')return t&&t.extra?t.extra.name:'临时路人';return'角色';}
function theaterFallbackTarget(t){if(theaterPresent(t,'host'))return'host';const support=theaterSupportKinds(t)[0];return support||'host';}
function theaterSpeaker(d,m,c){
  const t=theaterState(d),kind=theaterActorKind(m);
  if(m&&m.displayNameSnapshot)return theaterText(m.displayNameSnapshot,40);
  if(kind==='me')return S.me&&S.me.name||'我';
  if(theaterGuestKind(kind)){const g=theaterGuestEntry(t,kind);return g?theaterGuestName(g):'微信来客';}
  if(kind==='extra')return t&&t.extra?t.extra.name:'路人A';
  if(kind==='host')return c&&c.remark||c&&c.name||'主角';
  return'现场旁白';
}
function theaterCounterpartTitle(relation,person,fallback){relation=theaterText(relation,80);const female=person&&person.gender==='女',male=person&&person.gender==='男';if(/丈母娘|岳母|岳父|丈人/.test(relation))return female?'儿媳':'女婿';if(/婆婆|公公/.test(relation))return female?'儿媳':male?'女婿':'孩子的伴侣';if(/(?:亲|生)?母亲|妈妈|妈咪/.test(relation))return female?'女儿':male?'儿子':'孩子';if(/(?:亲|生)?父亲|爸爸|爹地/.test(relation))return female?'女儿':male?'儿子':'孩子';return fallback||'';}
/* 关系网：来客关系没填时，按关系网里写好的来，两边都清楚彼此是谁 */
function theaterRelLink(g,host){return typeof relLinkOf==='function'&&g&&g.contactId&&host?relLinkOf(g.contactId,host.id):null;}
function theaterRelTitle(g,host){const l=theaterRelLink(g,host);return l?relView(l,g.contactId).iAmTheir||'':'';}
function theaterRelHostCall(g,host){if(g&&g.relationToHost)return'';const l=theaterRelLink(g,host);return l?relView(l,g.contactId).otherIsMy||'':'';}
function theaterRelToUser(g){if(typeof relInit!=='function'||!g||!g.contactId)return'';const p=relInit().people.find(x=>x.cid===g.contactId);return p&&p.myRel?'是'+(S.me&&S.me.name||'用户')+'的'+p.myRel:'';}
function theaterRelationSummary(c,d){
  const t=theaterState(d);if(!t||!t.enabled)return'';
  const host=c.remark||c.name||'主角',me=S.me&&S.me.name||'用户',status=kind=>theaterPresent(t,kind)?'当前在场':'暂时离场，本轮不能说话、行动或被当作正在现场',lines=['主角：'+host+'（'+status('host')+'）；'+me+'与主角的关系：'+(t.hostRelationToUser||c.relation||'沿用主角现有关系设定')+'。','用户：'+me+'（'+status('me')+'）。'];
  for(const kind of ['guest','guest2']){const g=theaterGuestEntry(t,kind);if(g){const name=theaterGuestName(g),hostTitle=theaterRelHostCall(g,c)||theaterCounterpartTitle(g.relationToHost,c,host);lines.push('微信来客：'+name+'（'+status(kind)+'）；来客在与'+me+'的关系中身份是：'+(g.relationToUser||theaterRelToUser(g)||'未特别设置')+'；来客在与'+host+'的关系中身份是：'+(g.relationToHost||theaterRelTitle(g,c)||'未特别设置')+'；因此从来客自己的角度，主角应称为“'+hostTitle+'”，用户应称为“'+me+'”。');}}
  if(t.extra)lines.push('临时路人：'+t.extra.name+'（'+status('extra')+'）；身份：'+(t.extra.persona||'本场临时人物')+'；路人与'+me+'的关系：'+(t.extra.relationToUser||'陌生人')+'；路人与'+host+'的关系：'+(t.extra.relationToHost||'陌生人')+'。');
  if(typeof relAmongText==='function'){const focus=typeof promptCompact==='function'&&promptCompact('peopleFocus');
    const net=relAmongText([c.id].concat(['guest','guest2'].filter(k=>!focus||theaterPresent(t,k)).map(k=>theaterGuestEntry(t,k)).filter(Boolean).map(g=>g.contactId)));if(net)lines.push('关系网里写好的关系（确定的事实）：\n'+net);}
  return lines.join('\n');
}
function theaterAudienceName(d,targetOverride){const t=theaterState(d),id=Object.keys((S.cohabitation&&S.cohabitation.homes)||{}).find(k=>S.cohabitation.homes[k]===d)||(S.cohabitation||{}).cid,c=getC(id),host=c&&(c.remark||c.name)||'主角',target=targetOverride||_theaterTurnTargets.get(id)||(t&&t.addressTo)||'host';if(!t)return host;if(theaterGuestKind(target)&&theaterPresent(t,target))return theaterGuestName(theaterGuestEntry(t,target));if(target==='extra'&&theaterPresent(t,'extra'))return t.extra.name;if(target==='all')return'当前在场所有人';return host;}

cohabRepairRows=function(rows,kind,base){
  if(kind!=='message')return baseRepairRows(rows,kind,base);
  if(!Array.isArray(rows))return[];
  return rows.map((row,index)=>{if(typeof row==='string'||typeof row==='number')row={text:String(row)};if(!row||typeof row!=='object'||Array.isArray(row))return null;row.text=String(row.text==null?'':row.text).trim();if(!row.text)return null;if(!row.id)row.id=uid();if(!Number.isFinite(+row.time)||+row.time<=0)row.time=base+index;if(!['me','ta','guest','guest2','extra','旁白','日期'].includes(row.who))row.who=row.role==='user'?'me':row.role==='assistant'?'ta':'旁白';if(theaterGuestKind(row.who))row.actorType=row.who;else if(row.who==='extra')row.actorType='extra';else if(row.who==='ta')row.actorType=row.actorType||'host';else if(row.who==='me')row.actorType='me';return row;}).filter(Boolean);
};
function theaterScheduleSummaryRetry(id,t){if(!id||!t||_guestSummaryRetryTimers.has(id))return;const pending=t.guestHistory.filter(x=>x.status==='pending'||x.status==='done'&&x.wechatStatus==='pending');if(!pending.length)return;const due=Math.min(...pending.map(x=>Math.max(Date.now(),+x.retryAt||0))),timer=setTimeout(async()=>{_guestSummaryRetryTimers.delete(id);await cohabTheaterRetrySummaries(id);const d=baseCohabData(id),next=d&&theaterState(d);if(next)theaterScheduleSummaryRetry(id,next);},Math.min(0x7fffffff,Math.max(80,due-Date.now())));_guestSummaryRetryTimers.set(id,timer);}
cohabData=function(id){const d=baseCohabData(id);if(!d)return d;const t=theaterState(d);theaterScheduleSummaryRetry(id,t);return d;};
cohabPushMessage=function(d,m){
  if(!d||!m)return basePushMessage(d,m);
  const id=Object.keys((S.cohabitation&&S.cohabitation.homes)||{}).find(k=>S.cohabitation.homes[k]===d),c=id&&getC(id),t=theaterState(d),kind=theaterActorKind(m);
  if(kind){m.actorType=kind;m.displayNameSnapshot=m.displayNameSnapshot||theaterSpeaker(d,m,c);}
  if(!m.episodeId&&t&&theaterGuestKind(kind)&&theaterGuestEntry(t,kind))m.episodeId=theaterGuestEntry(t,kind).episodeId;
  if(!m.episodeId&&t&&kind==='extra'&&t.extra)m.episodeId=t.extra.episodeId;
  return basePushMessage(d,m);
};
offlineMsgContent=function(m){if(m&&(/^(guest|guest2)$/.test(m.who)||m.who==='extra'))return'['+(m.displayNameSnapshot||'配角')+'说] '+String(m.text||'');if(m&&m.who==='旁白'&&/^(guest|guest2|extra)$/.test(m.actorType||''))return'【'+(m.displayNameSnapshot||'配角')+'的动作：'+m.text+'】';return baseOfflineMsgContent(m);};
cohabSummaryCompletedRounds=function(rows){let waiting=false,n=0;(rows||[]).forEach(m=>{const kind=theaterActorKind(m),mine=kind==='me'||m.who==='旁白'&&m.source==='me',host=kind==='host'||m.who==='旁白'&&m.source!=='me'&&!/^(guest|guest2|extra)$/.test(m.actorType||'');if(mine)waiting=true;else if(host&&waiting){n++;waiting=false;}});return n;};
cohabSummaryTranscript=function(rows,c){const d=cohabData(c&&c.id),call=offSummaryUserCall(c);return(rows||[]).map(m=>{const kind=theaterActorKind(m),who=kind==='me'?call:m.who==='旁白'?'现场旁白（'+theaterSpeaker(d,m,c)+'的动作，只供理解）':kind==='host'?'我':theaterSpeaker(d,m,c);return who+'：'+String(m.text||'').replace(/\s+/g,' ').trim();}).join('\n');};
cohabRecentContext=function(d,c,limit){/* SYNC_ROUNDS_V1：按「线上线下互相同步」轮数带，最多 30000 字，从最新往前装 */let rows=(d&&d.msgs||[]).filter(m=>m&&m.who!=='日期'&&String(m.text||'').trim());rows=rows.slice(-Math.max(1,typeof syncSceneRowCount==='function'&&typeof syncRoundsLimit==='function'?syncSceneRowCount(d,syncRoundsLimit()):(+limit||10)));{let used=0,from=rows.length;for(let i=rows.length-1;i>=0;i--){used+=Math.min(320,String(rows[i].text||'').length)+20;if(used>30000&&from<rows.length)break;from=i;}rows=rows.slice(from);}if(!rows.length)return'';return'\n\n# 最近共同生活现场（隐藏背景，不复制成微信消息）\n'+rows.map((m,i)=>(i+1)+'. ['+(m.who==='旁白'?'现场旁白·':'')+theaterSpeaker(d,m,c)+'] '+String(m.text||'').replace(/\s+/g,' ').trim().slice(0,320)).join('\n')+'\n这些内容只让你记得共同生活里真实发生过什么；每个署名都是独立人物，绝不能把微信来客或临时路人的台词改写成主角自己说过的话。';};

cohabSystem=function(c,o,query){const base=baseCohabSystem.apply(this,arguments),t=theaterState(o);if(!t||!t.enabled)return base;const lead=_theaterHostLead.get(c&&c.id)||'',free=_theaterFreeTurns.has(c&&c.id);return base+'\n\n# 多人剧场当前在场关系（结构化事实）\n'+theaterRelationSummary(c,o)+'\n现场关系栏仅作背景。你与对方的关系以本人人设为先，未写明且有绑定提示时再采用该提示。\n\n# 本次生成的唯一身份（最高优先级）\n- 这次请求只生成主角「'+(c.remark||c.name||'主角')+'」本人。微信来客和临时路人由程序发起另外的独立模型请求，绝不能由你代演。\n- 你的【旁白】只能写主角自己的动作、神态和直接感受到的现场，禁止写“来客的动作”“妈妈的动作”或替配角描写动作。\n- 你的普通台词只能由主角本人说，禁止模仿配角口吻，禁止把配角的台词或第一人称身份塞进主角气泡。\n- '+(free?'用户现在暂时离场。本轮只回应刚刚在场配角说过或做过的内容，不要向用户发问、替用户说话或假装用户仍在现场。':'当前用户主要在对【'+theaterAudienceName(o)+'】说话。若不是对你说，只以主角身份回应已经发生的配角内容，不能抢答或重演被点名者。')+(lead?'\n\n# 本轮已经先发生的配角反应（只能接续，绝不能重演）\n'+lead:'');};
cohabCurrentTurnPrompt=function(c,o,note){const base=baseCurrentTurnPrompt(c,o,note),t=theaterState(o),lead=t&&t.enabled?_theaterHostLead.get(c&&c.id)||'':'',free=_theaterFreeTurns.has(c&&c.id);return t&&t.enabled?base+'\n'+(free?'【本轮为用户暂离后的手动自由对话】只由主角本人回应本轮在场配角，完成这一轮后停止。':'【本轮明确说话对象】'+theaterAudienceName(o)+'。每个角色只能说自己的话。')+(lead?'\n【本轮配角已先独立回应】\n'+lead+'\n现在只由主角本人接着反应，不得复述或代演配角。':''):base;};

offlineSceneTimelineRows=function(c,o,limit,opt){
  if(!(opt&&opt.kind==='cohab')&&o!==((S.cohabitation&&S.cohabitation.homes)||{})[c&&c.id])return baseOfflineSceneTimelineRows(c,o,limit,opt);
  opt=opt||{};const rows=(o&&o.msgs||[]).filter(m=>m&&m.who!=='日期'&&String(m.text||'').trim()),pending=opt.current===false?-1:offlinePendingStart(rows),base=Math.max(0,+o.startedAt||+o.phaseAt||0),kind='cohab',label='共同生活';
  return rows.slice(-Math.max(1,+limit||1)).map((m,index)=>{const narration=m.who==='旁白',actor=theaterActorKind(m),source=narration?label+'旁白':label+'现场',speaker=actor==='me'?'user':actor==='host'?'assistant':'event',who=narration?'现场旁白·'+theaterSpeaker(o,m,c):theaterSpeaker(o,m,c),absoluteIndex=Math.max(0,rows.length-Math.max(1,+limit||1))+index,time=+m.time||base+absoluteIndex+1;return{key:kind+':'+String(m.id||absoluteIndex),time,order:absoluteIndex,source,speaker,role:speaker,who,text:String(m.text||'').replace(/\s+/g,' ').trim().slice(0,320),current:pending>=0&&absoluteIndex>=pending&&speaker==='user'};});
};
roleInteractionRows=function(c){
  if(!c)return[];const rows=[];(msgs(c.id)||[]).forEach(m=>{if(!m||m.type==='sys'||m._callTranslationOf)return;const text=String(msgToText(m)||'').replace(/\s+/g,' ').trim(),at=msgClearTime(m);if(!text||!at)return;rows.push({at,channel:m._call?'call':'online',session:m._call?String(m._cs||''):'',role:m.role==='user'?'user':'assistant',who:m.role==='user'?(S.me.name||'用户'):(c.remark||c.name||'角色'),text:text.slice(0,500)});});const home=S.cohabitation&&S.cohabitation.homes&&S.cohabitation.homes[c.id],base=Math.max(1,+((home&&home.startedAt)||(home&&home.phaseAt))||Date.now()-Math.max(1000,(home&&home.msgs||[]).length+100));(home&&home.msgs||[]).forEach((m,index)=>{if(!m||m.who==='日期')return;const text=String(m.text||'').replace(/\s+/g,' ').trim(),at=+m.time||base+index;if(!text)return;const kind=theaterActorKind(m),role=kind==='me'?'user':kind==='host'?'assistant':'event';rows.push({at,channel:'cohab',session:'',role,who:m.who==='旁白'?'现场旁白·'+theaterSpeaker(home,m,c):theaterSpeaker(home,m,c),text:text.slice(0,500)});});return rows.sort((a,b)=>a.at-b.at);
};
function theaterRowWho(c,row){if(row&&row.who)return row.who;return row&&row.role==='user'?(S.me&&S.me.name||'用户'):(c.remark||c.name||'角色');}
roleReplyGapFact=function(c,now){const rows=roleReplyTimelineRows(c,80).filter(x=>x&&/^(user|assistant)$/.test(x.role||'')),last=rows[rows.length-1],lastUser=[...rows].reverse().find(x=>x.role==='user');if(!lastUser)return null;if(last&&last.role==='assistant')return{gap:Math.max(0,(+now||Date.now())-lastUser.at),proactive:true,current:lastUser,unified:lastUser.channel!=='online'||rows.some(x=>x.channel!=='online')};let at=rows.lastIndexOf(lastUser);if(at<=0)return null;let start=at;for(let i=at-1;i>=0;i--){const x=rows[i];if(x.role==='user'&&lastUser.at-x.at<3*60000){start=i;continue;}break;}const previous=rows[start-1];if(!previous)return null;return{gap:Math.max(0,lastUser.at-previous.at),current:lastUser,previous,unified:lastUser.channel!=='online'||previous.channel!=='online'};};
roleReplyTimelinePin=function(c){if(!S.settings.timeAware)return'';const rows=roleReplyTimelineRows(c,10);if(!rows.length)return'';const unified=typeof roleCrossChannelOn==='function'?roleCrossChannelOn(c):typeof offlineWechatLiveOn==='function'&&offlineWechatLiveOn(),silence=roleReplyGapFact(c,Date.now()),silenceLine=silence&&silence.proactive?'\n对方距最近一次真实发言已经【'+conversationGapExact(silence.gap)+'】；这是主动联系时判断是否久未回复的唯一时长。':'',crossLine=unified?'\n微信、电话和共同生活已经按真实时间合并。微信气泡之间即使隔了很多小时，只要中间在线下或电话里有互动，就绝不能说对方失联、消失或很久没理你；'+(typeof promptCompact==='function'&&promptCompact('handoff')?'保留实际进展，换话题后不强行回到旧事。':'必须记得并承接最近那个渠道真实发生的内容。')+'':'';return'\n【最近跨渠道真实时间线（只供内部判断，不要逐条复述）】\n'+rows.map((m,i)=>'['+fmtDT(m.at)+']['+(m.channel==='cohab'?'共同生活':m.channel==='call'?'电话':'微信')+']['+theaterRowWho(c,m)+']'+(i?'[距上一条'+conversationGapExact(Math.max(0,m.at-rows[i-1].at))+']':'')+' '+String(m.text||'').slice(0,90)).join('\n')+silenceLine+crossLine+'\n每个署名都是独立人物，不能把来客台词归给主角。';};
roleReplyContinuityPin=function(c,now,opt){if(!c)return'';now=+now||Date.now();opt=opt||{};const synced=typeof roleCrossChannelOn==='function'?roleCrossChannelOn(c):typeof offlineWechatLiveOn!=='function'||offlineWechatLiveOn();let all=roleInteractionRows(c).filter(x=>x&&x.at<=now);if(!synced)all=all.filter(x=>opt.channel==='cohab'?x.channel==='cohab':x.channel!=='cohab');let rows=all.slice(-8);if(synced){const anchorChannel=opt.channel==='cohab'?'online':'cohab',anchor=roleRecentChannelRounds(all,anchorChannel,1,14),seen=new Set();rows=[...anchor,...rows].sort((a,b)=>a.at-b.at).filter(x=>{const key=[x.at,x.channel,x.role,x.who,x.text].join('|');if(seen.has(key))return false;seen.add(key);return true;});}if(!rows.length)return'';return'\n【本轮发送前连续性核对（只供内部思考，绝不能照抄或汇报）】\n'+rows.map(x=>(S.settings.timeAware!==false?'['+fmtDT(x.at)+']':'')+'['+(x.channel==='cohab'?'共同生活':x.channel==='call'?'电话':'微信')+']['+theaterRowWho(c,x)+'] '+x.text.slice(0,180)).join('\n')+'\n回复前核对最近真实进度；每个署名都是独立人物，不能交换说话人、替来客说话或把来客说过的话记成自己说过。'+(synced&&typeof promptCompact==='function'&&promptCompact('handoff')?'换场景不等于换话题。延续最近的情绪、约定、正在做的事和未说完的话，不重新寒暄。对方明确换话题就跟随，事实以最新进展为准，不重答旧问题。':'当前问题优先，禁止重答旧问题。')+(typeof rolePreciseTimePrompt==='function'?rolePreciseTimePrompt(c,now):'');};
roleReplyCrossChannelHandoffPrompt=function(c,now){const handoff=roleReplyCrossChannelHandoff(c,now);if(!handoff)return'';return'\n【本轮是从线下回到微信后的第一条（最高优先级）】\n当前微信消息到来前，共同生活或电话里有过更新：\n'+handoff.between.map(x=>(typeof S!=='undefined'&&S.settings&&S.settings.timeAware===false?'':'['+fmtDT(x.at)+']')+'['+(x.channel==='cohab'?'共同生活':'电话')+']['+theaterRowWho(c,x)+'] '+x.text.slice(0,220)).join('\n')+'\n'+(typeof promptCompact==='function'&&promptCompact('handoff')?'从最后一轮接着聊，结合上文理解简短回复；明确换话题时跟随；':'先承接已经发生的状态再回复当前微信；')+'每个署名都是独立人物，来客台词不能冒充成你说过的话。输出仍是你本人的普通微信消息，不复制线下气泡或旁白。';};
roleServerPushRecentContext=function(c){if(!c)return'';const lines=[],live=roleOnlineLiveStateText(c),timeOn=S.settings.timeAware!==false,away=timeOn?initiativeAwayPrompt(c):'';if(live)lines.push(live);if(away)lines.push('[离开原因与联系逻辑]'+away.trim());const rows=roleInteractionRows(c),online=rows.filter(x=>x.channel==='online').slice(-40),cohab=rows.filter(x=>x.channel==='cohab').slice(-12),latestCall=[...rows].reverse().find(x=>x.channel==='call'),call=latestCall?rows.filter(x=>x.channel==='call'&&(!latestCall.session||x.session===latestCall.session)).slice(-10):[],selected=online.concat(call,cohab).sort((a,b)=>a.at-b.at);selected.forEach(x=>{const where=x.channel==='cohab'?'共同生活':x.channel==='call'?'电话·已发生':'微信';lines.push((timeOn?fmtDT(x.at)+' ':'')+'['+where+']'+theaterRowWho(c,x)+'：'+x.text);});const care=recentMealProgressPrompt(c);if(care)lines.push(care);if(call.length)lines.push('[电话连续性] 电话内容已经发生并处理，禁止逐句重答。');if(cohab.length)lines.push('[共同生活连续性] 每个署名都是独立人物；来客和路人的话不能算作主角自己的台词。');const continuity=roleReplyContinuityPin(c,Date.now());if(continuity)lines.push(continuity.trim());const usage=rolePhoneAuthoritativeUsageContext(c);if(usage)lines.push(usage.trim());const photoPref=rolePhotoFrequencyContext(c);if(photoPref)lines.push(photoPref);lines.push('[最新用户发言渠道] '+(roleLatestUserChannel(c,'online')==='cohab'?'共同生活':'线上微信或电话')+'。');lines.push(roleServerPushConversationBoundary(c));return lines.join('\n').slice(-8000);};
roleDiaryRecentFacts=function(c,start,end){const rows=[];(msgs(c.id)||[]).forEach(m=>{const at=+m.time||+m.ts||0;if(!m||at<start||at>=end||m.type==='sys'||m._callTranslationOf)return;const text=String(msgToText(m)||'').replace(/\s+/g,' ').trim();if(!text)return;const source=m._call?(m._ck==='video'?'视频通话':'语音通话'):'微信',who=m.role==='user'?S.me.name:(c.remark||c.name);rows.push({at,text:'['+source+']['+who+'] '+text.slice(0,260)});});const home=S.cohabitation&&S.cohabitation.homes&&S.cohabitation.homes[c.id];(home&&home.msgs||[]).forEach(m=>{const at=+m.time||0;if(!m||at<start||at>=end||m.who==='日期')return;const text=String(m.text||'').replace(/\s+/g,' ').trim();if(!text)return;rows.push({at,text:'[共同生活]['+(m.who==='旁白'?'现场旁白·':'')+theaterSpeaker(home,m,c)+'] '+text.slice(0,260)});});return rows.sort((a,b)=>a.at-b.at).slice(-36).map(x=>fmtDT(x.at)+' '+x.text).join('\n');};

function theaterTranscript(d,c,fromSeq,toSeq,limit){return(d.msgs||[]).filter(m=>m&&m.who!=='日期'&&+m.cohabSeq>=(+fromSeq||0)&&(!toSeq||+m.cohabSeq<=toSeq)&&String(m.text||'').trim()).slice(-Math.max(8,+limit||36)).map(m=>'['+(m.who==='旁白'?'旁白·':'')+theaterSpeaker(d,m,c)+'] '+String(m.text||'').replace(/\s+/g,' ').trim().slice(0,420)).join('\n');}
function theaterGuestSummaryValid(text){text=String(text||'').replace(/\s+/g,' ').trim();return Array.from(text).length>=45&&text.includes('我')&&!/系统|提示词|作为AI|旁白|剧本/.test(text);}
async function cohabTheaterGuestWechat(id,episode,memory){
  if(!episode||episode.status!=='done'||episode.wechatStatus==='sent'||_guestWechatBusy.has(episode.episodeId))return episode&&episode.wechatStatus==='sent';
  const guest=getC(episode.contactId),host=getC(id);if(!guest||!host){episode.wechatStatus='unavailable';save();return false;}
  const list=msgs(guest.id);if(list.some(m=>m&&m._cohabGuestExitEpisodeId===episode.episodeId)){episode.wechatStatus='sent';episode.wechatAt=episode.wechatAt||Date.now();save();return true;}
  const me=S.me&&S.me.name||'用户',hostName=host.remark||host.name,hostCall=theaterCounterpartTitle(episode.relationToHost,host,hostName),recent=list.filter(m=>m&&m.type!=='sys'&&String(msgToText(m)||'').trim()).slice(-10).map(m=>({role:m.role==='user'?'user':'assistant',content:String(msgToText(m)||'').replace(/\s+/g,' ').trim().slice(0,320)})),remember=String(memory||((summaryList(guest).find(x=>x&&x.cohabGuestEpisodeId===episode.episodeId)||{}).text)||'').trim();
  const system='你就是微信角色「'+(guest.remark||guest.name)+'」本人。你刚从'+me+'与'+hostName+'的共同生活多人剧场离场。你在与'+me+'的关系中身份是“'+(episode.relationToUser||'未特别设置')+'”，主角'+hostName+'是你的“'+hostCall+'”。下面的退场记忆是你亲历后已经保存的真实记忆，必须分清谁说了什么。现在回到你与'+me+'的微信，根据这段记忆和你们最近的微信上下文，由你自己决定语气，主动发一条自然的普通文字消息。只写你本人会发送的一条微信，不写旁白、动作、标题、系统说明、角色名、引号、JSON、标签或第二条消息；不要说自己不记得。'+perspRule(guest);
  const request=[{role:'system',content:system},...recent,{role:'user',content:'【刚完成的共同生活来客退场记忆】\n'+remember+'\n请发出离场后的这一条微信。'}],opt={aux:guest.model==='aux',routeIndex:roleChatRouteIndex(guest),max:280,temp:.62,complete:true,allowSessionModel:true};
  _guestWechatBusy.add(episode.episodeId);try{let raw=await chatAPI(request,opt),text=trimSentence(cleanReply(roleVisibleEnvelopeText(raw)).replace(/\s*\n+\s*/g,' ').trim(),220);if(!text){raw=await chatAPI([...request,{role:'assistant',content:String(raw||'')},{role:'user',content:'上一版没有形成可发送的普通文字。只返回角色本人离场后会发给我的一条微信正文，不要其他格式。'}],Object.assign({},opt,{temp:.45}));text=trimSentence(cleanReply(roleVisibleEnvelopeText(raw)).replace(/\s*\n+\s*/g,' ').trim(),220);}if(!text)throw new Error('来客退场微信为空');const message={role:'assistant',type:'text',content:text,time:Date.now(),id:uid(),_cohabGuestExitEpisodeId:episode.episodeId};list.push(message);episode.wechatStatus='sent';episode.wechatAt=message.time;episode.wechatMessageId=message.id;episode.wechatError='';episode.retryAt=0;await persistWechatMessagesNow();notifyIncoming(guest,message);refreshChatMessages(guest.id);return true;}catch(e){episode.wechatStatus='pending';episode.retryAt=Date.now()+5*60000;episode.wechatError=String(e&&e.message||e||'退场微信生成失败').slice(0,120);save();const d=baseCohabData(id),t=d&&theaterState(d);if(t)theaterScheduleSummaryRetry(id,t);return false;}finally{_guestWechatBusy.delete(episode.episodeId);}
}
async function cohabTheaterSummarizeEpisode(id,episode){
  if(!episode||!['pending','done'].includes(episode.status)||_guestSummaryBusy.has(episode.episodeId))return false;const d=baseCohabData(id),host=getC(id),guest=getC(episode.contactId);if(!d||!host||!guest){episode.status='unavailable';save();return false;}theaterState(d);const existing=summaryList(guest).find(x=>x&&x.cohabGuestEpisodeId===episode.episodeId);if(existing){episode.status='done';episode.summaryId=existing.id||'';episode.wechatStatus=episode.wechatStatus||'pending';save();return cohabTheaterGuestWechat(id,episode,existing.text);}const transcript=theaterTranscript(d,host,episode.joinedSeq,episode.leftSeq,48);if(!transcript){episode.status='empty';save();return true;}_guestSummaryBusy.add(episode.episodeId);try{const me=S.me&&S.me.name||'用户',hostName=host.remark||host.name,hostCall=theaterCounterpartTitle(episode.relationToHost,host,hostName),rule='你就是微信角色「'+(guest.remark||guest.name)+'」本人。你刚作为来客参与了'+me+'与主角'+hostName+'的共同生活剧场。你的关系资料：你在与'+me+'的关系中身份是“'+(episode.relationToUser||'未特别设置')+'”，你在与'+hostName+'的关系中身份是“'+(episode.relationToHost||'未特别设置')+'”。【固定人物称呼】从你自己的关系视角，主角是你的“'+hostCall+'”，用户叫“'+me+'”；写记忆时优先使用这两个称呼，界面昵称“'+hostName+'”只用于识别人，不能拿昵称替代关系称呼。把你在场期间亲眼看见、亲耳听见、亲自说过或做过的重要内容整理成一段第一人称长期记忆。“我”只能指你自己；必须分清'+me+'、'+hostCall+'和其他人物。不能写入你入场前或离场后的事，不能猜测别人内心，不能把别人的台词写成自己说过。普通动作和环境省略。写80到260个中文字，一整段，不要标题、列表、旁白、系统说明或JSON。',messages=[{role:'system',content:rule+perspRule(guest)},{role:'user',content:transcript}];let raw=await chatAPI(messages,{aux:guest.model==='aux',routeIndex:roleChatRouteIndex(guest),max:560,temp:.2,complete:true,allowSessionModel:true}),text=trimSentence(cleanReply(roleVisibleEnvelopeText(raw)).replace(/\s*\n+\s*/g,' ').trim(),360);if(!theaterGuestSummaryValid(text)){raw=await chatAPI([...messages,{role:'assistant',content:raw||''},{role:'user',content:'上一版视角、人物归属或称呼不合格。只按原记录重写成角色本人第一人称的一整段记忆；称主角为“'+hostCall+'”，称用户为“'+me+'”，准确写清谁对谁说了什么，不得把主角或用户的话写成“我说”。'}],{aux:guest.model==='aux',routeIndex:roleChatRouteIndex(guest),max:560,temp:.08,complete:true,allowSessionModel:true});text=trimSentence(cleanReply(roleVisibleEnvelopeText(raw)).replace(/\s*\n+\s*/g,' ').trim(),360);}if(!theaterGuestSummaryValid(text))throw new Error('来客退场总结格式不合格');const item={id:uid(),time:ymd(Date.now())+' · 共同生活来客',ts:Date.now(),text:'【共同生活来客·'+hostCall+'】'+text,imp:4,cohabGuestEpisodeId:episode.episodeId};summaryList(guest).push(item);try{pruneSummaries(guest);}catch(_){}episode.status='done';episode.summaryId=item.id;episode.summaryAt=Date.now();episode.wechatStatus='pending';await saveNowAsync();toast((guest.remark||guest.name)+'已记住这次共同生活');return await cohabTheaterGuestWechat(id,episode,item.text);}catch(e){episode.retryAt=Date.now()+5*60000;episode.error=String(e&&e.message||e||'总结失败').slice(0,120);save();theaterScheduleSummaryRetry(id,theaterState(d));return false;}finally{_guestSummaryBusy.delete(episode.episodeId);}
}
async function cohabTheaterRetrySummaries(id){const d=baseCohabData(id),t=d&&theaterState(d);if(!t)return;for(const episode of t.guestHistory){if(Date.now()<+(episode.retryAt||0))continue;if(episode.status==='pending')await cohabTheaterSummarizeEpisode(id,episode);else if(episode.status==='done'&&episode.wechatStatus==='pending')await cohabTheaterGuestWechat(id,episode);}}
window.cohabTheaterRetrySummaries=cohabTheaterRetrySummaries;

async function cohabTheaterDismissGuest(id,reason,kind){kind=kind==='guest2'?'guest2':'guest';const d=cohabData(id),t=theaterState(d),g=t&&theaterGuestEntry(t,kind);if(!g)return false;const name=theaterGuestName(g);t[kind]=null;t.presence[kind]=true;if(t.addressTo===kind)t.addressTo=theaterFallbackTarget(t);if(!g.joinedSeq||!g.joinedAt){save();if(cohabSceneActive())render();toast(name+' 已移出待演名单');return true;}const episode={episodeId:g.episodeId,contactId:g.contactId,displayName:name,relationToUser:g.relationToUser,relationToHost:g.relationToHost,joinedSeq:g.joinedSeq,leftSeq:+d.msgSeq||0,joinedAt:g.joinedAt,leftAt:Date.now(),reason:theaterText(reason,60),status:'pending',retryAt:0};t.guestHistory.push(episode);theaterState(d);if(typeof relAfterScene==='function'){const rows=(d.msgs||[]).slice(-40);setTimeout(()=>{relAfterScene(id,rows,'多人剧场');relAfterScene(g.contactId,rows,'多人剧场');},2000);}/* 剧场散了，两个人各自回头看看关系有没有变 */cohabPushNotice(d,name+' 已离开多人剧场，正在整理自己的微信记忆',{kind:'theater-exit',key:'theater-exit:'+episode.episodeId,time:episode.leftAt});save();if(cohabSceneActive())render();cohabTheaterSummarizeEpisode(id,episode);return true;}
window.cohabTheaterDismissGuest=cohabTheaterDismissGuest;
function cohabTheaterDismissExtra(id,reason){const d=cohabData(id),t=theaterState(d),x=t&&t.extra;if(!x)return false;t.extra=null;t.presence.extra=true;if(t.addressTo==='extra')t.addressTo=theaterFallbackTarget(t);if(x.joinedSeq&&x.joinedAt)cohabPushNotice(d,x.name+' 已离开多人剧场'+(reason?' · '+theaterText(reason,40):''),{kind:'theater-exit',key:'theater-extra-exit:'+x.episodeId,time:Date.now()});else toast(x.name+' 已移出待演名单');save();if(cohabSceneActive())render();return true;}
window.cohabTheaterDismissExtra=cohabTheaterDismissExtra;
function cohabTheaterPresence(id,kind,present,reason){const d=cohabData(id),t=theaterState(d);if(!d||!t||!t.enabled||!['me','host','guest','guest2','extra'].includes(kind))return false;if(theaterGuestKind(kind)&&!theaterGuestEntry(t,kind)||kind==='extra'&&!t.extra)return false;present=present===true||String(present)==='true';if(theaterPresent(t,kind)===present)return true;t.presence[kind]=present;const name=theaterMemberName(id,t,kind),text=present?name+' 回到多人剧场':name+' 暂时离场'+(reason?' · '+theaterText(reason,40):'');cohabPushNotice(d,text,{kind:present?'theater-return':'theater-away',key:'theater-presence:'+kind+':'+Date.now(),time:Date.now()});if(!present&&t.addressTo===kind){t.addressTo=theaterFallbackTarget(t);t.addressAway={kind,fallback:t.addressTo};}if(present&&t.addressAway&&t.addressAway.kind===kind){if(t.addressTo===t.addressAway.fallback)t.addressTo=kind;t.addressAway=null;}save();if(cohabSceneActive())render();toast(present?name+' 已回到现场':name+' 已暂时离场');return true;}
window.cohabTheaterPresence=cohabTheaterPresence;
async function cohabTheaterToggle(id){const d=cohabData(id),t=theaterState(d);if(!t)return;t.enabled=!t.enabled;if(!t.enabled){t.presence={me:true,host:true,guest:true,guest2:true,extra:true};await cohabTheaterDismissGuest(id,'多人剧场已关闭','guest');await cohabTheaterDismissGuest(id,'多人剧场已关闭','guest2');cohabTheaterDismissExtra(id,'多人剧场已关闭');}else{t.presence={me:true,host:true,guest:true,guest2:true,extra:true};const now=Date.now();for(const [index,kind] of ['guest','guest2'].entries()){const g=theaterGuestEntry(t,kind);if(g&&!g.joinedSeq){g.joinedSeq=(+d.msgSeq||0)+1;g.joinedAt=now+index;cohabPushNotice(d,theaterGuestName(g)+' 已进入多人剧场',{kind:'theater-enter',key:'theater-enter:'+g.episodeId,time:g.joinedAt});}}if(t.extra&&!t.extra.joinedSeq){t.extra.joinedSeq=(+d.msgSeq||0)+1;t.extra.joinedAt=now+2;t.extra._announced=true;cohabPushNotice(d,t.extra.name+' 已进入多人剧场',{kind:'theater-enter',key:'theater-enter:'+t.extra.episodeId,time:now+2});}}save();if(cohabSceneActive())render();else openOfflineMenu();toast(t.enabled?'多人剧场已开启':'多人剧场已关闭，只保留你和主角');}
window.cohabTheaterToggle=cohabTheaterToggle;
function cohabTheaterAddress(id,value){const d=cohabData(id),t=theaterState(d);if(!t)return;t.addressAway=null;t.addressTo=['host','guest','guest2','extra','all'].includes(value)?value:theaterFallbackTarget(t);if(t.addressTo!=='all'&&!theaterPresent(t,t.addressTo))t.addressTo=theaterFallbackTarget(t);{const rows=(d.msgs||[]).filter(m=>m&&m.who!=='日期'),start=offlinePendingStart(rows);if(start>=0)rows.slice(start).forEach(m=>{if(theaterActorKind(m)==='me'&&m.who!=='旁白'&&m.addressTo){m.addressTo=t.addressTo;m.addressNameSnapshot=theaterAudienceName(d,t.addressTo);}});}/* 先打字、再选对谁说、再点让TA回：以点回复时选的人为准 */{const sel=typeof document!=='undefined'&&typeof document.querySelector==='function'&&document.querySelector('.cohab-theater-target select');if(sel&&sel.value!==t.addressTo&&[...sel.options].some(o=>o.value===t.addressTo))sel.value=t.addressTo;}save();offNarrationDecorate();}
window.cohabTheaterAddress=cohabTheaterAddress;
function theaterPresenceButtons(id,t,kind){const here=theaterPresent(t,kind);return t.enabled?`<button class="minibtn" onclick="closeModal();cohabTheaterPresence('${id}','${kind}',${here?'false':'true'})">${here?'暂时离场':'回到现场'}</button>`:'';}

function cohabTheaterOpen(id){const d=cohabData(id),c=getC(id),t=theaterState(d);if(!d||!c||!t)return;const contacts=(S.contacts||[]).filter(x=>x&&!x.deleted&&!x.blocked&&x.id!==id),g=t.guest,x=t.extra,bubbleOptions=[1,2,3,4,5,6].map(n=>`<option value="${n}" ${t.supportBubbleLimit===n?'selected':''}>${n} 条</option>`).join('');openModal(`<h3>共同生活多人剧场</h3><div class="hint">本场固定一名主角，最多两名微信来客和一名临时路人。关系按来客自己的身份填写：例如填“主角的丈母娘”，来客视角会把主角称作“女婿”。关闭后停止配角生成，但历史来客和路人的署名仍会保留；所有气泡继续使用共同生活原有模板。</div><div class="section"><div class="it"><span>多人剧场<small style="display:block;color:#888;margin-top:3px">关闭后只剩你和主角；来客总结记忆后会发来一条微信</small></span><span class="sw ${t.enabled?'on':''}" onclick="closeModal();cohabTheaterToggle('${id}')"></span></div></div><div class="field"><label>配角单次最多气泡</label><select id="ct_support_bubbles">${bubbleOptions}</select><small style="display:block;color:#888;margin-top:5px">动作和台词合计；例如4条可由角色按现场组合成2条动作＋2句话</small></div><div class="field"><label>你与主角 ${esc(c.remark||c.name)} 的关系</label><input id="ct_host_rel" maxlength="80" value="${esc(t.hostRelationToUser||c.relation||'')}" placeholder="例如：夫妻、恋人、朋友、室友"></div><h3 style="font-size:16px;margin-top:18px">微信来客</h3>${g?`<div class="section"><div class="it"><span>${esc(theaterGuestName(g))}<small style="display:block;color:#888;margin-top:3px">当前在场 · 退场后总结自己的记忆并发来一条微信</small></span><button class="minibtn" onclick="closeModal();cohabTheaterDismissGuest('${id}','手动请离')">请离</button></div></div><div class="field"><label>来客在我这里的身份（来客自身）</label><input id="ct_guest_me" maxlength="80" value="${esc(g.relationToUser)}"></div><div class="field"><label>来客在主角这里的身份（来客自身）</label><input id="ct_guest_host" maxlength="80" value="${esc(g.relationToHost)}"></div>`:`${contacts.length?`<div class="field"><label>选择一名现有微信角色</label><select id="ct_guest_id">${contacts.map(v=>`<option value="${esc(v.id)}">${esc(v.remark||v.name)}</option>`).join('')}</select></div><div class="field"><label>来客在我这里的身份（来客自身）</label><input id="ct_guest_me" maxlength="80" placeholder="例如：我的妈妈、朋友、同事"></div><div class="field"><label>来客在主角这里的身份（来客自身）</label><input id="ct_guest_host" maxlength="80" placeholder="例如：主角的丈母娘、好友、同事"></div>`:'<div class="empty" style="padding:18px">没有可邀请的其他微信角色</div>'}`}<h3 style="font-size:16px;margin-top:18px">临时路人</h3>${x?`<div class="section"><div class="it"><span>${esc(x.name)}<small style="display:block;color:#888;margin-top:3px">${esc(x.persona||'临时人物')}</small></span><button class="minibtn" onclick="closeModal();cohabTheaterDismissExtra('${id}','手动请离')">请离</button></div></div>`:''}<div class="field"><label>名字</label><input id="ct_extra_name" maxlength="30" value="${esc(x&&x.name||'')}" placeholder="例如：周医生、路人A"></div><div class="field"><label>身份和性格</label><textarea id="ct_extra_persona" rows="2" maxlength="240" placeholder="例如：值班医生，冷静专业，不说废话">${esc(x&&x.persona||'')}</textarea></div><div class="field"><label>路人在我这里的身份</label><input id="ct_extra_me" maxlength="80" value="${esc(x&&x.relationToUser||'')}" placeholder="例如：第一次见面"></div><div class="field"><label>路人在主角这里的身份</label><input id="ct_extra_host" maxlength="80" value="${esc(x&&x.relationToHost||'')}" placeholder="例如：主角的同事"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="cohabTheaterSave('${id}')">保存设置</button></div>`);}
window.cohabTheaterOpen=cohabTheaterOpen;
function theaterGuestEditor(id,t,contacts,kind,index){const g=theaterGuestEntry(t,kind),suffix=kind==='guest2'?'2':'',status=theaterPresent(t,kind)?'当前在场':'暂时离场',used=new Set(['guest','guest2'].filter(k=>k!==kind).map(k=>theaterGuestEntry(t,k)&&theaterGuestEntry(t,k).contactId).filter(Boolean)),available=contacts.filter(c=>!used.has(c.id));if(g)return `<div class="section"><div class="it"><span>${esc(theaterGuestName(g))}<small style="display:block;color:#888;margin-top:3px">${status} · 请离后才总结记忆并发微信</small></span><span class="cohab-theater-member-actions">${theaterPresenceButtons(id,t,kind)}<button class="minibtn" onclick="closeModal();cohabTheaterDismissGuest('${id}','手动请离','${kind}')">请离</button></span></div></div><div class="field"><label>来客 ${index} 在我这里的身份</label><input id="ct_guest${suffix}_me" maxlength="80" value="${esc(g.relationToUser)}"></div><div class="field"><label>来客 ${index} 在主角这里的身份</label><input id="ct_guest${suffix}_host" maxlength="80" value="${esc(g.relationToHost)}"></div>`;return available.length?`<div class="field"><label>来客 ${index}</label><select id="ct_guest${suffix}_id"><option value="">不邀请</option>${available.map(v=>`<option value="${esc(v.id)}">${esc(v.remark||v.name)}</option>`).join('')}</select></div><div class="field"><label>来客 ${index} 在我这里的身份</label><input id="ct_guest${suffix}_me" maxlength="80" placeholder="例如：我的妈妈、朋友、同事"></div><div class="field"><label>来客 ${index} 在主角这里的身份</label><input id="ct_guest${suffix}_host" maxlength="80" placeholder="例如：主角的丈母娘、好友、同事"></div>`:`<div class="empty" style="padding:12px 18px">没有更多可邀请的微信角色</div>`;}
// THEATER_CAST_ROUTES_V1 — 主角复用共同生活设置，其他配置随当前入场人物保存。
function theaterRouteFields(c,d,t){
  const host=cohabSettings(d);
  const rows=[['host','主角',c.remark||c.name],['guest','来客一',t.guest&&t.guest.displayName],['guest2','来客二',t.guest2&&t.guest2.displayName],['extra','临时路人',t.extra&&t.extra.name]];
  return '<h3>发言路线与模型</h3><div class="hint">主角与共同生活设置同步。配角可单独选择，离场后请离再换人会重置。不会更改微信设置。</div>'+rows.map(([key,label,name])=>{
    const main=key==='host',item=main?host:t[key]||{},guest=theaterGuestKind(key);
    const routes=main?['follow']:guest?['follow','reply']:['reply'];
    const models=main?['role']:guest?['role','reply']:['reply'];
    const select=(type,values,selected,caption)=>`<select style="min-width:0;width:100%" aria-label="${label}${type==='route'?'路线':'模型'}" id="ct_${type}_${key}">${values.map(v=>`<option value="${v}" ${selected===v?'selected':''}>${esc(v==='reply'?'跟随主角':caption(v))}</option>`).join('')}</select>`;
    return `<div class="field"><label>${label}${name?' · '+esc(name):''}</label><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${select('route',routes.concat(['0','1','2','3']),item.replyApiRoute,cohabApiRouteLabel)}${select('model',models.concat(['main','aux']),item.replyModel,cohabModelLabel)}</div></div>`;
  }).join('');
}
function theaterSaveRoutes(d,t,value){
  for(const key of ['host','guest','guest2','extra']){
    const route=value('ct_route_'+key),model=value('ct_model_'+key);
    if(!route||!model)continue;
    const item=key==='host'?cohabSettings(d):t[key];
    if(!item)continue;
    if(['follow','reply','0','1','2','3'].includes(route))item.replyApiRoute=route;
    if(['role','reply','main','aux'].includes(model))item.replyModel=model;
  }
}
function theaterActorRoute(id,d,t,kind){
  const item=t[kind]||{},guest=kind!=='extra'&&getC(item.contactId),route=item.replyApiRoute,model=item.replyModel;
  const routeIndex=/^[0-3]$/.test(route)?Number(route):guest&&route!=='reply'?roleChatRouteIndex(guest):cohabReplyRouteIndex(d);
  const aux=model==='aux'||model!=='main'&&(guest&&model!=='reply'?guest.model==='aux':cohabReplyAux(getC(id),d));
  return {routeIndex,aux,theaterModelSelected:!guest||['reply','main','aux'].includes(model)};
}
window.cohabTheaterActorRoute=theaterActorRoute;
cohabTheaterOpen=function(id){
  const d=cohabData(id),c=getC(id),t=theaterState(d);if(!d||!c||!t)return;
  const contacts=(S.contacts||[]).filter(x=>x&&!x.deleted&&!x.blocked&&x.id!==id),x=t.extra,bubbleOptions=[1,2,3,4,5,6].map(n=>`<option value="${n}" ${t.supportBubbleLimit===n?'selected':''}>${n} 条</option>`).join(''),status=kind=>theaterPresent(t,kind)?'当前在场':'暂时离场';
  const stage=t.enabled?`<h3 style="font-size:16px;margin-top:18px">现场成员</h3><div class="section"><div class="it"><span>${esc(S.me&&S.me.name||'我')}<small style="display:block;color:#888;margin-top:3px">${status('me')}</small></span>${theaterPresenceButtons(id,t,'me')}</div><div class="it"><span>${esc(c.remark||c.name)}<small style="display:block;color:#888;margin-top:3px">${status('host')}</small></span>${theaterPresenceButtons(id,t,'host')}</div></div>`:'';
  const extra=x?`<div class="section"><div class="it"><span>${esc(x.name)}<small style="display:block;color:#888;margin-top:3px">${status('extra')} · ${esc(x.persona||'临时人物')}</small></span><span class="cohab-theater-member-actions">${theaterPresenceButtons(id,t,'extra')}<button class="minibtn" onclick="closeModal();cohabTheaterDismissExtra('${id}','手动请离')">请离</button></span></div></div>`:'';
  const wechatOn=!!(t.guest||t.guest2||t.wechatGuestsEnabled);
  openModal(`<h3>共同生活多人剧场</h3><div class="hint">本场固定一名主角，最多两名微信来客和一名临时路人。微信来客开关关闭时，可以只添加临时路人，保存不会再强制带入任何微信角色。暂时离场保留人物；“请离”才会整理该来客的记忆。</div><div class="section"><div class="it"><span>多人剧场<small style="display:block;color:#888;margin-top:3px">关闭后只剩你和主角；正式请离的微信来客会总结记忆并发来一条微信</small></span><span class="sw ${t.enabled?'on':''}" onclick="closeModal();cohabTheaterToggle('${id}')"></span></div></div>${stage}<div class="field"><label>配角单次最多气泡</label><select id="ct_support_bubbles">${bubbleOptions}</select><small style="display:block;color:#888;margin-top:5px">动作和台词合计；例如4条可由角色按现场组合成2条动作＋2句话</small></div><div class="field"><label>你与主角 ${esc(c.remark||c.name)} 的关系</label><input id="ct_host_rel" maxlength="80" value="${esc(t.hostRelationToUser||c.relation||'')}" placeholder="例如：夫妻、恋人、朋友、室友"></div><h3 style="font-size:16px;margin-top:18px">微信来客</h3><label class="it" style="margin-bottom:8px"><span>本次加入微信来客<small style="display:block;color:#888">关闭后可只保存临时路人；已有来客请单独点“请离”</small></span><input id="ct_wechat_enabled" type="checkbox" ${wechatOn?'checked':''}></label>${theaterGuestEditor(id,t,contacts,'guest',1)}${theaterGuestEditor(id,t,contacts,'guest2',2)}<h3 style="font-size:16px;margin-top:18px">临时路人</h3>${extra}<div class="field"><label>名字</label><input id="ct_extra_name" maxlength="30" value="${esc(x&&x.name||'')}" placeholder="例如：周医生、路人A"></div><div class="field"><label>身份和性格</label><textarea id="ct_extra_persona" rows="2" maxlength="240" placeholder="例如：值班医生，冷静专业，不说废话">${esc(x&&x.persona||'')}</textarea></div><div class="field"><label>路人在我这里的身份</label><input id="ct_extra_me" maxlength="80" value="${esc(x&&x.relationToUser||'')}" placeholder="例如：第一次见面"></div><div class="field"><label>路人在主角这里的身份</label><input id="ct_extra_host" maxlength="80" value="${esc(x&&x.relationToHost||'')}" placeholder="例如：主角的同事"></div>${theaterRouteFields(c,d,t)}<div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="cohabTheaterSave('${id}')">保存设置</button></div>`);
};
window.cohabTheaterOpen=cohabTheaterOpen;
function cohabTheaterSave(id){const d=cohabData(id),c=getC(id),t=theaterState(d);if(!d||!c||!t)return;const value=x=>{const el=document.getElementById(x);return el?el.value:''},wechatToggle=document.getElementById('ct_wechat_enabled'),wechatEnabled=!!(wechatToggle&&wechatToggle.checked);t.wechatGuestsEnabled=wechatEnabled;t.supportBubbleLimit=Math.max(1,Math.min(6,Math.round(+value('ct_support_bubbles')||t.supportBubbleLimit||2)));t.hostRelationToUser=theaterText(value('ct_host_rel'),80);for(const kind of ['guest','guest2']){const suffix=kind==='guest2'?'2':'',existing=theaterGuestEntry(t,kind);if(existing){existing.relationToUser=theaterText(value('ct_guest'+suffix+'_me'),80);existing.relationToHost=theaterText(value('ct_guest'+suffix+'_host'),80);continue;}if(!wechatEnabled)continue;const gid=value('ct_guest'+suffix+'_id'),guest=getC(gid),duplicate=['guest','guest2'].some(k=>theaterGuestEntry(t,k)&&theaterGuestEntry(t,k).contactId===gid);if(guest&&gid!==id&&!duplicate){const joinedAt=t.enabled?Date.now()+(kind==='guest2'?1:0):0;t[kind]={episodeId:uid(),contactId:gid,displayName:guest.remark||guest.name,relationToUser:theaterText(value('ct_guest'+suffix+'_me'),80),relationToHost:theaterText(value('ct_guest'+suffix+'_host'),80),joinedSeq:t.enabled?(+d.msgSeq||0)+1:0,joinedAt};if(t.enabled)cohabPushNotice(d,theaterGuestName(t[kind])+' 已进入多人剧场',{kind:'theater-enter',key:'theater-enter:'+t[kind].episodeId,time:joinedAt});}}
  const extraName=theaterText(value('ct_extra_name'),30),extraPersona=theaterText(value('ct_extra_persona'),240);if(extraName){if(!t.extra){const joinedAt=t.enabled?Date.now():0;t.extra={episodeId:uid(),joinedSeq:t.enabled?(+d.msgSeq||0)+1:0,joinedAt};}t.extra.name=extraName;t.extra.persona=extraPersona;t.extra.relationToUser=theaterText(value('ct_extra_me'),80);t.extra.relationToHost=theaterText(value('ct_extra_host'),80);if(t.enabled&&!t.extra._announced){t.extra._announced=true;cohabPushNotice(d,t.extra.name+' 已进入多人剧场',{kind:'theater-enter',key:'theater-enter:'+t.extra.episodeId,time:t.extra.joinedAt});}}else if(t.extra)cohabTheaterDismissExtra(id,'已从设置中移除');theaterSaveRoutes(d,t,value);save();closeModal();if(cohabSceneActive())render();toast('多人剧场设置已保存');}
window.cohabTheaterSave=cohabTheaterSave;

function theaterActorPrompt(id,kind,current,preceding){const d=cohabData(id),host=getC(id),t=theaterState(d),isGuest=theaterGuestKind(kind),entry=isGuest?theaterGuestEntry(t,kind):t.extra,actor=isGuest&&entry?getC(entry.contactId):null;if(!d||!host||!t||!entry)return null;const name=isGuest?theaterGuestName(entry):entry.name,me=S.me&&S.me.name||'用户',hostName=host.remark||host.name,hostCall=(isGuest&&theaterRelHostCall(entry,host))||theaterCounterpartTitle(entry.relationToHost,host,hostName),persona=isGuest?((actor.persona||'')+traitDesc(actor)):(entry.persona||'按当前身份自然反应'),memory=isGuest?topSummaries(typeof promptCompact==='function'&&promptCompact('castFocus')?(summaryList(actor)||[]).filter(x=>x&&(!x.expiresAt||x.expiresAt>=Date.now())):summaryList(actor),6).map(x=>'· '+summaryCleanText(actor,x.text)).join('\n'):'',limit=t.supportBubbleLimit,scene=theaterTranscript(d,host,Math.max(0,(+d.msgSeq||0)-36),0,24),lead=String(preceding||'').trim();return{actor,entry,name,messages:[{role:'system',content:'你就是共同生活多人剧场中的'+(isGuest?'微信来客':'临时路人')+'「'+name+'」，不是主角'+hostName+'，也不是'+me+'。\n你的身份与性格：'+(persona||'按已有性格自然表现')+(actor&&typeof roleBindingHint==='function'?'\n以人设中明确写出的双方关系为准。'+roleBindingHint(actor):'')+'\n你在与'+me+'的关系中身份是：'+(entry.relationToUser||(isGuest&&theaterRelToUser(entry))||'未特别设置')+'。你在与主角'+hostName+'的关系中身份是：'+(entry.relationToHost||(isGuest&&theaterRelTitle(entry,host))||'未特别设置')+'。从你自己的关系视角，主角应称为“'+hostCall+'”，用户应称为“'+me+'”；界面昵称只用来识别人，不能把关系弄反。'+(isGuest&&actor&&typeof relPromptFor==='function'?relPromptFor(actor,typeof current==='string'?current:String(current&&(current.text||current.content)||''),{present:[host.id],castIds:typeof promptCompact==='function'&&promptCompact('castFocus')?[host.id,t.guest&&t.guest.contactId,t.guest2&&t.guest2.contactId].filter(Boolean):[]}):'')+(memory?'\n你自己的相关微信对话总结：\n'+memory:'')+'\n本次请求只生成你自己，不能替主角或用户说话，也不能描写他们的动作。不能控制共同生活状态、手机、家电、行程或发送微信，也不能输出记忆标签。'+(typeof promptCompact==='function'&&promptCompact('castFocus')?'按自己的性格、关系和亲历反应，勿模仿主角。配角不抢戏，主角已说话时台词总字数不能超过主角。至少一项可见反应；':'主角永远是中心，主角已说话时你的台词总字数不能超过主角。程序已明确安排你在本轮作出一次可见反应，bubbles至少1项；')+'动作和台词合计最多'+limit+'个气泡，每项只能是你自己的一个动作或一句话，数量和组合由你按现场决定。主角沉默时你仍可简短说话，按自己的身份自然回应。\n只输出一个JSON对象：{"bubbles":[{"type":"action","text":"你自己的第三人称动作"},{"type":"speak","text":"你自己说的一句话"}],"leave":false}。bubbles为1到'+limit+'项。旧格式{"action":"动作","speak":"台词","leave":false}也可识别。想自然退场时leave写true。不要Markdown或解释。'},{role:'user',content:'当前在场关系：\n'+theaterRelationSummary(host,d)+'\n当前现场：\n'+scene+(lead?'\n\n本轮在你之前已经独立发生的内容：\n'+lead+'\n只能接着反应，不能复述或冒充上一个角色。':'')+'\n本轮用户主要在对【'+theaterAudienceName(d)+'】说话。请只决定你自己的反应。'}]};}
const baseTheaterActorPrompt=theaterActorPrompt;
/* THEATER_GUEST_INTERCEPT_V1（2026-11-02 她说：单独约会、线上都正常，只有多人剧场请求直接失败，诊断写「已拦截纯英文回复」，而「查看上一轮拦截内容」里什么都没有）：
   来客/路人的提示词里没有任何语言要求，说外语的来客会整段只写外文，被纯英文拦截挡掉；来客请求又没带拦截记录，挡掉的正文无处可查。
   现在：提示词要求用简体中文，外语台词后面括号附中文翻译；来客请求挂上主角的「共同生活」拦截记录，被挡时能在共同生活设置里查看。 */
const theaterLangPrompt=theaterActorPrompt;
theaterActorPrompt=function(id,kind,current,preceding){const plan=theaterLangPrompt(id,kind,current,preceding);if(!plan)return plan;plan.messages[0].content+='\n【语言】动作和台词都用简体中文写。人设里说外语的，台词可以说外语，但同一句后面必须用括号附上中文翻译，例如：Good morning.（早上好。）；不能整段只有外文。';return plan;};
theaterActorPrompt=function(id,kind,current,preceding){const plan=baseTheaterActorPrompt(id,kind,current,preceding);if(!plan)return plan;plan.messages[0].content+='\n【leave字段规则】leave=true只表示你自然地暂时离场，人物、关系和历史不会被删除，之后可以被请回。';if(_theaterFreeTurns.has(id)){plan.messages[0].content+='\n【本轮特殊状态】用户已经暂时离场。你只能和仍在场的主角或其他配角自然互动，不能向用户说话、替用户行动或假装用户还在现场。本轮结束后程序会停住，不要自行续写下一轮。';plan.messages[1].content+='\n【最高优先级】这是用户离场后手动触发的一轮自由对话。只完成你自己这一轮，并直接承接已经在场角色的话。';}return plan;};
function theaterBubble(type,text){type=/^(?:action|动作|旁白)$/i.test(String(type||''))?'action':'speak';if(typeof roleInternalControlLine==='function'&&roleInternalControlLine(text))return null;text=theaterText(text,type==='action'?80:100);return text?{type,text}:null;}
function theaterParseActor(raw,maxBubbles){const limit=Math.max(1,Math.min(6,Math.round(+maxBubbles||2))),visible=roleVisibleEnvelopeText(raw),source=String(visible||raw||'').trim();let data=null,bubbles=[];try{const hit=source.match(/\{[\s\S]*\}/);data=JSON.parse(hit?hit[0]:source);}catch(_){}if(data&&typeof data==='object'){const list=Array.isArray(data.bubbles)?data.bubbles:Array.isArray(data.items)?data.items:[];list.forEach(item=>{if(item&&typeof item==='object'){const bubble=theaterBubble(item.type||item.kind||item.role,item.text||item.content);if(bubble)bubbles.push(bubble);}else{const bubble=theaterBubble('speak',item);if(bubble)bubbles.push(bubble);}});if(!bubbles.length){const action=theaterBubble('action',data.action),speak=theaterBubble('speak',data.speak||data.text);if(action)bubbles.push(action);if(speak)bubbles.push(speak);}return{bubbles:bubbles.slice(0,limit),leave:data.leave===true||String(data.leave).toLowerCase()==='true'};}{const loose=theaterLooseBubbles(source).map(b=>theaterBubble(b.type,b.text)).filter(Boolean);if(loose.length)return{bubbles:loose.slice(0,limit),leave:/"leave"\s*:\s*true/.test(source)};}const leave=/\[(?:退场|离场)\]|(?:我先走了|我该走了)/.test(source),plain=source.replace(/```(?:json)?/gi,'').replace(/```/g,'').replace(/\[(?:退场|离场)\]/g,'').split(/\n+/).map(x=>x.trim()).filter(x=>x&&!/^(?:不发言|保持安静|沉默|无)$/.test(x));plain.forEach(line=>{const action=(line.match(/^[【\[（(]([^】\]）)]{1,80})[】\]）)]$/)||[])[1],bubble=theaterBubble(action?'action':'speak',action||line);if(bubble)bubbles.push(bubble);});return{bubbles:bubbles.slice(0,limit),leave};}
const baseTheaterParseActor=theaterParseActor;
theaterParseActor=function(raw,maxBubbles){const out=baseTheaterParseActor(raw,maxBubbles),text=(out.bubbles||[]).map(x=>x.text).join(' ')+' '+String(roleVisibleEnvelopeText(raw)||raw||'');if(!out.leave&&/(?:(?:我先|我去|我得|我要).{0,24}(?:离开|出去|做饭|买菜).{0,36}(?:一会儿?|待会儿?|等会儿?).{0,16}(?:回来|再来)|你们.{0,18}等我.{0,24}(?:回来|再来))/.test(text))out.leave=true;return out;};
function theaterPendingUserTurn(d){const rows=(d&&d.msgs||[]).filter(m=>m&&m.who!=='日期'),start=offlinePendingStart(rows);if(start<0)return null;for(let i=rows.length-1;i>=start;i--){const m=rows[i];if(theaterActorKind(m)==='me'&&m.who!=='旁白'&&m.addressTo)return m;}return null;}
function theaterTurnTarget(d,t,note){const pending=!note&&theaterPendingUserTurn(d),saved=String(pending&&pending.addressTo||''),target=['host','guest','guest2','extra','all'].includes(saved)?saved:t.addressTo;return{target,pending};}
function theaterTurnActorKind(t,target){if(!t||!t.enabled)return'';if(theaterGuestKind(target)&&theaterPresent(t,target))return target;if(target==='extra'&&theaterPresent(t,'extra'))return'extra';const available=theaterSupportKinds(t);if(!available.length)return'';t.turn++;return available[(t.turn-1)%available.length];}
/* 本轮谁接话：被点名的配角排第一，其余在场的配角（两位微信来客、路人）都排上，不再一轮只轮到一个 */
function theaterTurnOrder(t,target){if(!t||!t.enabled)return[];const kinds=theaterSupportKinds(t);if(!kinds.length)return[];if((theaterGuestKind(target)||target==='extra')&&kinds.includes(target))return[target,...kinds.filter(k=>k!==target)];t.turn++;const shift=(t.turn-1)%kinds.length;return[...kinds.slice(shift),...kinds.slice(0,shift)];}
/* 「对谁说」以屏幕上看到的为准 */
function theaterSyncAddressFromUI(id){const sel=typeof document!=='undefined'&&typeof document.querySelector==='function'&&document.querySelector('.cohab-theater-target select');if(!sel||!sel.value)return;const d=cohabData(id),t=theaterState(d);if(t&&sel.value!==t.addressTo)cohabTheaterAddress(id,sel.value);}
function theaterTurnText(items,d,c){return(items||[]).map(m=>'['+theaterSpeaker(d,m,c)+(m.who==='旁白'?'的动作':'说')+'] '+String(m.text||'').replace(/\s+/g,' ').trim()).filter(x=>x.trim()).join('\n');}
/* 模型的 JSON 里台词带了没转义的引号（比如 那声"妈"）时 JSON.parse 会失败，按一条条 {"type","text"} 抠出来，不把整段 JSON 当成一句话 */
function theaterLooseBubbles(source){source=String(source||'');const out=[];let m;const a=/\{\s*"(?:type|kind|role)"\s*:\s*"([^"]{1,12})"\s*,\s*"(?:text|content)"\s*:\s*"([\s\S]*?)"\s*\}(?=\s*(?:,|\]))/g,b=/\{\s*"(?:text|content)"\s*:\s*"([\s\S]*?)"\s*,\s*"(?:type|kind|role)"\s*:\s*"([^"]{1,12})"\s*\}(?=\s*(?:,|\]))/g;
  while((m=a.exec(source)))out.push({at:m.index,type:m[1],text:m[2]});while((m=b.exec(source)))out.push({at:m.index,type:m[2],text:m[1]});
  return out.sort((x,y)=>x.at-y.at).map(x=>({type:/^(?:action|动作|旁白|narration)$/i.test(x.type)?'action':'speak',text:x.text.replace(/\\n/g,'\n').replace(/\\"/g,'"').trim()})).filter(x=>x.text);}
/* 动作和台词分错了：没有「她/他/名字」、带「我/你」的是台词；以「她/他/名字」开头、不带引号和「我」的长句是动作；动作里夹着引号说的话拆成一句台词 */
function theaterFixBubbles(bubbles,name){const out=[],nm=String(name||'').trim(),third=new RegExp('^(?:她|他'+(nm?'|'+nm.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'):'')+')');
  (bubbles||[]).forEach(b=>{if(!b||!b.text)return;const text=(typeof roleVoiceEnvelope==='function'?roleVoiceEnvelope(b.text,'text'):String(b.text)).trim();if(!text)return;
    if(typeof sceneNarrationParts==='function'&&text.includes('【')){
      const parts=sceneNarrationParts(text);
      if(parts.some(p=>p.type==='action')){
        for(const p of parts)if(p.text.trim())out.push({type:p.type,text:p.text.trim()});
        return;
      }
    }
    if(b.type==='action'){const q=text.match(/[“"「]([^”"」]{2,})[”"」]/);if(q&&/[说道问喊笑]\s*[：:，,]?\s*[“"「]/.test(text)){const act=text.replace(q[0],'').replace(/[：:，,]\s*$/,'').trim();if(act)out.push({type:'action',text:act});out.push({type:'speak',text:q[1]});return;}
      if(!/[她他它]/.test(text)&&!(nm&&text.includes(nm))&&/[我你咱]/.test(text)){out.push({type:'speak',text});return;}}
    else if(third.test(text)&&!/[“"「]/.test(text)&&!/[我咱]/.test(text)&&text.length>12){out.push({type:'action',text});return;}
    out.push({type:b.type,text});});return out;}
function theaterRawActor(raw){const source=String(raw||'');let data=null;try{data=JSON.parse(source.replace(/^\s*```(?:json)?\s*/i,'').replace(/\s*```\s*$/,''));}catch(_){}if(data&&Array.isArray(data.bubbles)&&data.bubbles.every(b=>b&&typeof b.text==='string'))return {bubbles:data.bubbles.filter(b=>b.text.trim()).map(b=>({type:/^(?:action|动作|旁白|narration)$/i.test(String(b.type||''))?'action':'speak',text:b.text})),leave:data.leave===true};const loose=theaterLooseBubbles(source);if(loose.length)return {bubbles:loose,leave:/"leave"\s*:\s*true/.test(source)};return {bubbles:modelUnfilteredLines(source).map(text=>({type:'speak',text})),leave:false};}
/* THEATER_GUEST_BUDGET_V1（2026-10-30 她说：多人剧场里除了主角，其他角色回复总是秒失败，线上却正常）：其他角色的输出上限只有 240 左右，gemini-2.5-pro 这类先思考的模型思考就用完了；现在和主角回复用同一个上限。 */
async function cohabTheaterActorItems(id,kind,current,maxSpeak,preceding){const rawOutput=typeof modelOutputUnfiltered==='function'&&modelOutputUnfiltered();const plan=theaterActorPrompt(id,kind,current,preceding);if(!plan)return{items:[],leave:false};const d=cohabData(id),t=theaterState(d),routeActor=plan.actor||getC(id),audit=typeof roleInterceptDiagnosticTurn==='function'?roleInterceptDiagnosticTurn(getC(id),'cohab',null,'多人剧场 · '+plan.name):null,selection=theaterActorRoute(id,d,t,kind),requestOpt={...selection,max:Math.max(240,t.supportBubbleLimit*120,typeof offlineReplyBudget==='function'?offlineReplyBudget('',routeActor,selection.routeIndex):0),temp:.72,complete:!rawOutput,unfilteredOutput:rawOutput,allowSessionModel:true,theaterActor:true,roleReplyLanguageGuard:true,cohabDiagnostic:{hostId:id,kind,actorName:plan.name},roleInterceptAudit:audit,roleInterceptStage:'多人剧场 · '+plan.name};let raw='',out={bubbles:[],leave:false};try{raw=await offlineForegroundRequest(()=>chatAPI(plan.messages,requestOpt),requestOpt);out=rawOutput?theaterRawActor(raw):theaterParseActor(raw,t.supportBubbleLimit);if(!rawOutput&&!out.bubbles.length){raw=await offlineForegroundRequest(()=>chatAPI([...plan.messages,{role:'assistant',content:String(raw||'')},{role:'user',content:'上一版没有生成可显示内容。仍只扮演你自己，至少返回1个动作或台词气泡，严格输出JSON。'}],Object.assign({},requestOpt,{temp:.64})),requestOpt);out=rawOutput?theaterRawActor(raw):theaterParseActor(raw,t.supportBubbleLimit);}out.bubbles=theaterFixBubbles(out.bubbles,plan.name);}catch(e){if(audit&&typeof roleInterceptDiagnosticTurnFailure==='function')roleInterceptDiagnosticTurnFailure(audit,e,{reason:String(e&&e.message||e||'请求失败')});if(e&&e.code==='OFFLINE_RESUME_CANCELLED')throw e;return{items:[],leave:false};}const entry=theaterGuestKind(kind)?theaterGuestEntry(t,kind):t.extra;if(!entry)return{items:[],leave:false};let speakLeft=maxSpeak===0?80:Math.max(0,+maxSpeak||0);const now=Date.now(),common={source:kind,actorType:kind,actorId:theaterGuestKind(kind)?entry.contactId:entry.episodeId,displayNameSnapshot:plan.name,episodeId:entry.episodeId},items=[];out.bubbles.forEach((bubble,index)=>{if(bubble.type==='action')items.push(Object.assign({id:uid(),who:'旁白',text:rawOutput?bubble.text:Array.from(bubble.text).slice(0,80).join(''),time:now+index},common));else if(rawOutput||speakLeft>0){const text=rawOutput?bubble.text:Array.from(bubble.text).slice(0,Math.min(80,speakLeft)).join('');if(text){speakLeft-=Array.from(text).length;items.push(Object.assign({id:uid(),who:kind,text,time:now+index},common));}}});const shown=rawOutput?items:items.slice(0,t.supportBubbleLimit);if(audit&&typeof roleInterceptDiagnosticTurnFinish==='function')roleInterceptDiagnosticTurnFinish(audit,shown.map(x=>x.text).join('\n'),{delivered:shown.length>0});return{items:shown,leave:out.leave};}
async function theaterRevealActorItems(id,d,t,actor){let shown=0;const list=actor.items||[];for(let i=0;i<list.length;i++){const item=list[i];if(!_off||_off.id!==id||_off.mode!=='cohab'){/* 离开时没点出来的台词直接收进记录 */for(let j=i;j<list.length;j++)cohabPushMessage(d,list[j]);save();return shown;}const timing=offRevealTiming(item);Object.defineProperties(item,{_reveal:{value:true,writable:true,configurable:true},_revealStep:{value:timing.step,writable:true,configurable:true}});cohabPushMessage(d,item);shown++;save();offRender();await new Promise(resolve=>{if(i<list.length-1&&typeof cohabTapOn==='function'&&cohabTapOn(d))cohabTapWait(id,item,timing).then(resolve);else setTimeout(resolve,timing.total);});/* 点一下出一句：微信来客和路人也一样 */item._reveal=false;}if(actor.leave)t.pendingNaturalLeave=t.activeActor;return shown;}
async function theaterFinishNaturalLeave(id,t){const leave=t.pendingNaturalLeave;t.pendingNaturalLeave='';if(theaterGuestKind(leave)||leave==='extra')cohabTheaterPresence(id,leave,false,'角色说自己暂时离开');}

offAI=async function(note){if(!_off||_off.mode!=='cohab')return baseOffAI(note);const id=_off.id,d=cohabData(id),t=theaterState(d);if(!t.enabled)return baseOffAI(note);const turn=theaterTurnTarget(d,t,note),target=turn.target;if(target!=='all'&&!theaterPresent(t,target)){const name=turn.pending&&turn.pending.addressNameSnapshot||'所选配角';toast(name+' 已不在场，本轮不会改由其他角色回答');return;}_theaterTurnTargets.set(id,target);try{const c=getC(id),current=offCurrentInput(d,note),kind=theaterTurnActorKind(t,target),supportFirst=kind&&(theaterGuestKind(target)||target==='extra');if(!kind){t.activeActor='host';try{return await baseOffAI(note);}finally{t.activeActor='';if(_off&&_off.id===id&&_off.mode==='cohab')offRender();}}
  if(supportFirst){let lead='';_off.busy=true;t.activeActor=kind;offRender();try{const actor=await cohabTheaterActorItems(id,kind,current,80,'');await theaterRevealActorItems(id,d,t,actor);lead=theaterTurnText(actor.items,d,c);}finally{if(_off&&_off.id===id){t.activeActor='host';offRender();}}if(!_off||_off.id!==id||_off.mode!=='cohab')return;if(lead)_theaterHostLead.set(id,lead);try{await baseOffAI(note);}finally{_theaterHostLead.delete(id);await theaterFinishNaturalLeave(id,t);if(_off&&_off.id===id)_off.busy=false;t.activeActor='';if(_off&&_off.id===id&&_off.mode==='cohab')offRender();}return;}
  const before=+d.msgSeq||0;t.activeActor='host';await baseOffAI(note);if(!_off||_off.id!==id||_off.mode!=='cohab'||!t.enabled)return;const hostRows=(d.msgs||[]).filter(m=>+m.cohabSeq>before&&theaterActorKind(m)==='host');if(!hostRows.length){t.activeActor='';offRender();return;}const hostChars=hostRows.filter(m=>m.who==='ta').reduce((n,m)=>n+Array.from(String(m.text||'')).length,0);_off.busy=true;t.activeActor=kind;offRender();try{const actor=await cohabTheaterActorItems(id,kind,current,hostChars,theaterTurnText(hostRows,d,c));await theaterRevealActorItems(id,d,t,actor);await theaterFinishNaturalLeave(id,t);}finally{if(_off&&_off.id===id){_off.busy=false;t.activeActor='';offRender();}}}finally{_theaterTurnTargets.delete(id);}};
offAI=async function(note){
  if(!_off||_off.mode!=='cohab')return baseOffAI(note);
  const id=_off.id,d=cohabData(id),t=theaterState(d);if(!t.enabled)return baseOffAI(note);
  if(!theaterPresent(t,'me')){toast('你已暂时离场；点“让TA们继续”只生成一轮，或先回到现场');return;}
  if(!note)theaterSyncAddressFromUI(id);
  const turn=theaterTurnTarget(d,t,note);let target=turn.target;
  /* 被点名的人暂时离场：不再整轮没人说话，改成对在场的人说 */
  if(target!=='all'&&!theaterPresent(t,target)){const name=turn.pending&&turn.pending.addressNameSnapshot||theaterMemberName(id,t,target);target='all';if(!theaterPresent(t,'host')&&!theaterSupportKinds(t).length){toast('现场没有可回应的角色');return;}toast(name+' 暂时离场，改由在场的人接话');}
  const hostHere=theaterPresent(t,'host');
  _theaterTurnTargets.set(id,target);
  try{
    const c=getC(id),current=offCurrentInput(d,note),order=theaterTurnOrder(t,target),first=order[0],supportFirst=!!first&&(theaterGuestKind(target)||target==='extra')&&first===target;
    let lead='';
    /* 在场的配角每一轮都各说一次，后说的能看到前面的人刚说了什么 */
    const runSupports=async(kinds,maxSpeak)=>{for(const kind of kinds){if(!_off||_off.id!==id||_off.mode!=='cohab'||!t.enabled)return false;if(!theaterPresent(t,kind))continue;_off.busy=true;t.activeActor=kind;offRender();const actor=await cohabTheaterActorItems(id,kind,current,maxSpeak,lead);await theaterRevealActorItems(id,d,t,actor);const part=theaterTurnText(actor.items,d,c);if(part)lead+=(lead?'\n':'')+part;await theaterFinishNaturalLeave(id,t);}return true;};
    if(!hostHere){
      if(!order.length){toast('现场没有可回应的角色');return;}
      await runSupports(order,80);return;
    }
    if(!order.length){t.activeActor='host';try{return await baseOffAI(note);}finally{t.activeActor='';if(_off&&_off.id===id&&_off.mode==='cohab')offRender();}}
    if(supportFirst){
      if(!await runSupports([first],80))return;
      if(_off&&_off.id===id){t.activeActor='host';offRender();}
      if(!_off||_off.id!==id||_off.mode!=='cohab')return;
      const hostBefore=+d.msgSeq||0;
      if(lead)_theaterHostLead.set(id,lead);
      try{await baseOffAI(note);}finally{_theaterHostLead.delete(id);}
      if(!_off||_off.id!==id||_off.mode!=='cohab'||!t.enabled)return;
      const hostText=theaterTurnText((d.msgs||[]).filter(m=>+m.cohabSeq>hostBefore&&theaterActorKind(m)==='host'),d,c);if(hostText)lead+=(lead?'\n':'')+hostText;
      await runSupports(order.slice(1),80);
      if(_off&&_off.id===id)_off.busy=false;
      return;
    }
    const before=+d.msgSeq||0;t.activeActor='host';await baseOffAI(note);
    if(!_off||_off.id!==id||_off.mode!=='cohab'||!t.enabled)return;
    const hostRows=(d.msgs||[]).filter(m=>+m.cohabSeq>before&&theaterActorKind(m)==='host');
    if(!hostRows.length){t.activeActor='';offRender();return;}
    const hostChars=hostRows.filter(m=>m.who==='ta').reduce((n,m)=>n+Array.from(String(m.text||'')).length,0);
    lead=theaterTurnText(hostRows,d,c);
    await runSupports(order,hostChars);
  }catch(e){if(!e||e.code!=='OFFLINE_RESUME_CANCELLED')throw e;}finally{_theaterTurnTargets.delete(id);if(_off&&_off.id===id){_off.busy=false;t.activeActor='';offRender();}}
};

async function cohabTheaterContinue(id){
  if(!_off||_off.id!==id||_off.mode!=='cohab'||_off.busy)return false;
  const d=cohabData(id),t=theaterState(d),c=getC(id);if(!d||!t||!c||!t.enabled)return false;
  if(!cohabTogetherScene(d)){toast((c.remark||c.name)+'现在不在共同生活现场');return false;}
  if(theaterPresent(t,'me')){toast('只有你暂时离场后，才能让在场角色自由聊一轮');return false;}
  if(!theaterPresent(t,'host')){toast('主角暂时离场，不能开始角色自由对话');return false;}
  const kinds=theaterSupportKinds(t);if(!kinds.length){toast('没有在场配角，不能开始角色自由对话');return false;}
  const note='【多人剧场手动自由对话】用户暂时离场。只回应本轮在场配角刚刚说过或做过的内容；主角只生成自己的一轮，完成后立即停止。';
  let lead='';_theaterFreeTurns.add(id);_theaterTurnTargets.set(id,'all');
  try{
    for(const kind of kinds){
      if(!_off||_off.id!==id||theaterPresent(t,'me')||!theaterPresent(t,kind))break;
      _off.busy=true;t.activeActor=kind;offRender();
      const actor=await cohabTheaterActorItems(id,kind,note,80,lead);
      await theaterRevealActorItems(id,d,t,actor);
      const part=theaterTurnText(actor.items,d,c);if(part)lead+=(lead?'\n':'')+part;
      await theaterFinishNaturalLeave(id,t);
    }
    if(!_off||_off.id!==id||theaterPresent(t,'me')||!theaterPresent(t,'host'))return false;
    if(!lead){toast('配角这一轮没有生成可显示内容，已停止；没有调用主角继续');return false;}
    _theaterHostLead.set(id,lead);t.activeActor='host';offRender();
    await baseOffAI(note);
    return true;
  }finally{
    _theaterHostLead.delete(id);_theaterTurnTargets.delete(id);_theaterFreeTurns.delete(id);
    if(_off&&_off.id===id){_off.busy=false;t.activeActor='';offRender();}
  }
}
window.cohabTheaterContinue=cohabTheaterContinue;
offReply=function(){const d=_off&&_off.mode==='cohab'&&cohabData(_off.id),t=d&&theaterState(d);if(t&&t.enabled&&!theaterPresent(t,'me'))return cohabTheaterContinue(_off.id);return baseOffReply();};
window.offReply=offReply;
offSay=function(e){if(e&&typeof offComposerEvent==='function')offComposerEvent(e);if(!_off||_off.mode!=='cohab')return baseOffSay(e);const o=cohabData(_off.id),t=theaterState(o);if(!t.enabled)return baseOffSay(e);if(_off.busy)return;const c=getC(_off.id);if(!cohabTogetherScene(o)){toast((c.remark||c.name)+'现在'+cohabPhaseLabel(o.phase)+'，去微信联系TA吧');return;}const ta=document.getElementById('off_in');if(!ta)return;const v=(ta.value||'').trim();if(!v)return;ta.value='';const item=offNarrationMode()?{id:uid(),who:'旁白',source:'me',actorType:'me',displayNameSnapshot:S.me.name,text:v,time:Date.now()}:{id:uid(),who:'me',actorType:'me',displayNameSnapshot:S.me.name,addressTo:t.addressTo,addressNameSnapshot:theaterAudienceName(o,t.addressTo),text:v,time:Date.now()};cohabPushMessage(o,item);save();offRender();if(!manualReplySceneOn('offline'))offAI();};
offSay=function(e){
  if(e&&typeof offComposerEvent==='function')offComposerEvent(e);
  if(!_off||_off.mode!=='cohab')return baseOffSay(e);
  const o=cohabData(_off.id),t=theaterState(o);if(!t.enabled)return baseOffSay(e);if(_off.busy)return;
  const c=getC(_off.id);if(!cohabTogetherScene(o)){toast((c.remark||c.name)+'现在'+cohabPhaseLabel(o.phase)+'，去微信联系TA吧');return;}
  if(!theaterPresent(t,'me')){toast('你当前暂时离场，请先回到现场再发言');return;}
  const ta=document.getElementById('off_in');if(!ta)return;const v=(ta.value||'').trim();if(!v)return;ta.value='';theaterSyncAddressFromUI(_off.id);
  const item=offNarrationMode()?{id:uid(),who:'旁白',source:'me',actorType:'me',displayNameSnapshot:S.me.name,text:v,time:Date.now()}:{id:uid(),who:'me',actorType:'me',displayNameSnapshot:S.me.name,addressTo:t.addressTo,addressNameSnapshot:theaterAudienceName(o,t.addressTo),text:v,time:Date.now()};
  cohabPushMessage(o,item);save();offRender();if(!manualReplySceneOn('offline'))offAI();
};

function theaterBubbleLabel(name){return `<small class="cohab-speaker">${esc(name)}</small>`;}
function theaterAddressOptions(o,c){const t=theaterState(o),host=c.remark||c.name,options=[theaterPresent(t,'host')?['host','对'+host+'说']:null,...['guest','guest2'].map(kind=>theaterPresent(t,kind)?[kind,'对'+theaterGuestName(theaterGuestEntry(t,kind))+'说']:null),theaterPresent(t,'extra')?['extra','对'+t.extra.name+'说']:null];if(options.filter(Boolean).length>1)options.push(['all','对所有人说']);return options.filter(Boolean);}
function theaterSettingsPanel(id,o,c){const t=theaterState(o),host=c.remark||c.name,kinds=['me','host','guest','guest2','extra'],present=kinds.filter(kind=>theaterPresent(t,kind)).map(kind=>theaterMemberName(id,t,kind)),away=kinds.filter(kind=>(theaterGuestKind(kind)?theaterGuestEntry(t,kind):kind==='extra'?t.extra:true)&&!theaterPresent(t,kind)).map(kind=>theaterMemberName(id,t,kind)),brief=t.enabled?(present.length?esc(present.join('、'))+' 在场':'当前无人留在现场'):'当前关闭 · 只有你和'+esc(host);return `<section class="cohab-theater-settings"><div><b>多人剧场</b><small>${brief}${away.length?' · '+esc(away.join('、'))+'暂离':''}</small></div><button type="button" onclick="cohabTheaterOpen('${id}')">${t.enabled?'管理':'设置'}</button><button type="button" class="${t.enabled?'danger':''}" onclick="cohabTheaterToggle('${id}')">${t.enabled?'关闭':'开启'}</button></section>`;}
function theaterTargetPill(id,o,c){const t=theaterState(o);if(!t.enabled||!theaterPresent(t,'me'))return'';const options=theaterAddressOptions(o,c);if(!options.length)return'';if(!options.some(x=>x[0]===t.addressTo))t.addressTo=options[0][0];return `<label class="cohab-theater-target"><select aria-label="对谁说" onchange="cohabTheaterAddress('${id}',this.value)">${options.map(x=>`<option value="${x[0]}" ${t.addressTo===x[0]?'selected':''}>${esc(x[1])}</option>`).join('')}</select></label>`;}
cohabSettingsPanel=function(id,o){const c=getC(id);if(!c)return baseCohabSettingsPanel(id,o);let panel=baseCohabSettingsPanel(id,o),settings=theaterSettingsPanel(id,o,c),target=theaterTargetPill(id,o,c);panel=panel.replace('</details>',settings+'</details>');if(!target)return panel;const needle='<button type="button" class="cohab-debug-reply"',start=panel.indexOf(needle);if(start>=0){panel=panel.replace(needle,'<button type="button" class="cohab-debug-reply cohab-theater-reply"');const close=panel.indexOf('</button>',start);if(close>=0)return panel.slice(0,close+9)+target+panel.slice(close+9);}return panel.replace(/<\/div>\s*$/,target+'</div>');};
renderCohab=function(id){const c=getC(id),o=cohabAdvance(id);if(!c||!o)return baseRenderCohab(id);const t=theaterState(o),messages=(o.msgs||[]).filter(m=>m&&typeof m==='object'),castHistory=messages.some(m=>/^(guest|guest2|extra)$/.test(theaterActorKind(m)));if(!t.enabled&&!castHistory)return baseRenderCohab(id);const active=t.enabled,sel=_offSel,away=!cohabTogetherScene(o),name=esc(c.remark||c.name),notices=(o.notices||[]).filter(n=>n&&typeof n==='object'),rows=[...messages,...notices.map(n=>Object.assign({_notice:true},n))].sort((a,b)=>(+a.time||0)-(+b.time||0)),_win=offWindowRows(id,rows),body=_win.more+_win.rows.map(m=>{if(m._notice)return `<div class="cohab-notice">${esc(m.text)}</div>`;const on=sel&&sel.indexOf(m.id)>=0,cb=sel?`<span style="margin-right:6px;color:${on?'#19a463':'#888'}">${on?'☑':'⚪'}</span>`:'',oc=sel?`offSelTog('${m.id}')`:`offMsgMenu('${id}','${m.id}')`;if(m.who==='日期')return `<div class="offdate cohab-date">${esc(m.text).replace(/\n/g,'<br>')}</div>`;const kind=theaterActorKind(m),keepCastName=active||theaterGuestKind(kind)||kind==='extra';if(m.who==='旁白'){const actor=keepCastName?theaterSpeaker(o,m,c):'';return `<div class="offnar ${m.source==='me'?'mine':''} ${m._reveal?'offreveal':''}" onclick="${oc}">${actor?`<small class="cohab-narrator-name">${esc(actor)}</small>`:''}${cb}${offRevealText(m)}</div>`;}const mine=kind==='me',label=keepCastName?theaterBubbleLabel(theaterSpeaker(o,m,c)):'';return `<div class="msg ${mine?'me':'them'} offmsg ${m._reveal?'offreveal':''}" onclick="${oc}"><div class="col">${label}<div class="bubble offbubble">${cb}${mine?esc(m.text):offRevealText(m)}</div>${typeof messageBeijingTimeHTML==='function'?messageBeijingTimeHTML(m):''}</div></div>`;}).join('')+(_off&&_off.busy&&!messages.some(m=>m._reveal)?(()=>{const kind=t.activeActor||'host',entry=theaterGuestKind(kind)&&theaterGuestEntry(t,kind)?{who:kind,actorType:kind}:kind==='extra'&&t.extra?{who:'extra'}:{who:'ta'},who=theaterSpeaker(o,entry,c),label=active?theaterBubbleLabel(who):'';return `<div class="msg them offmsg"><div class="col">${label}<div class="bubble offbubble typing"><span></span><span></span><span></span></div></div></div>`;})():'');const _st=offStageAttrs(c),_manualReply=cohabTogetherScene(o)&&!sel&&manualReplySceneOn('offline');return `<div class="offstage cohab-stage${_st.cls}${_manualReply?' cohab-has-reply':''}" style="${_st.style}"><div class="nav offnav cohab-nav"><button type="button" class="l" style="border:0;padding:0;background:transparent;color:inherit;font:inherit;touch-action:manipulation" aria-label="返回桌面" onclick="return cohabActionTap(null,'quit','${id}')">‹</button><span class="t"><small>共同生活</small>${name}</span><span class="off-nav-actions"><button type="button" class="cohab-status-chip phase-${o.phase}" onclick="return cohabActionTap(null,'controls','${id}')"><i></i><b>${esc(cohabStatusLabel(o))}</b></button></span></div><div class="cohab-meta"><span>一起生活了 ${offElapsed(o.startedAt,Date.now())}</span><time id="cohabLiveTime">${esc(cohabClockText())}</time><span class="cohab-meta-acts"><button type="button" onclick="offSelToggle()">${sel?'取消':'多选'}</button><button type="button" onclick="offAppearance('${id}')">外观</button><button type="button" onclick="return cohabActionTap(null,'controls','${id}')">测试控制</button></span></div>${cohabSettingsPanel(id,o)}${o.unreadReturn&&o.phase==='home'?`<div class="cohab-return-banner"><span><b>${name}回来了</b><small>这段共同生活还在继续</small></span><button onclick="cohabSeen('${id}')">知道了</button></div>`:''}<div class="scroll offscroll cohab-scroll" id="offbg">${body||`<div class="cohab-empty"><span>OUR EVERYDAY</span><b>从今天起，是一起生活的日常</b><small>可以当面对TA说话，也可以加入你的动作旁白</small></div>`}${!sel&&!away&&typeof cohabTapNextHTML==='function'?cohabTapNextHTML(id):''}</div>${away?`<div class="cohab-away-panel"><span><b>${name}${o.phase==='returning'?'正在回家路上':o.phase==='work'?'正在上班':'暂时外出'}</b><small>${esc(cohabStatusLabel(o))} · 现在不在同一空间，共同生活记录会保留</small></span><button onclick="cohabGoWechat('${id}')">去微信找TA</button></div>`:sel?`<div class="offselect"><button onclick="offSelToggle()">取消</button><button class="danger" onclick="offDelSel('${id}')">删除选中 (${sel.length})</button><button class="danger" onclick="offDelHistory('${id}')">删除聊天记录</button></div>`:`<div class="inputbar offinput${typeof offNarrationMode==='function'&&offNarrationMode()?' narration-mode':''}">${typeof offNarrateBtnHTML==='function'?offNarrateBtnHTML():'<button class="send off-narrate" onclick="offNarrate()">旁白</button>'}<textarea id="off_in" rows="1" placeholder="${typeof offInputPlaceholder==='function'?offInputPlaceholder('当面对TA说…'):'当面对TA说…'}" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();offSay();}"></textarea><button class="send off-note" onclick="offSay()">记下</button></div>`}</div>`;};

const theaterRenderWithPresence=renderCohab;
renderCohab=function(id){
  let html=theaterRenderWithPresence(id),o=cohabData(id),t=o&&theaterState(o);if(!t||!t.enabled||theaterPresent(t,'me')||!cohabTogetherScene(o)||_offSel)return html;
  const supports=theaterSupportKinds(t),canContinue=theaterPresent(t,'host')&&supports.length>0,busy=!!(_off&&_off.id===id&&_off.busy),cast=supports.map(kind=>theaterMemberName(id,t,kind)).join('、'),panel=`<div class="cohab-theater-away-panel"><span><b>你已暂时离场</b><small>${canContinue?'点上方原有“让TA回”：'+esc(cast)+'各说一轮，主角最后说一轮':'需要主角与至少一名配角同时在场'}</small></span><div><button onclick="cohabTheaterPresence('${id}','me',true)" ${busy?'disabled':''}>我回到现场</button></div></div>`;
  return html.replace(/<div class="inputbar offinput[^"]*">[\s\S]*?<\/div><\/div>$/,panel+'</div>');
};

const style=document.createElement('style');style.id='north-cohab-theater-style';style.textContent='.cohab-theater-settings{display:flex;align-items:center;gap:7px;margin:1px 11px 11px;padding:9px 10px;border:1px solid rgba(151,118,190,.32);border-radius:11px;background:rgba(62,42,78,.25)}.cohab-theater-settings>div{display:flex;flex:1;min-width:0;flex-direction:column}.cohab-theater-settings b{font-size:11px;color:#eee}.cohab-theater-settings small{font-size:8px;color:#9f98aa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cohab-theater-settings button{height:28px;border:1px solid rgba(255,255,255,.13);border-radius:9px;background:#202024;color:#ddd;padding:0 9px;font-size:10px}.cohab-theater-settings button.danger{color:#e7b6b6}.cohab-theater-reply{right:124px}.cohab-theater-target{position:absolute;z-index:6;right:11px;top:43px;width:106px;height:28px;display:flex}.cohab-theater-target select{width:100%;height:28px;padding:0 8px;border:1px solid #4b4337;border-radius:999px;outline:0;background:#1b1813;color:#d9ccb8;box-shadow:inset 0 1px #302a22,0 4px 12px #000;font:600 9px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}.cohab-settings[open]~.cohab-theater-target,.cohab-settings[open]~.cohab-debug-reply{display:none}.cohab-speaker{display:block;margin:0 4px 4px;color:#aaa;font-size:10px;line-height:1.2}.msg.me .cohab-speaker{text-align:right}.cohab-narrator-name{display:block;color:#9f91ad;font-size:10px;margin-bottom:4px}.cohab-notice{margin:12px auto;max-width:82%;padding:8px 12px;border-radius:12px;background:rgba(123,132,151,.12);border:1px solid rgba(123,132,151,.18);color:#8d96a8;text-align:center;font-size:11px;line-height:1.55}@media(max-width:390px){.cohab-theater-target{width:100px}.cohab-theater-reply{right:118px}.cohab-theater-settings{gap:5px}.cohab-theater-settings button{padding:0 7px}}';document.head.appendChild(style);
style.textContent+='.cohab-theater-member-actions{display:flex;gap:6px;align-items:center}.cohab-theater-away-panel{display:flex;align-items:center;gap:10px;padding:10px 12px;border-top:1px solid #24242a;background:#111116}.cohab-theater-away-panel>span{display:flex;flex:1;min-width:0;flex-direction:column}.cohab-theater-away-panel b{font-size:12px;color:#eee}.cohab-theater-away-panel small{font-size:9px;color:#999;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cohab-theater-away-panel>div{display:flex;gap:6px}.cohab-theater-away-panel button{min-height:34px;padding:0 10px;border:1px solid #403a45;border-radius:10px;background:#242228;color:#ddd;font-size:10px}.cohab-theater-away-panel button.primary{border-color:#6c526f;background:#3b2d40;color:#f4e8f5}.cohab-theater-away-panel button:disabled{opacity:.45}';
})();

/* COHAB_VOICE_V1 共同生活语音模式：借用视频通话的声音和旁白，但它是共同生活里的面对面相处，不是视频通话。
   - 入口：共同生活输入框没字时「记下」变成 ＋，展开后有「共同生活语音模式」；只有两人在一起（在家/一起外出）时才有输入框。
   - 界面：阅读式（COHAB_VOICE_READER_V1）：旁白和台词像文章一样往下排，可以往上翻；停在最底下时跟着 TA 说话自动往下走。
     不显示头像、不显示时长，右上角是「结束」。
   - 角色那边：系统提示换成共同生活的（cohabSystem），历史是共同生活历史 + 这一段语音；生成提示时这一段暂时不算进
     微信/电话的跨渠道记录（否则会被标成“视频通话”），角色不会以为是打电话。
   - 不串台：结束时把这一段从微信消息里整段移走，存进共同生活（语音记录 + 隐藏的共同生活历史），微信通话记录、
     微信上下文都看不到；总结写进同一份长期记忆，标【共同生活语音】，所以线上也记得。结束后聊天里不加任何提示。
   - 语音记录：进行中也能看，每一句都能改、能删（和线上通话记录一样）。
   - 期间暂停共同生活自己推进的事（作息出门、主动行为），结束后照常继续。 */
(function(){
'use strict';
if(window.CohabVoice)return;
const isActive=id=>typeof _call!=='undefined'&&!!_call&&!!_call.cohab&&(!id||_call.id===id);
const esc2=s=>typeof esc==='function'?esc(s):String(s||'');
const hasDom=()=>typeof document!=='undefined'&&typeof document.getElementById==='function'&&typeof document.querySelector==='function';
function fmtDur(sec){sec=Math.max(0,sec|0);const m=Math.floor(sec/60),s=sec%60;return m?(m+' 分'+(s?' '+s+' 秒':'')):(s+' 秒');}
const isAction=t=>typeof callIsActionLine==='function'&&callIsActionLine(String(t||''));
let following=true,watch=0,lastSig='',narr=false;

/* ---------- 进入 ---------- */
function start(){const id=typeof _off!=='undefined'&&_off&&_off.id;const c=id&&getC(id),o=id&&cohabData(id);if(!c||!o)return;
  if(!cohabTogetherScene(o)){toast((c.remark||c.name)+'现在不在你身边，可以去微信打电话');return;}
  if(typeof _call!=='undefined'&&_call){toast('正在通话中，先结束再进入语音模式');return;}
  if(_off&&_off.busy){toast('TA 正在回应，等一下再进入语音模式');return;}
  closeTray();if(typeof audioUnlock==='function')audioUnlock();
  if(typeof ttsApiOn==='function'&&!ttsApiOn(c))setTimeout(()=>toast('这个角色还没开外置语音，只能看到文字'),400);
  following=true;lastSig='';
  _call={id,accountId:actId(),kind:'video',state:'active',dir:'outgoing',opened:true,replyVoice:true,session:uid(),sub:null,start:Date.now(),lastUserTs:Date.now(),silentStage:0,cohab:true};
  clearInterval(_callTimer);clearInterval(_callSilTimer);
  if(typeof roleServerPushCallStarted==='function')roleServerPushCallStarted(id);
  renderCall();callPersist();}

/* ---------- 结束：回到文字（聊天里不加任何提示） ---------- */
function end(){if(!isActive())return;const id=_call.id,sess=_call.session,aid=_call.accountId||actId(),begin=_call.start||Date.now();
  clearInterval(watch);watch=0;endCallTimers();audioRouteReset(false);hideCallBanner();
  const list=msgs(id),rows=list.filter(m=>m&&m._cs===sess);for(let i=list.length-1;i>=0;i--)if(list[i]&&list[i]._cs===sess)list.splice(i,1);
  _call=null;_callBusy=false;_callPend=null;_callVisionPend=[];_callStatePend=null;_callStateEpoch++;callClearPersist(sess);renderCall();
  if(typeof roleServerPushCallEnded==='function')roleServerPushCallEnded(id);
  const o=cohabData(id),c=getC(id),dur=Math.max(0,Math.floor((Date.now()-begin)/1000));
  if(o)archive(o,rows,sess,begin,dur);
  save();summarize(c,rows,aid);
  if(typeof cohabSceneActive==='function'&&cohabSceneActive())render();else if(typeof cur==='function'&&cur().p==='chat')render();}
// One line per spoken unit; a translation message is folded into the line it belongs to.
function lineRows(rows){const out=[],byId={};rows.forEach(m=>{if(!m||m.type==='sys')return;if(m._callTranslationOf){const p=byId[m._callTranslationOf];if(p&&!p.trans)p.trans=String(m.content||'');return;}const t=String(m.content||'').trim();if(!t)return;const row={id:m.id,role:m.role==='user'?'user':'assistant',content:t,trans:String(m._callTrans||''),time:+m.time||Date.now(),action:isAction(t),audio:m.callAudio||''};byId[m.id]=row;out.push(row);});return out;}
const spoken=rows=>rows.filter(m=>m&&m.type!=='sys'&&!m._callTranslationOf&&String(m.content||'').trim());
function hiddenItem(l,sess){const t=l.content;let item;if(l.role==='user')item=l.action?{id:uid(),who:'旁白',source:'me',text:t.replace(/^【|】$/g,'')}:{id:uid(),who:'me',text:t};else if(l.action)item={id:uid(),who:'旁白',source:'ta',text:t.replace(/^【|】$/g,'')};else item={id:uid(),who:'ta',source:'ta',text:t+(l.trans?'\n'+l.trans:'')};item.time=l.time;item._voice=sess;return item;}
function archive(o,rows,sess,begin,dur){const lines=lineRows(rows);
  o.voiceLog=Array.isArray(o.voiceLog)?o.voiceLog:[];o.msgs=Array.isArray(o.msgs)?o.msgs:[];
  // 共同生活历史里的隐藏副本：页面不显示，但共同生活（以及开了同步时的微信）都把它当成当面说过的话。
  lines.forEach(l=>{const item=hiddenItem(l,sess);o.msgSeq=Math.max(0,+o.msgSeq||0)+1;item.cohabSeq=o.msgSeq;o.msgs.push(item);l.hid=item.id;});
  if(lines.length)o.voiceLog.push({id:uid(),sess,start:begin,end:Date.now(),dur,lines});
  o.voiceLog=o.voiceLog.slice(-40);}
/* COHAB_VOICE_CHUNK_SUMMARY_V1（2026-10-30 她说：语音结束回到微信，角色完全不记得；她手机上 10-25 那段 1054 句）：以前整段一次发给模型、只记一条最多 320 字的总结，太长时这一次请求还可能直接失败；共同生活打字是每几轮总结一次。现在长语音按每 80 句一段分别总结，每段一条记忆，短的仍是一条。 */
async function summarize(c,rows,aid){const lines=spoken(rows);if(!c||lines.length<2||typeof chatAPI!=='function')return;
  const ul=typeof summaryUserLabel==='function'?summaryUserLabel(c,aid):(S.me&&S.me.name||'对方');
  const CH=80,chunks=[];for(let i=0;i<lines.length;i+=CH)chunks.push(lines.slice(i,i+CH));if(chunks.length>1&&chunks[chunks.length-1].length<20){const tail=chunks.pop();chunks[chunks.length-1]=chunks[chunks.length-1].concat(tail);}
  for(let k=0;k<chunks.length;k++){const text=chunks[k].map(m=>(m.role==='user'?ul:c.name)+'：'+String(m.content||'').replace(/\s+/g,' ')).join('\n'),many=chunks.length>1,label=many?'【共同生活语音·第'+(k+1)+'/'+chunks.length+'段】':'【共同生活语音】';
  try{const sum=await chatAPI([{role:'system',content:'你就是「'+c.name+'」本人。下面是你和「'+ul+'」刚才在共同生活里面对面说的话：你们住在一起，此刻就在同一个空间里，这不是电话，也不是视频通话。请用第一人称把这段当面相处记成一段记忆：只记新发生的事情、重要的点和你的感受。用"我"指你自己('+c.name+')，只用「'+ul+'」称呼对方，禁止写“对方/ta/TA/那个人”。写3到5句（一两百字）、每句完整，直接写正文，别分点别带前缀，不要写括号里的语气说明，也不要提电话、视频、通话、镜头。'+(typeof perspRule==='function'?perspRule(c,aid):'')+(typeof IMP_INSTR!=='undefined'?IMP_INSTR:'')+(many?'这是这次当面相处的第'+(k+1)+'段（共'+chunks.length+'段），只记这一段里发生的事。':'')},{role:'user',content:text}],{max:600,temp:.45});
    if(sum){const rt=rateAndText(cleanReply(sum));if(rt.text)addSummary(c,trimSentence(rt.text,320),rt.imp,label,aid);}}catch(_){}}}

/* ---------- 给角色看的（callAI 在语音模式时调用） ---------- */
function history(c,sess){const o=cohabData(c.id),out=(typeof cohabReplyHistory==='function'?cohabReplyHistory(c,o):[]).map(x=>({role:x.role,content:x.content}));
  lineRows(msgs(c.id).filter(m=>m&&m._cs===sess)).forEach(l=>{const t=l.content+(l.trans?'\n'+l.trans:'');const role=l.role,last=out[out.length-1];if(last&&last.role===role)last.content+='\n'+t;else out.push({role,content:t});});
  return out;}
// While the prompt is built, this voice stretch is left out of the WeChat/phone timeline (it would read as a video call there);
// it is already in the 共同生活 history above. Returns the function that puts the lines back.
function hideSession(c,sess){const list=msgs(c.id),taken=[];for(let i=list.length-1;i>=0;i--)if(list[i]&&list[i]._cs===sess){taken.unshift({i,m:list[i]});list.splice(i,1);}return()=>{taken.forEach(({i,m})=>list.splice(Math.min(i,list.length),0,m));};}
function system(c,query){const o=cohabData(c.id);return cohabSystem(c,o,query)+(typeof cohabMemoryPrompt==='function'?cohabMemoryPrompt(o,query):'');}
function frame(c,lang,langN){const me=S.me&&S.me.name||'对方';
  let s='\n\n# 现在是共同生活里的语音模式（务必遵守）\n- 这不是视频通话，也不是打电话，没有谁打给谁。你和'+me+'此刻就在同一个空间里面对面相处，和平时共同生活里打字聊天完全一样，只是'+me+'换了一种方式和你说话：这一段你说出口的话会被真的念出来，让'+me+'听见你的声音。\n- 绝对不要说“你打过来了”“打电话”“接电话”“挂了”之类的话，也不要提视频、镜头、屏幕、通话、接通、信号、听筒；不要写对着镜头的动作。你们是当面，伸手就能碰到。\n- 用口语短句，每句单独一行。\n- 每轮先在最前面单独写一行隐藏控制：[通话语气|中性/温柔/开心/难过/愤怒/质问/惊讶/害怕/厌恶/低声/亲亲/轻笑/大笑/叹气/吸气/呼气/哭泣]，只选一个最贴切的；'+me+'明确要你笑、亲、凶一点或温柔一点时必须照做。这个标签不会显示或读出。\n- 你的动作、神态和身边的环境用【】单独成行写，是第三人称旁白，写你在房间里真实的动作（比如【他把你往怀里带了带，下巴抵在你发顶】）。旁白用中文写，不会被念出来。每轮至少说1句真正会被听见的台词，旁白写1到2行，旁白和台词不要写在同一行；旁白不能替代台词。\n- 不要写 [挂断]；这段语音什么时候结束由'+me+'决定，结束后你们照常用文字继续，内容是连在一起的。\n- 共同生活里能用的隐藏标签（[记住|…]、共同生活状态和位置等）照常可用，标签单独成行，不会被念出。不要发表情包。';
  if(langN)s+='\n- ‼️最重要：说出口的台词全程只能说'+langN+'，每一句都是'+langN+'。格式：先单独一行写'+langN+'原文（会被念出来），紧接着换一行用（）写普通话中文翻译（不会被念）。一句原文配一句翻译，严格交替，翻译只写一遍。旁白【】照常用中文，不需要翻译。例如：\n'+(typeof voicePromptExample==='function'?voicePromptExample(lang):'');
  return s;}

/* COHAB_VOICE_DELETE_HEADER_V1：已结束记录在标题旁即可删除，进行中的保留。 */
/* ---------- 共同生活语音记录：进行中的也在，每句可改可删 ---------- */
function sessionsFor(id){const o=cohabData(id),list=(o&&o.voiceLog||[]).slice().reverse().map(g=>Object.assign({live:false},g));
  if(isActive(id)){const lines=lineRows(msgs(id).filter(m=>m&&m._cs===_call.session));list.unshift({id:'live',live:true,sess:_call.session,start:_call.start||Date.now(),end:Date.now(),dur:Math.floor((Date.now()-(_call.start||Date.now()))/1000),lines});}
  return list;}
function log(id,openKey){const o=cohabData(id),c=getC(id);if(!o||!c)return;const all=sessionsFor(id),who=l=>l.action?(l.role==='user'?'我的旁白':'旁白'):l.role==='user'?(S.me&&S.me.name||'我'):(c.remark||c.name),total=all.filter(g=>!g.live).length;
  const body=all.length?all.map((g,gi)=>{const n=g.live?'正在进行':'第'+(total-(all[0]&&all[0].live?gi-1:gi))+'次',key=g.live?'live':g.id;
    return '<details '+(openKey===key||g.live?'open':'')+' style="margin:10px 0;border:1px solid #2a2a2c;border-radius:14px;overflow:hidden;background:#141416"><summary style="list-style-position:inside;background:#1e1e22;padding:9px 12px;cursor:pointer;display:flex;align-items:center;gap:8px"><span style="flex:1;min-width:0;vertical-align:top"><span style="font-size:13px;color:#e6c79c;font-weight:600">🎙 共同生活语音 · '+n+'</span><span style="display:block;font-size:11px;color:#888;margin-top:2px">'+esc2(typeof fmtDate==='function'?fmtDate(g.start):'')+'　开始 '+hm(g.start)+(g.live?' · 还在说':' — 结束 '+hm(g.end))+'</span></span>'+(g.live?'':'<button type="button" class="minibtn" aria-label="删除这次记录" data-cid="'+esc2(id)+'" data-log-id="'+esc2(g.id)+'" style="flex:none;color:#ff8a8a" onclick="event.preventDefault();event.stopPropagation();CohabVoice.remove(this.dataset.cid,this.dataset.logId)">删除</button>')+'</summary><div style="padding:2px 12px 10px">'
     +(g.lines.length?g.lines.map(l=>'<div style="padding:6px 0;border-top:.5px solid #242428"><div style="font-size:11px;color:#888;display:flex;justify-content:space-between"><span>'+esc2(who(l))+'</span><span><span onclick="CohabVoice.editLine(\''+esc2(id)+'\',\''+esc2(key)+'\',\''+esc2(l.id)+'\')" style="color:#54a0ff;cursor:pointer">✎改</span><span onclick="CohabVoice.delLine(\''+esc2(id)+'\',\''+esc2(key)+'\',\''+esc2(l.id)+'\')" style="color:#fa5151;cursor:pointer;margin-left:14px">✕删</span></span></div><div style="white-space:pre-wrap;font-size:14px;margin-top:2px;color:'+(l.action?'#a99f93;font-style:italic':'#ddd')+'">'+esc2(l.content+(l.trans?'\n'+l.trans:''))+'</div></div>').join(''):'<div style="padding:10px 0;color:#888;font-size:13px">还没有说话</div>')
     +'</div></details>';}).join(''):'<div class="empty" style="padding:24px 0;text-align:center;color:#888">还没有共同生活语音记录</div>';
  const diag=(typeof window!=='undefined'&&Array.isArray(window.__northTtsDiag)?window.__northTtsDiag:[]).slice().reverse();
  const diagHTML='<details style="margin:10px 0;border-radius:14px;overflow:hidden"><summary style="padding:9px 12px;cursor:pointer;font-size:13px">语音诊断 · 最近交给语音的 '+diag.length+' 句</summary><div style="padding:4px 12px 10px;font-size:12px;line-height:1.6">'
   +(diag.length?diag.map(d=>'<div style="padding:7px 0;border-top:.5px solid rgba(255,255,255,.14)"><div style="opacity:.7">'+hm(d.at)+' · '+esc2(d.provider||d.kind||'语音')+(d.model?' / '+esc2(d.model):'')+(d.relay?' · 中转':'')+' · 细腻情绪'+(d.vx?'开':'关')+(d.cue?' · 语气:'+esc2(d.cue):'')+'</div>'+(d.ask?'<div>你的话：'+esc2(d.ask)+'</div>':'')+'<div>交给语音：<b style="font-weight:500">'+esc2(d.sent)+'</b></div></div>').join(''):'<div style="padding:8px 0;opacity:.7">还没有。开着共同生活语音让 TA 说几句话，再回来看。</div>')
   +'</div></details>';
  openModal('<h3>共同生活语音记录</h3><div class="hint">在共同生活里用语音模式说过的话，正在进行的也在这里。只在共同生活里显示，不会出现在微信的通话记录里。</div>'+body+diagHTML+'<div class="btns" style="margin-top:10px"><button class="btn g" onclick="closeModal()">关闭</button></div>');}
function findLine(id,key,lineId){if(key==='live'){if(!isActive(id))return null;const m=msgs(id).find(x=>x&&x.id===lineId&&x._cs===_call.session);return m?{live:true,m}:null;}const o=cohabData(id),g=(o&&o.voiceLog||[]).find(x=>x.id===key),l=g&&g.lines.find(x=>x.id===lineId);return l?{live:false,o,g,l}:null;}
function editLine(id,key,lineId){const f=findLine(id,key,lineId);if(!f)return;const text=f.live?String(f.m.content||''):f.l.content;
  openModal('<h3>改这一句</h3><div class="field"><textarea id="cv_edit" rows="4">'+esc2(text)+'</textarea></div><div class="btns"><button class="btn g" onclick="CohabVoice.log(\''+esc2(id)+'\',\''+esc2(key)+'\')">取消</button><button class="btn p" onclick="CohabVoice.saveLine(\''+esc2(id)+'\',\''+esc2(key)+'\',\''+esc2(lineId)+'\')">保存</button></div>');}
function saveLine(id,key,lineId){const f=findLine(id,key,lineId),el=hasDom()&&document.getElementById('cv_edit'),v=String(el&&el.value||'').trim();if(!f)return;if(!v){toast('不能是空的，要删掉请点删');return;}
  if(f.live){f.m.content=v;}else{f.l.content=v;const item=(f.o.msgs||[]).find(m=>m&&m.id===f.l.hid);if(item){const fresh=hiddenItem(f.l,f.g.sess);item.text=fresh.text;}}
  save();log(id,key);if(isActive(id))refresh(true);}
async function delLine(id,key,lineId){const f=findLine(id,key,lineId);if(!f)return;if(typeof uiConfirm==='function'&&!await uiConfirm('删除这一句？'))return;
  if(f.live){const list=msgs(id);for(let i=list.length-1;i>=0;i--){const m=list[i];if(m&&(m.id===lineId||m._callTranslationOf===lineId))list.splice(i,1);}}
  else{f.g.lines=f.g.lines.filter(x=>x.id!==lineId);f.o.msgs=(f.o.msgs||[]).filter(m=>!(m&&(f.l.hid?m.id===f.l.hid:(m._voice===f.g.sess&&m.time===f.l.time))));if(!f.g.lines.length)f.o.voiceLog=f.o.voiceLog.filter(x=>x.id!==key);}
  save();log(id,key);if(isActive(id))refresh(true);}
async function remove(id,logId){const o=cohabData(id);if(!o)return;const g=(o.voiceLog||[]).find(x=>x.id===logId);if(!g)return;if(typeof uiConfirm==='function'&&!await uiConfirm('删除这次共同生活语音记录？TA 对这段的记忆不受影响。'))return;o.voiceLog=o.voiceLog.filter(x=>x.id!==logId);o.msgs=(o.msgs||[]).filter(m=>!(m&&m._voice===g.sess));save();log(id);}

/* ---------- 阅读式语音界面（COHAB_VOICE_READER_V1） ---------- */
// COHAB_VOICE_GLASS_V1：整页放进一层 .offstage（读外观里的颜色、背景图、玻璃/经典皮肤），自己的话、按钮、输入栏、缩小后的小条
// 都用共同生活页同一套液态玻璃（磨砂身子 + 剪成环的细高光，见 docs/maintenance/液态玻璃_磨砂加细高光_做法.md）。
// 防闪（2026-10-18 实机：文字会闪、上下跳两下）：以前每次字幕或翻译一变就整段 innerHTML 重写，最后一句的进场动画跟着重播。
// 现在按每句的 id 增量更新：已经在的句子不动，只给新句子加节点；TA 的话等声音开始（字幕对上这一句）才一个字一个字出来，
// 和共同生活打字时的 offglyph 动画一样；等待时占位但不可见，所以不会把下面的内容顶来顶去。
// 共同生活气泡的材质原样复用（2026-10-18 用户：「现在现有的直接复制过去就可以」）：身子是 7% 的白、不磨砂，
// 边上是气泡同一条细高光环（同样的白渐变和 brightness(1.72) saturate(1.68)）。开着的按钮是更亮的白玻璃，不用黄色。
const RING='content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;padding:.8px;box-sizing:border-box;background:linear-gradient(140deg,rgba(255,255,255,.72),rgba(255,255,255,.26) 26%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.3) 76%,rgba(255,255,255,.64));-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;-webkit-backdrop-filter:brightness(1.72) saturate(1.68);backdrop-filter:brightness(1.72) saturate(1.68)';
// 2026-10-18 第三轮（实机：「太透了，字都看不清」「玻璃会掉材质，要重新进页面才出来」）：兜底材质改成和镜片一样的磨砂，
// 镜片画上去时把它盖住；镜片没画、或者手机切后台把画好的镜片清掉时，露出来的也是同样的磨砂，所以看起来不会变。
// COHAB_GLASS_NO_COLOR_V1（2026-10-18 她说：液态玻璃「其实没有颜色，是根据背景来换颜色的，你不需要去固定它的颜色」）：
// 身子完全透明，不涂灰、不涂黑；看到的颜色全是后面背景磨砂之后的样子。「黑磨砂」是把背景压暗（brightness），不是涂一层黑。
// 和共同生活输入框同一个做法：手机上镜片盖在上面，镜片同样是取背景的颜色。
const GLASS_FILTER='-webkit-backdrop-filter:blur(16px) saturate(1.5) brightness(.74)!important;backdrop-filter:blur(16px) saturate(1.5) brightness(.74)!important';
const GLASS_BODY='background:transparent!important;background-image:none!important;border:0!important;box-shadow:none!important;color:#fff!important;-webkit-text-fill-color:#fff;'+GLASS_FILTER;
const GLASS_BAR='background:transparent!important;background-image:none!important;-webkit-backdrop-filter:blur(22px) saturate(1.45) brightness(.78)!important;backdrop-filter:blur(22px) saturate(1.45) brightness(.78)!important';
const GLASS_INPUT='background:transparent!important;background-image:none!important;border:1px solid rgba(255,255,255,.24)!important;box-shadow:none!important;color:#fff!important;-webkit-text-fill-color:#fff;'+GLASS_FILTER;
// 点开的页面：同样不涂颜色，磨得更厚、压得更暗，字才看得清。边线用 border，不用 :before 的环——页面会上下滚，:before 的环跟着内容走，会在屏幕中间留一条白线
const GLASS_SHEET='background:transparent!important;background-image:none!important;border:1px solid rgba(255,255,255,.2)!important;box-shadow:0 18px 50px rgba(0,0,0,.35)!important;color:#fff!important;-webkit-backdrop-filter:blur(30px) saturate(1.45) brightness(.6)!important;backdrop-filter:blur(30px) saturate(1.45) brightness(.6)!important';
// 开着的按钮：不填颜色，只把边线描亮
const GLASS_ON='outline:1.5px solid rgba(255,255,255,.82)!important;outline-offset:-1.5px;font-weight:700!important';
const READER_CSS='.callscreen.cvr-mode #callSub,.callscreen.cvr-mode .callsub{display:none!important}.callscreen.cvr-mode{display:block!important;padding:0!important;align-items:stretch!important;background:#000!important;color:#ddd8cf}'
 +'.cvr-stage{z-index:0}'
 +'.cvr-head{position:absolute;left:0;right:0;top:0;z-index:3;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 14px;background:linear-gradient(180deg,rgba(5,5,5,.96) 55%,rgba(5,5,5,0))}.cvr-stage.hasbg:not(.off-classic) .cvr-head{background:rgba(16,16,18,.34);-webkit-backdrop-filter:blur(16px) saturate(1.3);backdrop-filter:blur(16px) saturate(1.3);border-bottom:1px solid rgba(255,255,255,.08)}'
 +'.cvr-title{flex:1;min-width:0;text-align:center}.cvr-title small{display:block;font-size:10px;letter-spacing:3px;color:rgba(255,255,255,.6)}.cvr-title b{display:block;margin-top:3px;font-size:17px;font-weight:600;color:#f2efe9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cvr-stage.hasbg .cvr-title{text-shadow:0 1px 5px rgba(0,0,0,.55)}'
 +'.cvr-glass{position:relative;'+GLASS_BODY+'}.cvr-glass:before{'+RING+'}.cvr-glass.on{'+GLASS_ON+'}'
 +'.cvr-min{width:36px;height:36px;border-radius:50%;font-size:17px;display:flex;align-items:center;justify-content:center;padding:0}.cvr-end{height:32px;padding:0 15px;border-radius:16px;font-size:13px;font-weight:600}'
 +'.cvr-scroll{position:absolute;left:0;right:0;top:0;bottom:calc(env(safe-area-inset-bottom,0px) + 64px);z-index:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;overflow-anchor:none}.cvr-body{max-width:640px;margin:0 auto;padding:calc(env(safe-area-inset-top,0px) + 88px) 22px 96px}'
 +'.cvr-line{transition:opacity .5s ease;opacity:.5}.cvr-line.cvr-me{opacity:.8}.cvr-line.now,.cvr-line.me-now{opacity:1}.cvr-line.cvr-wait{visibility:hidden}.cvr-line.cvr-in{animation:cvrPop .34s cubic-bezier(.2,.9,.3,1.15) both;transform-origin:left bottom}.cvr-line.cvr-me.cvr-in,.cvr-line.cvr-nar-me.cvr-in{transform-origin:right bottom}@keyframes cvrPop{from{opacity:0;transform:translateY(8px) scale(.94)}}'
 +'.cvr-nar{margin:18px 0 6px;font:italic 15px/1.95 "Songti SC","STSong",serif;color:var(--offc-nar,#c9c2b6)}.cvr-say{margin:6px 0 2px;font:400 20px/1.75 "Songti SC","STSong",serif;color:#f2efe9;letter-spacing:.3px}.cvr-stage.hasbg .cvr-say,.cvr-stage.hasbg .cvr-nar{text-shadow:0 1px 3px rgba(0,0,0,.6),0 0 14px rgba(0,0,0,.4)}.cvr-say i{display:block;margin-top:2px;font:400 13.5px/1.6 -apple-system,"PingFang SC",sans-serif;font-style:normal;color:rgba(255,255,255,.5)}.cvr-nar-me{text-align:right}'
 +'.cvr-body .offmsg.cvr-me{margin:16px 0}.cvr-body .offmsg.cvr-me .col{max-width:80%;min-width:0}.cvr-body .offmsg.cvr-me .offbubble{max-width:100%;white-space:pre-wrap;font-size:15px}'
 +'.cvr-empty{margin-top:30vh;text-align:center;color:var(--offc-nar,#c9c2b6);opacity:.7;font:15px/1.9 -apple-system,"PingFang SC",sans-serif;letter-spacing:2px}.cvr-dots{display:flex;gap:6px;margin:16px 0 0 2px}.cvr-dots b{width:6px;height:6px;border-radius:50%;background:var(--offc-nar,#c9c2b6);opacity:.35;animation:cvrDot 1.2s infinite}.cvr-dots b:nth-child(2){animation-delay:.2s}.cvr-dots b:nth-child(3){animation-delay:.4s}@keyframes cvrDot{40%{opacity:1;transform:translateY(-3px)}}'
 +'.cvr-latest{position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 112px);z-index:4;transform:translateX(-50%);height:34px;padding:0 15px;border-radius:17px;font-size:12.5px}.cvr-latest[hidden]{display:none}'
 +'.cvr-reply{position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);z-index:4;height:32px;padding:0 14px;border-radius:16px;font-size:12.5px;font-weight:600}'
 +'.callscreen.cvr-mode .cvr-dock{position:absolute!important;left:0;right:0;bottom:0;z-index:3;display:flex!important;align-items:flex-end;margin:0!important;width:auto!important;padding:9px 11px calc(env(safe-area-inset-bottom,0px) + 12px)!important}'
 +'.cvr-dock .off-field input{display:block;box-sizing:border-box;width:100%;height:42px;padding:10px 14px 9px;border:0;border-radius:21px;background:transparent;color:#f2efe9;caret-color:#4aa3ff;font:400 16px/21px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;outline:none;-webkit-appearance:none;appearance:none}.cvr-dock .off-field input::placeholder{color:rgba(255,255,255,.5)}.cvr-stage.hasbg .cvr-dock .off-field input{text-shadow:0 1px 3px rgba(0,0,0,.5)}.cvr-stage.hasbg .cvr-dock .off-field input::placeholder{color:rgba(255,255,255,.72)}'
 +'.offinput .send.cvr-mic{width:42px;min-width:42px;padding:0;border-radius:50%!important;display:flex;align-items:center;justify-content:center}.offinput .send.cvr-mic.on{'+GLASS_ON+'}.cvr-mic.on:after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1.5px solid rgba(236,235,231,.55);animation:cvrMic 1.6s ease-out infinite;pointer-events:none}@keyframes cvrMic{0%{transform:scale(.85);opacity:.9}100%{transform:scale(1.25);opacity:0}}'
 // 经典皮肤：和共同生活经典皮肤一样是实心的，不做玻璃
 +'.cvr-stage.off-classic .cvr-glass,.cvr-stage.off-classic .offinput .send.cvr-mic{background:#111!important;border:1px solid #3b3730!important;color:#b8a78d!important;-webkit-backdrop-filter:none;backdrop-filter:none;border-radius:5px!important}.cvr-stage.off-classic .cvr-min,.cvr-stage.off-classic .offinput .send.cvr-mic{border-radius:50%!important}.cvr-stage.off-classic .cvr-glass:before{display:none}.cvr-stage.off-classic .cvr-glass.on,.cvr-stage.off-classic .offinput .send.cvr-mic.on{background:#d8cdb8!important;border-color:#d8cdb8!important;color:#18140f!important}.cvr-stage.off-classic .cvr-dock .off-field input{border-radius:5px;color:#e1ddd5}'
 // 缩小后的小条：整条是玻璃胶囊，左边一个圆的玻璃话筒（点它回到语音页）
 +'.callscreen.mini.cvr-mini{background:transparent!important;border:0!important;-webkit-backdrop-filter:blur(30px) saturate(1.45) brightness(.58);backdrop-filter:blur(30px) saturate(1.45) brightness(.58);box-shadow:0 6px 20px rgba(0,0,0,.4);padding:6px 8px 6px 6px;gap:9px;overflow:visible}.callscreen.mini.cvr-mini:before{'+RING+'}'
 +'.cvr-mini .cvr-mini-mic{width:36px;height:36px;min-width:36px;border-radius:50%;display:flex;align-items:center;justify-content:center}.cvr-mini .cvr-mini-mic.on{'+GLASS_ON+'}.cvr-mini .cvr-mini-name{font-size:13px;color:#fff;white-space:nowrap;display:flex;align-items:center;gap:5px}.cvr-mini .cvr-mini-name small{color:rgba(255,255,255,.65);letter-spacing:1px;font-size:11px}.cvr-mini .cmax{width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer}.cvr-mini .cvr-mini-end{height:30px;padding:0 12px;border-radius:15px;font-size:12.5px;font-weight:600;display:flex;align-items:center;cursor:pointer}';
// 共同生活页和从共同生活点开的页面（外观、测试控制、作息、记忆、语音记录、多人剧场……）：灰色的块统一换成气泡的材质。经典皮肤不动。
const G=':is(.offstage:not(.off-classic),#modal.cohab-glass-modal,#cfm.cohab-glass-modal)';
const BOXES='.cfmb,.offinput .send,.off-field,.cvr-glass,.cohab-settings-grid label,.cohab-memory-open,.cohab-theater-settings,.cohab-theater-settings button,.cohab-debug-reply,.cohab-status-chip,.offselect button,.minibtn,.btn,.cv-tray button b,.cohab-away-panel,.cohab-return-banner,.off-more,#modalSheet .section,#modalSheet details,#modalSheet pre';
const COHAB_GLASS_CSS=G+' :is('+BOXES+'){'+GLASS_BODY+'}'
 +G+' :is(.offnav,.offmeta,.cohab-meta,.offinput,.cohab-settings,.off-reply-top,.cvr-head,.cv-tray,.offselect){'+GLASS_BAR+'}'
 // 记忆里那些小 × 和星星按钮：不涂颜色
 +'#modal.cohab-glass-modal #modalSheet .cohab-memory-list button{background:transparent!important;background-image:none!important}'
 // 删除前弹出的确认框（另一种弹窗，以前漏了）：和点开的页面一样
 +'#cfm.cohab-glass-modal .cfmbox{position:relative;'+GLASS_SHEET+'}#cfm.cohab-glass-modal .cfmmsg{color:#fff}#cfm.cohab-glass-modal .cfmb{position:relative}#cfm.cohab-glass-modal .cfmb.p{'+GLASS_ON+'}'
 // 气泡保留她在外观里挑的颜色（那是她自己的设置），镜片也是按这个颜色染
 +G+' .offmsg.them .offbubble{background:var(--offc-them-soft,rgba(38,38,42,.52))!important;background-image:none!important;-webkit-backdrop-filter:blur(13px) saturate(1.3)!important;backdrop-filter:blur(13px) saturate(1.3)!important}'
 +G+' .offmsg.me .offbubble{background:var(--offc-me-soft,rgba(38,38,42,.52))!important;background-image:none!important;-webkit-backdrop-filter:blur(13px) saturate(1.3)!important;backdrop-filter:blur(13px) saturate(1.3)!important}'
 +'.offstage:not(.hasbg){background-color:#000!important;background-image:none!important}.offstage:not(.hasbg) .offscroll{background:#000!important}'
 // 高光环要贴着块画，本来不定位的块改成 relative；「让TA回」本来就是浮着的（absolute），不能动它
 +G+' :is(.cohab-settings-grid label,.cohab-memory-open,.cohab-theater-settings,.cohab-theater-settings button,.offselect button,.minibtn,.btn,.cv-tray button b,.cohab-away-panel,.cohab-return-banner,.off-more,#modalSheet .section,#modalSheet details){position:relative}'
 +G+' :is('+BOXES+'):not(.lg-ready):before{'+RING+'}'
 +G+' :is(.btn.d,.offselect button.danger){color:#ff9b93!important;-webkit-text-fill-color:#ff9b93}'
 +G+' :is(.offinput .off-narrate.on,.offinput .send.cvr-mic.on,.cvr-glass.on,.btn.p){'+GLASS_ON+'}.cvr-mini .cvr-mini-mic.on{'+GLASS_ON+'}'
 // 设置里的数字框/选择框、点开页面里的输入框：同样透明磨砂，输入框画不了 :before，用细白边当高光
 +G+' :is(.cohab-settings-grid input,.cohab-settings-grid select,#modalSheet input:not([type=color]):not([type=checkbox]):not([type=radio]):not([type=range]),#modalSheet select,#modalSheet textarea){'+GLASS_INPUT+'}'
 +G+' :is(.cohab-settings-grid select option,#modalSheet select option){background:#1c1c1e;color:#fff}'
 +'#modal.cohab-glass-modal #modalSheet{position:relative;'+GLASS_SHEET+'}#modal.cohab-glass-modal #modalSheet:before{display:none!important}'
 +'#modal.cohab-glass-modal #modalSheet details>summary{background:transparent!important}';
const revealed=new Set();let dom=null;
const lineKey=l=>[l.role,l.action?1:0,l.content,l.trans].join('\u0001');
const glyphs=(t,start)=>Array.from(String(t||'')).map((ch,i)=>ch==='\n'?'<br>':'<span class="offglyph" style="animation-delay:'+((start+i)*50)+'ms">'+(ch===' '?'&nbsp;':esc2(ch))+'</span>').join('');
const reduceMotion=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function lineInner(l,animate){const plain=t=>esc2(t),txt=animate?glyphs:plain;
  if(l.role==='user'&&!l.action)return '<div class="col"><div class="bubble offbubble">'+esc2(l.content)+'</div></div>';
  if(l.action)return txt(l.content.replace(/^【|】$/g,''),0);
  const n=Array.from(l.content).length;return txt(l.content,0)+(l.trans?'<i>'+(animate?glyphs(l.trans,n):plain(l.trans))+'</i>':'');}
function lineBase(l){if(l.role==='user'&&l.action)return 'cvr-line cvr-nar cvr-nar-me';if(l.role==='user')return 'cvr-line msg me offmsg cvr-me';return l.action?'cvr-line cvr-nar':'cvr-line cvr-say';}
function currentLines(){return isActive()?lineRows(msgs(_call.id).filter(m=>m&&m._cs===_call.session)):[];}
// TA 的一句：字幕（声音开始时才写）对上这一句，或者后面已经有新句子、或者这一轮已经说完，就该出来了
function readyToShow(lines,i,sub,busy){const l=lines[i];if(l.role==='user'||revealed.has(l.id))return true;if(!busy)return true;if(sub&&l.content===sub)return true;return lines.slice(i+1).some(x=>x.role==='assistant'&&revealed.has(x.id));}
function transcriptHTML(){if(!isActive())return '';const lines=currentLines();if(!lines.length)return '<div class="cvr-empty">像平时一样说话就好<br>TA 会用声音回你</div>';
  const st=lineState(lines);let h=lines.map((l,i)=>'<div class="'+lineBase(l)+st.cls(i)+'" data-k="'+esc2(l.id)+'">'+lineInner(l,false)+'</div>').join('');if(st.dots)h+='<div class="cvr-dots"><b></b><b></b><b></b></div>';return h;}
function lineState(lines){const sub=_call&&_call.sub&&String(_call.sub.text||'').split('\n')[0];
  let nowIdx=-1;for(let i=lines.length-1;i>=0;i--){if(lines[i].role==='assistant'&&!lines[i].action&&sub&&lines[i].content===sub){nowIdx=i;break;}}
  if(nowIdx<0)for(let i=lines.length-1;i>=0;i--){if(lines[i].role==='assistant'&&!lines[i].action&&revealed.has(lines[i].id)){nowIdx=i;break;}}
  if(nowIdx<0)for(let i=lines.length-1;i>=0;i--){if(lines[i].role==='assistant'&&!lines[i].action){nowIdx=i;break;}}
  let lastUser=-1;for(let i=lines.length-1;i>=0;i--)if(lines[i].role==='user'){lastUser=i;break;}
  const busy=typeof _callBusy!=='undefined'&&!!_callBusy;
  return {sub,busy,dots:busy&&lastUser===lines.length-1,cls:i=>{const l=lines[i];return (i>=nowIdx-1&&i>nowIdx-3&&l.role!=='user'?' now':'')+(i===lastUser&&lastUser>nowIdx?' me-now':'');}};}
// 增量更新：已经显示的句子不重画，只改「正在说/变淡」的样子；新句子才加节点、才播进场和逐字动画。
function refresh(force){if(!hasDom()||!isActive())return;const progress=document.getElementById('cvrInspection');if(progress&&typeof cohabPhoneProgressHTML==='function'){const html=cohabPhoneProgressHTML(cohabData(_call.id),getC(_call.id));if(progress.innerHTML!==html)progress.innerHTML=html;}const body=document.getElementById('cvrBody'),sc=document.getElementById('cvrScroll');if(!body||!sc)return;
  const lines=currentLines(),st=lineState(lines),first=!dom||dom.body!==body||force==='paint';
  if(first){dom={body,nodes:new Map()};body.innerHTML='';lines.forEach(l=>revealed.add(l.id));}
  const before=sc.scrollHeight,keep=new Set(lines.map(l=>l.id));
  dom.nodes.forEach((n,k)=>{if(!keep.has(k)){n.el.remove();dom.nodes.delete(k);}});
  const empty=body.querySelector('.cvr-empty');if(lines.length&&empty)empty.remove();if(!lines.length&&!empty){body.innerHTML='<div class="cvr-empty">像平时一样说话就好<br>TA 会用声音回你</div>';dom.nodes.clear();}
  let dots=body.querySelector('.cvr-dots');if(dots)dots.remove();
  lines.forEach((l,i)=>{let n=dom.nodes.get(l.id);const key=lineKey(l),show=readyToShow(lines,i,st.sub,st.busy);
    if(!n){const el=document.createElement('div');el.dataset.k=l.id;n={el,key,shown:false};dom.nodes.set(l.id,n);body.appendChild(el);
      if(show&&(first||l.role==='user')){n.shown=true;revealed.add(l.id);el.innerHTML=lineInner(l,false);if(!first)n.enter=true;}else el.innerHTML=lineInner(l,false);}
    else if(n.key!==key){n.key=key;n.el.innerHTML=lineInner(l,false);}
    if(!n.shown&&show){n.shown=true;revealed.add(l.id);n.enter=true;}
    const cls=lineBase(l)+st.cls(i)+(n.shown?'':' cvr-wait')+(n.enter?' cvr-in':'');if(n.el.className!==cls)n.el.className=cls;
  });
  if(st.dots){dots=document.createElement('div');dots.className='cvr-dots';dots.innerHTML='<b></b><b></b><b></b>';body.appendChild(dots);}
  if(first||sc.scrollHeight!==before)lensSoon(true);
  if(following&&(first||sc.scrollHeight!==before||force))sc.scrollTop=sc.scrollHeight;
  const lt=document.getElementById('cvrLatest');if(lt)lt.hidden=following;syncMic();}
// 话筒：点了马上变色（以前点了只重画后面的共同生活页，语音页上的按钮不变）
function syncMic(){if(!hasDom())return;const on=typeof _callHF!=='undefined'&&!!_callHF;document.querySelectorAll('.cvr-mic,.cvr-mini-mic').forEach(b=>{b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false');});const i=document.getElementById('callMsg');if(i&&!narr)i.placeholder=on?'免提中·直接对TA说…':'对TA说…';}
function mic(){if(typeof callHFToggle==='function')callHFToggle();syncMic();setTimeout(syncMic,250);setTimeout(syncMic,900);}
// 旁白开关：和共同生活打字时的「旁白」一样，写的是你的动作，TA 当成你的动作来回应。
function narrToggle(){narr=!narr;const b=hasDom()&&document.querySelector('.cvr-dock .off-narrate'),d=hasDom()&&document.getElementById('callInput'),i=hasDom()&&document.getElementById('callMsg'),s=hasDom()&&document.querySelector('.cvr-dock .cvr-send');
  if(b){b.classList.toggle('on',narr);b.setAttribute('aria-pressed',narr?'true':'false');}if(d)d.classList.toggle('narration-mode',narr);if(s)s.textContent=narr?'写':'说';if(i){i.placeholder=narr?'写你的动作（第三人称）…':(typeof _callHF!=='undefined'&&_callHF)?'免提中·直接对TA说…':'对TA说…';setTimeout(()=>{if(i.focus)i.focus();},30);}}
// 共同生活开了手动回复时，说的话只记下，点「让TA回」才回；否则和平时一样说完就回。
const manual=()=>typeof manualReplySceneOn==='function'&&manualReplySceneOn('offline');
function send(){const inp=hasDom()&&document.getElementById('callMsg');if(!inp||!isActive())return;const t=String(inp.value||'').trim();if(!t)return;const v=narr?'【'+t.replace(/^【|】$/g,'')+'】':t;following=true;
  if(!manual()){inp.value=v;callSend();return;}
  inp.value='';const um={role:'user',type:'text',content:v,time:Date.now(),id:uid(),_call:true,_ck:_call.kind,_cs:_call.session};msgs(_call.id).push(um);save();_call.sub={who:'me',text:v};updateCallSub();refresh(true);}
function reply(){if(!isActive())return;if(typeof _callBusy!=='undefined'&&_callBusy){toast('TA 正在回');return;}following=true;callAI();setTimeout(()=>refresh(true),50);}
function toLatest(){following=true;const sc=hasDom()&&document.getElementById('cvrScroll');if(sc)sc.scrollTo({top:sc.scrollHeight,behavior:'smooth'});const lt=document.getElementById('cvrLatest');if(lt)lt.hidden=true;}
const micSvg=n=>typeof svgIc==='function'?svgIc('mic',n,'currentColor'):'🎙';
function paintReader(L){const c=getC(_call.id);if(!c)return;const old=document.getElementById('callMsg'),draft=old?old.value:'';
  const st=typeof offStageAttrs==='function'?offStageAttrs(c):{cls:'',style:''};L.removeAttribute('style');L.className='callscreen show active cohab-voice cvr-mode';
  const hf=typeof _callHF!=='undefined'&&_callHF;
  L.innerHTML='<div class="offstage cvr-stage'+esc2(st.cls||'')+'" style="'+esc2(st.style||'')+'">'
   +'<div class="cvr-scroll" id="cvrScroll"><div class="cvr-body" id="cvrBody"></div></div>'
   +'<header class="cvr-head"><button class="cvr-min cvr-glass" onclick="callMin()" aria-label="缩小">⤵︎</button><div class="cvr-title"><small>共同生活 · 语音</small><b>'+esc2(c.remark||c.name)+(typeof ttsDotHTML==='function'?ttsDotHTML():'')+'</b></div><button class="cvr-end cvr-glass" onclick="hangupCall()" aria-label="结束语音模式，回到文字">结束</button></header>'
   +'<div id="cvrInspection" style="position:absolute;top:82px;left:12px;right:12px;z-index:12" role="status"></div>'
   +'<button class="cvr-latest cvr-glass" id="cvrLatest" hidden onclick="CohabVoice.toLatest()">回到最新 ↓</button>'
   +'<button class="cvr-reply cvr-glass" onclick="CohabVoice.reply()">让TA回</button>'
   +'<div class="inputbar offinput callinput show cvr-dock'+(narr?' narration-mode':'')+'" id="callInput"><button class="send off-narrate'+(narr?' on':'')+'" onclick="CohabVoice.narr()" aria-pressed="'+(narr?'true':'false')+'" aria-label="旁白：写你的动作">旁白</button><button data-call-mic="1" class="send cvr-mic'+(hf?' on':'')+'" onclick="CohabVoice.mic()" title="免提·直接说" aria-label="免提" aria-pressed="'+(hf?'true':'false')+'">'+micSvg(18)+'</button><div class="off-field"><input id="callMsg" inputmode="text" enterkeyhint="send" placeholder="'+(narr?'写你的动作（第三人称）…':hf?'免提中·直接对TA说…':'对TA说…')+'" onkeydown="if(event.key===\'Enter\'){event.preventDefault();CohabVoice.send()}"></div><button class="send off-note cvr-send" onclick="CohabVoice.send()">'+(narr?'写':'说')+'</button></div>'
   +'</div><div class="callsub" id="callSub" hidden></div>';
  const inp=document.getElementById('callMsg');if(inp&&draft)inp.value=draft;
  const sc=document.getElementById('cvrScroll');if(sc)sc.addEventListener('scroll',()=>{const near=sc.scrollHeight-sc.scrollTop-sc.clientHeight<70;following=near;const lt=document.getElementById('cvrLatest');if(lt)lt.hidden=near;},{passive:true});
  dom=null;refresh('paint');lensSoon(false);clearInterval(watch);watch=setInterval(()=>{if(!isActive()){clearInterval(watch);watch=0;return;}refresh(false);},600);}
// 缩小后的小条：不显示头像、不计时；圆的玻璃话筒（点了回到语音页）+ 名字 + 放大 + 「结束」
function paintMini(L){const c=getC(_call.id);if(!c)return false;const hf=typeof _callHF!=='undefined'&&_callHF;clearInterval(watch);watch=0;dom=null;
  L.removeAttribute('style');L.className='callscreen show mini cvr-mini';if(typeof callClearBackdrop==='function')callClearBackdrop(L);
  L.innerHTML='<span class="cvr-mini-mic cvr-glass cmax'+(hf?' on':'')+'" onclick="callMax()" aria-label="回到共同生活语音">'+micSvg(17)+'</span><span class="cvr-mini-name">'+esc2(c.remark||c.name)+'<small>· 共同生活语音</small></span><span class="cmax cvr-glass" onclick="callMax()" title="放大" aria-label="放大">'+(typeof svgIc==='function'?svgIc('expand',15,'currentColor'):'⤢')+'</span><span class="cbtn cvr-mini-end cvr-glass" onclick="hangupCall()">结束</span><div class="callsub" id="callSub" hidden></div>';
  // 没拖过时，默认放在共同生活顶上两条（名字/时间、共同生活设置）的下面，不挡标题和时间；拖过就按她拖到的位置
  if(!_call._mpos){const bars=[...document.querySelectorAll('.offstage .offnav,.offstage .cohab-meta,.offstage .offmeta,.offstage .cohab-settings>summary')].filter(e=>e.offsetParent!==null),below=bars.reduce((m,e)=>Math.max(m,e.getBoundingClientRect().bottom),0);if(below>0){const op=L.offsetParent,base=op?op.getBoundingClientRect().top:0,top=Math.round(below-base+8);L.style.top=top+'px';L.style.bottom='auto';}}
  if(typeof makeMiniDraggable==='function')setTimeout(makeMiniDraggable,0);return true;}

// 语音页也登记成液态玻璃的一页（私人版玻璃主题、换了背景时）：气泡、顶栏、按钮、输入栏和共同生活用同一块镜片。
// 放在共同生活那一页前面：语音页开着时它盖在共同生活上面，先画它；结束后找不到它，自然回到共同生活那一页。
if(typeof LG_SCENES!=='undefined'&&Array.isArray(LG_SCENES)&&!LG_SCENES.some(x=>x&&x.cvr))LG_SCENES.unshift({root:'.callscreen.cvr-mode .cvr-stage.hasbg:not(.off-classic)',body:'.cvr-scroll',hosts:'.offmsg .offbubble,.cvr-head,.cvr-glass,.offinput,.offinput .send,.off-field',bubble:'offbubble',me:'.offmsg.me',shade:[.44,.22,.72,.58],off:true,cvr:true});
function lensSoon(settle){try{if(settle&&typeof lgImsgSettle==='function')lgImsgSettle();else if(typeof lgImsgSoon==='function')lgImsgSoon();}catch(_){}}
// COHAB_GLASS_KEEP_V1：镜片画在每个块里的小画布上。手机切后台时系统可能把画布清空（块就变成全透明），页面局部更新时新块也可能还没画。
// 回到前台、页面可见、共同生活或语音页里的块有变化时，把这些画布的「已画」标记清掉再整页重画一遍。
function lensRedraw(){if(!hasDom())return;const root=document.querySelector('.callscreen.cvr-mode .cvr-stage.hasbg,.offstage.hasbg');if(!root)return;try{if(typeof _lg!=='undefined'&&_lg&&_lg.failed)_lg.failed=false;}catch(_){}root.querySelectorAll('canvas.lg-canvas').forEach(c=>{c._lgKey='';});lensSoon(true);}
if(hasDom()&&document.addEventListener){document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(lensRedraw,250);});if(typeof window!=='undefined'&&window.addEventListener){window.addEventListener('pageshow',()=>setTimeout(lensRedraw,250));window.addEventListener('focus',()=>setTimeout(lensRedraw,250));}}
if(hasDom()&&typeof MutationObserver!=='undefined'){let lensT=0;const lensObs=new MutationObserver(list=>{for(const r of list){const t=r.target;if(t&&t.closest&&t.closest('.offstage.hasbg,.cvr-stage.hasbg')&&!(t.classList&&t.classList.contains('lg-canvas'))&&!Array.from(r.addedNodes||[]).every(n=>n&&n.classList&&n.classList.contains('lg-canvas'))){clearTimeout(lensT);lensT=setTimeout(()=>lensSoon(true),60);return;}}});const startLens=()=>{if(document.body)lensObs.observe(document.body,{childList:true,subtree:true});};if(document.body)startLens();else if(document.addEventListener)document.addEventListener('DOMContentLoaded',startLens);}

/* ---------- 共同生活输入框：没字时显示 ＋，展开语音模式入口 ---------- */
function trayHTML(){return '<div class="cv-tray" id="cvTray" hidden><button type="button" onclick="CohabVoice.start()" aria-label="共同生活语音模式"><b><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></b><span>语音模式</span></button><button type="button" onclick="CohabVoice.multi()" aria-label="多选删除"><b><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4" width="5" height="5" rx="1.3"/><path d="m4.6 6.6 1.2 1.1 2-2.2M12 6.5h8.5"/><rect x="3.5" y="14.5" width="5" height="5" rx="1.3"/><path d="M12 17h8.5"/></svg></b><span>多选删除</span></button></div>';}
// 多选删除（2026-10-18 用户要求）：从顶上「多选」挪到这里；点消息不再弹出编辑/删除。
function multi(){closeTray();if(typeof offSelToggle==='function'&&!(typeof _offSel!=='undefined'&&_offSel))offSelToggle();}
function closeTray(){if(!hasDom())return;const t=document.getElementById('cvTray');if(t)t.hidden=true;const b=document.querySelector('.cv-note');if(b)b.classList.remove('open');}
function sync(){if(!hasDom())return;const ta=document.getElementById('off_in'),b=document.querySelector('.cv-note');if(!ta||!b)return;const has=!!String(ta.value||'').trim();b.classList.toggle('cv-plus',!has);b.textContent=has?'记下':'＋';b.setAttribute('aria-label',has?'记下':'更多');if(has)closeTray();}
function note(){if(!hasDom())return;const ta=document.getElementById('off_in');if(ta&&String(ta.value||'').trim()){offSay();setTimeout(sync,0);return;}const t=document.getElementById('cvTray'),b=document.querySelector('.cv-note');if(!t)return;t.hidden=!t.hidden;if(b)b.classList.toggle('open',!t.hidden);}

if(typeof renderCohab==='function'){const baseRenderCohab=renderCohab;
renderCohab=function(id){const d=cohabData(id);let html;if(d&&Array.isArray(d.msgs)&&d.msgs.some(m=>m&&m._voice)){const keep=d.msgs;d.msgs=keep.filter(m=>!(m&&m._voice));try{html=baseRenderCohab(id);}finally{d.msgs=keep;}}else html=baseRenderCohab(id);
  const btn='<button class="send off-note" onclick="offSay()">记下</button>';
  if(typeof html==='string'&&html.includes(btn)){html=html.replace(btn,'<button class="send off-note cv-note cv-plus" onclick="CohabVoice.note()" aria-label="更多">＋</button>').replace('<textarea id="off_in"','<textarea id="off_in" oninput="CohabVoice.sync()" onfocus="CohabVoice.sync()"');const i=html.indexOf('cv-note');const j=html.indexOf('</div>',i);if(j>0)html=html.slice(0,j+6)+trayHTML()+html.slice(j+6);setTimeout(sync,0);}
  // COHAB_REPLY_ABOVE_PLUS_V1：「让TA回」（和多人剧场的「对谁说」）挪进输入栏，浮在右边 ＋ 的正上方
  if(typeof html==='string'&&/<div class="inputbar offinput[^"]*">/.test(html)){let acts='';html=html.replace(/<label class="cohab-theater-target">[\s\S]*?<\/label>/,m=>{acts+=m;return '';}).replace(/<button type="button" class="cohab-debug-reply[^"]*"[^>]*>[^<]*<\/button>/,m=>{acts+=m;return '';});if(acts)html=html.replace(/<div class="inputbar offinput[^"]*">/,m=>m+'<div class="cohab-float-acts">'+acts+'</div>');}
  if(typeof html==='string'){const sel=html.indexOf('class="offselect"');html=html.replace(/<button(?: type="button")? onclick="offSelToggle\(\)">(?:多选|取消)<\/button>/,(m,at)=>sel>=0&&at>sel?m:'');}
  return html;};}
// COHAB_MSG_EDIT_V1（2026-10-21 她要求加回）：共同生活里点一句话，弹出「编辑 / 删除」，可以改内容、单独删这一句；
// 弹框在共同生活里自动用下面 cohab-glass-modal 的液态玻璃磨砂材质。＋ 里的多选删除照旧保留。
// （2026-10-18 她曾要求点消息不弹编辑/删除，这次改主意要回来。）
if(typeof cohabSettingsPanel==='function'){const baseSettings=cohabSettingsPanel;
cohabSettingsPanel=function(id,o){let html=baseSettings(id,o);const n=(o&&o.voiceLog||[]).length,row='<button type="button" class="cohab-memory-open" onclick="CohabVoice.log(\''+esc2(id)+'\')"><span>共同生活语音记录</span><small>'+(isActive(id)?'进行中 · ':'')+n+' 次 ›</small></button>',m=String(html).indexOf('cohabMemoryOpen('),k=m>=0?String(html).indexOf('</button>',m)+9:String(html).lastIndexOf('</div></details>');if(k>8)html=html.slice(0,k)+row+html.slice(k);return html;};}
if(typeof offSay==='function'){const baseOffSay=offSay;
offSay=function(e){if(isActive()){toast('正在语音模式，先点「结束」再打字');return;}return baseOffSay.apply(this,arguments);};}

// 从共同生活点开的页面打上 cohab-glass-modal，用上面的气泡材质；关掉时去掉，别的页面（微信、线下约会）不受影响。
/* OFF_MODAL_GLASS_V1（2026-10-30 她要求）：单次约会里点开的框（约会设定、模型与路线诊断等）也用共同生活这一套玻璃框，两边不再一个颜色一个样；两边本来就共用同一个外观。 */
function cohabGlassSkin(){if(typeof _off==='undefined'||!_off||typeof cur!=='function'||cur().p!=='off')return false;const c=getC(_off.id);return !!c&&typeof offTheme==='function'&&offTheme(c).skin!=='classic';}
// 不包 openModal：有的页面（私人版「查看上一轮拦截内容」）拿的是最原始的 openModal，包不到。改成看着 #modal：一出现就按当前是不是共同生活决定加不加。
function markModal(){if(!hasDom())return;['modal','cfm'].forEach(k=>{const m=document.getElementById(k);if(!m)return;const want=m.classList.contains('show')&&cohabGlassSkin();if(m.classList.contains('cohab-glass-modal')!==want)m.classList.toggle('cohab-glass-modal',want);});}
function watchModal(){if(!hasDom()||typeof MutationObserver==='undefined')return;const m=document.getElementById('modal');if(m&&!m._cvWatch){m._cvWatch=true;new MutationObserver(markModal).observe(m,{attributes:true,attributeFilter:['class']});new MutationObserver(markModal).observe(document.getElementById('modalSheet')||m,{childList:true});}const f=document.getElementById('cfm');if(f&&!f._cvWatch){f._cvWatch=true;new MutationObserver(markModal).observe(f,{attributes:true,attributeFilter:['class']});}markModal();}
if(hasDom()&&typeof MutationObserver!=='undefined'){
// 确认框 #cfm 第一次用到时才建出来，所以每次弹出前再挂一次
if(typeof uiConfirm==='function'){const baseConfirm=uiConfirm;uiConfirm=function(){const r=baseConfirm.apply(this,arguments);try{watchModal();setTimeout(watchModal,0);}catch(_){}return r;};}if(document.getElementById('modal'))watchModal();else if(document.addEventListener)document.addEventListener('DOMContentLoaded',watchModal);}

/* ---------- 期间暂停共同生活自己推进的事 ---------- */
if(typeof cohabAdvance==='function'){const baseAdvance=cohabAdvance;
cohabAdvance=function(id,now){if(isActive(id))return cohabData(id);return baseAdvance(id,now);};}
['cohabPhoneAutonomyMaybe','cohabDailyRequiredMaybe','cohabPhoneFactRetryMaybe'].forEach(name=>{const base=typeof window!=='undefined'&&window[name];if(typeof base!=='function')return;window[name]=function(id){if(isActive(id))return false;return base.apply(this,arguments);};});
// 共同生活自己的总结不再把语音副本算一遍（语音结束时已经单独总结过）
if(typeof cohabSummaryRows==='function'){const baseSummaryRows=cohabSummaryRows;
cohabSummaryRows=function(d){return baseSummaryRows(d).filter(m=>!(m&&m._voice));};}

/* ---------- 通话界面接管 ---------- */
if(typeof renderCall==='function'){const baseRenderCall=renderCall;
renderCall=function(){const L=hasDom()&&document.getElementById('callLayer');if(L&&isActive()&&!_call.min){paintReader(L);return;}if(L&&isActive()&&_call.min&&paintMini(L))return;if(L)L.classList.remove('cvr-mode','cohab-voice','cvr-mini');return baseRenderCall.apply(this,arguments);};}
if(typeof updateCallSub==='function'){const baseSub=updateCallSub;
updateCallSub=function(){const r=baseSub.apply(this,arguments);if(isActive())refresh(false);return r;};}
if(typeof hangupCall==='function'){const baseHang=hangupCall;
hangupCall=function(byAI,reason){if(isActive())return end(byAI,reason);return baseHang.apply(this,arguments);};}
if(typeof callPersist==='function'){const basePersist=callPersist;
callPersist=function(){basePersist.apply(this,arguments);if(isActive()&&S._activeCall){S._activeCall.cohab=true;save(0);}};}
if(typeof restoreActiveCall==='function'){const baseRestore=restoreActiveCall;
restoreActiveCall=function(){const p=S._activeCall,wasCohab=!!(p&&p.cohab);baseRestore.apply(this,arguments);if(wasCohab&&typeof _call!=='undefined'&&_call&&_call.session===p.session){_call.cohab=true;clearInterval(_callSilTimer);clearInterval(_callTimer);renderCall();}};}

if(hasDom()&&document.createElement){const css=document.createElement('style');css.id='north-cohab-voice-style';
css.textContent=/* COHAB_WX_STATE_BW_V1：微信聊天页名字下面的共同生活状态（在家 · …）：夜间（黑色）主题字、圆点、边线都是白的，白色主题都是黑的；不再是偏黄的灰字和金色圆点 */'.cohab-wx-state{color:#fff!important;-webkit-text-fill-color:#fff;border-color:rgba(255,255,255,.45)!important;background:transparent!important}.cohab-wx-state i{background:#fff!important;box-shadow:0 0 5px rgba(255,255,255,.55)!important}.wxlight .cohab-wx-state{color:#111!important;-webkit-text-fill-color:#111;border-color:rgba(0,0,0,.4)!important}.wxlight .cohab-wx-state i{background:#111!important;box-shadow:none!important}.offinput .cohab-float-acts{position:absolute;right:11px;bottom:calc(100% + 10px);z-index:6;display:flex;align-items:center;gap:8px;pointer-events:none}.offinput .cohab-float-acts>*{pointer-events:auto;position:relative!important;top:auto!important;right:auto!important;left:auto!important;bottom:auto!important;margin:0!important}.offinput .cohab-float-acts .cohab-debug-reply{height:32px;padding:0 14px;border-radius:16px;font-size:12.5px;font-weight:600;line-height:32px}.cv-note.cv-plus{font-size:24px;font-weight:300;line-height:1;min-width:42px}.cv-note.open{transform:rotate(45deg)}.cv-tray{display:flex;align-items:flex-start;gap:22px;padding:14px 20px calc(env(safe-area-inset-bottom,0px) + 14px);border-top:.5px solid rgba(255,255,255,.08);background:rgba(10,10,11,.92)}.offstage.hasbg:not(.off-classic) .cv-tray{background:rgba(16,16,18,.3);-webkit-backdrop-filter:blur(20px) saturate(1.34);backdrop-filter:blur(20px) saturate(1.34);border-top:1px solid rgba(255,255,255,.1)}.cv-tray[hidden]{display:none!important}.cv-tray button{display:flex;flex-direction:column;align-items:center;gap:7px;padding:0;border:0;background:none;color:#e9e3da;font-size:12px}.cv-tray button b{position:relative;width:56px;height:56px;flex:0 0 56px;border-radius:18px;display:flex;align-items:center;justify-content:center;'+GLASS_BODY+'}.cv-tray button b:before{'+RING+'}.offstage.off-classic .cv-tray{background:#080808;border-top:1px solid #1d1c19}.offstage.off-classic .cv-tray button b{background:#111!important;border:1px solid #3b3730;color:#b8a78d!important;-webkit-backdrop-filter:none;backdrop-filter:none;border-radius:8px}.offstage.off-classic .cv-tray button b:before{display:none}'+READER_CSS+COHAB_GLASS_CSS;
try{(document.head||document.documentElement).appendChild(css);}catch(_){}}

/* COHAB_VOICE_PHONE_ACTIONS_V1: wait for the current sentence; preserve session and account. */
async function inspection(note,fd,focus){if(!isActive())return false;const state=S,account=actId(),id=_call.id,session=_call.session,valid=()=>S===state&&actId()===account&&isActive(id)&&_call.session===session;for(let n=0;valid()&&_callBusy&&n<300;n++)await sleep(100);if(!valid()||_callBusy)return false;const before=new Set(msgs(id).map(m=>m.id));await callAI(note,{inspectionCompletion:true,cohabInspection:{fd,focus}});return valid()&&msgs(id).some(m=>!before.has(m.id)&&m._cs===session&&m.role==='assistant'&&!m._callTranslationOf);}
window.CohabVoice={inspection,start,end,note,sync,multi,mic,narr:narrToggle,send,reply,log,remove,editLine,saveLine,delLine,history,hideSession,system,frame,toLatest,refresh,active:isActive,_archive:archive,_transcript:transcriptHTML};
})();
