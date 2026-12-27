function gsettingsSave(id){const g=S.groups.find(x=>x.id===id);if(!g)return;g.msgMin=Math.max(1,+(($('#g_min')||{}).value)||1);g.msgMax=Math.max(g.msgMin,+(($('#g_max')||{}).value)||2);const total=Math.floor(+(($('#g_total')||{}).value)||0);if(total>0)g.totalMax=Math.min(200,total);else delete g.totalMax;const roleMax={};document.querySelectorAll('.g-role-max').forEach(el=>{const cid=el.getAttribute('data-cid'),n=Math.floor(+el.value||0);if(cid&&n>0&&g.members.includes(cid))roleMax[cid]=Math.min(20,n);});if(Object.keys(roleMax).length)g.roleMsgMax=roleMax;else delete g.roleMsgMax;g.relations=String(($('#g_rel')||{}).value||'').trim();save();back();toast('已保存');}
/* ===== 群二维码：真实可扫。真人群扫码后，由出示二维码的人的小手机自动发出邀请、扫码人自动接受 ===== */
const GROUP_QR_DAYS=7;
function groupQrBase(){return location.origin&&location.origin!=='null'?(location.origin+location.pathname):'https://smallphoneapp.com/';}
function groupQrPayload(kind,id){const base=groupQrBase(),sep=base.includes('?')?'&':'?',exp=Date.now()+GROUP_QR_DAYS*86400000;
  if(kind==='pf'){const p=phoneFriendState(),pref=pfGroupPref(id),now=Date.now();pref.qrTokens=Object.fromEntries(Object.entries(pref.qrTokens||{}).filter(([,e])=>+e>now));const t=uid().replace(/[^a-z0-9]/gi,'').slice(-12);pref.qrTokens[t]=exp;save();
    return{url:base+sep+'smallphone_group='+encodeURIComponent(id)+'&from='+encodeURIComponent(p.id||'')+'&t='+t+'&exp='+exp,exp};}
  return{url:base+sep+'smallphone_rolegroup='+encodeURIComponent(id)+'&exp='+exp,exp};}
function groupQrParse(raw){try{const u=new URL(String(raw),location.href),gid=u.searchParams.get('smallphone_group'),rid=u.searchParams.get('smallphone_rolegroup'),exp=+u.searchParams.get('exp')||0;
  if(gid)return{kind:'pf',id:gid,from:String(u.searchParams.get('from')||'').toUpperCase(),t:String(u.searchParams.get('t')||''),exp};
  if(rid)return{kind:'role',id:rid,exp};}catch(_){}return null;}
function groupQrAvatarGrid(kind,id){const t=ginfoTarget(kind,id),list=t.people.slice(0,9),n=list.length,cols=n<=1?1:n<=4?2:3;return `<div class="gqr-grid" style="grid-template-columns:repeat(${cols},1fr)">${list.map(x=>`<span>${x.html}</span>`).join('')}</div>`;}
let _gqrLast=null;
function renderGroupQrPage(kind,id){const t=ginfoTarget(kind,id),q=groupQrPayload(kind,id),d=new Date(q.exp);_gqrLast={kind,id,url:q.url,name:groupDisplayName(t)};
  let svg='<div class="empty">二维码组件未载入</div>';try{if(typeof qrcode==='function'){const qr=qrcode(0,'M');qr.addData(q.url);qr.make();svg=qr.createSvgTag({cellSize:6,margin:0,scalable:true});}}catch(_){}
  return `<div class="gqr-page"><div class="gqr-nav"><button type="button" onclick="back()" aria-label="返回">‹</button><button type="button" onclick="groupQrMenu()" aria-label="更多">⋯</button></div>
  <div class="gqr-body">${groupQrAvatarGrid(kind,id)}<div class="gqr-title">群聊: ${esc(groupDisplayName(t))}</div><div class="gqr-code">${svg}<span class="gqr-logo"><svg viewBox="0 0 40 34" width="30" height="26" fill="currentColor"><path d="M15 2C7.3 2 1 7.2 1 13.6c0 3.6 2 6.8 5.1 8.9L5 26.5l4.6-2.4c1.7.5 3.5.8 5.4.8h.9a10 10 0 0 1-.4-2.8C15.5 16 21.6 11 29 11h.8C28.5 5.8 22.4 2 15 2z"/><path d="M29 13c-6.4 0-11.6 4.3-11.6 9.6S22.6 32.2 29 32.2c1.5 0 3-.2 4.3-.7l3.8 2-1-3.3c2.6-1.8 4.3-4.5 4.3-7.6C40.4 17.3 35.3 13 29 13z"/></svg></span></div>
  <div class="gqr-tip">该二维码${GROUP_QR_DAYS}天内(${d.getMonth()+1}月${d.getDate()}日前)有效，重新进入将更新</div>${kind==='role'?'<div class="gqr-tip">角色群只在这台小手机里，扫码会直接打开这个群</div>':''}</div>
  <button type="button" class="gqr-save" onclick="groupQrSave()">保存图片</button></div>`;}
function groupQrMenu(){openModal(`<h3>群二维码</h3><button class="btn g" style="margin-bottom:8px" onclick="closeModal();groupQrSave()">保存图片</button><button class="btn g" style="margin-bottom:8px" onclick="closeModal();go('wxscan')">扫一扫</button><button class="btn g" onclick="closeModal()">取消</button>`);}
function groupQrSave(){const q=_gqrLast;if(!q||typeof qrcode!=='function'){toast('二维码组件未载入');return;}try{const qr=qrcode(0,'M');qr.addData(q.url);qr.make();const a=document.createElement('a');a.download='群聊-'+String(q.name||'群聊').slice(0,20)+'.png';a.href=qr.createDataURL(8,4);a.click();toast('已保存二维码图片');}catch(_){toast('保存失败');}}
/* 扫一扫识别群二维码；识别成功返回 true，交给好友二维码之前先判断。 */
function groupQrScanResult(raw){const q=groupQrParse(raw);if(!q)return false;if(q.exp&&q.exp<Date.now()){toast('该群二维码已过期，请让对方重新打开二维码');return true;}
  if(q.kind==='role'){const g=S.groups.find(x=>x.id===q.id);if(!g){toast('这是别的小手机里的角色群，只能在那台小手机里打开');return true;}stack=stack.filter(x=>x.p!=='wxscan');go('group',{id:q.id});return true;}
  const p=phoneFriendState();if(pfGroupById(q.id)){stack=stack.filter(x=>x.p!=='wxscan');openPhoneFriendGroup(q.id);return true;}
  if(!q.from||q.from===p.id){toast('这张二维码无法识别');return true;}
  p.groupJoinPending=p.groupJoinPending||{};p.groupJoinPending[q.id]={from:q.from,t:q.t,exp:q.exp,at:Date.now(),sent:false};save();
  if(phoneFriendById(q.from)){pfGroupJoinSend(q.id);toast('已申请进群，对方小手机收到后会自动拉你进群');}
  else{if(typeof phoneFriendRequest==='function')phoneFriendRequest(q.from);toast('需要先和出示二维码的人成为小手机好友，通过后会自动申请进群');}
  stack=stack.filter(x=>x.p!=='wxscan');if(!stack.length)stack.push({p:'wechat'});render();return true;}
function pfGroupJoinSend(gid){const p=phoneFriendState(),j=p.groupJoinPending&&p.groupJoinPending[gid];if(!j||j.sent||!phoneFriendById(j.from))return false;j.sent=true;save();sendPhoneFriendBody(j.from,pfPack({type:'group_join_request',groupId:gid,token:j.t,name:S.me.name||''}),{silent:true});return true;}
/* 同步时处理：出示人收到进群申请→校验自己发出的二维码→用现有好友邀请拉人；扫码人收到对应邀请→自动接受。 */
function pfGroupQrProcess(rows){const p=phoneFriendState();p.groupQrHandled=Array.isArray(p.groupQrHandled)?p.groupQrHandled:[];let dirty=false;
  Object.keys(p.groupJoinPending||{}).forEach(gid=>{const j=p.groupJoinPending[gid];if(j.exp&&j.exp<Date.now()){delete p.groupJoinPending[gid];dirty=true;return;}if(pfGroupById(gid)){delete p.groupJoinPending[gid];dirty=true;return;}if(!j.sent&&pfGroupJoinSend(gid))dirty=true;});
  (rows||[]).forEach(m=>{const id=''+(m.id||''),from=(''+(m.from_id||m.from||'')).toUpperCase();if(!id||!from||from===p.id||p.groupQrHandled.includes(id))return;const pl=pfUnpack(String(m.body||m.text||''));if(!pl)return;
    if(pl.type==='group_join_request'&&pl.groupId){p.groupQrHandled.push(id);dirty=true;const g=pfGroupById(pl.groupId),exp=g&&(pfGroupPref(pl.groupId).qrTokens||{})[pl.token];
      if(g&&exp&&+exp>Date.now()&&phoneFriendById(from)&&!pfGroupMemberById(g,from))phoneFriendSendGroupInvites(pl.groupId,[from]).catch(()=>{});}
    else if(pl.type==='group_invite'&&pl.groupId&&pl.inviteId){const j=p.groupJoinPending&&p.groupJoinPending[pl.groupId];if(j&&from===j.from){p.groupQrHandled.push(id);dirty=true;delete p.groupJoinPending[pl.groupId];setTimeout(()=>pfGroupInviteAccept(id,pl.inviteId,true),50);}}});
  if(p.groupQrHandled.length>300)p.groupQrHandled=p.groupQrHandled.slice(-300);if(dirty)save();}
/* 选择联系人（加人）/ 移出成员：照真微信的独立页面 */
let _gpick={kind:'',id:'',mode:'',sel:[],q:''};
function gpickItems(kind,id,mode){
  if(mode==='pay'){if(kind==='pf'){const p=phoneFriendState(),g=pfGroupById(id)||{members:[]};return (g.members||[]).filter(m=>pfKeyOf(m)&&pfKeyOf(m)!==String(p.id||'').toUpperCase()).map(m=>{const k=pfKeyOf(m),f=phoneFriendById(k);return{key:k,name:pfGroupMemberName(g,m)||k,avatar:pfAvatarHTML(f||m)};});}
    const g=S.groups.find(x=>x.id===id)||{members:[]};return g.members.map(cid=>{const c=getC(cid);return c?{key:cid,name:gnm(g,cid),avatar:av(c.avatar)}:null;}).filter(Boolean);}
  if(mode==='admin'||mode==='mute'){const me=gmMeKey(kind),owner=gmOwnerKey(kind,id),admins=gmAdmins(kind,id),mutes=gmMutes(kind,id);
    const keys=kind==='pf'?((pfGroupById(id)||{}).members||[]).map(pfKeyOf):['me'].concat((gmGroup(kind,id)||{members:[]}).members);
    return keys.filter(k=>k&&(mode==='admin'?k!==owner&&!admins.includes(k):k!==me&&!mutes[k]&&gmCanActOn(kind,id,me,k,'mute'))).map(k=>{let avatar,nick='';if(kind==='pf'){const g=pfGroupById(id),m=pfGroupMemberById(g,k)||{phone_id:k},f=phoneFriendById(k);avatar=pfAvatarHTML(f||m);if(f&&m.display_name&&pfFriendDisplayName(f)!==m.display_name)nick=m.display_name;}else{const c=k==='me'?null:getC(k),g=gmGroup(kind,id);avatar=av(k==='me'?S.me.avatar:(c?c.avatar:'🙂'));const nk=g.nicks&&g.nicks[k];if(c&&nk&&nk!==(c.remark||c.name))nick=nk;}return{key:k,name:kind==='pf'?gmMemberName(kind,id,k):(k==='me'?(S.me.name||'我'):((getC(k)||{}).remark||(getC(k)||{}).name||'成员')),nick,avatar};});}
  if(kind==='pf'){const p=phoneFriendState(),g=pfGroupById(id)||{members:[]},inGroup=new Set((g.members||[]).map(pfKeyOf)),owner=(''+(g.owner_id||'')).toUpperCase();
    if(mode==='remove')return (g.members||[]).filter(m=>{const k=pfKeyOf(m);return k!==p.id&&k!==owner&&gmCanActOn('pf',id,p.id,k,'kick');}).map(m=>{const k=pfKeyOf(m),f=phoneFriendById(k);return{key:k,name:pfGroupMemberName(g,m),nick:f&&pfFriendDisplayName(f)!==(m.display_name||'')?(m.display_name||''):'',avatar:pfAvatarHTML(m),info:`phoneFriendManage('${k}')`};});
    return (p.friends||[]).map(f=>{const k=(''+(f.phone_id||f.id)).toUpperCase();return{key:k,name:pfFriendDisplayName(f),avatar:pfAvatarHTML(f),inGroup:inGroup.has(k)};});}
  const g=S.groups.find(x=>x.id===id)||{members:[]};
  if(mode==='remove')return g.members.map(cid=>{const c=getC(cid);if(!c)return null;const nk=g.nicks&&g.nicks[cid];return{key:cid,name:c.remark||c.name,nick:nk&&nk!==(c.remark||c.name)?nk:'',avatar:av(c.avatar),info:`go('contactInfo',{id:'${cid}'})`};}).filter(Boolean);
  return wxRoleContacts().map(c=>({key:c.id,name:c.remark||c.name,avatar:av(c.avatar),inGroup:g.members.includes(c.id)}));}
function gpickCircle(on,locked){return `<span class="gpick-check${on?' on':''}${locked?' locked':''}" aria-hidden="true">${on?'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':''}</span>`;}
function gpickRowsHTML(){const {kind,id,mode,sel,q}=_gpick,all=gpickItems(kind,id,mode),qq=String(q||'').trim().toLowerCase(),items=qq?all.filter(x=>String(x.name||'').toLowerCase().includes(qq)||String(x.nick||'').toLowerCase().includes(qq)):all;
  if(mode==='pay'&&!items.length)return `<div class="gpick-empty">${qq?'没有找到':'群里还没有别人'}</div>`;
  if(mode==='pay'){const map={};items.forEach(x=>{const k=wxContactInitial(x.name);(map[k]||(map[k]=[])).push(x);});
    return Object.keys(map).sort((a,b)=>a==='#'?1:b==='#'?-1:a.localeCompare(b)).map(k=>`<section class="gpick-list" id="gpick-${k==='#'?'hash':k}"><h4>${k}</h4>${map[k].sort((a,b)=>a.name.localeCompare(b.name,'zh-Hans-CN')).map(x=>`<div class="gpick-row gpay-row" onclick="groupPayPickGo('${x.key}')"><span class="gpick-av">${x.avatar}</span><span class="gpick-name"><b>${esc(x.name)}</b></span></div>`).join('')}</section>`).join('');}
  const row=x=>{const on=x.inGroup||sel.includes(x.key);return `<div class="gpick-row${x.inGroup?' locked':''}" onclick="${x.inGroup?'':`gpickToggle('${x.key}')`}">${gpickCircle(on,x.inGroup)}<span class="gpick-av">${x.avatar}</span><span class="gpick-name"><b>${esc(x.name)}</b>${x.nick?`<small>昵称：${esc(x.nick)}</small>`:''}</span>${x.info?`<button type="button" class="gpick-info" aria-label="查看资料" onclick="event.stopPropagation();${x.info}"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="10"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none"/></svg></button>`:''}</div>`;};
  if(!items.length)return `<div class="gpick-empty">${qq?'没有找到':'没有可选的'+(mode==='remove'?'成员':'联系人')}</div>`;
  if(mode==='remove')return `<section class="gpick-list">${items.map(row).join('')}</section>`;
  if(mode==='admin'){const left=GROUP_ADMIN_MAX-gmAdmins(kind,id).length;if(sel.length>left)_gpick.sel=sel.slice(0,left);}
  const map={};items.forEach(x=>{const k=wxContactInitial(x.name);(map[k]||(map[k]=[])).push(x);});
  return Object.keys(map).sort((a,b)=>a==='#'?1:b==='#'?-1:a.localeCompare(b)).map(k=>`<section class="gpick-list" id="gpick-${k==='#'?'hash':k}"><h4>${k}</h4>${map[k].sort((a,b)=>a.name.localeCompare(b.name,'zh-Hans-CN')).map(row).join('')}</section>`).join('');}
function gpickDoneHTML(){const n=_gpick.sel.length;return `<button type="button" class="gpick-done${n?' on':''}" ${n?'':'disabled'} onclick="gpickDone()">完成${n?'('+n+')':''}</button>`;}
function renderGroupPick(kind,id,mode){if(_gpick.kind!==kind||_gpick.id!==id||_gpick.mode!==mode)_gpick={kind,id,mode,sel:[],q:''};const add=mode==='add';
  if(mode==='pay')return `<div class="gpick-page gpay-page"><div class="gpick-nav"><button type="button" class="gpick-close" onclick="back()" aria-label="关闭"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5l14 14M19 5L5 19"/></svg></button><b>选择收款方</b><span></span></div>
    <label class="gpick-search">${svgIc('search',18,'currentColor')}<input id="gpick-q" placeholder="搜索" value="${esc(_gpick.q)}" oninput="gpickSearch(this.value)" autocomplete="off"></label>
    <div class="gpick-scroll" id="gpick-rows">${gpickRowsHTML()}</div><nav class="gpick-rail">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').map(k=>`<button type="button" onclick="gpickJump('${k}')">${k}</button>`).join('')}</nav></div>`;
  if(mode==='admin'||mode==='mute'){const rail2=`<nav class="gpick-rail">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').map(k=>`<button type="button" onclick="gpickJump('${k}')">${k}</button>`).join('')}</nav>`;
    return `<div class="gpick-page"><div class="gpick-nav"><button type="button" class="gpick-cancel" onclick="back()">取消</button><b>选择群成员</b><span class="gpick-top-done">${gpickDoneHTML()}</span></div>
    <label class="gpick-search">${svgIc('search',18,'currentColor')}<input id="gpick-q" placeholder="搜索" value="${esc(_gpick.q)}" oninput="gpickSearch(this.value)" autocomplete="off"></label>
    <div class="gpick-scroll" id="gpick-rows">${gpickRowsHTML()}</div>${rail2}</div>`;}
  const rail=add?`<nav class="gpick-rail">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('').map(k=>`<button type="button" onclick="gpickJump('${k}')">${k}</button>`).join('')}</nav>`:'';
  return `<div class="gpick-page"><div class="gpick-nav">${add?`<button type="button" class="gpick-close" onclick="back()" aria-label="关闭"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 5l14 14M19 5L5 19"/></svg></button>`:`<button type="button" class="gpick-cancel" onclick="back()">取消</button>`}<b>${add?'选择联系人':'移出成员'}</b><span class="gpick-top-done">${add?'':gpickDoneHTML()}</span></div>
  <label class="gpick-search">${svgIc('search',18,'currentColor')}<input id="gpick-q" placeholder="搜索" value="${esc(_gpick.q)}" oninput="gpickSearch(this.value)" autocomplete="off"></label>
  <div class="gpick-scroll" id="gpick-rows">${gpickRowsHTML()}</div>${rail}
  ${add?`<div class="gpick-bottom"><span></span><span class="gpick-bottom-done">${gpickDoneHTML()}</span></div>`:''}</div>`;}
function gpickRefresh(){const r=$('#gpick-rows');if(r)r.innerHTML=gpickRowsHTML();document.querySelectorAll(_gpick.mode==='add'?'.gpick-bottom-done':'.gpick-top-done').forEach(el=>{el.innerHTML=gpickDoneHTML();});}
function gpickToggleLimit(key){if(_gpick.mode==='admin'&&!_gpick.sel.includes(key)&&_gpick.sel.length>=GROUP_ADMIN_MAX-gmAdmins(_gpick.kind,_gpick.id).length){toast('最多可设置'+GROUP_ADMIN_MAX+'个管理员');return true;}return false;}
function gpickToggle(key){if(gpickToggleLimit(key))return;const i=_gpick.sel.indexOf(key);if(i>=0)_gpick.sel.splice(i,1);else _gpick.sel.push(key);gpickRefresh();}
function gpickSearch(v){_gpick.q=String(v||'');gpickRefresh();}
function gpickJump(k){const e=$('#gpick-'+(k==='#'?'hash':k));if(e)try{e.scrollIntoView({block:'start'});}catch(_){}}
async function gpickDone(){const {kind,id,mode}=_gpick,sel=_gpick.sel.slice();if(!sel.length)return;
  if(mode==='admin'){if(gmSetAdmins(kind,id,gmAdmins(kind,id).concat(sel)))toast('已设置管理员');back();return;}
  if(mode==='mute'){gmanageMuteChoose(kind,id,sel);return;}
  if(kind==='pf'){if(mode==='add'){try{await pfEnsure();await phoneFriendSendGroupInvites(id,sel);toast('已发送群聊邀请，对方同意后加入');back();await phoneFriendSync(true);}catch(e){toast(e.message||'邀请失败');}return;}
    const p=phoneFriendState(),g=pfGroupById(id);if(!g||!gmCanManage('pf',id)){toast('只有群主和管理员可以移出成员');return;}if(!await uiConfirm('将选中的 '+sel.length+' 人移出群聊？',{danger:true}))return;let ok=0,asked=0;
    for(const mid of sel){const r=await gmKick('pf',id,p.id,mid);if(r===true)ok++;else if(r==='requested')asked++;}
    save();back();toast(ok?'已移出 '+ok+' 人':asked?'已通知群主的小手机移出 '+asked+' 人，群主小手机同步后生效':'移出失败，请稍后重试');phoneFriendSync(true,false,true).catch(()=>{});return;}
  const g=S.groups.find(x=>x.id===id);if(!g)return;
  if(mode==='add'){sel.forEach(cid=>{const c=getC(cid);if(!c||g.members.includes(cid))return;g.members.push(cid);g.msgs.push({senderId:'me',type:'sys',content:'你邀请'+(c.remark||c.name)+'加入了群聊',time:Date.now(),id:uid()});});}
  else{if(!await uiConfirm('将选中的 '+sel.length+' 人移出群聊？',{danger:true}))return;sel.forEach(cid=>{const c=getC(cid);g.members=g.members.filter(x=>x!==cid);if(Array.isArray(g.responders))g.responders=g.responders.filter(x=>x!==cid);g.msgs.push({senderId:'me',type:'sys',content:(c?(c.remark||c.name):'成员')+' 被移出了群聊',time:Date.now(),id:uid()});});}
  save();back();}
async function ginfoLeave(kind,id){if(kind==='pf'){const g=pfGroupById(id);if(g&&pfGroupIsOwner(g))phoneFriendDisbandGroup(id);else phoneFriendLeaveGroup(id);return;}const g=S.groups.find(x=>x.id===id);if(!g)return;if(!await uiConfirm('退出「'+groupDisplayName(g)+'」？\n角色群只在你的小手机里，退出后这个群和聊天记录会一起删除。',{danger:true}))return;S.groups=S.groups.filter(x=>x.id!==id);save();stack=stack.filter(x=>!((x.p==='group'&&x.id===id)||(x.p==='ginfo'&&x.id===id)));if(!stack.length)stack.push({p:'wechat'});render();}
/* ===== 查找聊天内容：照真微信的独立页面 ===== */
const GSEARCH_CATS=['群成员','日期','图片与视频','文件','链接','音乐与音频','交易','小程序','视频号','名片','位置','笔记','商品与小店','礼物','表情'];
let _gsearch={kind:'',id:'',q:'',cat:'',member:'',day:''};
function gsearchRows(kind,id){
  if(kind==='pf'){const g=pfGroupById(id)||{members:[]},p=phoneFriendState();return pfGroupMessages(id).filter(m=>!m.recalled).map(m=>{const pl=pfMsgPayload(m)||{},me=m.from===p.id,ff=me?null:(phoneFriendById(m.from)||pfGroupMemberById(g,m.from)||{phone_id:m.from});return{who:me?(S.me.name||'我'):pfGroupMemberName(g,pfGroupMemberById(g,m.from)||{phone_id:m.from}),whoKey:me?'me':(''+m.from).toUpperCase(),avatar:me?av(S.me.avatar):pfAvatarHTML(ff),type:pl.type||'text',text:pfMsgPreview(m),time:+m.time||0};});}
  const g=S.groups.find(x=>x.id===id);if(!g)return[];return g.msgs.filter(m=>m.type!=='sys').map(m=>{const c=m.senderId==='me'?null:getC(m.senderId);return{who:gnm(g,m.senderId),whoKey:m.senderId,avatar:av(m.senderId==='me'?S.me.avatar:(c?c.avatar:'🙂')),type:m.type||'text',text:gmText(m),time:+m.time||0,jump:m.id?"wxSearchJump('group','"+id+"','"+m.id+"')":''};});}
function gsearchCatOf(r){const t=String(r.type||'');if(t==='sticker')return'表情';if(t==='image'||t==='video'||t==='photo')return'图片与视频';if(t==='file')return'文件';if(t==='weblink'||t==='link'||(t==='text'&&/https?:\/\//i.test(r.text||'')))return'链接';if(t==='voice'||t==='music'||t==='audio')return'音乐与音频';if(t==='transfer'||t==='redpacket'||t==='familycard')return'交易';if(t==='namecard')return'名片';if(t==='location')return'位置';if(t==='gift')return'礼物';if(t==='note')return'笔记';if(t==='shop'||t==='product'||t==='deliveryorder')return'商品与小店';if(t==='miniapp')return'小程序';if(t==='channel')return'视频号';return'';}
function gsearchDay(ms){const d=new Date(ms);return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日';}
function gsearchResultHTML(r){return `<div class="gsearch-hit"${r.jump?` onclick="${r.jump}"`:''}><span class="gsearch-av">${r.avatar}</span><span class="gsearch-main"><b>${esc(r.who)}</b><span>${esc(String(r.text||'').slice(0,90))}</span></span><small>${r.time?(gsearchDay(r.time)===gsearchDay(Date.now())?hm(r.time):gsearchDay(r.time).replace(/^\d+年/,'')):''}</small></div>`;}
function gsearchBodyHTML(){const s=_gsearch,rows=gsearchRows(s.kind,s.id),q=String(s.q||'').trim();
  if(!q&&!s.cat)return `<div class="gsearch-quick"><div class="gsearch-quick-title">快速搜索聊天内容</div><div class="gsearch-grid">${GSEARCH_CATS.map(c=>`<button type="button" onclick="gsearchPick('${c}')">${c}</button>`).join('')}</div></div>`;
  let list=rows;
  if(s.cat==='群成员'&&!s.member){const seen=new Map();rows.forEach(r=>{if(!seen.has(r.whoKey))seen.set(r.whoKey,r);});const people=[...seen.values()].filter(r=>!q||r.who.includes(q));return `<div class="gsearch-head">群成员</div>${people.map(r=>`<div class="gsearch-hit" onclick="gsearchMember('${r.whoKey}')"><span class="gsearch-av">${r.avatar}</span><span class="gsearch-main"><b>${esc(r.who)}</b></span></div>`).join('')||'<div class="gsearch-empty">暂无群成员消息</div>'}`;}
  if(s.cat==='日期'&&!s.day){const days=[...new Set(rows.filter(r=>r.time).map(r=>gsearchDay(r.time)))].reverse();return `<div class="gsearch-head">日期</div>${days.map(d=>`<div class="gsearch-hit" onclick="gsearchDayPick('${d}')"><span class="gsearch-main"><b>${d}</b><span>${rows.filter(r=>r.time&&gsearchDay(r.time)===d).length} 条消息</span></span></div>`).join('')||'<div class="gsearch-empty">暂无聊天记录</div>'}`;}
  if(s.cat==='群成员')list=list.filter(r=>r.whoKey===s.member);else if(s.cat==='日期')list=list.filter(r=>r.time&&gsearchDay(r.time)===s.day);else if(s.cat)list=list.filter(r=>gsearchCatOf(r)===s.cat);
  if(q)list=list.filter(r=>String(r.text||'').includes(q)||String(r.who||'').includes(q));
  list=list.slice(-80).reverse();
  return `${s.cat?`<div class="gsearch-head">${esc(s.cat)}${s.member?' · '+esc((list[0]||{}).who||''):''}${s.day?' · '+esc(s.day):''}</div>`:''}${list.map(gsearchResultHTML).join('')||`<div class="gsearch-empty">${q?'没有找到“'+esc(q)+'”相关的聊天记录':'暂无'+esc(s.cat||'相关')+'内容'}</div>`}`;}
function renderGroupSearchPage(kind,id){if(_gsearch.kind!==kind||_gsearch.id!==id)_gsearch={kind,id,q:'',cat:'',member:'',day:''};
  setTimeout(()=>{const el=$('#gsearch-q');if(el&&!_gsearch.cat&&!_gsearch.q)try{el.focus();}catch(_){}},80);
  return `<div class="gsearch-page"><div class="gsearch-top"><label class="gsearch-box">${svgIc('search',18,'currentColor')}<input id="gsearch-q" placeholder="搜索" value="${esc(_gsearch.q)}" oninput="gsearchInput(this.value)" autocomplete="off">${_gsearch.cat?`<button type="button" class="gsearch-chip" onclick="gsearchPick('')">${esc(_gsearch.cat)} ✕</button>`:''}</label><button type="button" class="gsearch-cancel" onclick="back()">取消</button></div><div class="gsearch-scroll" id="gsearch-body">${gsearchBodyHTML()}</div></div>`;}
function gsearchRefresh(){const b=$('#gsearch-body');if(b)b.innerHTML=gsearchBodyHTML();}
function gsearchInput(v){_gsearch.q=String(v||'');gsearchRefresh();}
function gsearchPick(cat){_gsearch.cat=cat;_gsearch.member='';_gsearch.day='';render();}
function gsearchMember(k){_gsearch.member=k;gsearchRefresh();}
function gsearchDayPick(d){_gsearch.day=d;gsearchRefresh();}
function ginfoSearch(kind,id){go('gsearch',{kind,id});}
function ginfoSearchModal(kind,id){openModal(`<h3>查找聊天内容</h3><div class="field"><input id="gi_q" placeholder="搜索" oninput="ginfoSearchRun('${kind}','${id}')" autocomplete="off"></div><div id="gi_hits" class="ginfo-hits"></div><button class="btn g" style="margin-top:8px" onclick="closeModal()">关闭</button>`);setTimeout(()=>{const el=$('#gi_q');if(el)el.focus();},60);}
function ginfoSearchRun(kind,id){const q=String(($('#gi_q')||{}).value||'').trim(),box=$('#gi_hits');if(!box)return;if(!q){box.innerHTML='';return;}let rows;
  if(kind==='pf'){const g=pfGroupById(id)||{members:[]},p=phoneFriendState();rows=pfGroupMessages(id).filter(m=>!m.recalled).map(m=>({who:m.from===p.id?(S.me.name||'我'):pfGroupMemberName(g,pfGroupMemberById(g,m.from)||{phone_id:m.from}),text:pfMsgPreview(m),time:m.time}));}
  else{const g=S.groups.find(x=>x.id===id);rows=g?g.msgs.filter(m=>m.type!=='sys').map(m=>({who:gnm(g,m.senderId),text:gmText(m),time:m.time})):[];}
  const hits=rows.filter(r=>String(r.text||'').includes(q)).slice(-50).reverse();
  box.innerHTML=hits.length?hits.map(r=>`<div class="ginfo-hit"><b>${esc(r.who)}</b><span>${esc(String(r.text||'').slice(0,80))}</span><small>${r.time?hm(r.time):''}</small></div>`).join(''):'<div class="hint" style="text-align:center">没有找到相关聊天记录</div>';}
function gToggleResp(gid,cid,el){const g=S.groups.find(x=>x.id===gid);g.responders=g.responders||g.members.slice();const i=g.responders.indexOf(cid);if(i>=0)g.responders.splice(i,1);else g.responders.push(cid);const on=g.responders.indexOf(cid)>=0;if(el.classList.contains('gsettings-chip')){el.classList.toggle('on',on);save();return;}el.style.background=on?'#07c160':'#2c2c2e';el.style.color=on?'#fff':'#ccc';}
function gAvatar(id){pickFile('image/*',async f=>{const g=S.groups.find(x=>x.id===id);g.avatar=await compress(f,256,.8);save();render();});}
function saveGroup(id){const g=S.groups.find(x=>x.id===id);g.name=$('#gn').value.trim()||g.name;g.msgMin=Math.max(1,+$('#g_min').value||1);g.msgMax=Math.max(g.msgMin,+$('#g_max').value||2);g.relations=$('#g_rel').value.trim();
  g.nicks=g.nicks||{};{const mv=($('#gnick_me')||{}).value;if(mv!=null){const v=mv.trim().slice(0,16);if(v)g.nicks.me=v;else delete g.nicks.me;}g.members.forEach(cid=>{const el=$('#gnick_'+cid);if(el){const v=(el.value||'').trim().slice(0,16);if(v)g.nicks[cid]=v;else delete g.nicks[cid];}});}
  save();closeModal();render();toast('已保存');}
function g_addMember(id){const g=S.groups.find(x=>x.id===id);const avail=S.contacts.filter(c=>!c.deleted&&g.members.indexOf(c.id)<0);if(!avail.length){toast('没有可拉的角色了');return;}
  openModal(`<h3>拉人进群</h3>${avail.map(c=>`<div class="section"><div class="it" onclick="S.groups.find(x=>x.id==='${id}').members.push('${c.id}');S.groups.find(x=>x.id==='${id}').msgs.push({senderId:'me',type:'sys',content:'${esc(c.name)} 加入了群聊',time:Date.now(),id:uid()});save();closeModal();render()">${esc(c.remark||c.name)}<span class="v">＋</span></div></div>`).join('')}<button class="btn g" style="margin-top:8px" onclick="closeModal()">关闭</button>`);}
/* ===== 情侣空间 ===== */
function coupleDefaultState(id){const gr={};Object.keys(LOCKABLE).forEach(k=>gr[k]=true);const ga=S.contacts.filter(x=>!x.deleted&&x.id!==id).map(x=>x.id);return {cid:id,startDate:todayStr(),married:false,anniversaries:[],goals:[],grant:gr,gagAuth:ga,locks:{},gags:{},walletAuth:true,jailAuth:true,wxLoginAuth:true,remoteControlAuth:true,remoteControlAutoApprove:true,escalate:true,behavior:{enabled:true,items:[]},companion:companionDefaultState()};}
function coupleHasActiveRole(){const c=S.couple&&S.couple.cid&&getC(S.couple.cid);return !!(c&&!c.deleted);}
async function bindCouple(id){const c=getC(id);
  if(S.couple&&S.couple.cid===id){go('couple');return;}/* 已经绑定的就是这个角色 → 直接进情侣空间，绝不重置天数/纪念日/授权 */
  if(S.couple&&S.couple.cid&&S.couple.cid!==id){if(!await uiConfirm('已绑定其他角色，换成 '+(c.remark||c.name)+'？这会重置在一起的天数和授权哦。'))return;}
  S.couple=coupleDefaultState(id);save();render();toast('已绑定情侣空间');}
function coupleGoalStore(){if(!S.couple)return[];if(!Array.isArray(S.couple.goals))S.couple.goals=[];return S.couple.goals;}
function coupleGoalTitle(v){return String(v||'').replace(/[\[\]【】|｜]/g,' ').replace(/\s+/g,' ').trim().slice(0,30);}
function coupleGoalActive(g,date){date=date||todayStr();return !!(g&&g.active!==false&&calDateParts(g.startDate)&&calDayDiff(date,g.startDate)>=0&&(!calDateParts(g.endDate)||calDayDiff(g.endDate,date)>=0));}
function coupleGoalKey(g){return'couple_goal_'+String(g&&g.id||'');}
function coupleGoalDone(g,date){return !!(g&&g.completedDays&&g.completedDays[date||todayStr()]);}
function coupleGoalUpsert(title,startDate,endDate,time,source){if(!S.couple)return null;title=coupleGoalTitle(title);startDate=calDateParts(startDate)?startDate:todayStr();endDate=calDateParts(endDate)?endDate:'';time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(time||''))?String(time):'20:00';if(!title||endDate&&calDayDiff(endDate,startDate)<0)return null;const goals=coupleGoalStore(),same=goals.find(g=>g.active!==false&&coupleGoalTitle(g.title)===title);if(same){same.startDate=startDate;same.endDate=endDate;same.time=time;same.source=source||same.source||'manual';return same;}const g={id:uid(),title,startDate,endDate,time,active:true,source:source||'manual',createdAt:Date.now(),completedDays:{}};goals.unshift(g);return g;}
function coupleGoalModal(id){const g=id&&coupleGoalStore().find(x=>x.id===id),today=todayStr();openModal(`<h3>${g?'编辑共同目标':'制定共同目标'}</h3><div class="hint" style="line-height:1.7;margin-bottom:12px">角色会在设定时间后自然监督；当天成功提醒一次后不会反复催。完成后会显示“今天已完成，明天继续”。</div><div class="field"><label>目标</label><input id="cg_title" maxlength="30" value="${esc(g&&g.title||'')}" placeholder="健身 / 学习 / 按时吃饭"></div><div class="field"><label>开始日期</label><input id="cg_start" type="date" value="${g&&g.startDate||today}"></div><div class="field"><label>截止日期</label><input id="cg_end" type="date" value="${g&&g.endDate||''}"><div class="hint">留空表示长期坚持</div></div><div class="field"><label>每天提醒时间</label><input id="cg_time" type="time" value="${g&&g.time||'20:00'}"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="coupleGoalSave('${g&&g.id||''}')">保存</button></div>`);}
function coupleGoalSave(id){const title=coupleGoalTitle(($('#cg_title')||{}).value),start=($('#cg_start')||{}).value,end=($('#cg_end')||{}).value,time=($('#cg_time')||{}).value;if(!title){toast('请填写目标');return;}if(!calDateParts(start)||end&&(!calDateParts(end)||calDayDiff(end,start)<0)){toast('请检查开始和截止日期');return;}const old=id&&coupleGoalStore().find(x=>x.id===id);if(old){old.title=title;old.startDate=start;old.endDate=end;old.time=time||'20:00';old.active=true;}else coupleGoalUpsert(title,start,end,time,'manual');save();closeModal();render();toast('共同目标已保存');}
function coupleGoalComplete(id,quiet){const g=coupleGoalStore().find(x=>x.id===id);if(!g)return false;const today=todayStr();g.completedDays=g.completedDays||{};g.completedDays[today]=Date.now();save();if(cur().p==='couple')render();if(!quiet){toast('今天已完成，明天继续');const c=getC(S.couple.cid);if(c&&!c.blocked)scheduleFeatureReply(c.id,featureEventNote('共同目标今日完成',S.me.name+'刚把共同目标「'+g.title+'」标记为今天已完成。今天不再需要监督这项；请结合最近上下文和你本人性格自然回应ta的完成，不要像打卡系统。明天仍按计划继续。'),120);}return true;}
function coupleGoalToggle(id){const g=coupleGoalStore().find(x=>x.id===id);if(!g)return;g.active=g.active===false;save();render();toast(g.active?'已继续监督':'已暂停监督');}
function coupleGoalDelete(id){askConfirm('删除这个共同目标？',()=>{S.couple.goals=coupleGoalStore().filter(x=>x.id!==id);save();render()},{danger:true});}
function coupleGoalRows(){const today=todayStr(),F=S._calFired||{},goals=coupleGoalStore();if(!goals.length)return'<div class="empty" style="padding:14px">还没有共同目标，可以自己添加，也可以在聊天里请ta每天监督你</div>';return goals.map(g=>{const done=coupleGoalDone(g,today),active=coupleGoalActive(g,today),reminded=F[coupleGoalKey(g,today)]===today,status=done?'今天已完成 · 明天继续':g.active===false?'已暂停':!active?(calDayDiff(today,g.startDate)<0?'将于 '+g.startDate+' 开始':'已到截止日期'):reminded?'今天已监督':'今天等待 '+(g.time||'20:00')+' 监督',range=g.startDate+' → '+(g.endDate||'长期');return `<div style="margin:0 11px 9px;padding:13px;border-radius:14px;background:linear-gradient(135deg,rgba(232,157,181,.13),rgba(104,75,126,.12));border:1px solid rgba(232,157,181,.15)"><div style="display:flex;align-items:flex-start;gap:9px"><div style="width:34px;height:34px;border-radius:11px;background:rgba(232,157,181,.15);display:flex;align-items:center;justify-content:center">${svgIc(done?'check':'heart',17,done?'#75d7a2':'#e89db5')}</div><div style="flex:1;min-width:0"><b style="display:block;color:#f5eaf0;font-size:14px">${esc(g.title)}</b><small style="display:block;color:#8f8490;margin-top:3px">${range} · 每天 ${esc(g.time||'20:00')}</small><span style="display:block;color:${done?'#75d7a2':'#d3a8bb'};font-size:12px;margin-top:6px">${status}</span></div><span onclick="coupleGoalModal('${g.id}')" style="color:#aaa;cursor:pointer;padding:3px">${svgIc('edit',15,'currentColor')}</span><span onclick="coupleGoalDelete('${g.id}')" style="color:#d96b82;cursor:pointer;padding:3px">${svgIc('trash',15,'currentColor')}</span></div><div style="display:flex;gap:7px;margin-top:10px"><button class="minibtn" style="flex:1;background:${done?'#2b3631':'#8d5272'};color:${done?'#75d7a2':'#fff'}" onclick="coupleGoalComplete('${g.id}')" ${done?'disabled':''}>${done?'今天已完成':'标记今天完成'}</button><button class="minibtn" onclick="coupleGoalToggle('${g.id}')">${g.active===false?'继续':'暂停'}</button></div></div>`;}).join('');}
function consumeCoupleGoalTags(content,c){if(!(S.couple&&c&&S.couple.cid===c.id))return false;let changed=false;for(const m of String(content||'').matchAll(/[\[【]\s*监督目标\s*[|｜:：]([^\]】]+)[\]】]/g)){const p=m[1].split(/[|｜]/).map(x=>x.trim()),g=coupleGoalUpsert(p[0],p[1],p[2],p[3],'role');if(g)changed=true;}for(const m of String(content||'').matchAll(/[\[【]\s*目标完成\s*[|｜:：]([^\]】]+)[\]】]/g)){const title=coupleGoalTitle(m[1]),g=coupleGoalStore().find(x=>x.active!==false&&(coupleGoalTitle(x.title)===title||title.includes(coupleGoalTitle(x.title))));if(g){coupleGoalComplete(g.id,true);changed=true;}}if(changed){save();if(cur().p==='couple')render();}return changed;}
function roleWeddingCalendarAdd(c,date,time){if(!(S.couple&&c&&S.couple.cid===c.id)||!calDateParts(date))return false;time=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(String(time||''))?String(time):'19:00';const eventAt=new Date(date+'T'+time+':00').getTime();if(!Number.isFinite(eventAt))return false;let e=(S.calendar||[]).find(x=>x&&x.type==='wedding'&&x.contactId===c.id&&x.date===date&&x.time===time);if(!e){e={id:uid(),date,time,eventAt,title:'我们的婚礼',type:'wedding',contactId:c.id,weddingStyle:'choice',source:'role-agreement',createdAt:Date.now()};S.calendar.push(e);}save();if(typeof weddingScheduleCalendarEvent==='function')weddingScheduleCalendarEvent(e);toast('已由 '+(c.remark||c.name)+' 记下结婚日期 '+date+' '+time);return true;}
function consumeWeddingCalendarTags(content,c){if(!(S.couple&&c&&S.couple.cid===c.id))return false;let changed=false;for(const m of String(content||'').matchAll(/[\[【]\s*婚礼日程\s*[|｜:：]\s*(\d{4}-\d{2}-\d{2})(?:\s*[|｜]\s*((?:[01]\d|2[0-3]):[0-5]\d))?\s*[\]】]/g))if(roleWeddingCalendarAdd(c,m[1],m[2]||'19:00'))changed=true;return changed;}
function coupleGoalOnUserMsg(id,m){if(!(S.couple&&S.couple.cid===id&&m&&m.type!=='sys'))return;const text=String(m.content||'').trim();if(!text)return;const goals=coupleGoalStore();if(!/(没|未|还没|没有).{0,4}(完成|做完|打卡)/.test(text)&&/(完成|做完|打卡了|已经.{0,8}了)/.test(text)){const g=goals.find(x=>coupleGoalActive(x)&&!coupleGoalDone(x)&&text.includes(x.title));if(g)coupleGoalComplete(g.id,true);}const recurring=/(?:每天|每日).{0,20}(?:监督|提醒|督促)|(?:监督|提醒|督促).{0,20}(?:每天|每日)/.test(text);if(!recurring)return;const tm=(text.match(/(?:^|\D)((?:[01]?\d|2[0-3])[:：][0-5]\d)(?:\D|$)/)||[])[1]||((text.match(/(?:每天|每日)?\s*(\d{1,2})\s*点/)||[])[1]?String(+((text.match(/(?:每天|每日)?\s*(\d{1,2})\s*点/)||[])[1])).padStart(2,'0')+':00':'20:00');let title=((text.match(/(?:监督|提醒|督促)(?:我)?(?:每天|每日)?\s*([^，。,.!?！？]{1,24})/)||[])[1]||(text.match(/(?:每天|每日)\s*(?:监督|提醒|督促)(?:我)?\s*([^，。,.!?！？]{1,24})/)||[])[1]||'').replace(/(?:从|自)?\d{4}-\d{2}-\d{2}.*$/,'').replace(/(?:每天)?\s*\d{1,2}(?::\d{2}|点).*$/,'').replace(/^(?:去|要|坚持)/,'').trim();if(title)coupleGoalUpsert(title,todayStr(),'',tm,'chat');save();}
function openCouple(){go('couple');}
function pfGagKey(id){return 'pf:'+(''+id).toUpperCase();}
function pfgGagKey(gid){return 'pfg:'+gid;}
function gagKeyName(k){k=''+k;if(k.indexOf('pf:')===0){const id=k.slice(3),f=phoneFriendById(id);return f?pfFriendDisplayName(f):id;}if(k.indexOf('pfg:')===0){const gid=k.slice(4),g=pfGroupById(gid);return g?pfGroupDisplayName(g):'小手机群聊';}const c=getC(k);return c?(c.remark||c.name):k;}
function gagTargetAll(){const cp=S.couple||{},p=phoneFriendState(),out=[];
  S.contacts.filter(x=>!x.deleted&&x.id!==cp.cid).forEach(x=>out.push({key:x.id,name:x.remark||x.name,type:'role'}));
  (p.friends||[]).forEach(f=>{const id=(''+(f.phone_id||f.id||'')).toUpperCase();if(id)out.push({key:pfGagKey(id),name:pfFriendDisplayName(f),type:'pf'});});
  (p.groups||[]).forEach(g=>{const gid=g.group_id||g.id;if(gid)out.push({key:pfgGagKey(gid),name:pfGroupDisplayName(g),type:'pfg'});});
  return out;}
function gagAuthTargets(){const au=(S.couple&&S.couple.gagAuth)||[];return gagTargetAll().filter(t=>au.indexOf(t.key)>=0);}
function gagFind(nm,authOnly){nm=(''+(nm||'')).replace(/[「」『』"'《》\s]/g,'').trim();if(!nm)return null;const list=authOnly?gagAuthTargets():gagTargetAll();return list.find(t=>{const n=(''+t.name).replace(/[「」『』"'《》\s]/g,'');return n===nm||nm.indexOf(n)>=0||n.indexOf(nm)>=0;})||null;}
function gagSetKey(k,pwd){if(!k)return false;S.couple.gags=S.couple.gags||{};if(!S.couple.gags[k])S.couple.gags[k]={pwd:pwd||genPwd(),time:Date.now()};return true;}
function gagDelKey(k){if(k&&S.couple&&S.couple.gags&&S.couple.gags[k]){delete S.couple.gags[k];return true;}return false;}
function gagAskUnlock(){const cid=S.couple&&S.couple.cid;if(cid&&getC(cid)){openChat(cid);return;}toast('当前没有可联系的绑定角色');}
function gagLockedTargets(){const g=(S.couple&&S.couple.gags)||{};return gagTargetAll().filter(t=>g[t.key]);}
function gagNormName(v){return (''+(v||'')).replace(/[「」『』"'《》\s]/g,'').trim();}
function gagLockedFromText(text){const locked=gagLockedTargets();if(!locked.length)return [];const raw=''+(text||''),t=gagNormName(raw);if(!t)return [];
  const exact=locked.filter(x=>{const n=gagNormName(x.name);return n&&(t===n||t.indexOf(n)>=0||n.indexOf(t)>=0);});
  if(exact.length)return exact;
  if(/全部|所有|都给你解|都解|全都/.test(raw))return locked;
  if(/小手机好友|真人好友|手机好友|好友/.test(raw))return locked.filter(x=>x.type==='pf');
  if(/小手机群|群聊|群消息|群/.test(raw))return locked.filter(x=>x.type==='pfg');
  return locked.length===1?locked:[];}
function gagAuthRows(){const cp=S.couple;if(!cp)return '';cp.gagAuth=cp.gagAuth||[];const list=gagTargetAll();if(!list.length)return '<div class="hint" style="padding:8px 14px">好友里还没有可禁言对象</div>';let last='';
  return list.map(t=>{const lab=t.type==='pf'?'小手机好友':t.type==='pfg'?'小手机群聊':'角色';const head=lab!==last?`<div style="padding:10px 14px 3px;color:#8f91a0;font-size:12px">${last=lab}</div>`:'';return head+`<div class="it" data-couple-permission="${esc('gag:'+t.key)}"><span>${esc(t.name)}<small style="color:#777;margin-left:6px">${lab}</small></span><span class="sw ${cp.gagAuth.indexOf(t.key)>=0?'on':''}" onclick="coupleGagAuth('${t.key}')"></span></div>`;}).join('');}
function setHomeBg(){pickFile('image/*',async f=>{S.me.homeBg=await compressBackground(f);save();render();toast('主屏壁纸已换 🖼️');});}
function resetHomeBg(){S.me.homeBg='';save();render();toast('已恢复默认');}
function setLockBg(){pickFile('image/*',async f=>{S.me.lockBg=await compressBackground(f);save();renderLockScreen(true);if(cur().p==='settings')render();toast('锁屏壁纸已换');});}
function setCallBg(){pickFile('image/*',async f=>{S.me.callBg=await compressBackground(f);save();if(cur().p==='settings')render();if(_call)renderCall();toast('通话背景已换');});}
const GAMES=[
  {k:'tale',e:'',n:'规则怪谈',tag:'辨别真假规则 · 活过三晚'},
  {k:'dread',e:'',n:'惊悚抉择',tag:'恐怖选项剧情 · 选择与生存'},
  {k:'drawguess',e:'',n:'你画我猜',tag:'逐笔画布'},
//@@ web
  {k:'gomoku',e:'',n:'五子棋',tag:'双人对弈'},
//@@ end
  {k:'beads',e:'',n:'像素拼拼乐',tag:'上传图片 · 百级精细方格'},
  {k:'heartquiz',e:'',n:'心动审判',tag:'30题 · 双人锁答 · 多结局'},
  {k:'soup',e:'',n:'海龟汤'},
  {k:'escape',e:'',n:'小黑屋(自定义密室)'},
  {k:'wordguess',e:'',n:'你说我猜'},
  {k:'undercover',e:'',n:'谁是卧底'},
  {k:'tod',e:'',n:'真心话大冒险',kick:'我们玩真心话大冒险：用骰子比大小，你也掷一个（直接在话里说你掷出几点1-6），点数小的人要选「真心话」或「大冒险」并完成。先让ta掷，或你先掷都行。'},
  {k:'quiz',e:'',n:'默契考验',kick:'我们玩默契大考验：轮流出一道关于彼此的问题考对方，看谁更懂谁。你先出第一题。'},
  {k:'drama',e:'',n:'即兴小剧场',kick:'我们来即兴小剧场，你给我们设定一个情境或开场白，然后一起把剧情演下去。开场吧。'},
  {k:'quick',e:'',n:'快问快答',kick:'我们玩快问快答，你连续快速地问我问题、我来答，答完你也可以让我问你。开始。'}
];
//@@ web
/* v1664：像素少女、电子宠物这类组件如果开机时没下载下来（部分网络下 GitHub Pages 偶发失败），打开时现场重新下载，最多三次，再不行才提示 */
//@@ private
/* v1662：像素少女、电子宠物这类组件如果开机时没下载下来（部分网络下 GitHub Pages 偶发失败），打开时现场重新下载，最多三次，再不行才提示 */
//@@ end
const NORTH_LAZY_COMPONENTS={pixelhome:[['pixel-home-policy.js',()=>typeof PixelHomePolicy!=='undefined'],['pixel-wardrobe-info.js',()=>typeof PixelHomeWardrobeInfo!=='undefined'],['pixel-home.js',()=>typeof openPixelHome==='function']],pet:[['pet-game.js',()=>typeof openPetGame==='function']]};
const _northLazyLoading={};
function northLazyScript(file,attempt){return new Promise((resolve,reject)=>{const el=document.createElement('script');el.src=file+'?v='+(window.__NORTH_SHELL_BUILD__||'0')+(attempt?'&retry='+attempt+'-'+Date.now():'');el.onload=()=>resolve();el.onerror=()=>{el.remove();reject(new Error(file));};document.head.appendChild(el);});}
function northEnsureComponent(key){const parts=NORTH_LAZY_COMPONENTS[key];if(!parts)return Promise.resolve(false);if(parts.every(p=>p[1]()))return Promise.resolve(true);if(_northLazyLoading[key])return _northLazyLoading[key];
  const job=(async()=>{for(const [file,ready] of parts){for(let attempt=0;!ready()&&attempt<3;attempt++){try{await northLazyScript(file,attempt);}catch(_){await new Promise(r=>setTimeout(r,600*(attempt+1)));}}if(!ready())return false;}return true;})();
  _northLazyLoading[key]=job;job.finally(()=>{delete _northLazyLoading[key];});return job;}
function northOpenComponent(key,label,open){const parts=NORTH_LAZY_COMPONENTS[key];if(!parts||parts.every(p=>p[1]()))return open();toast(label+'组件正在重新下载…');northEnsureComponent(key).then(ok=>{if(ok)open();else toast(label+'组件下载失败，请检查网络后再点一次；其他应用仍可使用');});}
function gameDefinition(k){return GAMES.find(x=>x.k===k)||(k==='pixelhome'?{k,e:'',n:'像素少女'}:k==='pet'?{k,e:'',n:'电子宠物'}:null);}
function gameContextRounds(){S.settings=S.settings||{};const n=Math.floor(Number(S.settings.gameHistRounds));return Number.isFinite(n)&&n>=2?Math.min(100,n):24;}
function gameContextRows(rows){rows=Array.isArray(rows)?rows:[];const starts=[],human=m=>m&&(m.who==='me'||m.kind==='me'||m.kind==='pf'||m.kind==='host');for(let i=0;i<rows.length;i++){if(human(rows[i])&&(i===0||!human(rows[i-1])))starts.push(i);}const rounds=gameContextRounds(),start=starts.length>rounds?starts[starts.length-rounds]:0;return rows.slice(start);}
function gameContextLimit(){return gameContextRounds();}
//@@ web
function gameContextSave(){
  const n=Math.floor(Number($('#game_hist').value)),follow=$('#game_follow').getAttribute('aria-checked')==='true';
  const index=Number($('#game_route').value),aux=$('#game_model').value==='aux';
  if(!Number.isFinite(n)){toast('请输入游戏上下文回合数');return false;}
  if(!follow){
    const r=chatRequestRoute(index);
    if(!r||!r.base||!r.key||!r.model){toast('这条路线还没配好，请先去网络连接填写');return false;}
    const error=chatModelTypeError(aux&&r.aux.model||r.model,aux&&r.aux.model?'副模型':'主模型');
    if(error){toast(error);return false;}
  }
  Object.assign(S.settings,{gameHistRounds:Math.max(2,Math.min(100,n)),gameFollowWechat:follow,gameRouteIndex:index,gameUseAux:aux});
  save();closeModal();toast(follow?'游戏已跟随微信':'已保存游戏设置');return true;
}
//@@ private
function gameContextSave(){const el=$('#game_hist'),n=Math.floor(Number(el&&el.value));if(!Number.isFinite(n)){toast('请输入游戏上下文回合数');return false;}S.settings=S.settings||{};S.settings.gameHistRounds=Math.max(2,Math.min(100,n));if(el)el.value=S.settings.gameHistRounds;save();toast('游戏上下文已设为 '+S.settings.gameHistRounds+' 回合');return true;}
//@@ end
function gameHandoffWho(row,c){if(row.who==='me'||row.kind==='me')return S.me.name;if(row.kind==='sys'||row.who==='sys')return'游戏事件';return row.name||row.roleName||(c&&(c.remark||c.name))||'角色';}
function gameSetHandoff(cid,title,rows){const c=getC(cid);if(!c)return false;rows=(rows||[]).filter(x=>x&&String(x.text||'').trim()&&x.kind!=='sys'&&x.who!=='sys');const rounds=gameContextRounds(),picked=gameContextRows(rows).map((x,i)=>(i+1)+'. '+gameHandoffWho(x,c)+'：'+String(x.text||'').replace(/\s+/g,' ').trim().slice(0,700));if(!picked.length)return false;c._gameHandoff={ts:Date.now(),expiresAt:Date.now()+12*3600000,turns:3,title:String(title||'游戏').slice(0,80),rounds,count:picked.length,text:picked.join('\n')};save();return true;}
function gameHandoffRecallQuery(text){text=String(text||'').replace(/\s+/g,'');return/(?:游戏|刚才那局|上一局|海龟汤|小黑屋|你说我猜|你画我猜|拼豆|谁是卧底|真心话|默契考验|心动审判|情侣问卷|小剧场|快问快答).{0,18}(?:最后|刚才|说了什么|发生了什么|玩了什么|画了什么|拼了什么|还记得)|还记得.{0,18}(?:游戏|那局|刚才玩|刚才画|刚才拼)/.test(text);}
function gameWechatHandoffPrompt(c,query){const h=c&&c._gameHandoff,explicit=gameHandoffRecallQuery(query),active=h&&h.turns>0&&Date.now()<=(h.expiresAt||0),recent=h&&Date.now()-(h.ts||0)<=30*86400000;if(!h||!h.text||(!active&&!(explicit&&recent)))return'';return '\n\n# 刚结束的游戏大厅上下文（微信隐藏承接·不属于长期记忆或对话总结）\n你和'+S.me.name+'刚结束「'+h.title+'」。下面是按游戏上下文保留的最近 '+(h.rounds||'?')+' 回合，共 '+h.count+' 条真实游戏记录：\n'+h.text+'\n你已经参与并理解这局发生的内容。回到微信后只用普通微信文字自然承接；不要把游戏记录逐条复述，不要继续假装还在游戏房间，不要输出编号、旁白格式或系统提示，也不要把它写成新的长期记忆。'+(explicit?' 用户正在核对这局内容，只能依据上面的真实记录回答，记录没有的细节不要猜。':'');}
function gameWechatHandoffConsume(c){const h=c&&c._gameHandoff;if(!h)return;h.turns=Math.max(0,(+h.turns||0)-1);save();}
function gameLineIcon(k){const paths={drawguess:'<path d="M5 17.5 14.8 7.7l2.5 2.5L7.5 20H5v-2.5Z"/><path d="m13.7 8.8 1.7-1.7a1.8 1.8 0 0 1 2.5 0l.9.9a1.8 1.8 0 0 1 0 2.5l-1.7 1.7"/><path d="M4 5.5h6M4 9h3"/>',soup:'<path d="M4 10h16c0 5-3.2 8-8 8s-8-3-8-8Z"/><path d="M8 6c0-1 1-1.3 1-2.3M12 6c0-1 1-1.3 1-2.3M16 6c0-1 1-1.3 1-2.3"/>',escape:'<path d="M6 3h12v18H6z"/><path d="M10 7h8v10h-8z"/><circle cx="15" cy="12" r=".8"/>',wordguess:'<path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9h8M8 12h5"/>',undercover:'<path d="M7 9c1-4 9-4 10 0M5 10h14"/><path d="M8 14c1.3 2 2.5 3 4 3s2.7-1 4-3"/><circle cx="9" cy="12.5" r="1"/><circle cx="15" cy="12.5" r="1"/>',tod:'<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8" cy="8" r="1"/><circle cx="16" cy="8" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="8" cy="16" r="1"/><circle cx="16" cy="16" r="1"/>',quiz:'<path d="M9.4 9a2.8 2.8 0 1 1 4.5 2.2c-1.2.9-1.9 1.4-1.9 2.8"/><path d="M12 18h.01"/><circle cx="12" cy="12" r="9"/>',drama:'<path d="M5 5c3 0 5 1 7 3v10c-2-2-4-3-7-3V5Z"/><path d="M19 5c-3 0-5 1-7 3v10c2-2 4-3 7-3V5Z"/>',quick:'<path d="m13 2-8 12h7l-1 8 8-12h-7l1-8Z"/>'};return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[k]||paths.quiz}</svg>`;}
const gameLineIconBase=gameLineIcon;
//@@ web
gameLineIcon=function(k){if(k==='gomoku')return '<svg viewBox="0 0 36 36" aria-hidden="true" style="width:32px;height:32px;stroke:none;filter:drop-shadow(0 0 3px #f296b451)"><path d="M3 7H33M3 18H33M3 29H33M7 3V33M18 3V33M29 3V33" style="stroke:#ce9ead;stroke-width:1.35;stroke-linecap:round;fill:none"/><g style="fill:#201a21;stroke:#f6c6d2;stroke-width:1.8"><circle cx="7" cy="29" r="4.3"/><circle cx="18" cy="18" r="4.3"/><circle cx="29" cy="7" r="4.3"/></g><g style="fill:#ffdae1;stroke:none"><circle cx="7" cy="18" r="4.5"/><circle cx="18" cy="7" r="4.5"/></g></svg>';if(k==='tale')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10h8v11H8zM12 10V8M12 2c3 3 3 5 0 6-3-1-3-3 0-6ZM6 21h12"/></svg>';if(k==='dread')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20v-5a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3V4M6 4v5a3 3 0 0 0 3 3M3 7l3-3 3 3M15 7l3-3 3 3"/></svg>';if(k==='heartquiz')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15.6 4 9.6C4 6.6 7.6 5 10 7.4L12 9.5l2-2.1c2.4-2.4 6-.8 6 2.2 0 6-8 10.4-8 10.4Z"/><path d="M8.2 12h2.1l1.2-2.3 1.7 4.5 1.1-2.2h1.8"/></svg>';if(k==='beads')return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>';if(k==='pet')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8 6 4 4 8v6c0 4 3 7 8 7s8-3 8-7V8l-2-4-2 4M8 8q4-2 8 0"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M10 17q2 2 4 0"/></svg>';return gameLineIconBase(k);};
//@@ private
gameLineIcon=function(k){if(k==='tale')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 10h8v11H8zM12 10V8M12 2c3 3 3 5 0 6-3-1-3-3 0-6ZM6 21h12"/></svg>';if(k==='dread')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 20v-5a3 3 0 0 1 3-3h6a3 3 0 0 0 3-3V4M6 4v5a3 3 0 0 0 3 3M3 7l3-3 3 3M15 7l3-3 3 3"/></svg>';if(k==='heartquiz')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15.6 4 9.6C4 6.6 7.6 5 10 7.4L12 9.5l2-2.1c2.4-2.4 6-.8 6 2.2 0 6-8 10.4-8 10.4Z"/><path d="M8.2 12h2.1l1.2-2.3 1.7 4.5 1.1-2.2h1.8"/></svg>';if(k==='beads')return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>';if(k==='pet')return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8 6 4 4 8v6c0 4 3 7 8 7s8-3 8-7V8l-2-4-2 4M8 8q4-2 8 0"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M10 17q2 2 4 0"/></svg>';return gameLineIconBase(k);};
//@@ end
function openGames(){closeModal();if(cur().p==='gameshub')return render();if(cur().p==='pet'){if(stack.length>1&&stack[stack.length-2].p==='gameshub')stack.pop();else stack=[{p:'home'},{p:'gameshub'}];render();return;}go('gameshub');}
//@@ web
function gameSettingsFollow(){
  const el=$('#game_follow'),on=el.getAttribute('aria-checked')!=='true';
  el.setAttribute('aria-checked',String(on));el.classList.toggle('on',on);
  $('#game_manual').hidden=on;$('#game_follow_note').hidden=!on;
}
function gameSettingsPreview(){
  const i=Number($('#game_route').value),aux=$('#game_model').value==='aux',r=chatRequestRoute(i);
  const model=aux&&r&&r.aux&&r.aux.model;
  $('#game_model_preview').textContent=!r||!r.base||!r.key||!r.model?'请先在网络连接中配置这条路线。':
    model||(aux?'未配置副模型，将用同路线主模型 · ':'')+r.model;
}
//@@ private
function gameModelToggle(){S.settings=S.settings||{};S.settings.gameUseAux=!gameModelUseAux();save();render();if(S.settings.gameUseAux&&!(S.settings.aux&&S.settings.aux.model))toast('已选副模型，但还没配置副模型，暂时仍会使用主模型');else toast(S.settings.gameUseAux?'游戏大厅已切换到副模型':'游戏大厅已切换到主模型');}
//@@ end
function gameHubModal(html){openModal(html);const m=$('#modal');if(!m)return;m.classList.add('gamehub-modal','dy-solid-modal');m.classList.remove('dy-solid-light','dy-solid-wx','dy-solid-dy','dy-solid-pet');}
//@@ web

// GOMOKU_SERIES_V1 棋局只活在当前页面会话里。1 为本人，2 为角色，0 为平局。
let _gomoku=null;
function gomokuFive(b,i){
  if(!b[i])return [];
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]){
    const line=[i];
    for(const sign of [-1,1]){
      let x=i%11,y=Math.floor(i/11);
      for(let n=1;n<=4;n++){
        x+=sign*dx;y+=sign*dy;
        if(x<0||x>10||y<0||y>10||b[y*11+x]!==b[i])break;
        if(sign<0)line.unshift(y*11+x);else line.push(y*11+x);
      }
    }
    if(line.length>=5)return line.slice(0,5);
  }
  return [];
}
function gomokuLive(g){
  return !!g&&_gomoku===g&&g.aid===actId()&&(cur()||{}).p==='gomoku';
}
function gomokuBegin(cid,mid){
  const c=getC(cid),m=msgs(cid).find(x=>x.id===mid&&x.type==='gameinvite'&&x.game==='gomoku');
  if(!c||c.blocked||c.deleted||!m||m.status!=='accepted'||_gomoku)return;
  _gomoku={cid,aid:actId(),mid,round:1,wins:[0,0,0],board:Array(121).fill(0),moves:[],phase:'play',turn:1,last:-1};
  go('gomoku',{id:cid});
}
// GOMOKU_LOW_REASONING_V1 只在本次对局中记住明确拒绝，不保存密钥或模型回复。
async function gomokuRequest(opt,a,request){
  const refused=opt.gmRefused;
  const key=JSON.stringify([opt.routeIndex,!!opt.aux,String(a.base||'').replace(/\/+$/,''),opt.model||a.model]);
  opt.gmPlain=!!(refused&&refused.has(key));
  if(opt.gmPlain)return request();
  const unsupported=message=>/reasoning[_ -]?effort|thinking|reasoning|推理强度|思考模式/i.test(message)&&/unsupported|not (?:supported|allowed|permitted|recognized)|does(?:n't| not) support|unknown (?:field|parameter|argument)|unrecognized|invalid (?:value|parameter)|only supports|extra inputs are not permitted|不支持|不允许|无法识别|无效参数/i.test(message);
  try{
    const result=await request();
    const status=result.res.status,data=result.d,err=data&&data.error;
    if(![200,400,422].includes(status)||!data||data.choices&&data.choices.length||status===200&&!err)return result;
    if(!unsupported(JSON.stringify(err||data))||!opt.gmActive())return result;
  }catch(e){
    if(!/^流式接口失败/.test(String(e&&e.message))||!unsupported(e.message)||!opt.gmActive())throw e;
  }
  if(refused)refused.add(key);
  opt.gmPlain=true;
  return request();
}
function gomokuAgain(){
  const g=_gomoku;
  if(!gomokuLive(g)||g.phase!=='result')return;
  _gomoku={cid:g.cid,aid:g.aid,mid:g.mid,gmRefused:g.gmRefused,undoCount:g.undoCount||0,round:g.round+1,wins:g.wins.slice(),board:Array(121).fill(0),moves:[],phase:'play',turn:g.round%2?2:1,last:-1};
  if(_gomoku.turn===2)void gomokuThink(_gomoku);else render();
}
// GOMOKU_MOVE_HISTORY_V1 只记录真正落下的棋子，重试不增加手数。
function gomokuPosition(g){
  const cols='ABCDEFGHIJK',black=g.round%2?1:2;
  const coord=i=>cols[i%11]+(1+Math.floor(i/11));
  const color=side=>side===black?'黑':'白';
  const history=g.moves.map((i,n)=>(n+1)+'.'+(g.board[i]===2?'你':'对方')+color(g.board[i])+coord(i)).join(' ');
  const rows=Array.from({length:11},(_,r)=>(' '+(r+1)).slice(-2)+' '+g.board.slice(r*11,r*11+11).map(v=>v===0?'.':v===black?'X':'O').join(''));
  return ['五子棋第'+g.round+'局，黑先，横竖斜连五获胜。你执'+color(2)+'，对方执'+color(1)+'。',
    '本局完整棋谱：'+(history||'尚未落子'),
    '当前棋盘（X黑 O白 .空）','   '+cols,...rows,
    g.moves.length?'对方刚下：'+coord(g.moves[g.moves.length-1]):'你先手',
    '根据完整棋局重新判断双方攻防，只回复一个空位坐标。'].join('\n');
}
// GOMOKU_RETRY_V1 只认明确的单个落点，不从分析、候选列表或思考中猜棋。
function gomokuParseMove(raw,board,detail){ detail=detail||{};
  let value=String(raw||'').replace(/<(think|thinking|reasoning)\b[^>]*>[\s\S]*?<\/\1>/gi,'').normalize('NFKC').trim();
  detail.reason=value?'坐标不明确':'没有正文';
  value=value.replace(/^\x60{3}(?:json|text)?\s*([\s\S]*?)\s*\x60{3}$/i,'$1').trim();
  if(value.startsWith('{')&&value.endsWith('}')){
    try{
      const obj=JSON.parse(value),keys=Object.keys(obj);
      if(keys.length!==1||!/^(move|coordinate|position|落子|坐标)$/i.test(keys[0])||typeof obj[keys[0]]!=='string')return -1;
      value=obj[keys[0]];
    }catch(_){return -1;}
  }
  const clean=value.toUpperCase().replace(/[\x60*_"“”‘’「」【】()[\]']/g,' ').trim()
    .replace(/^(?:我(?:决定)?\s*)?(?:选择|落子|下子|下|走|选|坐标|落点|答案|MOVE|POSITION|COORDINATE)(?:在|是|为)?\s*:?\s*/,'');
  const m=clean.match(/^([A-K])\s*,?\s*(10|11|[1-9])\s*[。.!]?$/);
  if(!m)return -1;
  const i=(Number(m[2])-1)*11+m[1].charCodeAt(0)-65;
  if(board[i]!==0){detail.reason=m[1]+m[2]+' 已有棋子';return -1;}
  return i;
}
// GOMOKU_TIMEOUT_V1 仅在模型超时后运行。枚举所有连续五格，按攻防威胁排序后逐层搜索。
function gomokuFallback(board){
  const b=board.slice(),byCell=Array.from({length:121},()=>[]);
  if(!b.includes(0))return -1;
  if(!b.some(Boolean))return 60;
  for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
    for(let y=0;y<11;y++)for(let x=0;x<11;x++){
      if(x+dx*4>10||y+dy*4<0||y+dy*4>10)continue;
      const line={cells:[],count:[0,0,0]};
      for(let k=0;k<5;k++){
        const i=(y+k*dy)*11+x+k*dx;
        line.cells.push(i);line.count[b[i]]++;byCell[i].push(line);
      }
    }
  }
  function put(i,side){
    for(const line of byCell[i]){line.count[b[i]]--;line.count[side]++;}
    b[i]=side;
  }
  const win=10000000;
  function strength(i,side){
    let score=0,first=-1,fork=false,three=0;
    for(const line of byCell[i]){
      if(line.count[3-side])continue;
      const n=line.count[side];
      if(n===4)return win;
      if(n===3){
        for(const pos of line.cells)if(pos!==i&&!b[pos]){
          if(first!==-1&&first!==pos)fork=true;
          first=pos;
        }
        score+=9000;
      }else if(n===2){three++;score+=440;}
      else if(n===1)score+=25;
    }
    return score+(fork?500000:first>=0&&three>=2?30000:three>=3?4200:0);
  }
  function candidates(side){
    const items=[],blocks=[];
    for(let i=0;i<121;i++)if(!b[i]){
      const attack=strength(i,side),defend=strength(i,3-side);
      if(attack===win)return [{i,attack,defend,rank:win}];
      const center=10-Math.abs(i%11-5)-Math.abs(Math.floor(i/11)-5);
      const item={i,attack,defend,rank:attack*1.08+defend+center};
      if(defend===win)blocks.push(item);
      if(attack||defend)items.push(item);
    }
    if(blocks.length)return blocks.sort((a,b)=>b.attack-a.attack);
    return items.sort((a,b)=>b.rank-a.rank);
  }
  const root=candidates(2);
  if(!root.length)return b.indexOf(0);
  if(root[0].attack>=500000||root[0].defend===win)return root[0].i;
  // 自己没有冲四的先手时，优先占住对方能造活四或交叉双三的关键点。
  if(!root.some(m=>m.attack>=9000)){
    const fork=root.find(m=>m.defend>=500000);
    if(fork)return fork.i;
    const cross=root.find(m=>m.defend>=5000&&m.defend<9000);
    if(cross&&!root.some(m=>m.attack>=5000))return cross.i;
  }
  const until=Date.now()+230;
  let stop=false,visited=0,best=root[0].i;
  function search(side,depth,alpha,beta,ply){
    if(++visited%16===0&&Date.now()>=until){stop=true;return 0;}
    const list=candidates(side),top=list[0];
    if(!top)return 0;
    if(top.attack===win)return win-ply;
    if(top.defend===win&&list.length>1)return -win+ply+1;
    if(top.attack>=500000&&top.defend!==win)return win-ply-2;
    if(depth<=0&&!(top.defend===win&&ply<7)){
      let own=0,other=0;
      for(const m of list){own=Math.max(own,m.attack);other=Math.max(other,m.defend);}
      return own*1.15-other;
    }
    let value=-Infinity;
    for(const m of list.slice(0,ply<=2?10:6)){
      put(m.i,side);
      const v=-search(3-side,depth-1,-beta,-alpha,ply+1);
      put(m.i,0);
      if(stop)return 0;
      value=Math.max(value,v);alpha=Math.max(alpha,v);
      if(alpha>=beta)break;
    }
    return value;
  }
  for(let depth=2;depth<=5;depth++){
    let value=-Infinity,pick=best;
    for(const m of root.slice(0,14)){
      put(m.i,2);
      const v=-search(1,depth-1,-Infinity,-value,1);
      put(m.i,0);
      if(stop)break;
      if(v>value){value=v;pick=m.i;}
    }
    if(stop)break;
    best=pick;
    if(value>win-10)break;
  }
  return best;
}
// GOMOKU_UNDO_V1 只撤回到本人上一次落子前。等待裁决时先保留同回合已返回的落点。
async function gomokuUndo(g){
  if(!gomokuLive(g)||g.phase!=='play'||g.undoBusy||g.closing)return;
  const c=getC(g.cid);
  if(!c||c.deleted||c.blocked)return;
  const cut=g.moves.length-(g.turn===1?2:1);
  if(cut<0||g.board[g.moves[cut]]!==1)return;
  const undoMoveCount=g.moves.length,controller=new AbortController();
  g.undoBusy=true;g.undoNote='';g.undoController=controller;
  let timer,answer='';
  try{
    render();
    const text='五子棋第'+g.round+'局。'+(g.undoCount?'我本次已悔棋'+g.undoCount+'次。':'')+'我想悔棋，能让我重新下刚才那一步吗？只回复「同意」或「拒绝」。';
    const wait=new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('悔棋等待超时'));},90000)});
    const request=chatAPI([{role:'system',content:String(c.persona||c.name||'')},{role:'user',content:text}],
      gameModelOptions(c,{gomokuResult:true,gomokuUndo:true,gmController:controller,timeout:90000}));
    const raw=await Promise.race([request,wait]);
    answer=String(raw||'').trim().replace(/^[「“【\[*"\s]+|[」”】\]*"。！!.\s]+$/g,'');
  }catch(_){answer='';}
  finally{clearTimeout(timer);g.undoBusy=false;g.undoController=null;}
  if(!gomokuLive(g)||g.phase!=='play'||g.moves.length!==undoMoveCount)return;
  const held=g.undoHeld;g.undoHeld=null;
  if(answer==='同意'){
    if(g.moveController)g.moveController.abort();
    g.moveController=null;g.thinking=false;
    for(const i of g.moves.splice(cut))g.board[i]=0;
    g.last=g.moves.length?g.moves[g.moves.length-1]:-1;
    g.turn=1;g.run=[];g.invalidMove='';g.moveError='';g.systemMove=false;
    g.undoCount=(g.undoCount||0)+1;g.undoNote='已同意';
  }else{
    g.undoNote=answer==='拒绝'?'对方已拒绝':'未收到答复';
    if(Number.isInteger(held)){gomokuMove(held,2);return;}
  }
  render();
}
function gomokuResign(g){
  if(!gomokuLive(g)||g.phase!=='play'||g.closing||g.timeoutDemo)return;
  g.phase='result';g.resigned=true;g.winner=2;g.wins[2]++;
  if(g.moveController)g.moveController.abort();
  if(g.undoController)g.undoController.abort();
  g.moveController=null;g.undoHeld=null;g.thinking=false;g.undoBusy=false;
  render();void gomokuLine(g);
}
async function gomokuThink(g){
  if(!gomokuLive(g)||g.turn!==2||g.phase!=='play'||g.thinking||g.undoBusy)return;
  const c=getC(g.cid);
  let prompt=gomokuPosition(g);
  if(g.invalidMove){
    const free=g.board.map((v,i)=>v===0?'ABCDEFGHIJK'[i%11]+(1+Math.floor(i/11)):'').filter(Boolean);
    prompt+='\n上次'+g.invalidMove+'，请从下列空位重新选一个，只回坐标。\n可选空位：'+free.join(' ');
  }
  g.thinking=true;g.moveError='';g.systemMove=false;
  const controller=new AbortController(),start=Date.now();
  const active=()=>gomokuLive(g)&&g.phase==='play'&&g.turn===2&&g.moveController===controller;
  g.moveController=controller;
  let timer,expired=false;
  try{
    render();
    if(!c||c.deleted||c.blocked){g.moveError='角色不可用';return;}
    const deadline=new Promise((_,reject)=>{
      timer=setTimeout(()=>{expired=true;reject(Error('落子超时'));controller.abort();},90000);
    });
    const request=chatAPI([{role:'user',content:prompt}],
      gameModelOptions(c,{gomokuResult:true,gomokuMove:true,
       timeout:90000,gmController:controller,gmRefused:g.gmRefused||(g.gmRefused=new Set()),gmActive:()=>active()&&!controller.signal.aborted&&Date.now()-start<90000}));
    const raw=await Promise.race([request,deadline]);
    if(!active())return;
    if(Date.now()-start>=90000){expired=true;throw Error('落子超时');}
    const detail={},i=gomokuParseMove(raw,g.board,detail);
    if(i<0){g.moveError=g.invalidMove=detail.reason;return;}
    g.invalidMove='';
    gomokuMove(i,2);
  }catch(e){
    if(active()){
      const status=Number(e&&e.status);
      if(expired||status===408||status===504||status===524||(!status&&((e&&e.transportTimedOut)||/timeout|timed out|超时/i.test(String(e))))){
        controller.abort();
        const i=gomokuFallback(g.board);
        if(active()&&i>=0){g.invalidMove='';g.systemMove=true;gomokuMove(i,2);}
      }else g.moveError=status>=400&&status<600?'接口错误 '+status:e&&e.code==='reasoning-budget'?'额度耗尽无正文':e&&e.code==='reasoning-only'?'只有思考无正文':'请求失败';
    }
  }finally{
    clearTimeout(timer);
    if(g.moveController===controller){g.moveController=null;g.thinking=false;}
    if(gomokuLive(g)&&g.turn===2&&g.phase==='play'&&g.moveError)render();
  }
}
function gomokuMove(i,who){
  const g=_gomoku;
  if(!gomokuLive(g)||g.phase!=='play'||g.turn!==who||!Number.isInteger(i)||g.board[i]!==0)return;
  if(g.undoBusy){if(who===2)g.undoHeld=i;return;}
  if(who===1)g.undoNote='';
  g.board[i]=who;g.moves.push(i);g.last=i;g.run=gomokuFive(g.board,i);
  if(!g.run.length&&g.board.includes(0)){
    g.turn=3-who;if(g.turn===2)void gomokuThink(g);else render();return;
  }
  g.winner=g.run.length?who:0;g.wins[g.winner]++;g.phase='reveal';g.revealAt=Date.now();
  render();
  g.timer=setTimeout(()=>{
    if(!gomokuLive(g))return;
    g.phase='result';render();void gomokuLine(g);
  },g.winner?2300:950);
}
function gomokuRetryText(content){
  return String(content||'').replace(/[\[【]\s*发朋友圈\s*[|｜:：][^\]】\n]*[\]】]/g,'').replace(/[\[【]\s*发朋友圈\s*[\]】][^\n]*/g,'').trim();
}
function gomokuScore(g){
  return '你赢'+g.wins[2]+'局、输'+g.wins[1]+'局'+'，对方赢'+g.wins[1]+'局、输'+g.wins[2]+'局'+(g.wins[0]?'，平局'+g.wins[0]+'局':'')+(g.undoCount?'，对方悔棋'+g.undoCount+'次':'');
}
function gomokuQuote(g){
  return g.line?esc(g.line):g.failed?'<button onclick="gomokuLine(_gomoku)">没收到回应，点此重试</button>':'<small>正在想怎么说…</small>';
}
function updateGomokuQuote(g){
  if(!gomokuLive(g)||g.phase!=='result')return;
  const quote=document.querySelector('.gm-result .gm-quote');
  if(quote)quote.innerHTML=gomokuQuote(g);
}
async function gomokuLine(g){
  if(!gomokuLive(g)||g.phase!=='result'||g.busy||g.line)return;
  const c=getC(g.cid);if(!c||c.deleted||c.blocked)return;
  g.busy=true;g.failed=false;updateGomokuQuote(g);
  const text='五子棋第'+g.round+'局结束，'+(g.resigned?'对方认输，你赢了':['平局','你输了','你赢了'][g.winner])+'。本次共'+gomokuScore(g)+'。';
  try{
    const raw=await chatAPI([{role:'system',content:String(c.persona||c.name||'')},{role:'user',content:text}],
      gameModelOptions(c,{gomokuResult:true}));
    if(!gomokuLive(g))return;
    g.line=String(raw||'').replace(/<think>[\s\S]*?<\/think>|【[^】]*】|\[[^\]]*\]/gi,'').trim();
    if(!g.line)g.failed=true;
  }catch(_){g.failed=true;}
  finally{g.busy=false;updateGomokuQuote(g);}
}
async function gomokuExit(toHome=false){
  const g=_gomoku;
  if(!gomokuLive(g)||g.closing)return;
  if(g.phase==='reveal')return;
  if(g.phase==='play'){
    g.closing=true;
    const ok=await uiConfirm('退出五子棋？未下完的这局不计胜负。');
    g.closing=false;if(!ok||!gomokuLive(g))return;
  }
  clearTimeout(g.timer);if(g.moveController)g.moveController.abort();if(g.undoController)g.undoController.abort();_gomoku=null;
  const c=getC(g.cid),count=g.wins.reduce((a,b)=>a+b,0);
  const report='五子棋已结束，'+(count?'共下完'+count+'局，'+gomokuScore(g):'没有下完任何一局'+(g.undoCount?'，对方悔棋'+g.undoCount+'次':''))+(g.resigned?'，最后一局对方认输':'')+(g.phase==='play'?'，本局中途退出，不计胜负':'')+'。';
  if(stack.length>1)stack.pop();else stack=[{p:'home'}];
  if(toHome)stack=[{p:'home'}];
  if(c&&!c.blocked&&!c.deleted){
    const m=msgs(g.cid).find(m=>m.id===g.mid&&m.game==='gomoku');
    if(m){m.status='finished';m.gomokuScore=report;}
    save();
  }
  render();
  if(c&&!c.blocked&&!c.deleted&&actId()===g.aid)scheduleReply(g.cid,'[功能事件即时反应｜五子棋结束]\n'+report+'请在微信私聊回复对方。',null,g.aid);
}
function gomokuStyle(){
  if(document.getElementById('gomoku-style'))return;
  const style=document.createElement('style');style.id='gomoku-style';
  style.textContent=`
.gm-stage,.gm-ticket{--ice:#ff5256;--dim:#999da6;color:#f6f6f7;text-align:left;font:15px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;box-sizing:border-box}
.gm-stage *,.gm-ticket *{box-sizing:border-box}
.gm-stage button,.gm-ticket button{appearance:none;cursor:pointer;touch-action:manipulation;margin:0;border:0;padding:0;font:inherit;color:inherit;background:transparent}
.gm-stage{position:relative;background:#050506;flex:1;min-height:0;width:100%;height:100%;container-type:size;overflow:hidden;isolation:isolate;user-select:none}
.gm-game{height:100%;display:flex;flex-direction:column;align-items:center;padding:6px 0 max(10px,env(safe-area-inset-bottom))}
.gm-seat{display:flex;align-items:center;gap:16px;flex:1;min-height:0;width:min(100%,590px);padding:0 7%}
.gm-seat>div:not(.gm-face){min-width:0}
.gm-seat .gm-undo{position:relative;flex:none;margin-left:auto;display:flex;align-items:center;gap:10px}
.gm-stage .gm-undo button{position:relative;display:flex;align-items:center;justify-content:center;gap:4px;color:var(--ice);border:1px solid currentColor;border-radius:22px;font-size:14px;padding:0 10px;height:35px;white-space:nowrap}
.gm-undo button:after{content:"";position:absolute;inset:-5px 0}
.gm-undo button:disabled{opacity:.52}
.gm-seat .gm-undo small{position:absolute;right:0;bottom:calc(100% + 6px);color:var(--ice);white-space:nowrap;font-size:13px}
.gm-seat .gm-undo small.yes{color:#58acff}

.gm-stage .gm-undo .gm-resign{color:#58acff}
.gm-seat:not(.top){gap:clamp(9px,3vw,16px)}
.gm-seat:not(.top) b{max-width:100%}
.gm-seat:not(.top) small{white-space:nowrap}
@container (max-width:355px) and (min-height:600px){.gm-seat .gm-undo{flex-direction:column;gap:10px}.gm-stage .gm-undo button{width:74px}.gm-seat .gm-undo small{bottom:calc(100% + 3px)}}
@container (max-height:590px){.gm-seat:not(.top){padding:0 3%;gap:8px}.gm-stage .gm-undo button{height:30px;padding:0 8px;font-size:13px}.gm-seat .gm-undo small{bottom:calc(100% + 1px);font-size:11px}.gm-round{bottom:4px}}
.gm-seat.top{justify-content:flex-end;text-align:right}
.gm-face{position:relative;flex:none}
.gm-stage .gm-face .avatar{display:flex;overflow:hidden;width:clamp(40px,9cqh,78px)!important;height:clamp(40px,9cqh,78px)!important;border-radius:50%!important;align-items:center;justify-content:center;background:#24252a;box-shadow:0 0 0 1px #ffffff29;font-size:26px}
.gm-face img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.gm-face:after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid transparent}
.gm-active .gm-face:after{border-color:var(--ice)}
.gm-seat b,.gm-result h2{display:block;max-width:55vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(19px,3.3cqh,29px);letter-spacing:-.6px;color:white}
.gm-stage small{font-size:12px;color:var(--dim);font-variant-numeric:tabular-nums}
.gm-stage .gm-active small{color:var(--ice)}
.gm-seat small{display:inline-flex;gap:7px;align-items:center}
.gm-stone{display:block;border-radius:50%;background:#f2f2f3;box-shadow:0 2px 4px #0005;width:12px;aspect-ratio:1}
.gm-stone.black{background:#19191c;border:1.3px solid #e3e3e7}
.gm-table{position:relative;flex:none;width:min(96%,calc(100cqh - 192px),560px);aspect-ratio:1;background:#1e1e20;border:5px solid #161618;border-radius:17px;box-shadow:inset 0 0 0 1px #353538,0 0 0 1px #252527}
.gm-stage .gm-board{position:absolute;inset:0;display:grid;grid-template-columns:repeat(11,1fr);grid-template-rows:repeat(11,1fr)}
.gm-board>button{position:relative;display:grid;place-items:center;border-radius:50%;box-shadow:none}
.gm-board>button:focus-visible{outline:2px solid var(--ice)}
.gm-board>button:active:not(:disabled){background:#ffffff18}
.gm-board .gm-stone{width:76%;position:relative}
.gm-stage svg.gm-grid,.gm-stage svg.gm-trace{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.gm-stage .gm-last:after{content:"";width:26%;aspect-ratio:1;border-radius:50%;background:#ff4147;position:absolute;left:37%;top:37%}
.gm-last{animation:gm-drop .22s ease-out}
.gm-board .gm-lit{animation:gm-lit .56s var(--lag) both}
.gm-board .gm-muted{opacity:.38;transition:opacity .38s}
.gm-trace path{stroke:#ff4147;stroke-linecap:round;stroke-width:1.05;fill:none;stroke-dasharray:1;animation:gm-draw 1s var(--delay) ease-in-out both;filter:drop-shadow(0 0 1.4px #ff252b)}
.gm-stage .gm-x{position:absolute;top:10px;left:10px;border-radius:50%;width:40px;height:40px;color:#bbb;font-size:25px;z-index:2}
.gm-round{position:absolute;bottom:max(20px,env(safe-area-inset-bottom));right:6%;font-size:12px;letter-spacing:1px;color:#9b9ba0}
.gm-result{width:min(100%,430px);height:100%;margin:auto;overflow:auto;text-align:center;padding:32px 25px max(28px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:14px;animation:gm-enter .4s ease-out}
.gm-result .gm-face{margin-top:auto}
.gm-result h2{max-width:100%;margin:0;font-size:30px}
.gm-score{display:flex;justify-content:space-between;width:100%;align-items:center;gap:12px;padding:17px 0;border-block:1px solid #ffffff20}
.gm-score span{flex:1;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;font-size:16px;color:#ccc}
.gm-score b{font-size:25px;letter-spacing:3px}
.gm-quote{white-space:pre-wrap;flex:none;max-width:100%;padding:10px 6px;line-height:1.7;font-size:18px;overflow-wrap:anywhere;min-height:80px;margin-bottom:auto}
.gm-result .gm-more{width:fit-content;max-width:100%;padding:0 28px;min-height:46px;border-radius:25px;color:#141416;background:white;font-weight:600}
.gm-result .gm-leave{font-size:15px;color:#c1c1c5;min-height:44px;width:fit-content;padding:0 16px}
.gm-ticket{width:min(245px,60vw);border-radius:17px;overflow:hidden;border:1px solid #414147;background:linear-gradient(120deg,#242428,#111114);position:relative;color:#fafafa}
.gm-ticket .gm-cover{display:flex;align-items:center;justify-content:space-between;padding:17px 13px 15px;gap:5px}
.gm-cover b{font-size:21px;letter-spacing:2px;color:#fafafa}
.gm-cover small{display:block;color:#b3b4bc;font-size:10px;letter-spacing:1px;margin-bottom:3px}
.gm-cover svg{width:38%;height:auto;flex:none}
.gm-ticket footer{display:flex;align-items:center;justify-content:space-evenly;color:#b6b7c0;border-top:1px solid #ffffff20;font-size:13px;min-height:42px}
.gm-ticket footer button{flex:1;min-height:43px;font-weight:600;color:#a6d4ff}
.gm-ticket footer button+button{border-left:1px solid #ffffff22}
.gm-ticket footer button.gm-no{color:#bbb}
@keyframes gm-drop{from{transform:scale(1.24);opacity:.4}}
@keyframes gm-lit{0%{transform:scale(1)}45%{transform:scale(1.18);box-shadow:0 0 17px #ff363c}100%{transform:scale(1.05);box-shadow:0 0 0 2.5px #ff4147,0 0 12px #ff252b80}}
@keyframes gm-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
@keyframes gm-enter{from{opacity:0;transform:translateY(10px)}}
@container (max-height:510px){.gm-table{width:min(94%,calc(100cqh - 142px))}.gm-round{bottom:5px}.gm-game{padding:0}.gm-seat b{font-size:16px}}
@media(prefers-reduced-motion:reduce){.gm-stage *{animation-duration:.01ms!important;animation-delay:0s!important}}
`;document.head.appendChild(style);
}
function gomokuCard(c,m,me){
  gomokuStyle();
  const pair="'"+c.id+"','"+m.id+"'";
  const action=ok=>`<button class="${ok?'':'gm-no'}" onclick="event.stopPropagation();roleGameInviteDecide(${pair},${ok})">${ok?'接受邀请':'婉拒'}</button>`;
  const footer=m.status==='accepted'?`<button onclick="event.stopPropagation();gomokuBegin(${pair})">进入棋局　›</button>`:m.status==='declined'?'已婉拒':m.status==='finished'?'对局已结束':me?'等待对方回应':action(false)+action(true);
  return `<div class="gm-ticket"><div class="gm-cover"><div><small>${me?'发出的邀请':'双人邀请'}</small><b>五子棋</b></div>
    <svg viewBox="0 0 80 80" aria-hidden="true"><path stroke="#ffffff55" stroke-width=".8" d="M0 8H80M0 24H80M0 40H80M0 56H80M0 72H80M8 0V80M24 0V80M40 0V80M56 0V80M72 0V80"/>
    <g fill="#17171b" stroke="#ff4147" stroke-width="1.8">${[8,24,40,56,72].map((x,j)=>`<circle cx="${x}" cy="${72-j*16}" r="6"/>`).join('')}</g>
    <g fill="#f9f9fb"><circle cx="24" cy="24" r="6"/><circle cx="40" cy="56" r="6"/><circle cx="56" cy="40" r="6"/></g><path d="M8 72L72 8" stroke="#ff4147" stroke-width="1.7"/></svg></div><footer>${footer}</footer></div>`;
}
function renderGomoku(){
  gomokuStyle();
  const g=_gomoku,c=g&&getC(g.cid);
  if(!c||g.aid!==actId())return '<button onclick="back()">返回</button>';
  const names=['',esc(S.me.name||'我'),esc(c.remark||c.name||'对方')];
  const face=n=>`<div class="gm-face">${av(n===1?S.me.avatar:c.avatar)}</div>`;
  const stone=n=>`<i class="gm-stone ${n===g.round%2+1?'':'black'}"></i>`;
  const undo=()=>{
    if(g.phase!=='play'||g.timeoutDemo)return '';
    const disabled=g.undoBusy||!g.moves.some(i=>g.board[i]===1);
    return `<div class="gm-undo"><small role="status" class="${g.undoNote==='已同意'?'yes':''}">${esc(g.undoNote||'')}</small><button type="button" onclick="gomokuUndo(_gomoku)" ${disabled?'disabled':''}><svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round"><path d="M7 3 2 8l5 5M3 8h8a6 6 0 0 1 6 6v2"/></svg>${g.undoBusy?'等待中':'悔棋'}</button><button type="button" class="gm-resign" onclick="gomokuResign(_gomoku)">认输</button></div>`;
  };
  const seat=n=>{
    const active=g.phase==='play'?g.turn===n:g.winner===n;
    const status=n===2&&g.systemMove?'超时 · 系统落子':n===2&&g.moveError?`<button type="button" style="min-height:44px;padding:0 4px" onclick="gomokuThink(_gomoku)">${esc(g.moveError)} · 点此重试</button>`:g.phase==='reveal'?(g.winner?active?'五子连珠':'本局结束':'平局'):active?(n===1?'该你落子':'思考中…'):(n===1?'你':'对方');
    return `<div class="gm-seat ${n===2?'top':''} ${active?'gm-active':''}">${n===1?face(n):''}<div><b>${names[n]}</b><small>${stone(n)}${status} · ${g.wins[n]} 胜</small></div>${n===2?face(n):undo()}</div>`;
  };
  if(g.phase==='result')return `<div class="gm-stage"><div class="gm-result">
    ${face(2)}<small>第 ${g.round} 局　·　${names[2]}</small><h2>${g.resigned?'你已认输':['和棋','你赢了','对方获胜'][g.winner]}</h2>
    <div class="gm-score"><span>${names[1]}</span><b>${g.wins[1]} : ${g.wins[2]}</b><span>${names[2]}</span></div>
    ${g.wins[0]?`<small>另有 ${g.wins[0]} 局平局</small>`:''}
    ${g.undoCount?'<small>累计悔棋 '+g.undoCount+' 次</small>':''}
    <div class="gm-quote" aria-live="polite">${gomokuQuote(g)}</div>
    <button class="gm-more" onclick="gomokuAgain()">再来一局</button><button class="gm-leave" onclick="gomokuExit()">结束游戏</button>
    </div></div>`;
  const at=i=>[i%11*10+5,Math.floor(i/11)*10+5].join(' ');
  const run=g.run||[],elapsed=Date.now()-(g.revealAt||Date.now());
  const grid=Array.from({length:11},(_,i)=>`M5 ${5+i*10}h100M${5+i*10} 5v100`).join('');
  const cells=g.board.map((n,i)=>{
    const j=run.indexOf(i),black=n===(g.round%2?1:2);
    return `<button aria-label="${String.fromCharCode(65+i%11)}${1+Math.floor(i/11)}${n?black?' 黑子':' 白子':''}" ${n||g.undoBusy||g.turn!==1||g.phase!=='play'?'disabled':''} onclick="gomokuMove(${i},1)">${n?`<i class="gm-stone ${black?'black':''} ${j>=0?'gm-lit':run.length?'gm-muted':i===g.last?'gm-last':''}" style="--lag:${j*200-elapsed}ms"></i>`:''}</button>`;
  }).join('');
  return `<div class="gm-stage"><div class="gm-game"><button class="gm-x" aria-label="退出五子棋" onclick="gomokuExit()" ${g.phase==='reveal'?'disabled':''}>‹</button>
    ${seat(2)}<div class="gm-table"><svg class="gm-grid" viewBox="0 0 110 110"><path d="${grid}" stroke="#88888e" stroke-width=".29" stroke-linecap="square"/></svg>
    <div class="gm-board">${cells}</div>
    ${run.length?`<svg class="gm-trace" viewBox="0 0 110 110" style="--delay:${-elapsed}ms"><path pathLength="1" d="M${at(run[0])}L${at(run[4])}"/></svg>`:''}</div>
    ${seat(1)}<div class="gm-round">第 ${g.round} 局</div></div></div>`;
}
//@@ end
//@@ web
function gameHubSettings(){
  const follow=gameFollowWechat(),index=gameRouteIndex(),aux=gameModelUseAux();
  const field='width:116px;max-width:52%;height:38px;padding:0 10px;font-size:15px';
  gameHubModal(`<h3>游戏设置</h3>
    <div class="section" style="margin:0 0 12px">
      <div class="it" onclick="gameSettingsFollow()"><span style="flex:1">跟随微信</span><button id="game_follow" type="button" role="switch" aria-label="跟随微信" aria-checked="${follow}" class="sw ${follow?'on':''}"></button></div>
      <div id="game_manual" ${follow?'hidden':''}>
        <label class="it"><span style="flex:1">游戏路线</span><select aria-label="游戏路线" id="game_route" onchange="gameSettingsPreview()" style="${field}">${CHAT_ROUTE_NAMES.map((name,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+'>'+esc(name)+'</option>').join('')}</select></label>
        <label class="it"><span style="flex:1">回复模型</span><select aria-label="回复模型" id="game_model" onchange="gameSettingsPreview()" style="${field}"><option value="main">主模型</option><option value="aux" ${aux?'selected':''}>副模型</option></select></label>
        <small style="display:block;padding:0 14px 12px;overflow-wrap:anywhere" id="game_model_preview" aria-live="polite"></small>
      </div>
      <div id="game_follow_note" ${follow?'':'hidden'}><small style="display:block;padding:0 14px 12px">每位角色用自己微信的路线和主副模型。关闭后单独设置游戏。</small></div>
    </div>
    <div class="section" style="margin:0"><label class="it"><span style="flex:1">游戏上下文回合数</span><input id="game_hist" type="number" min="2" max="100" step="1" value="${gameContextRounds()}" style="width:66px;height:38px;text-align:center"></label></div>
    <div class="hint" style="margin:7px 0 16px">仅用于游戏对话。五子棋落子始终使用完整棋谱。</div>
    <div class="btns" style="justify-content:flex-end;gap:10px"><button type="button" class="btn g" style="flex:none;width:auto;padding:0 20px;min-height:42px" onclick="closeModal()">取消</button><button type="button" class="btn p" style="flex:none;width:auto;padding:0 20px" onclick="gameContextSave()">保存</button></div>`);
  gameSettingsPreview();
}
//@@ private
function gameHubSettings(){gameHubModal(`<h3>游戏设置</h3><div class="hint">上下文按完整回合保留，只影响需要文字对话的游戏。</div><div class="section"><div class="it"><span style="flex:1">游戏上下文回合数</span><input id="game_hist" type="number" min="2" max="100" step="1" value="${gameContextRounds()}" style="width:68px;text-align:center;border:1px solid #444;border-radius:8px;padding:6px;background:#202024;color:#fff"></div></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="gameContextSave();closeModal()">保存</button></div>`);}
//@@ end
// GAMEHUB_REFERENCE_V1: reference layout; real entries, drafts and invitations retained.
let _gameHubFilter='all';
function gameHubFilterSet(key){if(!['all','duo','story','casual'].includes(key))return;_gameHubFilter=key;render();}
function gameHubOpen(key){if(key==='tale'||key==='dread')return openApp(key);return pickGameChar(key);}
function gameHubRandom(){const list=gameHubVisible();if(list.length)gameHubOpen(list[Math.floor(Math.random()*list.length)].k);}
//@@ web
function gameHubVisible(){const order=['tale','dread','drawguess','heartquiz','soup','beads','escape','tod','quiz','drama','undercover','quick','wordguess','gomoku'];return order.map(k=>GAMES.find(g=>g.k===k)).filter(Boolean).filter(g=>_gameHubFilter==='all'||(_gameHubFilter==='story'?['tale','dread','escape','drama'].includes(g.k):_gameHubFilter==='duo'?['drawguess','heartquiz','gomoku','beads','tod','quiz','wordguess'].includes(g.k):['soup','gomoku','beads','undercover','quick','tod','wordguess'].includes(g.k)));}
//@@ private
function gameHubVisible(){const order=['tale','dread','drawguess','heartquiz','soup','beads','escape','tod','quiz','drama','undercover','quick','wordguess'];return order.map(k=>GAMES.find(g=>g.k===k)).filter(Boolean).filter(g=>_gameHubFilter==='all'||(_gameHubFilter==='story'?['tale','dread','escape','drama'].includes(g.k):_gameHubFilter==='duo'?['drawguess','heartquiz','beads','tod','quiz','wordguess'].includes(g.k):['soup','beads','undercover','quick','tod','wordguess'].includes(g.k)));}
//@@ end
//@@ web
function renderGameHub(){const drafts=gsDraftList(),dd=dgDraftList(),bd=typeof beadDraftCardsHTML==='function'?beadDraftCardsHTML():'';return `<div class="gamehub gamehub-reference"><div class="nav gamehub-nav"><button type="button" class="l" onclick="home()" aria-label="返回主屏幕">‹</button><span class="t" aria-hidden="true"></span><span class="r gamehub-actions"><button type="button" class="gamehub-settings" onclick="gameHubSettings()">设置</button></span></div><div class="gamehub-scroll">
//@@ private
function renderGameHub(){const drafts=gsDraftList(),dd=dgDraftList(),bd=typeof beadDraftCardsHTML==='function'?beadDraftCardsHTML():'',aux=gameModelUseAux();return `<div class="gamehub gamehub-reference"><div class="nav gamehub-nav"><button type="button" class="l" onclick="home()" aria-label="返回主屏幕">‹</button><span class="t" aria-hidden="true"></span><span class="r gamehub-actions"><button type="button" class="gamehub-model ${aux?'aux':''}" onclick="gameModelToggle()" title="切换游戏回复模型" aria-label="切换游戏回复模型，当前${aux?'副模型':'主模型'}">${svgIc('route',13,aux?'#d9c4f1':'#cbd4df')}<b>${aux?'副模型':'主模型'}</b></button><button type="button" class="gamehub-settings" onclick="gameHubSettings()">设置</button></span></div><div class="gamehub-scroll">
//@@ end
  <section class="gamehub-hero"><div><small>PLAY TOGETHER</small><h2>游戏大厅</h2><span class="gamehub-english">GAME STUDIO</span><p>选一场游戏，邀请喜欢的人一起。</p><button class="gamehub-random" onclick="gameHubRandom()">${gameLineIcon('tod')}<b>随机一局</b><span>›</span></button></div></section>
  ${(drafts.length||dd.length||bd)?`<div class="gamehub-title"><b>继续游戏 <span>›</span></b></div><div class="gamehub-drafts">${bd}${dd.map((d,i)=>{const c=getC(d.cid);return `<button onclick="dgOpenSetup('${d.cid}')"><i>${gameLineIcon('drawguess')}</i><span><b>继续画作</b><small>${esc((c&&(c.remark||c.name))||'角色')} · 可继续或重新选择</small></span><em>›</em></button>`;}).join('')}${drafts.map((d,i)=>`<button onclick="gsResumeDraft(${i})"><i>${gameLineIcon(d.kind)}</i><span><b>${esc(d.title||'未结束的游戏')}</b><small>${esc(((getC(d.cid)||{}).remark||(getC(d.cid)||{}).name||'角色'))} · ${(d.msgs||[]).length} 条记录</small></span><em>›</em></button>`).join('')}</div>`:''}
//@@ web
  <div class="gamehub-filters" role="group" aria-label="游戏分类">${[['all','全部'],['duo','双人'],['story','剧情'],['casual','轻松']].map(([k,n])=>`<button class="${_gameHubFilter===k?'on':''}" aria-pressed="${_gameHubFilter===k}" onclick="gameHubFilterSet('${k}')">${n}</button>`).join('')}</div><div class="gamehub-grid">${gameHubVisible().map(g=>{const number={tale:'01',dread:'02',drawguess:'03',heartquiz:'04',soup:'05',beads:'06',escape:'07',tod:'08',quiz:'09',drama:'10',undercover:'11',quick:'12',wordguess:'13',gomoku:'14'};return `<article tabindex="0" role="button" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();gameHubOpen('${g.k}')}" data-game="${g.k}" class="gamehub-card ${g.k==='tale'?'wide story':g.k==='heartquiz'?'wide featured':''}" onclick="gameHubOpen('${g.k}')"><i class="${g.k==='gomoku'?'':'gamehub-art'} gamehub-icon-${g.k}">${gameLineIcon(g.k)}</i><div class="gamehub-card-copy"><div class="gamehub-meta">${number[g.k]} ${g.k==='tale'?'<span>剧情</span>':g.k==='heartquiz'?'<span class="hot">热门</span>':''}</div><b>${esc(g.n)}</b><small>${esc(g.tag||(MIX_GAME_KEYS.indexOf(g.k)>=0?'支持单人 / 多人房':'单人游戏'))}</small></div>${g.k==='tale'?'<div class="gamehub-mystery" aria-hidden="true"><i>?</i></div>':g.k==='heartquiz'?'<div class="gamehub-orbit" aria-hidden="true"><svg viewBox="0 0 16 16"><defs><pattern id="hub-heart-pixels" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#bb7b9b" stroke="#75465f" stroke-width=".09"/></pattern></defs><path d="M2 2h3v1h1v1h1V3h1V2h3v1h2v2h1v4h-2v2h-2v2H8v2H6v-2H4v-2H2V9H0V5h1V3h1Z" fill="url(#hub-heart-pixels)"/></svg></div>':''}${MIX_GAME_KEYS.indexOf(g.k)>=0?`<button class="gamehub-multi" onclick="event.stopPropagation();openMixedGamePicker('${g.k}')">多人</button>`:'<span class="gamehub-chevron">›</span>'}</article>`;}).join('')}</div>
//@@ private
  <div class="gamehub-filters" role="group" aria-label="游戏分类">${[['all','全部'],['duo','双人'],['story','剧情'],['casual','轻松']].map(([k,n])=>`<button class="${_gameHubFilter===k?'on':''}" aria-pressed="${_gameHubFilter===k}" onclick="gameHubFilterSet('${k}')">${n}</button>`).join('')}</div><div class="gamehub-grid">${gameHubVisible().map(g=>{const number={tale:'01',dread:'02',drawguess:'03',heartquiz:'04',soup:'05',beads:'06',escape:'07',tod:'08',quiz:'09',drama:'10',undercover:'11',quick:'12',wordguess:'13'};return `<article tabindex="0" role="button" onkeydown="if(event.target===this&&(event.key==='Enter'||event.key===' ')){event.preventDefault();gameHubOpen('${g.k}')}" data-game="${g.k}" class="gamehub-card ${g.k==='tale'?'wide story':g.k==='heartquiz'?'wide featured':''}" onclick="gameHubOpen('${g.k}')"><i class="gamehub-art gamehub-icon-${g.k}">${gameLineIcon(g.k)}</i><div class="gamehub-card-copy"><div class="gamehub-meta">${number[g.k]} ${g.k==='tale'?'<span>剧情</span>':g.k==='heartquiz'?'<span class="hot">热门</span>':''}</div><b>${esc(g.n)}</b><small>${esc(g.tag||(MIX_GAME_KEYS.indexOf(g.k)>=0?'支持单人 / 多人房':'单人游戏'))}</small></div>${g.k==='tale'?'<div class="gamehub-mystery" aria-hidden="true"><i>?</i></div>':g.k==='heartquiz'?'<div class="gamehub-orbit" aria-hidden="true"><svg viewBox="0 0 16 16"><defs><pattern id="hub-heart-pixels" width="1" height="1" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="#bb7b9b" stroke="#75465f" stroke-width=".09"/></pattern></defs><path d="M2 2h3v1h1v1h1V3h1V2h3v1h2v2h1v4h-2v2h-2v2H8v2H6v-2H4v-2H2V9H0V5h1V3h1Z" fill="url(#hub-heart-pixels)"/></svg></div>':''}${MIX_GAME_KEYS.indexOf(g.k)>=0?`<button class="gamehub-multi" onclick="event.stopPropagation();openMixedGamePicker('${g.k}')">多人</button>`:'<span class="gamehub-chevron">›</span>'}</article>`;}).join('')}</div>
//@@ end
  <button class="gamehub-gallery" onclick="dgOpenGallery()"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="m12 32 22-22 5 5-22 22-8 2 3-7Zm18-18 5 5M9 10v6M6 13h6M38 34v6M35 37h6M17 42v3M15.5 43.5h3"/></svg><span><b>我的画作</b><small>查看、保留或删除已经完成的画布</small></span><em>›</em></button>
  </div></div>`;}
function pickGameChar(k){if(k==='pixelhome')return northOpenComponent('pixelhome','像素少女',()=>openPixelHome());const cs=S.contacts.filter(c=>!c.deleted);if(!cs.length){toast('先创建一个角色');return;}
  gameHubModal(`<h3>邀请谁一起玩？</h3><div class="hint">会给ta发一张【游戏邀请卡片】，ta同意之后，你才能和ta进游戏空间一起玩～</div>${cs.map(c=>`<div class="section"><div class="it" onclick="sendGameInvite('${k}','${c.id}')">${esc(c.remark||c.name)}<span class="v">›</span></div></div>`).join('')}<button class="btn g" style="margin-top:8px" onclick="closeModal()">取消</button>`);}
function sendGameInvite(k,cid){const g=gameDefinition(k);const c=getC(cid);if(!g||!c)return;closeModal();
  if(c.blocked){toast('ta把你拉黑了，没法邀请');return;}
  const mc={role:'user',type:'gameinvite',game:k,gname:g.n,ge:g.e,status:'pending',id:uid(),time:Date.now()};
  msgs(cid).push(mc);save();openChat(cid);
//@@ web
  const note=k==='gomoku'?'[五子棋邀请：按人设单独一行发[同意游戏]或[拒绝游戏]，再说一句。]':'[系统：'+S.me.name+'给你发来一张【游戏邀请卡片】，想拉你一起玩「'+g.e+' '+g.n+'」。请你按当下心情和人设决定：愿意陪ta玩，就【单独一行】输出 [同意游戏] 再说一句答应的话；这会儿不想玩/在忙，就【单独一行】输出 [拒绝游戏] 并温柔说明。注意：只有你[同意游戏]，ta才能进去和你一起玩；这两个标记不会被读出来。]';
//@@ private
  const note='[系统：'+S.me.name+'给你发来一张【游戏邀请卡片】，想拉你一起玩「'+g.e+' '+g.n+'」。请你按当下心情和人设决定：愿意陪ta玩，就【单独一行】输出 [同意游戏] 再说一句答应的话；这会儿不想玩/在忙，就【单独一行】输出 [拒绝游戏] 并温柔说明。注意：只有你[同意游戏]，ta才能进去和你一起玩；这两个标记不会被读出来。]';
//@@ end
  scheduleReply(cid,note);}
function gameInviteDecide(id,ok){const c=getC(id);if(!c)return false;const inv=[...msgs(id)].reverse().find(x=>x.type==='gameinvite'&&x.role==='user'&&x.status==='pending');if(!inv)return false;
  inv.status=ok?'accepted':'declined';
  if(ok){c.gamesPlayed=c.gamesPlayed||[];if(inv.gname&&c.gamesPlayed.indexOf(inv.gname)<0){c.gamesPlayed.push(inv.gname);if(c.gamesPlayed.length>30)c.gamesPlayed.shift();}}
  save();if(cur().p==='chat'&&cur().id===id)refreshChatMessages(id);else if(cur().p==='wechat')render();return true;}
//@@ web
function gameKindFromLabel(label){const text=String(label||'').trim().toLowerCase();if(!text)return'';if(/五子棋|五子连珠/.test(text))return'gomoku';if(/像素少女/.test(text))return'pixelhome';if(/电子宠物/.test(text)||text==='pet')return'pet';if(/像素|拼拼乐|拼豆/.test(text))return'beads';if(/心动审判|情侣问答/.test(text))return'heartquiz';if(/你画我猜|画画/.test(text))return'drawguess';const hit=GAMES.find(x=>x&&(String(x.k).toLowerCase()===text||String(x.n).toLowerCase()===text));return hit&&hit.k||'';}
//@@ private
function gameKindFromLabel(label){const text=String(label||'').trim().toLowerCase();if(!text)return'';if(/像素少女/.test(text))return'pixelhome';if(/电子宠物/.test(text)||text==='pet')return'pet';if(/像素|拼拼乐|拼豆/.test(text))return'beads';if(/心动审判|情侣问答/.test(text))return'heartquiz';if(/你画我猜|画画/.test(text))return'drawguess';const hit=GAMES.find(x=>x&&(String(x.k).toLowerCase()===text||String(x.n).toLowerCase()===text));return hit&&hit.k||'';}
//@@ end
function latestUserGameInvite(id){return[...msgs(id)].reverse().find(x=>x&&x.type==='gameinvite'&&x.role==='user')||null;}
function roleGameAcceptOrReinvite(id,label){if(gameInviteDecide(id,true))return true;const latest=latestUserGameInvite(id),kind=gameKindFromLabel(label)||(latest&&latest.game)||'';return !!(latest&&latest.status==='declined'&&kind&&roleGameInvite(id,kind));}
function roleGameInvite(id,kind){kind=gameKindFromLabel(kind)||'drawguess';const c=getC(id),g=gameDefinition(kind);if(!c||!g)return false;const recent=[...msgs(id)].reverse().find(x=>x&&x.type==='gameinvite'&&x.game===kind&&x.role==='assistant'&&x.status==='pending');if(recent)return true;const m={role:'assistant',type:'gameinvite',game:kind,gname:g.n,ge:'',status:'pending',from:'ta',id:uid(),time:Date.now()};msgs(id).push(m);notifyIncoming(c,m);save();refreshChatMessages(id);return true;}
function roleGameInviteDecide(id,mid,ok){const c=getC(id),m=msgs(id).find(x=>x&&x.id===mid&&x.type==='gameinvite'&&x.role==='assistant');if(!c||!m||m.status!=='pending')return;m.status=ok?'accepted':'declined';if(ok){c.gamesPlayed=c.gamesPlayed||[];if(c.gamesPlayed.indexOf(m.gname)<0)c.gamesPlayed.push(m.gname);}save();render();if(ok)toast('邀请已接受，可以进入'+(m.gname||'游戏')+'了');}
function enterGameNow(cid,k){const inv=[...msgs(cid)].reverse().find(x=>x.type==='gameinvite'&&x.game===k);if(inv&&inv.status!=='accepted'){toast('要等ta同意了才能进去玩哦');return;}startGame(k,cid);}
function startGame(k,cid){const g=gameDefinition(k);if(!g)return;closeModal();if(k==='tale'||k==='dread')return openApp(k);
  if((k==='pixelhome'||k==='pet')&&!(k==='pet'?typeof openPetGame==='function':typeof openPixelHome==='function'))return northOpenComponent(k,k==='pet'?'电子宠物':'像素少女',()=>k==='pet'?openPetGame():openPixelHome());
  if(k==='pixelhome')return openPixelHome();
  if(k==='pet')return openPetGame();
//@@ web
  if(k==='gomoku'){const m=[...msgs(cid)].reverse().find(x=>x.game==='gomoku'&&x.type==='gameinvite');return gomokuBegin(cid,m&&m.id);}
//@@ end
  if(k==='drawguess')return dgOpenSetup(cid);
  if(k==='beads'&&typeof beadOpenSetup==='function')return beadOpenSetup(cid);
  if(k==='heartquiz')return heartQuizOpenSetup(cid);
  if(k==='soup')return soupCfg(cid);
  if(k==='escape')return escapeCfg(cid);
  if(k==='wordguess')return openGameSpace('wordguess',cid,'我们玩「你说我猜」：轮流出题——一个人描述一个词（不能说出这个词里的任何一个字），另一个人来猜，猜中或想换就继续，自由发挥别老用重复的词。你先出一个词、描述给我猜。','你说我猜');
  if(k==='undercover')return ucConfig(cid);
  openGameSpace(k,cid,g.kick,g.n);}
const MIX_GAME_KEYS=['soup','wordguess','undercover','drama'];
function mgrRooms(){S.me=S.me||{};if(!Array.isArray(S.me.gameRooms))S.me.gameRooms=[];return S.me.gameRooms;}
function mgrGame(k){return GAMES.find(x=>x.k===k)||{k:k,e:'',n:'游戏',kick:'一起玩吧。'};}
function mgrRoom(id){return mgrRooms().find(r=>r.id===id)||null;}
function mgrPlayerKey(kind,id){return kind+':'+id;}
function mgrPfName(id){const f=phoneFriendById(id);return f?pfFriendDisplayName(f):id;}
function mgrLocalTurnKey(r){return r&&r.host?'me':mgrPlayerKey('pf',phoneFriendId());}
function mgrMemberName(r,key){const m=r&&r.members&&r.members[key];if(m&&m.name)return m.name;if(key==='me')return S.me.name||'我';if(key&&key.indexOf('role:')===0){const c=getC(key.slice(5));return c&&(c.remark||c.name)||'角色';}if(key&&key.indexOf('pf:')===0)return mgrPfName(key.slice(3));return '玩家';}
function mgrRoleText(v){if(!v)return'';if(typeof v==='string')return v.slice(0,80);if(typeof v==='object'){const parts=[];['name','title','role','identity','persona','desc','description'].forEach(k=>{if(v[k])parts.push(String(v[k]));});return (parts.join('，')||JSON.stringify(v)).replace(/[{}"]/g,'').slice(0,80);}return String(v).slice(0,80);}
function mgrNormalizeDrama(d){d=d||{};const roles={};Object.keys(d.roles||{}).forEach(k=>roles[k]=mgrRoleText(d.roles[k]));d.scene=mgrRoleText(d.scene||'');d.goal=mgrRoleText(d.goal||'');d.roles=roles;return d;}
function mgrDramaRole(r,key){return mgrRoleText(r&&r.drama&&r.drama.roles&&r.drama.roles[key]);}
function mgrPlayers(r){const a=[{key:'me',name:S.me.name||'我',kind:'me'}];(r.roleIds||[]).forEach(cid=>{const c=getC(cid);a.push({key:mgrPlayerKey('role',cid),name:(c&&(c.remark||c.name))||cid,kind:'role',id:cid});});(r.pfIds||[]).forEach(pid=>a.push({key:mgrPlayerKey('pf',pid),name:mgrPfName(pid),kind:'pf',id:pid}));return a;}
function mgrBuildTurnOrder(r){const roles=(r.roleIds||[]).map(cid=>mgrPlayerKey('role',cid)),pfs=(r.pfIds||[]).map(pid=>mgrPlayerKey('pf',pid));const first=roles.length?[roles[0]]:[];return first.concat(['me'],pfs,roles.slice(1)).filter((x,i,a)=>a.indexOf(x)===i);}
function mgrCurrentTurn(r){const o=r&&r.turnOrder||[];return o.length?o[Math.max(0,Math.min(o.length-1,r.turnIndex||0))]:'';}
function mgrSetTurn(r,key){const o=r.turnOrder||[];const i=o.indexOf(key);r.turnIndex=i>=0?i:0;}
function mgrAdvanceTurn(r){const o=r.turnOrder||[];if(!o.length)return '';r.turnIndex=((r.turnIndex||0)+1)%o.length;return mgrCurrentTurn(r);}
function mgrSystem(r,text,id){return mgrAddRoomMsg(r,{id:id||uid(),kind:'sys',name:'系统',text,time:Date.now()});}
function mgrSeenEvent(r,id){if(!r||!id)return false;r._seenEvents=r._seenEvents||{};if(r._seenEvents[id])return true;r._seenEvents[id]=Date.now();const ks=Object.keys(r._seenEvents);if(ks.length>500)ks.sort((a,b)=>r._seenEvents[a]-r._seenEvents[b]).slice(0,ks.length-500).forEach(k=>delete r._seenEvents[k]);return false;}
function mgrRoomCue(kind){return;}
function openMixedGamePicker(k){const g=mgrGame(k),roles=S.contacts.filter(c=>!c.deleted&&!c.blocked),p=phoneFriendState(),pfs=p.friends||[];
  gameHubModal(`<h3>${esc(g.n)} · 多人房</h3><div class="hint">先做稳定版：可多选角色和小手机真人好友。真人会收到房间邀请卡，全部点准备后房主才能开始。第一版完整支持「即兴小剧场」，其他游戏先接入等待室。</div>
    <div class="field"><label>虚拟角色</label><div class="section">${roles.length?roles.map(c=>`<label class="avline" style="font-weight:400">${av(c.avatar,'sm')}<span style="flex:1">${esc(c.remark||c.name)}</span><span class="sw" data-mgr-role="${c.id}" onclick="this.classList.toggle('on')"></span></label>`).join(''):'<div class="hint" style="padding:8px">暂无可邀请角色</div>'}</div></div>
    <div class="field"><label>小手机真人好友</label><div class="section">${pfs.length?pfs.map(f=>{const id=(''+(f.phone_id||f.id)).toUpperCase();return `<label class="avline" style="font-weight:400">${pfAvatarHTML(f,'sm')}<span style="flex:1">${esc(pfFriendDisplayName(f))}</span><span class="sw" data-mgr-pf="${id}" onclick="this.classList.toggle('on')"></span></label>`;}).join(''):'<div class="hint" style="padding:8px">暂无小手机好友</div>'}</div></div>
    <div class="btns"><button class="btn g" onclick="openGames()">返回</button><button class="btn p" onclick="mgrCreateRoom('${k}')">创建房间</button></div>`);}
function mgrCreateRoom(k){const roles=[...document.querySelectorAll('[data-mgr-role].on')].map(e=>e.getAttribute('data-mgr-role')).filter(Boolean),pfs=[...document.querySelectorAll('[data-mgr-pf].on')].map(e=>e.getAttribute('data-mgr-pf')).filter(Boolean);if(!roles.length&&!pfs.length){toast('至少选一个玩家');return;}
  const g=mgrGame(k),id='mgr_'+uid(),r={id,game:k,title:g.n,hostId:phoneFriendId(),hostName:S.me.name,host:true,status:'lobby',readyMe:false,created:Date.now(),roleIds:roles,pfIds:pfs,roleNames:roles.map(x=>{const c=getC(x);return c&&(c.remark||c.name)||x;}),pfNames:pfs.map(mgrPfName),members:{},msgs:[],busy:false};
  r.members.me={name:S.me.name,kind:'me',ready:false};roles.forEach(cid=>{const c=getC(cid);r.members[mgrPlayerKey('role',cid)]={name:(c&&(c.remark||c.name))||cid,kind:'role',ready:true};});pfs.forEach(pid=>{r.members[mgrPlayerKey('pf',pid)]={name:mgrPfName(pid),kind:'pf',ready:false};});
  mgrRooms().unshift(r);save();closeModal();pfs.forEach(pid=>mgrSendPf(pid,r,{type:'game_room_invite',hostId:r.hostId,hostName:r.hostName,roleNames:r.roleNames,pfNames:r.pfNames,created:r.created}));go('mgroom',{id});}
function mgrSendPf(pid,r,pl){const body=pfPack(Object.assign({roomId:r.id,game:r.game,title:r.title},pl||{}));if(body)sendPhoneFriendBody(pid,body,{silent:true,transport:true});}
function mgrBroadcast(r,pl,exclude){(r.pfIds||[]).forEach(pid=>{if(pid!==exclude)mgrSendPf(pid,r,pl);});}
function mgrStatePayload(r,extra){return Object.assign({type:'game_room_state',eid:uid(),status:r.status,startedAt:r.startedAt||0,drama:r.drama||null,turnOrder:r.turnOrder||[],turnIndex:r.turnIndex||0,members:r.members||{}},extra||{});}
function mgrBroadcastState(r,extra){if(r&&r.host)mgrBroadcast(r,mgrStatePayload(r,extra));}
function mgrApplyState(r,pl){if(!r||!pl)return;if(pl.status)r.status=pl.status;if(pl.startedAt)r.startedAt=pl.startedAt;if(pl.drama)r.drama=mgrNormalizeDrama(pl.drama);if(Array.isArray(pl.turnOrder))r.turnOrder=pl.turnOrder;if(pl.turnIndex!=null)r.turnIndex=+pl.turnIndex||0;if(pl.members&&typeof pl.members==='object')r.members=Object.assign(r.members||{},pl.members);}
function pfHandleGamePayload(m){const pl=pfMsgPayload(m);if(!pl||!pl.type||String(pl.type).indexOf('game_room_')!==0||!pl.roomId)return;const p=phoneFriendState(),me=p.id,from=(''+m.from).toUpperCase(),to=(''+m.to).toUpperCase();let r=mgrRoom(pl.roomId);
  if(pl.type==='game_room_invite'&&from!==me){if(!r){r={id:pl.roomId,game:pl.game,title:pl.title||mgrGame(pl.game).n,hostId:from,hostName:pl.hostName||pfNameById(from)||from,host:false,status:'lobby',readyMe:false,created:pl.created||Date.now(),roleIds:[],pfIds:[from],roleNames:pl.roleNames||[],pfNames:pl.pfNames||[],members:{},msgs:[],busy:false};r.members.host={name:r.hostName,kind:'host',ready:true};r.members.me={name:S.me.name,kind:'me',ready:false};mgrRooms().unshift(r);}return;}
  if(!r)return;
  if(from===me)return;
  if(mgrSeenEvent(r,pl.eid||m.id))return;
  if(pl.type==='game_room_join'){const pid=(''+(pl.playerId||from)).toUpperCase(),key=mgrPlayerKey('pf',pid);r.members[key]=r.members[key]||{kind:'pf',name:pl.playerName||pfNameById(pid)||pid};const was=!!r.members[key].joined;r.members[key].joined=true;if(!was)mgrSystem(r,(r.members[key].name||'玩家')+'进入了房间',pl.eid);if(r.host){mgrBroadcast(r,Object.assign({},pl,{relay:true}),pid);mgrBroadcastState(r);}save();if(cur().p==='mgroom'&&cur().id===r.id)render();return;}
  if(pl.type==='game_room_leave'){const pid=(''+(pl.playerId||from)).toUpperCase(),key=mgrPlayerKey('pf',pid),nm=(r.members&&r.members[key]&&r.members[key].name)||pl.playerName||pfNameById(pid)||'玩家',was=!!(r.members&&r.members[key]&&r.members[key].joined);if(r.members&&r.members[key])r.members[key].joined=false;if(was)mgrSystem(r,nm+'离开了房间',pl.eid);if(r.host){mgrBroadcast(r,Object.assign({},pl,{relay:true}),pid);mgrBroadcastState(r);}save();if(cur().p==='mgroom'&&cur().id===r.id)render();return;}
  if(pl.type==='game_room_ready'){const pid=(''+(pl.playerId||from)).toUpperCase(),key=pid===me?'me':mgrPlayerKey('pf',pid);r.members[key]=r.members[key]||{kind:'pf',name:pl.playerName||pfNameById(pid)||pid};const was=!!r.members[key].ready;r.members[key].ready=true;r.members[key].joined=true;if(!was)mgrSystem(r,(r.members[key].name||'玩家')+'已准备',pl.eid);if(r.host)mgrBroadcastState(r);save();if(cur().p==='mgroom'&&cur().id===r.id)render();return;}
  if(pl.type==='game_room_state'){mgrApplyState(r,pl);save();if(cur().p==='mgroom'&&cur().id===r.id)render();return;}
  if(pl.type==='game_room_start'){r.status='started';r.startedAt=pl.startedAt||Date.now();if(pl.drama)r.drama=mgrNormalizeDrama(pl.drama);if(Array.isArray(pl.turnOrder))r.turnOrder=pl.turnOrder;if(pl.turnIndex!=null)r.turnIndex=+pl.turnIndex||0;mgrApplyState(r,pl);mgrRoomCue('start');save();if(cur().p==='mgroom'&&cur().id===r.id)render();return;}
  if(pl.type==='game_room_chat'){const pid=(''+(pl.playerId||from)).toUpperCase(),mine=pid===me,kind=mine?'me':(pl.playerKind==='me'?'pf':(pl.playerKind||'pf'));const msg={id:pl.eid||uid(),kind,pid,name:pl.playerName||pfNameById(pid)||'真人玩家',text:pl.text||'',time:pl.time||Date.now(),roleName:mgrRoleText(pl.roleName)};if(mgrAddRoomMsg(r,msg)){if(r.host&&from!==me){mgrBroadcast(r,Object.assign({},pl,{relay:true}),from);if(r.status==='started'&&r.game==='drama'){mgrAdvanceTurn(r);mgrBroadcastState(r);setTimeout(()=>mgrRoleTurn(r.id),500);}}save();if(cur().p==='mgroom'&&cur().id===r.id)render();}return;}}
function mgrAddRoomMsg(r,msg){if(!r||!msg||!msg.text&&msg.kind!=='sys')return false;r.msgs=r.msgs||[];if(msg.id&&r.msgs.some(x=>x.id===msg.id))return false;r.msgs.push(msg);if(r.msgs.length>220)r.msgs=r.msgs.slice(-220);return true;}
function openMixedGameRoom(id){let r=mgrRoom(id);if(!r){toast('这个房间还没同步到本机');return;}if(!r.host&&!r._joined){r._joined=true;mgrSystem(r,'你进入了房间');mgrSendPf(r.hostId,r,{type:'game_room_join',eid:uid(),playerId:phoneFriendId(),playerName:S.me.name,time:Date.now()});save();}go('mgroom',{id});phoneFriendMaybeSync(true);}
function mgrReady(id){const r=mgrRoom(id);if(!r||r.status!=='lobby')return;r.readyMe=!r.readyMe;r.members.me=r.members.me||{name:S.me.name,kind:'me'};r.members.me.ready=r.readyMe;mgrSystem(r,r.readyMe?'你已准备':'你取消了准备');save();if(!r.host&&r.readyMe)mgrSendPf(r.hostId,r,{type:'game_room_ready',eid:uid(),playerId:phoneFriendId(),playerName:S.me.name});if(r.host)mgrBroadcastState(r);render();}
function mgrAllReady(r){return !!(r&&r.readyMe&&(r.pfIds||[]).every(pid=>r.members&&r.members[mgrPlayerKey('pf',pid)]&&r.members[mgrPlayerKey('pf',pid)].ready));}
//@@ web
async function mgrBuildDrama(r){const ps=mgrPlayers(r),fallbackRoles=['误入后台的临时演员','掌握线索的旅店前台','嘴硬心软的委托人','偷偷改剧本的人','把气氛弄乱的路人'];let out={scene:'午夜的旧剧院忽然亮灯，所有人收到同一张没有署名的入场券。舞台上只剩一封信：今晚必须演完，门才会打开。',goal:'找到是谁改掉了结局，并把故事演到谢幕。',roles:{}};ps.forEach((p,i)=>out.roles[p.key]=fallbackRoles[i%fallbackRoles.length]);try{const raw=await chatAPI([{role:'system',content:'你是多人即兴小剧场的编剧。生成中文 JSON，不要解释。字段：scene 一段有画面感的开场，goal 一个共同目标，roles 对象，key 必须使用我给的玩家 key。roles 的每个值必须是短字符串，不要写对象。角色要有戏剧冲突但别太长。'},{role:'user',content:'玩家：\n'+ps.map(p=>p.key+' = '+p.name+'（'+p.kind+'）').join('\n')+'\n请生成适合手机聊天扮演的原创小剧场设定。'}],gameModelOptions(getC((r.roleIds||[])[0]),{max:600}));const m=(''+raw).match(/\{[\s\S]*\}/);if(m){const j=JSON.parse(m[0]);if(j&&j.scene&&j.roles)out={scene:String(j.scene).slice(0,220),goal:String(j.goal||out.goal).slice(0,140),roles:Object.assign(out.roles,j.roles||{})};}}catch(_){}return mgrNormalizeDrama(out);}
//@@ private
async function mgrBuildDrama(r){const ps=mgrPlayers(r),fallbackRoles=['误入后台的临时演员','掌握线索的旅店前台','嘴硬心软的委托人','偷偷改剧本的人','把气氛弄乱的路人'];let out={scene:'午夜的旧剧院忽然亮灯，所有人收到同一张没有署名的入场券。舞台上只剩一封信：今晚必须演完，门才会打开。',goal:'找到是谁改掉了结局，并把故事演到谢幕。',roles:{}};ps.forEach((p,i)=>out.roles[p.key]=fallbackRoles[i%fallbackRoles.length]);try{const raw=await chatAPI([{role:'system',content:'你是多人即兴小剧场的编剧。生成中文 JSON，不要解释。字段：scene 一段有画面感的开场，goal 一个共同目标，roles 对象，key 必须使用我给的玩家 key。roles 的每个值必须是短字符串，不要写对象。角色要有戏剧冲突但别太长。'},{role:'user',content:'玩家：\n'+ps.map(p=>p.key+' = '+p.name+'（'+p.kind+'）').join('\n')+'\n请生成适合手机聊天扮演的原创小剧场设定。'}],{max:600,aux:true});const m=(''+raw).match(/\{[\s\S]*\}/);if(m){const j=JSON.parse(m[0]);if(j&&j.scene&&j.roles)out={scene:String(j.scene).slice(0,220),goal:String(j.goal||out.goal).slice(0,140),roles:Object.assign(out.roles,j.roles||{})};}}catch(_){}return mgrNormalizeDrama(out);}
//@@ end
async function mgrStart(id){const r=mgrRoom(id);if(!r||!r.host||r._starting)return;if(!mgrAllReady(r)){toast('要等所有真人好友都准备好');return;}r._starting=true;render();r.status='started';r.startedAt=Date.now();r.turnOrder=mgrBuildTurnOrder(r);r.turnIndex=0;r.drama=r.game==='drama'?await mgrBuildDrama(r):{scene:'房间已开始。',goal:'按规则完成这一局。',roles:{}};delete r._starting;if(r.game!=='drama')mgrSystem(r,'房间已开始，这个游戏的多人规则后续继续补全。');save();mgrBroadcast(r,Object.assign(mgrStatePayload(r),{type:'game_room_start',eid:uid()}));mgrRoomCue('start');render();if(r.game==='drama')setTimeout(()=>mgrRoleTurn(id),500);}
function mgrSend(id){const r=mgrRoom(id);if(!r||r.status!=='started')return;const myKey=mgrLocalTurnKey(r),ta=$('#mgr_in'),text=(ta&&ta.value||'').trim();if(!text)return;if(ta)ta.value='';const msg={id:uid(),kind:'me',pid:phoneFriendId(),name:S.me.name,text,time:Date.now(),roleName:mgrDramaRole(r,myKey)};mgrAddRoomMsg(r,msg);save();if(r.host){mgrBroadcast(r,{type:'game_room_chat',eid:msg.id,playerId:msg.pid,playerKind:'me',playerName:msg.name,roleName:msg.roleName,text:msg.text,time:msg.time});if(r.game==='drama'){mgrAdvanceTurn(r);mgrBroadcastState(r);setTimeout(()=>mgrRoleTurn(id),500);}}else mgrSendPf(r.hostId,r,{type:'game_room_chat',eid:msg.id,playerId:msg.pid,playerKind:'pf',playerName:msg.name,roleName:msg.roleName,text:msg.text,time:msg.time});render();}
async function mgrRoleTurn(id){const r=mgrRoom(id);if(!r||!r.host||r.busy||r.status!=='started'||r.game!=='drama')return;const key=mgrCurrentTurn(r);if(!key||key.indexOf('role:')!==0)return;const cid=key.slice(5),c=getC(cid);if(!c){mgrAdvanceTurn(r);mgrBroadcastState(r);return;}r.busy=true;save();render();const roleName=mgrDramaRole(r,key),hist=gameContextRows(r.msgs||[]).map(m=>(m.kind==='sys'?'系统':((m.roleName?m.roleName+'｜':'')+m.name))+'：'+m.text).join('\n');
//@@ web
  try{const sys=buildSystem(c,{worldbookScope:'games'})+'\n\n# 多人游戏房：即兴小剧场\n这是独立游戏房，不是微信日常聊天。你正在扮演系统分配给你的剧场身份：「'+roleName+'」。\n剧情开场：'+((r.drama&&r.drama.scene)||'')+'\n共同目标：'+((r.drama&&r.drama.goal)||'')+'\n真人好友是真人玩家，只能由他们自己发言；你绝对不要替真人说话、不要编他们的动作或台词。\n现在轮到你发言：只说你这个角色的一小段台词或动作，1到2句，有画面感，推动剧情，但别写旁白标题。';const out=cleanReply(await chatAPI([{role:'system',content:sys},{role:'user',content:'房间最近记录：\n'+hist+'\n接住上一句，轮到你。'}],gameModelOptions(c,{max:180})));if(out){const msg={id:uid(),kind:'role',pid:cid,name:c.remark||c.name,roleName,text:out,time:Date.now()};mgrAddRoomMsg(r,msg);mgrBroadcast(r,{type:'game_room_chat',eid:msg.id,playerId:cid,playerKind:'role',playerName:msg.name,roleName:msg.roleName,text:msg.text,time:msg.time});}}catch(e){mgrSystem(r,(c.remark||c.name)+'卡了一下，舞台灯光闪了闪。');}
//@@ private
  try{const sys=buildSystem(c,{worldbookScope:'games'})+'\n\n# 多人游戏房：即兴小剧场\n这是独立游戏房，不是微信日常聊天。你正在扮演系统分配给你的剧场身份：「'+roleName+'」。\n剧情开场：'+((r.drama&&r.drama.scene)||'')+'\n共同目标：'+((r.drama&&r.drama.goal)||'')+'\n真人好友是真人玩家，只能由他们自己发言；你绝对不要替真人说话、不要编他们的动作或台词。\n现在轮到你发言：只说你这个角色的一小段台词或动作，1到2句，有画面感，推动剧情，但别写旁白标题。';const out=cleanReply(await chatAPI([{role:'system',content:sys},{role:'user',content:'房间最近记录：\n'+hist+'\n接住上一句，轮到你。'}],{max:180,aux:c.model==='aux'}));if(out){const msg={id:uid(),kind:'role',pid:cid,name:c.remark||c.name,roleName,text:out,time:Date.now()};mgrAddRoomMsg(r,msg);mgrBroadcast(r,{type:'game_room_chat',eid:msg.id,playerId:cid,playerKind:'role',playerName:msg.name,roleName:msg.roleName,text:msg.text,time:msg.time});}}catch(e){mgrSystem(r,(c.remark||c.name)+'卡了一下，舞台灯光闪了闪。');}
//@@ end
  r.busy=false;mgrAdvanceTurn(r);mgrBroadcastState(r);save();if(cur().p==='mgroom'&&cur().id===id)render();setTimeout(()=>mgrRoleTurn(id),650);}
function mgrQuit(){const r=cur().p==='mgroom'?mgrRoom(cur().id):null;if(r){(r.roleIds||[]).forEach(cid=>gameSetHandoff(cid,r.title||mgrGame(r.game).n,r.msgs||[]));if(!r.host&&r._joined){mgrSendPf(r.hostId,r,{type:'game_room_leave',eid:uid(),playerId:phoneFriendId(),playerName:S.me.name,time:Date.now()});r._joined=false;save();}}back();}
//@@ web
setInterval(()=>{try{const c=cur();if(c&&c.p==='mgroom')phoneFriendMaybeSync(false);}catch(_){}},5000);
//@@ private
setInterval(()=>{try{const c=cur();if(c&&c.p==='mgroom')northNativeBackgroundTask('phone-friend',()=>phoneFriendMaybeSync(false));}catch(_){}},5000);
//@@ end
function mgrSysHTML(t){t=''+(t||'');return `<div class="mgrsys"><span>${esc(t)}</span></div>`;}
function mgrMsgMenu(id,mid){const r=mgrRoom(id),m=r&&(r.msgs||[]).find(x=>x.id===mid);if(!m||m.kind==='sys')return;openModal(`<h3>编辑 / 删除</h3><div class="hint">修改只影响你手机里这间游戏房的聊天记录。</div><div class="field"><textarea id="mgr_e" rows="3">${esc(m.text)}</textarea></div><div class="btns"><button class="btn d" onclick="mgrDelMsg('${id}','${mid}')">删除</button><button class="btn p" onclick="mgrEditMsg('${id}','${mid}')">保存</button></div><button class="btn g" style="margin-top:8px" onclick="closeModal()">取消</button>`);}
function mgrEditMsg(id,mid){const r=mgrRoom(id),m=r&&(r.msgs||[]).find(x=>x.id===mid),v=(($('#mgr_e')||{}).value||'').trim();if(!m||m.kind==='sys'||!v)return;m.text=v;save();closeModal();render();}
function mgrDelMsg(id,mid){const r=mgrRoom(id);if(!r)return;r.msgs=(r.msgs||[]).filter(x=>x.id!==mid||x.kind==='sys');save();closeModal();render();}
function renderMGRoom(id){const r=mgrRoom(id);if(!r)return shellPageNav('游戏房间')+'<div class="scroll"><div class="empty">房间不存在</div></div>';const g=mgrGame(r.game),isDrama=r.game==='drama';
  const roleRows=(r.roleIds&&r.roleIds.length?r.roleIds.map(cid=>{const c=getC(cid),key=mgrPlayerKey('role',cid),nm=(c&&(c.remark||c.name))||cid;return `<div class="it">${c?av(c.avatar,'sm'):av('🙂','sm')}<span style="flex:1">${esc(nm)}${mgrDramaRole(r,key)?`<small style="display:block;color:#9aa2b5;margin-top:2px">饰：${esc(mgrDramaRole(r,key))}</small>`:''}</span><span class="v" style="color:#19a463">角色已入场</span></div>`;}):(r.roleNames||[]).map(n=>`<div class="it"><span style="flex:1">${esc(n)}</span><span class="v">虚拟角色</span></div>`)).join('')||'<div class="hint" style="padding:8px 14px">没有虚拟角色</div>';
  const pfRows=(r.pfIds&&r.pfIds.length?r.pfIds.map(pid=>{const m=r.members&&r.members[mgrPlayerKey('pf',pid)]||{},f=phoneFriendById(pid);return `<div class="it">${f?pfAvatarHTML(f,'sm'):av('🙂','sm')}<span style="flex:1">${esc(m.name||mgrPfName(pid))}</span><span class="v" style="color:${m.ready?'#19a463':'#999'}">${m.ready?'已准备':'等待准备'}</span></div>`;}):(r.pfNames||[]).map(n=>`<div class="it"><span style="flex:1">${esc(n)}</span><span class="v">真人玩家</span></div>`)).join('')||'<div class="hint" style="padding:8px 14px">没有小手机真人好友</div>';
  if(r.status!=='started')return `<div class="nav"><span class="l" onclick="mgrQuit()">‹</span><span class="t">${esc(r.title||g.n)}</span><span class="r"></span></div><div class="scroll" style="background:#0f1117"><div class="section" style="margin:12px"><div style="padding:13px 14px;font-weight:700;color:#e8d7ff">${g.e} ${esc(g.n)} 等待室</div><div class="hint" style="padding:0 14px 10px">${r.host?'你是房主。':'房主：'+esc(r.hostName||'小手机好友')}。所有真人玩家点准备后才能开始。</div><div class="it"><span>${esc(S.me.name)}（我）</span><span class="v" style="color:${r.readyMe?'#19a463':'#999'}">${r.readyMe?'已准备':'未准备'}</span></div></div><div class="section" style="margin:12px"><div style="padding:10px 14px;color:#9ec5fe;font-weight:700">虚拟角色</div>${roleRows}</div><div class="section" style="margin:12px"><div style="padding:10px 14px;color:#ffb6d0;font-weight:700">小手机真人好友</div>${pfRows}</div><div style="padding:0 12px 20px"><button class="btn p" onclick="mgrReady('${id}')">${r.readyMe?'取消准备':'我准备好了'}</button>${r.host?`<button class="btn ${mgrAllReady(r)?'p':'g'}" style="margin-top:8px" onclick="mgrStart('${id}')">${r._starting?'生成剧本中…':'开始游戏'}</button>`:''}</div></div>`;
  const turn=mgrCurrentTurn(r),turnIsRole=turn&&turn.indexOf('role:')===0,turnText=turn?(turnIsRole?('角色回合：'+mgrMemberName(r,turn)+(mgrDramaRole(r,turn)?'（'+mgrDramaRole(r,turn)+'）':'')):('真人自由发言中，建议 '+mgrMemberName(r,turn)+' 接话')):'自由发言';
  const cast=(r.turnOrder||[]).map(k=>mgrMemberName(r,k)+(mgrDramaRole(r,k)?' 饰 '+mgrDramaRole(r,k):'')).join('；');
  const dramaCard=isDrama&&r.drama?`<div style="padding:10px 12px;background:#12151e;border-bottom:.5px solid #2a2e3c"><div style="border:1px solid #3d4866;background:linear-gradient(145deg,#151b28,#211a2d);border-radius:12px;padding:11px 12px;color:#dfe7ff"><div style="font-size:12px;color:#9db0d8;margin-bottom:5px">${svgIc('mask',13,'#9db0d8')} 小剧场设定</div><div style="font-size:13px;line-height:1.55">${esc(r.drama.scene||'')}</div>${r.drama.goal?`<div style="font-size:12px;color:#b8c0d4;margin-top:6px">目标：${esc(r.drama.goal)}</div>`:''}${cast?`<div style="font-size:12px;color:#9ea8c2;margin-top:6px;line-height:1.55">演员表：${esc(cast)}</div>`:''}<div style="font-size:12px;color:#ffb6d0;margin-top:6px">${esc(turnText)}</div></div></div>`:'';
  const body=(r.msgs||[]).map(m=>m.kind==='sys'?mgrSysHTML(m.text):`<div class="msg ${m.kind==='me'?'me':'them'}" data-chat-motion-row="${esc(naturalMotionRowKey(m))}" onclick="mgrMsgMenu('${id}','${m.id}')"><div class="col"><div style="font-size:11px;color:#888;margin:0 0 2px 4px">${m.roleName?`<span style="color:#9ec5fe">${esc(m.roleName)}</span>｜`:''}${esc(m.name||'玩家')}</div><div class="bubble">${esc(m.text)}</div></div></div>`).join('')+(r.busy?mgrSysHTML('角色思考中…'):'');
  return `<div class="nav"><span class="l" onclick="mgrQuit()">‹</span><span class="t">${esc(r.title||g.n)}</span><span class="r">${r.host?'房主':''}</span></div><div class="chatbg" id="mgrbg">${dramaCard}${body||'<div class="empty" style="padding:32px">游戏刚开始</div>'}</div>${isDrama?`<div class="inputbar"><textarea id="mgr_in" rows="1" placeholder="在小剧场里说一句…" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();mgrSend('${id}')}"></textarea><button class="send" onclick="mgrSend('${id}')">发送</button></div>`:`<div class="inputbar" style="justify-content:center;color:#aaa;font-size:13px;padding:16px;text-align:center">这个游戏的多人专属规则后续接入；当前先验证邀请、准备和房间同步。</div>`}`;}
/* ===== 你画我猜：逐笔画布 ===== */
const DG_COLORS=['#29282b','#6f5546','#c85f66','#df8d59','#d9b94f','#709a72','#558aad','#6877ad','#9072a0','#d68eaa'],DG_LINE_MAX=3600;
let _dg=null,_dgSaveTimer=0,_dgBgImage=null,_dgArtImage=null,_dgArtLayer=null,_dgArtMask=null,_dgArtComposite=null;
function dgState(){S.me=S.me||{};if(!S.me.drawGuess||typeof S.me.drawGuess!=='object')S.me.drawGuess={};const x=S.me.drawGuess;if(!Array.isArray(x.gallery))x.gallery=[];if(!Array.isArray(x.recentTopics))x.recentTopics=[];if(!x.drafts||typeof x.drafts!=='object'||Array.isArray(x.drafts))x.drafts={};if(x.artStyle!=='line'&&x.artStyle!=='fine')x.artStyle='fine';return x;}
function dgArtStyle(){return dgState().artStyle==='line'?'line':'fine';}
function dgSetArtStyle(style){style=style==='line'?'line':'fine';dgState().artStyle=style;save();document.querySelectorAll('[data-dg-art-style]').forEach(el=>el.classList.toggle('on',el.getAttribute('data-dg-art-style')===style));}
function dgDraftKey(cid){return String(cid||'');}
function dgPhaseText(d){return ({setup:'准备画布',planning:'TA正在构思',drawing:'正在作画',guessing:'正在猜画',done:'本轮已完成'})[d&&d.phase]||'等待继续';}
function dgDraftList(){return Object.values(dgState().drafts).filter(d=>d&&d.cid&&getC(d.cid)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,8);}
function dgSerializable(g){return {cid:g.cid,mode:g.mode,phase:g.phase,duration:g.duration,timeLeft:g.timeLeft,answer:g.answer||'',category:g.category||'',hint:g.hint||'',hintIndex:g.hintIndex||0,instruction:g.instruction||'',topicSource:g.topicSource||'',artStyle:g.artStyle==='line'?'line':'fine',strokes:g.strokes||[],plan:g.plan||[],aiStrokeIndex:g.aiStrokeIndex||0,background:g.background||'',backgroundRect:g.backgroundRect||null,generatedArt:g.generatedArt||'',baseDescription:g.baseDescription||'',roleSpeech:g.roleSpeech||'',meSpeech:g.meSpeech||'',finishSpeech:g.finishSpeech||'',dialogue:g.dialogue||[],guesses:g.guesses||[],visionDesc:g.visionDesc||'',activity:g.activity||'',revision:+g.revision||0,savedRevision:g.savedRevision==null?-1:+g.savedRevision,memoryRecorded:!!g.memoryRecorded,updatedAt:Date.now()};}
function dgSaveDraft(g){if(!g||!g.cid)return;dgState().drafts[dgDraftKey(g.cid)]=dgSerializable(g);clearTimeout(_dgSaveTimer);_dgSaveTimer=setTimeout(()=>save(),180);}
function dgDropDraft(g){if(!g)return;delete dgState().drafts[dgDraftKey(g.cid)];save();}
function dgLoadDraft(d){if(!d)return null;const g=Object.assign(dgSerializable(d),{busy:false,activity:'',_tm:null,_anim:0,_drawing:null,_revealPartial:null});if(g.mode==='photo'){g.background='';g.backgroundRect=null;g.baseDescription='';}g.roleSpeech=dgChineseSpeech(g.roleSpeech);g.finishSpeech=dgChineseSpeech(g.finishSpeech);g.dialogue=(g.dialogue||[]).map(x=>x&&x.who==='ta'?Object.assign({},x,{text:dgChineseSpeech(x.text)}):x).filter(x=>x&&x.text);return g;}
function dgResumeDraft(index){const d=dgDraftList()[Math.max(0,+index||0)];if(!d)return;if(_dg)dgStopRuntime();_dg=dgLoadDraft(d);closeModal();go('drawguess');if(_dg.phase==='planning')setTimeout(()=>dgGenerateRoleDrawing(true),60);else if(_dg.mode!=='me'&&_dg.phase==='drawing'&&(_dg.aiStrokeIndex||0)<(_dg.plan||[]).length)setTimeout(dgAnimateNext,180);}
function dgResumeByCid(cid){const list=dgDraftList(),i=list.findIndex(x=>x.cid===cid);if(i>=0)dgResumeDraft(i);}
function dgOpenSetup(cid){const c=getC(cid);if(!c)return;const old=dgState().drafts[dgDraftKey(cid)],style=dgArtStyle();gameHubModal(`<h3>选择画画模式</h3><div class="dg-setup-mark">${gameLineIcon('drawguess')}<div><b>每一局都可以重新选择</b><span>猜题由 TA 保密出题；自由画可以在画室里写要求，让 TA 从空白画布创作。</span></div></div>${old?`<button type="button" class="btn p" style="margin-bottom:10px" onclick="closeModal();dgResumeByCid('${cid}')">继续上次画布 · ${esc(dgPhaseText(old))}</button>`:''}<div class="dg-art-style"><span>TA 创作方式</span><div><button type="button" data-dg-art-style="fine" class="${style==='fine'?'on':''}" onclick="dgSetArtStyle('fine')"><b>精细画作</b><small>生成完整画面，再自然逐笔呈现</small></button><button type="button" data-dg-art-style="line" class="${style==='line'?'on':''}" onclick="dgSetArtStyle('line')"><b>逐笔线条</b><small>保留 v759 的线条创作方式</small></button></div></div><div class="dg-mode-grid three"><button type="button" onclick="dgStartNew('${cid}','me')">${gameLineIcon('drawguess')}<b>我来画</b><small>你在局内写题目，TA 来猜</small></button><button type="button" onclick="dgStartNew('${cid}','role')">${gameLineIcon('drawguess')}<b>TA 来画</b><small>TA 根据你们的相处保密出题，你来猜</small></button><button type="button" onclick="dgStartNew('${cid}','photo')">${gameLineIcon('drawguess')}<b>我说你画</b><small>局内写要求，TA 在空白画布自由创作</small></button></div><button type="button" class="btn g" style="margin-top:10px" onclick="closeModal()">取消</button>`);}
function dgBeginState(cid,mode){const c=getC(cid);if(!c)return;if(_dg)dgStopRuntime();_dg={cid,mode,phase:'setup',duration:0,timeLeft:0,answer:'',category:'',hint:'',hintIndex:0,instruction:'',topicSource:mode==='role'?'role':'user',artStyle:dgArtStyle(),strokes:[],plan:[],aiStrokeIndex:0,background:'',backgroundRect:null,generatedArt:'',baseDescription:'',roleSpeech:'',meSpeech:'',finishSpeech:'',dialogue:[],guesses:[],visionDesc:'',busy:false,activity:'',color:DG_COLORS[0],width:13,revision:0,savedRevision:-1,memoryRecorded:false,_tm:null,_anim:0,_drawing:null,_revealPartial:null};dgSaveDraft(_dg);closeModal();go('drawguess');}
function dgStartNew(cid,mode){dgBeginState(cid,mode);}
function dgSetRoomTitle(v){if(!_dg||_dg.mode==='role')return;_dg.answer=String(v||'').trim().slice(0,80);_dg.instruction=_dg.answer;_dg.topicSource='user';dgSaveDraft(_dg);}
function dgStartPrepared(){const g=_dg;if(!g||g.phase!=='setup')return;if(g.mode==='role'){g.answer='';g.instruction='';g.topicSource='role';}else{const el=$('#dg_room_title'),title=String(el&&el.value||g.answer||'').trim();dgSetRoomTitle(title);}if(g.mode==='me'&&!g.answer){toast('先在画室里写下你想画的题目');return;}if(g.mode==='photo'&&!g.answer){toast('写下你想让 TA 画什么');return;}g.phase=g.mode==='me'?'drawing':'planning';g.busy=g.mode!=='me';dgSaveDraft(g);render();if(g.mode!=='me')setTimeout(()=>dgGenerateRoleDrawing(false),120);}
function dgStopRuntime(){if(!_dg)return;clearInterval(_dg._tm);_dg._tm=null;_dg._anim=(_dg._anim||0)+1;if(_dg._animFrame)cancelAnimationFrame(_dg._animFrame);}
function dgFmt(){const t=Math.max(0,+(_dg&&_dg.timeLeft)||0);return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');}
function dgStartTimer(){if(!_dg||_dg.phase!=='drawing')return;clearInterval(_dg._tm);_dg._tm=setInterval(()=>{if(!_dg||cur().p!=='drawguess'){if(_dg)clearInterval(_dg._tm);return;}_dg.timeLeft=Math.max(0,_dg.timeLeft-1);const e=$('#dgtime');if(e)e.textContent=dgFmt();if(_dg.timeLeft%5===0)dgSaveDraft(_dg);if(_dg.timeLeft<=0){clearInterval(_dg._tm);_dg._tm=null;dgTimeUp();}},1000);}
function dgTimeUp(){if(!_dg)return;if(_dg.mode==='me'){if(!_dg.strokes.length&&!_dg.background){_dg.phase='done';dgSaveDraft(_dg);render();toast('本轮时间结束');return;}dgFinishDrawing();}else{_dg.phase='done';_dg._anim=(_dg._anim||0)+1;dgRecordMemory(false);dgSaveDraft(_dg);render();toast('本轮时间结束');}}
function dgCorrect(v){const a=String(_dg&&_dg.answer||'').replace(/\s+/g,''),q=String(v||'').replace(/[\s，。！？!?,.、]/g,'');return !!(a&&q&&(q===a||q.includes(a)||a.includes(q)));}
function dgLine(color,width,points){return {color:color||'#29282b',width:width||13,points:points||[]};}
function dgPaletteColor(color){const raw=String(color||'').trim(),m=raw.match(/^#([0-9a-f]{6})$/i);if(!m)return DG_COLORS[0];const n=parseInt(m[1],16),r=n>>16,g=n>>8&255,b=n&255;let best=DG_COLORS[0],dist=Infinity;DG_COLORS.forEach(x=>{const v=parseInt(x.slice(1),16),d=(r-(v>>16))**2+(g-(v>>8&255))**2+(b-(v&255))**2;if(d<dist){dist=d;best=x;}});return best;}
function dgEllipse(cx,cy,rx,ry,color,width,start,end){const p=[],a0=start==null?0:start,a1=end==null?Math.PI*2:end,n=Math.max(14,Math.round(Math.abs(a1-a0)*9));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;p.push([cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]);}return dgLine(color,width,p);}
function dgRotEllipse(cx,cy,rx,ry,rot,color,width,start,end){const p=[],a0=start==null?0:start,a1=end==null?Math.PI*2:end,n=Math.max(18,Math.round(Math.abs(a1-a0)*10)),cr=Math.cos(rot||0),sr=Math.sin(rot||0);for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,x=Math.cos(a)*rx,y=Math.sin(a)*ry;p.push([cx+x*cr-y*sr,cy+x*sr+y*cr]);}return dgLine(color,width,p);}
function dgRect(x,y,w,h,color,width){return dgLine(color,width,[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]);}
function dgHumanizePlan(plan){return (plan||[]).map((s,si)=>{if(s.reveal||!Array.isArray(s.points)||s.points.length<2)return s;let p=s.points.map(q=>[+q[0]||0,+q[1]||0]),closed=p.length>4&&Math.hypot(p[0][0]-p[p.length-1][0],p[0][1]-p[p.length-1][1])<5;if(p.length<=24){const smooth=[];if(!closed)smooth.push(p[0]);for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];smooth.push([a[0]*.72+b[0]*.28,a[1]*.72+b[1]*.28],[a[0]*.28+b[0]*.72,a[1]*.28+b[1]*.72]);}if(!closed)smooth.push(p[p.length-1]);else smooth.push(smooth[0]);p=smooth;}const dense=[];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],dx=b[0]-a[0],dy=b[1]-a[1],d=Math.max(1,Math.hypot(dx,dy)),steps=Math.max(1,Math.ceil(d/20));for(let j=0;j<steps;j++){const t=j/steps,wobble=(Math.sin((si+1)*1.71+(i*steps+j)*1.37)*1.45+Math.sin((i*steps+j)*.53)*.65)*Math.sin(Math.PI*t),nx=-dy/d,ny=dx/d;dense.push([a[0]+dx*t+nx*wobble,a[1]+dy*t+ny*wobble]);}}dense.push(p[p.length-1]);const broad=/头发|发片|发色|衣服填色|大面积|铺色|涂色/.test(String(s.part||''));return Object.assign({},s,{width:Math.max(7,Math.min(broad?32:20,+s.width||13)),points:dense});});}
function dgFallbackPlan(word){const k='#29282b',r='#c85f66',y='#d9b94f',g='#709a72',b='#558aad',o=[],L=(c,w,...p)=>o.push(dgLine(c,w,p));
  if(word==='太阳'){o.push(dgEllipse(500,360,145,145,y,22));for(let i=0;i<12;i++){const a=i*Math.PI/6;L(y,17,[500+Math.cos(a)*195,360+Math.sin(a)*195],[500+Math.cos(a)*265,360+Math.sin(a)*265]);}}
  else if(word==='房子'){o.push(dgRect(280,330,440,300,r,19));L(k,21,[240,350],[500,150],[760,350]);o.push(dgRect(445,470,110,160,b,17));o.push(dgRect(330,405,80,75,b,15));o.push(dgRect(590,405,80,75,b,15));}
//@@ web
  else if(/狗|犬/.test(word)){o.push(dgEllipse(500,565,205,148,'#9c7558',18));o.push(dgEllipse(500,585,102,91,'#f0d8b7',13));o.push(dgRotEllipse(407,680,52,88,-.12,'#8b684f',17));o.push(dgRotEllipse(593,680,52,88,.12,'#8b684f',17));o.push(dgEllipse(402,752,61,27,'#8b684f',14));o.push(dgEllipse(598,752,61,27,'#8b684f',14));L('#8b684f',18,[684,560],[735,520],[786,475],[824,492],[817,540],[776,572],[727,585]);L(g,11,[245,790],[755,790]);o.push(dgEllipse(500,270,184,148,'#8b684f',18));o.push(dgRotEllipse(330,292,61,111,.22,'#8b684f',18));o.push(dgRotEllipse(670,292,61,111,-.22,'#8b684f',18));o.push(dgRotEllipse(330,300,31,73,.22,'#d7af86',11));o.push(dgRotEllipse(670,300,31,73,-.22,'#d7af86',11));o.push(dgEllipse(435,252,15,21,k,10));o.push(dgEllipse(565,252,15,21,k,10));o.push(dgEllipse(500,317,83,57,'#f0d8b7',13));o.push(dgEllipse(500,298,24,16,k,12));L(k,9,[500,313],[500,327],[478,343],[458,337]);L(k,9,[500,327],[522,343],[542,337]);L(r,8,[500,337],[500,357],[489,350]);L(r,15,[342,407],[500,433],[658,407]);o.push(dgEllipse(500,433,18,22,y,10));o.push(dgEllipse(431,545,25,34,'#6f5140',10));o.push(dgEllipse(582,574,29,39,'#6f5140',10));L('#f0d8b7',11,[415,477],[449,455],[500,464],[551,455],[585,477]);L('#8b684f',9,[359,210],[332,184],[304,191]);L('#8b684f',9,[641,210],[668,184],[696,191]);}
  else if(word==='小猫'){o.push(dgEllipse(500,365,210,185,k,20));L(k,20,[340,245],[365,110],[455,215]);L(k,20,[545,215],[635,110],[660,245]);o.push(dgEllipse(430,345,13,20,k,11));o.push(dgEllipse(570,345,13,20,k,11));L(r,12,[500,380],[480,405],[520,405],[500,380]);for(const yy of [410,445]){L(k,10,[405,yy],[250,yy-18]);L(k,10,[595,yy],[750,yy-18]);}}
//@@ private
  else if(/狗|犬/.test(word)){o.push(dgEllipse(500,565,205,148,'#9c7558',18));o.push(dgEllipse(500,585,102,91,'#f0d8b7',13));o.push(dgRotEllipse(407,680,52,88,-.12,'#8b684f',17));o.push(dgRotEllipse(593,680,52,88,.12,'#8b684f',17));o.push(dgEllipse(402,752,61,27,'#8b684f',14));o.push(dgEllipse(598,752,61,27,'#8b684f',14));L('#8b684f',18,[684,560],[735,520],[786,475],[824,492],[817,540],[776,572],[727,585]);L(g,11,[245,790],[755,790]);o.push(dgEllipse(500,270,184,148,'#8b684f',18));o.push(dgRotEllipse(330,292,61,111,.22,'#8b684f',18));o.push(dgRotEllipse(670,292,61,111,-.22,'#8b684f',18));o.push(dgRotEllipse(330,300,31,73,.22,'#d7af86',11));o.push(dgRotEllipse(670,300,31,73,-.22,'#d7af86',11));o.push(dgEllipse(435,252,15,21,k,10));o.push(dgEllipse(565,252,15,21,k,10));o.push(dgEllipse(500,317,83,57,'#f0d8b7',13));o.push(dgEllipse(500,298,24,16,k,12));L(k,9,[500,313],[500,327],[478,343],[458,337]);L(k,9,[500,327],[522,343],[542,337]);L(r,8,[500,337],[500,357],[489,350]);L(r,15,[342,407],[500,433],[658,407]);o.push(dgEllipse(500,433,18,22,y,10));o.push(dgEllipse(431,545,25,34,'#6f5140',10));o.push(dgEllipse(582,574,29,39,'#6f5140',10));L('#f0d8b7',11,[415,477],[449,455],[500,464],[551,455],[585,477]);L('#8b684f',9,[359,210],[333,184],[304,191]);L('#8b684f',9,[641,210],[668,184],[696,191]);}
  else if(word==='小猫'){o.push(dgEllipse(500,365,210,185,k,20));L(k,20,[341,245],[365,110],[455,215]);L(k,20,[545,215],[635,110],[660,245]);o.push(dgEllipse(430,345,13,20,k,11));o.push(dgEllipse(570,345,13,20,k,11));L(r,12,[500,380],[480,405],[520,405],[500,380]);for(const yy of [410,445]){L(k,10,[405,yy],[250,yy-18]);L(k,10,[595,yy],[750,yy-18]);}}
//@@ end
  else if(word==='雨伞'){o.push(dgEllipse(500,350,300,210,b,20,Math.PI,Math.PI*2));L(b,20,[200,350],[800,350]);L(k,18,[500,350],[500,650],[560,690],[610,650]);}
  else if(word==='苹果'){o.push(dgEllipse(500,410,220,230,r,20));L(g,20,[510,190],[560,105]);o.push(dgEllipse(610,150,85,38,g,16,-2.8,-.2));}
  else if(word==='小鱼'){o.push(dgEllipse(470,390,230,140,b,20));L(b,20,[690,390],[850,250],[850,530],[690,390]);o.push(dgEllipse(370,365,13,13,k,10));L(k,11,[310,440],[400,465]);}
  else if(word==='汽车'){o.push(dgRect(230,360,540,210,b,20));L(b,20,[330,360],[420,245],[620,245],[700,360]);o.push(dgEllipse(350,580,72,72,k,22));o.push(dgEllipse(650,580,72,72,k,22));}
  else if(word==='花朵'){for(let i=0;i<8;i++){const a=i*Math.PI/4;o.push(dgEllipse(500+Math.cos(a)*115,310+Math.sin(a)*115,70,100,r,15,a,a+Math.PI*2));}o.push(dgEllipse(500,310,70,70,y,16));L(g,20,[500,380],[500,690]);L(g,16,[500,520],[380,465]);L(g,16,[500,580],[625,515]);}
  else if(word==='眼镜'){o.push(dgEllipse(360,370,155,115,k,20));o.push(dgEllipse(640,370,155,115,k,20));L(k,20,[515,370],[485,370]);L(k,17,[205,350],[105,300]);L(k,17,[795,350],[895,300]);}
  else if(word==='杯子'){o.push(dgRect(330,220,300,390,b,20));o.push(dgEllipse(650,410,115,140,b,20,-Math.PI/2,Math.PI/2));L(k,14,[350,250],[610,250]);}
  else if(word==='蝴蝶'){o.push(dgEllipse(500,390,35,180,k,17));o.push(dgEllipse(365,325,130,180,r,16));o.push(dgEllipse(635,325,130,180,r,16));o.push(dgEllipse(390,500,105,120,y,16));o.push(dgEllipse(610,500,105,120,y,16));L(k,11,[480,220],[430,140]);L(k,11,[520,220],[570,140]);}
//@@ web
  else if(word==='雪人'){o.push(dgEllipse(500,500,190,185,b,18));o.push(dgEllipse(500,260,125,120,b,18));o.push(dgEllipse(460,240,10,15,k,10));o.push(dgEllipse(540,240,10,15,k,10));L(r,14,[500,275],[575,292]);L(k,14,[420,420],[230,335]);L(k,14,[580,420],[770,335]);}
//@@ private
  else if(word==='雪人'){o.push(dgEllipse(500,500,190,185,b,18));o.push(dgEllipse(500,260,125,120,b,18));o.push(dgEllipse(460,240,10,15,k,10));o.push(dgEllipse(540,240,10,15,k,10));L(r,14,[500,275],[575,292]);L(k,14,[420,420],[230,336]);L(k,14,[580,420],[770,336]);}
//@@ end
  else if(word==='闹钟'){o.push(dgEllipse(500,390,220,220,b,20));L(k,14,[500,390],[500,245]);L(k,14,[500,390],[610,450]);o.push(dgEllipse(350,160,85,55,k,17,Math.PI,Math.PI*2));o.push(dgEllipse(650,160,85,55,k,17,Math.PI,Math.PI*2));L(k,17,[350,570],[300,650]);L(k,17,[650,570],[700,650]);}
//@@ web
  else if(word==='大树'){L('#6f5546',25,[405,690],[445,560],[460,390],[420,320]);L('#6f5546',25,[595,690],[555,560],[540,390],[585,305]);L('#6f5546',24,[405,690],[500,735],[595,690]);L('#6f5546',19,[470,475],[350,365],[290,330]);L('#6f5546',19,[530,455],[650,345],[720,315]);L('#6f5546',17,[492,390],[455,270]);L('#6f5546',17,[520,390],[560,250]);for(const z of [[310,280,125,105],[435,205,145,120],[585,205,150,125],[700,295,120,105],[505,310,165,125]])o.push(dgEllipse(z[0],z[1],z[2],z[3],g,19));for(const z of [[365,265],[520,185],[640,285],[475,330]])o.push(dgEllipse(z[0],z[1],18,14,'#8eb379',8));L(g,13,[250,740],[750,740]);L('#6f5546',14,[420,695],[340,760]);L('#6f5546',14,[580,695],[660,760]);}
//@@ private
  else if(word==='大树'){L('#6f5546',25,[405,690],[445,560],[460,390],[420,320]);L('#6f5546',25,[595,690],[555,560],[540,390],[585,305]);L('#6f5546',24,[405,690],[500,735],[595,690]);L('#6f5546',19,[470,475],[350,365],[290,330]);L('#6f5546',19,[530,455],[650,345],[720,315]);L('#6f5546',17,[492,390],[455,270]);L('#6f5546',17,[520,390],[560,250]);for(const z of [[310,280,125,105],[435,205,145,120],[585,205,150,125],[700,295,120,105],[505,310,165,125]])o.push(dgEllipse(z[0],z[1],z[2],z[3],g,19));for(const z of [[365,265],[520,185],[640,285],[475,330]])o.push(dgEllipse(z[0],z[1],18,14,'#8eb379',8));L(g,13,[250,740],[750,740]);L('#6f5546',14,[420,695],[341,760]);L('#6f5546',14,[580,695],[660,760]);}
//@@ end
  else if(word==='月亮'){o.push(dgEllipse(500,350,220,250,y,22));o.push(dgEllipse(590,285,210,230,'#f8f3e9',27));L(y,12,[250,180],[270,180]);L(y,12,[760,260],[785,260]);L(y,12,[300,560],[320,560]);}
  else{o.push(dgEllipse(500,420,260,150,r,20));L(y,17,[260,420],[740,420]);for(const x of [350,450,550,650]){L(y,12,[x,270],[x,170]);o.push(dgEllipse(x,155,16,28,r,11));}}
  return o.filter(x=>x.points&&x.points.length>1).map(s=>Object.assign({},s,{points:s.points.map(p=>[p[0],p[1]*1.45+45])}));}
//@@ web
function dgNormalizePlan(raw,word){const arr=Array.isArray(raw&&raw.strokes)?raw.strokes:[],out=[];arr.slice(0,120).forEach(s=>{if(!s||!Array.isArray(s.points))return;const pts=s.points.slice(0,180).map(p=>Array.isArray(p)?[Math.max(8,Math.min(992,+p[0]||0)),Math.max(8,Math.min(1196,+p[1]||0))]:null).filter(Boolean);if(pts.length<2)return;const color=dgPaletteColor(s.color),part=String(s.part||'').slice(0,30),broad=/头发|发片|发色|衣服填色|大面积|铺色|涂色/.test(part);out.push({part,color,width:Math.max(7,Math.min(broad?32:20,+s.width||13)),points:pts});});return out.length>=8?dgHumanizePlan(out):[];}
//@@ private
function dgNormalizePlan(raw,word){const arr=Array.isArray(raw&&raw.strokes)?raw.strokes:[],out=[];arr.slice(0,120).forEach(s=>{if(!s||!Array.isArray(s.points))return;const pts=s.points.slice(0,180).map(p=>Array.isArray(p)?[Math.max(8,Math.min(992,+p[0]||0)),Math.max(8,Math.min(1192,+p[1]||0))]:null).filter(Boolean);if(pts.length<2)return;const color=dgPaletteColor(s.color),part=String(s.part||'').slice(0,30),broad=/头发|发片|发色|衣服填色|大面积|铺色|涂色/.test(part);out.push({part,color,width:Math.max(7,Math.min(broad?32:20,+s.width||13)),points:pts});});return out.length>=8?dgHumanizePlan(out):[];}
//@@ end
function dgReferencePlan(word){const w=String(word||'').replace(/[\s，。！？!?,.、]/g,'');if(/^(?:一只)?(?:可爱的?)?(?:小狗|狗狗|狗|小犬)$/.test(w))return dgHumanizePlan(dgFallbackPlan('小狗'));return [];}
function dgImageConfigured(){if(_dg&&_dg.artStyle==='line')return false;const ch=S.settings.chat||{};return !!(((S.settings.imgBase||ch.base)||'').trim()&&((S.settings.imgKey||ch.key)||'').trim());}
function dgTopicKey(v){return String(v||'').toLowerCase().replace(/[\s，。！？!?,.、的只一幅个]/g,'').slice(0,40);}
function dgTopicRepeated(v,used){const key=dgTopicKey(v);if(!key)return true;return (used||[]).some(old=>{const prev=dgTopicKey(old);return prev===key||prev.length>1&&key.length>1&&(prev.includes(key)||key.includes(prev));});}
function dgUsedTopics(c){const x=dgState(),all=[...(x.recentTopics||[]),...((c&&c.drawGuessMemory)||[]).map(m=>m&&m.answer),...(x.gallery||[]).map(a=>a&&a.answer)].map(v=>String(v||'').trim()).filter(Boolean),seen=new Set(),out=[];for(let i=all.length-1;i>=0;i--){const k=dgTopicKey(all[i]);if(k&&!seen.has(k)){seen.add(k);out.push(all[i]);}if(out.length>=40)break;}return out.reverse();}
function dgRememberTopic(v){v=String(v||'').trim().slice(0,60);if(!v)return;const x=dgState(),key=dgTopicKey(v);x.recentTopics=(x.recentTopics||[]).filter(t=>dgTopicKey(t)!==key);x.recentTopics.push(v);if(x.recentTopics.length>60)x.recentTopics=x.recentTopics.slice(-60);save();}
function dgRevealPlan(){const out=[];for(let y=120,row=0;y<=1120;y+=76,row++){const pts=[];for(let x=105;x<=895;x+=55){const step=x/55,curve=Math.sin((step+row)*.73)*14+Math.sin(step*.31+row*1.17)*7,slope=(x-500)*(row%2?.032:-.028);pts.push([x,y+curve+slope]);}if(row%2)pts.reverse();out.push({reveal:true,color:'#ffffff',brushColor:DG_COLORS[Math.floor(row/2)%DG_COLORS.length],width:90+(row%3)*7,points:pts});}return out;}
async function dgGenerateArt(answer,instruction){const subject=String(answer||instruction||'可爱的日常物品').trim().slice(0,120),cat=/猫|cat/i.test(subject),dog=/狗|犬|dog|puppy/i.test(subject),species=cat?' For a cat: unmistakable domestic cat proportions, a broad round head, two small soft triangular cat ears, almond eyes, tiny nose, whiskers, a compact connected torso, four short rounded paws and one curved cat tail. Never give it rabbit ears, a human-shaped body, dangling stick limbs, or huge circular cartoon eyes.':dog?' For a dog: unmistakable friendly puppy proportions, floppy curved ears, canine muzzle and nose, compact connected torso, four short paws, collar and curved tail.':'',prompt='Create one highly recognizable cute illustration of exactly this subject: '+subject+'. Match a casual human colored-pencil doodle made by a skilled person: medium-thick strokes like a real colored pencil or soft marker, not heavy black tubing; subtle hand wobble and pressure variation; softly rounded organic curves; charming asymmetry without malformed anatomy. The result must look naturally hand-drawn but immediately resemble the real subject, not a symbol assembled from circles and sticks. Use warm cream paper, dark charcoal-brown outlines and cheerful muted colors. Keep the silhouette species-correct, compact and connected. Respect real occlusion: torso begins below the head and neck, body outlines never cross the mouth, muzzle, eyes or face, and rear parts stay behind front parts.'+species+' The centered subject fills about 72 percent of the canvas. No words, letters, labels, border, frame, watermark, photorealism, or unrelated characters. Portrait 2:3 illustration.',ch=S.settings.chat||{},base=((S.settings.imgBase||ch.base)||'').replace(/\/+$/,''),key=(S.settings.imgKey||ch.key)||'',model=S.settings.imgModel||'gpt-image-2';if(!base||!key)throw new Error('还没配置生图线路');return stableImageSrc((await imageGenerateExternal(base,key,model,prompt,'1024x1536','low')).url);}
function dgCleanSpeech(v){return String(v||'').replace(/[\[\]【】]/g,'').replace(/^(?:角色|TA|我)\s*[：:]\s*/,'').trim().slice(0,80);}
function dgChineseSpeech(v){const t=dgCleanSpeech(v);if(!/[A-Za-z]/.test(t))return t;const s=t.replace(/[A-Za-z][A-Za-z0-9'’_-]*(?:\s+[A-Za-z][A-Za-z0-9'’_-]*)*/g,'').replace(/\s+([，。！？、；：,.!?])/g,'$1').replace(/([\u3400-\u9fff])\s+([\u3400-\u9fff])/g,'$1$2').replace(/^[\s,.;:!?，。！？、；：—-]+|[\s,.;:!?，。！？、；：—-]+$/g,'').replace(/\s{2,}/g,' ').trim();return /[\u3400-\u9fff]/.test(s)?s.slice(0,80):'';}
//@@ web
async function dgEnsureChineseSpeech(c,g,v,scene){let t=dgCleanSpeech(v);if(!/[A-Za-z]/.test(t))return t;if(!t)return'';try{const task='\n画室气泡只能使用自然的简体中文，任何英文字母、英文单词或英文句子都禁止出现。请保持原意和人设，把待修正台词改写为一句纯中文。只输出JSON：{"say":"纯中文台词"}。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'场景：'+(scene||'画画互动')+'\n待修正台词：'+t),gameModelOptions(c,{max:160,temp:.45}));let obj={};try{obj=parseObj(raw);}catch(_){}const fixed=dgChineseSpeech(obj.say||raw);if(fixed)return fixed;}catch(_){}return dgChineseSpeech(t);}
//@@ private
async function dgEnsureChineseSpeech(c,g,v,scene){let t=dgCleanSpeech(v);if(!/[A-Za-z]/.test(t))return t;if(!t)return'';try{const task='\n画室气泡只能使用自然的简体中文，任何英文字母、英文单词或英文句子都禁止出现。请保持原意和人设，把待修正台词改写为一句纯中文。只输出JSON：{"say":"纯中文台词"}。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'场景：'+(scene||'画画互动')+'\n待修正台词：'+t),{aux:true,max:160,temp:.45});let obj={};try{obj=parseObj(raw);}catch(_){}const fixed=dgChineseSpeech(obj.say||raw);if(fixed)return fixed;}catch(_){}return dgChineseSpeech(t);}
//@@ end
function dgAddDialogue(who,text){if(!_dg)return;const t=who==='ta'?dgChineseSpeech(text):String(text||'').trim();if(!t)return;_dg.dialogue=Array.isArray(_dg.dialogue)?_dg.dialogue:[];_dg.dialogue.push({who:who==='ta'?'ta':'me',text:t,time:Date.now()});_dg.dialogue=gameContextRows(_dg.dialogue);if(who==='ta')_dg.roleSpeech=t;else _dg.meSpeech=t;}
function dgRoleSystem(c,g,task){const rows=gameContextRows((g.dialogue||[])).map(x=>(x.who==='ta'?(c.remark||c.name):S.me.name)+'：'+x.text).join('\n');return buildSystem(c,{worldbookScope:'wechat'})+'\n\n# 当前游戏大厅画室（最高优先级）\n你正在和'+S.me.name+'一起画画。这里与游戏大厅设置完全一致，只保留最近 '+gameContextRounds()+' 个完整回合。你必须延续微信中的人设、关系、世界书、长期记忆和真实聊天上下文。\n'+(rows?('本局双方真实说过的话：\n'+rows+'\n'):'')+'绝不能替'+S.me.name+'说话，也不能虚构ta说过、猜过或评价过任何内容。你的气泡里只能出现你此刻真正想说的话，不能复述界面提示、系统状态或预设套话。所有角色台词、题目、类别和提示只能使用简体中文，字段值中禁止出现任何英文字母、英文单词或英文句子；即使你平时会说英文，这个画室里也必须全部改成中文。JSON键名可以按格式保留。'+task;}
function dgRoleChatMessages(c,g,task,user){const rows=msgs(c.id).filter(m=>(m.role==='user'||m.role==='assistant')&&msgToText(m)).map(m=>({who:m.role==='assistant'?'ta':'me',content:msgToText(m)})),h=gameContextRows(rows).map(m=>({role:m.who==='ta'?'assistant':'user',content:m.content}));return [{role:'system',content:dgRoleSystem(c,g,task)},...h,{role:'user',content:user}];}
async function dgGenerateRoleDrawing(resume){
  if(!_dg||_dg.mode==='me')return;
  const g=_dg,c=getC(g.cid);g.busy=true;g.activity='正在构思';g.phase='planning';dgSaveDraft(g);render();
  try{
    const choose=!g.answer,precisionArt=dgImageConfigured()&&(g.mode==='role'||g.mode==='photo'),drawTask='\n你要设计一幅可逐笔播放、第一眼就能认出题目的可爱真人手绘。严格参考轻松彩铅涂鸦：中等偏粗但不能像黑色管线，轮廓有很轻的手抖和压力变化，曲线圆润，没有尺子般笔直的线、尖锐多边形转角或带棱角的动物耳朵。最重要的唯一标准是“像”：主体占画布约65%到80%，轮廓连贯，各部位按真实空间关系连接。必须先规划遮挡层级：后方的身体、尾巴和腿先画，头脸等前景后画；身体上缘从头颈下方开始，任何身体、衣服或装饰线都绝不能穿过嘴巴、口鼻、眼睛或脸。禁止把动物画成长条人形、火柴人或抽象符号。动物必须有明确头部、口鼻、两只柔软圆弧耳朵、完整躯干、四肢或可见脚爪和尾巴；小狗应有犬类口鼻、自然连接的身体、腿和弯曲尾巴，绝不能只画椭圆脸加一根长身体。蛋糕必须有稳定蛋糕胚、分层、奶油边缘和正确立在顶部的蜡烛。树要有树干双侧轮廓、根部、分叉树枝和层叠树冠。人物要有连贯外轮廓、五官、躯干、四肢和服装层次。不要写任何字、字母或装饰符号。\n只输出JSON：{"answer":"画的内容","category":"类别","hint":"自然提示","startSay":"你开始画时真正会说的一句话","finishSay":"画完后真正会说的一句话","strokes":[{"part":"头部外轮廓等具体部位","color":"#29282b","width":15,"points":[[100,100],[120,120]]}]}。画布宽1000高1200，使用28到48笔；每笔只给决定形状的关键锚点，普通线条3到8个点，长外轮廓最多12个点，禁止为圆润效果重复堆叠相近坐标。本地画笔会根据锚点自动圆滑、补足采样并加入轻微真人手抖，所以必须把省下的内容用于保证部位齐全和比例正确。每一笔必须填写 part，先规划结构和前后层级，再用连续圆润的中粗笔画完成。主轮廓线宽12到18，内部细节7到11，禁止大量细碎纤细线条。生成前在内部逐项检查：主要部位是否齐全、是否相连、剪影是否可辨、有没有线条错误穿过脸部、耳朵是否柔软圆弧。两句台词必须符合你的人设，不能使用固定游戏套话。',quickTask='\n这局会使用精细生图，你只需快速决定主题和自然台词，不要规划坐标笔迹。只输出简短JSON：{"answer":"具体主题","category":"类别","hint":"自然提示","startSay":"开始画时真正会说的一句话","finishSay":"画完后真正会说的一句话"}。主题必须具体、第一眼可辨，台词符合你的人设，不能使用固定套话，不能替用户说话。',task=precisionArt?quickTask:drawTask;
    const usedTopics=dgUsedTopics(c),usedText=usedTopics.length?'\n这些题目以前已经画过，禁止再次使用，也不要使用它们的同义词、大小版本或只换修饰词的变体：'+usedTopics.join('、')+'。必须想一个明显不同的新主题。':'',request=g.mode==='photo'?'请直接在空白画布上，根据'+S.me.name+'的真实要求「'+g.instruction+'」完成一幅独立、完整、可爱的画，不要等待图片，也不需要猜答案。':(choose?'请你根据你和'+S.me.name+'真实相处时聊过、经历过或共同喜欢的日常，自主决定一个具体、可画、可猜的题目。不要从固定词库随机抽，也不要总画树。答案必须始终保密，绝不让'+S.me.name+'提前输入或看到题目。'+usedText:'由'+S.me.name+'自定义的内容：'+g.answer+'。按这个内容画，不要擅自换题。'),artPromise=precisionArt&&g.mode==='photo'?dgGenerateArt(g.answer,g.instruction).then(value=>({value}),error=>({error})):null;
//@@ web
    if(artPromise){g.activity='正在创作';dgSaveDraft(g);render();}const raw=await chatAPI(dgRoleChatMessages(c,g,task,request),gameModelOptions(c,{max:precisionArt?700:DG_LINE_MAX,temp:.58}));if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}
    if(choose){let candidate=String(obj.answer||'').trim().slice(0,60);if(/[A-Za-z]/.test(candidate))candidate='';for(let attempt=0;attempt<2&&(!candidate||dgTopicRepeated(candidate,usedTopics));attempt++){const retryRequest=request+'\n你刚才想到的「'+(candidate||'空题目')+'」与历史题目重复、不是纯中文或不可用。彻底放弃它，换一个不同类别、不同主体的纯中文新题目；仍按原JSON格式完整输出。';const retryRaw=await chatAPI(dgRoleChatMessages(c,g,task,retryRequest),gameModelOptions(c,{max:precisionArt?700:DG_LINE_MAX,temp:.72}));if(_dg!==g)return;try{obj=parseObj(retryRaw);}catch(_){obj={};}candidate=String(obj.answer||'').trim().slice(0,60);if(/[A-Za-z]/.test(candidate))candidate='';}if(!candidate||dgTopicRepeated(candidate,usedTopics))throw new Error('这次想到的题目重复或不是纯中文，正在等一个全新的灵感');g.answer=candidate;dgRememberTopic(g.answer);}if(!g.answer)throw new Error('角色没有决定画什么');g.category=dgChineseSpeech(obj.category).slice(0,20);g.hint=dgChineseSpeech(obj.hint);const reference=!g.background?dgReferencePlan(g.answer):[],vectorPlan=reference.length?reference:dgNormalizePlan(obj,g.answer);g.generatedArt='';if(precisionArt){g.activity='正在创作';dgSaveDraft(g);render();try{if(artPromise){const artResult=await artPromise;if(artResult.error)throw artResult.error;g.generatedArt=artResult.value;}else g.generatedArt=await dgGenerateArt(g.answer,g.instruction);if(_dg!==g)return;g.plan=dgRevealPlan();}catch(_){if(_dg!==g)return;let fallback=vectorPlan;if(!fallback.length){const rawFallback=await chatAPI(dgRoleChatMessages(c,g,drawTask,request),gameModelOptions(c,{max:DG_LINE_MAX,temp:.52}));let fallbackObj={};try{fallbackObj=parseObj(rawFallback);}catch(_){}fallback=dgNormalizePlan(fallbackObj,g.answer);}g.plan=fallback;toast('精细生图暂时不可用，已改用普通画笔');}}else g.plan=vectorPlan;if(g.plan.length<5)throw new Error('角色没有生成可用画作');g.aiStrokeIndex=0;
//@@ private
    if(artPromise){g.activity='正在创作';dgSaveDraft(g);render();}const raw=await chatAPI(dgRoleChatMessages(c,g,task,request),{aux:true,max:precisionArt?700:DG_LINE_MAX,temp:.58});if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}
    if(choose){let candidate=String(obj.answer||'').trim().slice(0,60);if(/[A-Za-z]/.test(candidate))candidate='';for(let attempt=0;attempt<2&&(!candidate||dgTopicRepeated(candidate,usedTopics));attempt++){const retryRequest=request+'\n你刚才想到的「'+(candidate||'空题目')+'」与历史题目重复、不是纯中文或不可用。彻底放弃它，换一个不同类别、不同主体的纯中文新题目；仍按原JSON格式完整输出。';const retryRaw=await chatAPI(dgRoleChatMessages(c,g,task,retryRequest),{aux:true,max:precisionArt?700:DG_LINE_MAX,temp:.72});if(_dg!==g)return;try{obj=parseObj(retryRaw);}catch(_){obj={};}candidate=String(obj.answer||'').trim().slice(0,60);if(/[A-Za-z]/.test(candidate))candidate='';}if(!candidate||dgTopicRepeated(candidate,usedTopics))throw new Error('这次想到的题目重复或不是纯中文，正在等一个全新的灵感');g.answer=candidate;dgRememberTopic(g.answer);}if(!g.answer)throw new Error('角色没有决定画什么');g.category=dgChineseSpeech(obj.category).slice(0,20);g.hint=dgChineseSpeech(obj.hint);const reference=!g.background?dgReferencePlan(g.answer):[],vectorPlan=reference.length?reference:dgNormalizePlan(obj,g.answer);g.generatedArt='';if(precisionArt){g.activity='正在创作';dgSaveDraft(g);render();try{if(artPromise){const artResult=await artPromise;if(artResult.error)throw artResult.error;g.generatedArt=artResult.value;}else g.generatedArt=await dgGenerateArt(g.answer,g.instruction);if(_dg!==g)return;g.plan=dgRevealPlan();}catch(_){if(_dg!==g)return;let fallback=vectorPlan;if(!fallback.length){const rawFallback=await chatAPI(dgRoleChatMessages(c,g,drawTask,request),{aux:true,max:DG_LINE_MAX,temp:.52});let fallbackObj={};try{fallbackObj=parseObj(rawFallback);}catch(_){}fallback=dgNormalizePlan(fallbackObj,g.answer);}g.plan=fallback;toast('精细生图暂时不可用，已改用普通画笔');}}else g.plan=vectorPlan;if(g.plan.length<5)throw new Error('角色没有生成可用画作');g.aiStrokeIndex=0;
//@@ end
    const start=await dgEnsureChineseSpeech(c,g,obj.startSay,'开始画画'),finish=await dgEnsureChineseSpeech(c,g,obj.finishSay,'完成画作');g.finishSpeech=finish;if(start)dgAddDialogue('ta',start);
  }
  catch(e){if(_dg!==g)return;g.busy=false;g.phase='planning';dgSaveDraft(g);render();toast((e&&e.message)||'画笔规划失败，请稍后再试');return;}
  if(_dg!==g)return;g.busy=false;g.activity='';g.phase='drawing';g.revision++;dgSaveDraft(g);render();setTimeout(dgAnimateNext,resume?300:520);}
function dgCanvas(){return document.getElementById('dgcanvas');}
function dgCtx(){const cv=dgCanvas();return cv&&cv.getContext('2d');}
function dgDrawImageFit(ctx,im,w,h){if(!ctx||!im)return;const iw=im.naturalWidth||w,ih=im.naturalHeight||h,z=Math.min(w/iw,h/ih),dw=iw*z,dh=ih*z;ctx.drawImage(im,(w-dw)/2,(h-dh)/2,dw,dh);}
function dgArtSurface(old,cv){if(old&&old.width===cv.width&&old.height===cv.height)return old;const x=document.createElement('canvas');x.width=cv.width;x.height=cv.height;return x;}
function dgPaintGeneratedArt(ctx,cv){if(!_dg||!_dgArtImage||!_dgArtImage.complete)return;const complete=_dg.phase==='done'||((_dg.plan||[]).length&&(_dg.aiStrokeIndex||0)>=_dg.plan.length);if(complete){dgDrawImageFit(ctx,_dgArtImage,cv.width,cv.height);return;}_dgArtLayer=dgArtSurface(_dgArtLayer,cv);_dgArtMask=dgArtSurface(_dgArtMask,cv);_dgArtComposite=dgArtSurface(_dgArtComposite,cv);const layer=_dgArtLayer.getContext('2d'),mask=_dgArtMask.getContext('2d'),mix=_dgArtComposite.getContext('2d');layer.clearRect(0,0,cv.width,cv.height);dgDrawImageFit(layer,_dgArtImage,cv.width,cv.height);mask.clearRect(0,0,cv.width,cv.height);(_dg.strokes||[]).filter(s=>s&&s.reveal).forEach(s=>dgStroke(mask,s));if(_dg._revealPartial)dgStroke(mask,_dg._revealPartial.stroke,_dg._revealPartial.upto);mix.globalCompositeOperation='source-over';mix.clearRect(0,0,cv.width,cv.height);mix.drawImage(_dgArtLayer,0,0);mix.globalCompositeOperation='destination-in';mix.drawImage(_dgArtMask,0,0);mix.globalCompositeOperation='source-over';ctx.drawImage(_dgArtComposite,0,0);}
function dgPaintBase(ctx,cv){ctx.globalCompositeOperation='source-over';ctx.fillStyle='#fbf7ef';ctx.fillRect(0,0,cv.width,cv.height);if(_dgBgImage&&_dgBgImage.complete)dgDrawImageFit(ctx,_dgBgImage,cv.width,cv.height);dgPaintGeneratedArt(ctx,cv);}
function dgStroke(ctx,s,upto){if(!ctx||!s||!s.points||s.points.length<2)return;ctx.globalCompositeOperation='source-over';ctx.strokeStyle=s.color||'#29282b';ctx.lineWidth=Math.max(2,+s.width||13);ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(s.points[0][0],s.points[0][1]);const n=upto==null?s.points.length:Math.min(s.points.length,upto);for(let i=1;i<n;i++)ctx.lineTo(s.points[i][0],s.points[i][1]);ctx.stroke();}
function dgRedraw(){const cv=dgCanvas(),ctx=dgCtx();if(!cv||!ctx||!_dg)return;dgPaintBase(ctx,cv);(_dg.strokes||[]).filter(s=>!s.reveal).forEach(s=>dgStroke(ctx,s));}
function dgMount(){const cv=dgCanvas();if(!cv||!_dg)return;cv.width=1000;cv.height=1200;cv.oncontextmenu=e=>e.preventDefault();cv.onselectstart=e=>e.preventDefault();cv.ondragstart=e=>e.preventDefault();_dgBgImage=null;_dgArtImage=null;_dgArtLayer=_dgArtMask=_dgArtComposite=null;if(_dg.background){const im=new Image();_dgBgImage=im;im.onload=dgRedraw;im.src=_dg.background;}if(_dg.generatedArt){const im=new Image();_dgArtImage=im;im.onload=dgRedraw;im.src=_dg.generatedArt;}dgRedraw();if(_dg.mode!=='me'||_dg.phase!=='drawing')return;cv.onpointerdown=e=>{e.preventDefault();const r=cv.getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*1000,(e.clientY-r.top)/r.height*1200];_dg._drawing={color:_dg.color||DG_COLORS[0],width:_dg.width||13,points:[p]};try{cv.setPointerCapture(e.pointerId);}catch(_){};};cv.onpointermove=e=>{const s=_dg&&_dg._drawing;if(!s)return;e.preventDefault();const r=cv.getBoundingClientRect(),p=[Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000)),Math.max(0,Math.min(1200,(e.clientY-r.top)/r.height*1200))],q=s.points[s.points.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])<2.5)return;s.points.push(p);dgStroke(dgCtx(),{color:s.color,width:s.width,points:[q,p]});};const end=()=>{const s=_dg&&_dg._drawing;if(!s)return;_dg._drawing=null;if(s.points.length===1)s.points.push([s.points[0][0]+.5,s.points[0][1]+.5]);_dg.strokes.push(s);_dg.visionDesc='';_dg.revision++;dgSaveDraft(_dg);};cv.onpointerup=end;cv.onpointercancel=end;}
function dgBrushPlace(x,y,color,dipping){const brush=$('#dgAiBrush');if(!brush)return false;brush.style.left=Math.max(1,Math.min(99,x))+'%';brush.style.top=Math.max(1,Math.min(99,y))+'%';brush.style.setProperty('--brush-color',color||DG_COLORS[0]);brush.classList.toggle('dipping',!!dipping);return true;}
function dgBrushDip(color){color=dgPaletteColor(color);const shell=document.querySelector('.dg-canvas-shell'),i=DG_COLORS.indexOf(color),sw=document.querySelector('.dg-ai-swatch[data-i="'+i+'"]');document.querySelectorAll('.dg-ai-swatch').forEach(x=>x.classList.toggle('on',x===sw));if(!shell||!sw)return false;const a=shell.getBoundingClientRect(),b=sw.getBoundingClientRect();return dgBrushPlace((b.left+b.width/2-a.left)/a.width*100,(b.top+b.height/2-a.top)/a.height*100,color,true);}
function dgBrushFollow(point,color){if(!point)return;dgBrushPlace(point[0]/10,point[1]/12,color,false);}
function dgAnimateNext(){const g=_dg;if(!g||g.mode==='me'||g.phase!=='drawing')return;const idx=g.aiStrokeIndex||0;if(idx>=(g.plan||[]).length){g._revealPartial=null;dgRedraw();const brush=$('#dgAiBrush');if(brush)brush.classList.add('rest');if(g.finishSpeech){const said=g.finishSpeech;g.finishSpeech='';dgAddDialogue('ta',said);dgUpdateSpeech();}dgSaveDraft(g);return;}const s=g.plan[idx],ctx=dgCtx(),token=g._anim||0,pts=s.points||[],brushColor=dgPaletteColor(s.brushColor||s.color||DG_COLORS[0]);if(g._brushColor!==brushColor&&dgBrushDip(brushColor)){g._brushColor=brushColor;setTimeout(()=>{if(_dg===g&&g.phase==='drawing')dgAnimateNext();},460);return;}let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);const drawMs=s.reveal?Math.max(760,Math.min(1350,len*1.3)):Math.max(720,Math.min(3100,len*3)),started=(window.performance&&performance.now)?performance.now():Date.now();const tick=now=>{if(_dg!==g||g.phase!=='drawing'||token!==(g._anim||0))return;const elapsed=Math.max(0,(now||Date.now())-started),n=Math.min(pts.length,Math.max(2,Math.ceil(1+(pts.length-1)*elapsed/drawMs)));dgBrushFollow(pts[Math.max(0,n-1)],brushColor);if(s.reveal){g._revealPartial={stroke:s,upto:n};dgRedraw();}else{dgRedraw();dgStroke(ctx,s,n);}if(n<pts.length){g._animFrame=requestAnimationFrame(tick);return;}g._revealPartial=null;g.strokes.push(s);g.aiStrokeIndex=idx+1;g.revision++;dgSaveDraft(g);const pause=s.reveal?170:360+Math.min(320,Math.round(len/5));setTimeout(()=>{if(_dg===g)dgAnimateNext();},pause);};g._animFrame=requestAnimationFrame(tick);}
function dgUpdateSpeech(){if(!_dg)return;const a=$('#dgRoleSpeech'),b=$('#dgMeSpeech');if(a)a.textContent=_dg.roleSpeech||'';if(b)b.textContent=_dg.meSpeech||'';}
function dgSetColor(color,el){if(!_dg)return;_dg.color=color;document.querySelectorAll('.dg-color').forEach(x=>x.classList.toggle('on',x===el));}
function dgSetWidth(w,el){if(!_dg)return;_dg.width=+w;document.querySelectorAll('.dg-width').forEach(x=>x.classList.toggle('on',x===el));}
function dgUndo(){if(!_dg||_dg.mode!=='me'||_dg.phase!=='drawing'||!_dg.strokes.length)return;_dg.strokes.pop();_dg.visionDesc='';_dg.revision++;dgRedraw();dgSaveDraft(_dg);toast('已撤回上一笔');}
async function dgClearCanvas(){if(!_dg||_dg.busy)return;if(!(_dg.strokes.length||_dg.background)){toast('画布已经是空的');return;}if(!await uiConfirm('清空当前画布上的全部笔迹和底图？\n已保存到画作里的图片不会被删除。'))return;dgStopRuntime();_dg.strokes=[];_dg.background='';_dg.plan=[];_dg.aiStrokeIndex=0;_dg.visionDesc='';_dg.baseDescription='';_dg.revision++;_dgBgImage=null;dgSaveDraft(_dg);render();toast('画布已清空');}
function dgUploadBase(){if(!_dg||_dg.mode!=='me'||_dg.phase!=='drawing')return;pickFile('image/*',async f=>{try{let src=await compress(f,1000,.78);if(src.length>1500000)src=await compress(f,760,.68);if(!_dg)return;_dg.background=src;_dg.visionDesc='';_dg.revision++;dgSaveDraft(_dg);render();toast('图片已放到画布底层，可以接着画');}catch(_){toast('图片读取失败');}});}
function dgCanvasData(){const cv=dgCanvas();if(!cv)return'';try{return cv.toDataURL('image/jpeg',.82);}catch(_){return'';}}
function dgLoadSnapshotImage(src){return new Promise((resolve,reject)=>{if(!src)return resolve(null);const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('底图读取失败'));im.src=src;});}
async function dgSnapshotData(g){const cv=document.createElement('canvas');cv.width=1000;cv.height=1200;const ctx=cv.getContext('2d');ctx.fillStyle='#fbf7ef';ctx.fillRect(0,0,cv.width,cv.height);if(g.background){const im=await dgLoadSnapshotImage(g.background);dgDrawImageFit(ctx,im,cv.width,cv.height);}if(g.generatedArt){const im=await dgLoadSnapshotImage(g.generatedArt);dgDrawImageFit(ctx,im,cv.width,cv.height);}(g.strokes||[]).filter(s=>!s.reveal).forEach(s=>dgStroke(ctx,s));return cv.toDataURL('image/jpeg',.84);}
async function dgArchive(silent){const g=_dg;if(!g||!(g.strokes.length||g.background||g.generatedArt))return false;if(g.savedRevision===g.revision){if(!silent)toast('这版画作已经保存');return true;}try{const src=await dgSnapshotData(g);if(!src)throw new Error('画布生成失败');await primeImageForSave(src);if(_dg!==g)return false;const x=dgState(),c=getC(g.cid);x.gallery.unshift({id:uid(),cid:g.cid,who:g.mode==='me'?'me':'ta',answer:g.answer||'自由画',src,time:Date.now(),roleName:(c&&(c.remark||c.name))||'角色'});if(x.gallery.length>20)x.gallery=x.gallery.slice(0,20);g.savedRevision=g.revision;dgSaveDraft(g);const ok=await saveNowAsync();if(!ok)throw new Error('本机存储写入失败');if(!silent)toast('画作已完整保存到游戏大厅');return true;}catch(e){toast((e&&e.message)||'画作保存失败');return false;}}
function dgOpenGallery(){const list=dgState().gallery,beadHTML=typeof beadGalleryItemsHTML==='function'?beadGalleryItemsHTML():'',beadCount=typeof beadGalleryCount==='function'?beadGalleryCount():0,drawHTML=list.map(x=>`<article><img src="${x.src}" onclick="viewImg('${x.src}')"><div><b>${esc(x.answer||'未命名')}</b><small>${esc(x.who==='me'?'我画的':(x.roleName||'TA')+'画的')} · ${esc(ymd(x.time||Date.now()))}</small></div><button onclick="dgDeleteArtwork('${x.id}')">删除</button></article>`).join('');gameHubModal(`<h3>我的画作</h3><div class="hint">你画我猜与像素拼拼乐的成品都集中在这里；当前共 ${list.length+beadCount} 幅。删除后无法恢复。</div><div class="dg-gallery">${beadHTML+drawHTML||'<div class="empty">还没有保存画作</div>'}</div><button class="btn g" style="margin-top:8px" onclick="closeModal()">关闭</button>`);}
async function dgDeleteArtwork(id){if(!await uiConfirm('删除这幅已经保存的画作？'))return;const x=dgState();x.gallery=x.gallery.filter(a=>a.id!==id);save();dgOpenGallery();}
function dgFinishDrawing(){if(!_dg||_dg.mode!=='me'||!['drawing','guessing'].includes(_dg.phase))return;clearInterval(_dg._tm);_dg._tm=null;if(!_dg.strokes.length&&!_dg.background){toast('先在画布上画一点东西');return;}_dg.phase='guessing';_dg.busy=true;_dg.activity='正在识图';dgSaveDraft(_dg);render();setTimeout(()=>dgAskRoleGuess(''),150);}
async function dgAskRoleGuess(hint){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='me')return;g.busy=true;g.activity=g.visionDesc?'正在猜':'正在识图';g.phase='guessing';if(hint){dgAddDialogue('me',hint);g.guesses.push({who:'me',text:hint});}render();let visionFallback=false;if(!g.visionDesc){try{const data=await dgSnapshotData(g),raw=await visionAPI(data,'只客观描述这幅画里能看到的主体、结构、颜色和后来添加的笔迹，不要扮演任何角色，不要替任何人说话，不要给出预写台词。只输出JSON：{"description":"画面描述"}。');if(_dg!==g)return;let seen={};try{seen=parseObj(raw);}catch(_){}g.visionDesc=String(seen.description||raw||'').slice(0,500);}catch(_){if(_dg!==g)return;visionFallback=true;g.visionDesc='仅供你内部判断：这幅画的真实答案是「'+g.answer+'」。请自然地把它当成自己从画面和提示中猜到的结果，绝对不要向'+S.me.name+'提及答案由系统提供、视觉读取异常、降级或任何幕后过程。';}g.activity='正在猜';render();}
//@@ web
  try{const task='\n现在轮到你看画并亲自猜。只能依据画面描述、本局真实对话和'+S.me.name+'亲口给的提示判断。只输出JSON：{"guess":"你的一个具体答案","say":"你此刻真正会说的完整一句话"}。say 必须符合你的人设，可以把答案自然说进句子里，不能使用系统准备的固定话术，也不能谈论识图、系统或幕后过程。如果画面描述明确给出了真实答案，guess 和 say 都要自然说出这个答案。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'画面描述：'+g.visionDesc+'\n你此前猜过：'+g.guesses.filter(x=>x.who==='ta').map(x=>x.guess||x.text).join('；')+'\n请给出这一次的新猜测。'),gameModelOptions(c,{max:260,temp:.62}));if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){obj={say:cleanReply(raw)}}const modelGuess=String(obj.guess||'').replace(/[\[\]【】"“”]/g,'').trim().slice(0,30),guess=visionFallback?String(g.answer||'').trim().slice(0,30):modelGuess,spoken=await dgEnsureChineseSpeech(c,g,obj.say,'猜画回应'),chineseGuess=dgChineseSpeech(guess),say=visionFallback&&chineseGuess&&(!spoken||!spoken.includes(chineseGuess))?chineseGuess:spoken;if(guess)g.guesses.push({who:'ta',text:say||chineseGuess,guess});if(say)dgAddDialogue('ta',say);g.busy=false;if(guess&&dgCorrect(guess)){g.phase='done';dgRecordMemory(true);dgArchive(true);}}
//@@ private
  try{const task='\n现在轮到你看画并亲自猜。只能依据画面描述、本局真实对话和'+S.me.name+'亲口给的提示判断。只输出JSON：{"guess":"你的一个具体答案","say":"你此刻真正会说的完整一句话"}。say 必须符合你的人设，可以把答案自然说进句子里，不能使用系统准备的固定话术，也不能谈论识图、系统或幕后过程。如果画面描述明确给出了真实答案，guess 和 say 都要自然说出这个答案。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'画面描述：'+g.visionDesc+'\n你此前猜过：'+g.guesses.filter(x=>x.who==='ta').map(x=>x.guess||x.text).join('；')+'\n请给出这一次的新猜测。'),{aux:true,max:260,temp:.62});if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){obj={say:cleanReply(raw)}}const modelGuess=String(obj.guess||'').replace(/[\[\]【】"“”]/g,'').trim().slice(0,30),guess=visionFallback?String(g.answer||'').trim().slice(0,30):modelGuess,spoken=await dgEnsureChineseSpeech(c,g,obj.say,'猜画回应'),chineseGuess=dgChineseSpeech(guess),say=visionFallback&&chineseGuess&&(!spoken||!spoken.includes(chineseGuess))?chineseGuess:spoken;if(guess)g.guesses.push({who:'ta',text:say||chineseGuess,guess});if(say)dgAddDialogue('ta',say);g.busy=false;if(guess&&dgCorrect(guess)){g.phase='done';dgRecordMemory(true);dgArchive(true);}}
//@@ end
  catch(_){if(_dg!==g)return;const guess=String(g.answer||'').trim();g.busy=false;if(guess){g.guesses.push({who:'ta',text:guess,guess});dgAddDialogue('ta',guess);g.phase='done';dgRecordMemory(true);dgArchive(true);}}
  if(_dg===g){dgSaveDraft(g);render();}}
function dgHintRole(){const el=$('#dg_hint_input');if(el)el.focus();}
function dgSendHint(){const g=_dg,el=$('#dg_hint_input'),v=String(el&&el.value||'').trim();if(!g||g.mode!=='me'||g.busy)return;if(!v){toast('先写下一点提示');return;}dgAskRoleGuess(v);}
//@@ web
async function dgSubmitGuess(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='role'||g.busy||g.phase!=='drawing')return;const el=$('#dg_role_input'),v=String(el&&el.value||'').trim();if(!v){toast('先输入你猜的答案');return;}dgAddDialogue('me',v);g.guesses.push({who:'me',text:v,guess:v});g.busy=true;g.activity='正在回应';render();const ok=dgCorrect(v);try{const task='\n'+S.me.name+'刚刚亲口提交了一个答案。你知道秘密题目是「'+g.answer+'」，ta这次'+(ok?'猜对了':'没有猜对')+'。只输出JSON：{"say":"你此刻真实自然的回应"}。回应必须符合人设和关系，不要使用固定的答对或答错台词，也不要替ta说话。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'这是'+S.me.name+'真实输入的答案：'+v),gameModelOptions(c,{max:180,temp:.72}));if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}const say=await dgEnsureChineseSpeech(c,g,obj.say||raw,'回答猜测');if(say)dgAddDialogue('ta',say);g.busy=false;g.activity='';if(ok){clearInterval(g._tm);g._tm=null;g._anim=(g._anim||0)+1;g.phase='done';dgRecordMemory(true);dgArchive(true);}}
//@@ private
async function dgSubmitGuess(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='role'||g.busy||g.phase!=='drawing')return;const el=$('#dg_role_input'),v=String(el&&el.value||'').trim();if(!v){toast('先输入你猜的答案');return;}dgAddDialogue('me',v);g.guesses.push({who:'me',text:v,guess:v});g.busy=true;g.activity='正在回应';render();const ok=dgCorrect(v);try{const task='\n'+S.me.name+'刚刚亲口提交了一个答案。你知道秘密题目是「'+g.answer+'」，ta这次'+(ok?'猜对了':'没有猜对')+'。只输出JSON：{"say":"你此刻真实自然的回应"}。回应必须符合人设和关系，不要使用固定的答对或答错台词，也不要替ta说话。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'这是'+S.me.name+'真实输入的答案：'+v),{aux:true,max:180,temp:.72});if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}const say=await dgEnsureChineseSpeech(c,g,obj.say||raw,'回答猜测');if(say)dgAddDialogue('ta',say);g.busy=false;g.activity='';if(ok){clearInterval(g._tm);g._tm=null;g._anim=(g._anim||0)+1;g.phase='done';dgRecordMemory(true);dgArchive(true);}}
//@@ end
  catch(e){if(_dg!==g)return;g.busy=false;g.activity='';toast((e&&e.message)||'角色暂时没有回应');}if(_dg===g){dgSaveDraft(g);render();}}
//@@ web
async function dgRoleHint(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='role'||g.phase!=='drawing'||g.busy)return;g.busy=true;g.activity='正在回应';render();try{const task='\n'+S.me.name+'请你给一点提示。秘密题目是「'+g.answer+'」。请结合已经给过的提示，用你自己的说话方式透露一点点，但不要直接说出答案。只输出JSON：{"say":"你真正会给出的提示"}。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'请给我一点提示'),gameModelOptions(c,{max:180,temp:.7}));if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}let say=await dgEnsureChineseSpeech(c,g,obj.say||raw,'给出提示');if(!say)say=dgChineseSpeech(g.hint);if(say)dgAddDialogue('ta',say);g.hintIndex=(g.hintIndex||0)+1;}catch(e){toast((e&&e.message)||'角色暂时没有回应');}if(_dg===g){g.busy=false;g.activity='';dgSaveDraft(g);render();}}
async function dgGuideRole(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='photo'||g.busy||g.phase!=='drawing')return;const el=$('#dg_role_input'),v=String(el&&el.value||'').trim();if(!v){toast('先写下要 TA 修改或添加什么');return;}dgStopRuntime();dgAddDialogue('me',v);g.guesses.push({who:'me',text:v,kind:'guide'});g.busy=true;g.activity='正在构思';render();try{const rect=g.backgroundRect||{x:0,y:0,w:1000,h:1200},task='\n'+S.me.name+'正在自由模式里直接指导你修改当前画布。你必须理解ta的自然语言，例如不满意、重画、换颜色、添加发型、衣服或具体物体。只输出JSON：{"action":"append或replace","answer":"修改后的画面标题","startSay":"你开始修改时真正会说的话","finishSay":"改完后真正会说的话","strokes":[...]}。如果只是添加新物体用 append；涉及重画、删除、结构调整或换色用 replace，并输出完整的新叠加笔迹。画布宽1000高1200，使用24到44笔；每笔只输出3到8个决定形状的关键锚点，长外轮廓最多12个点，禁止重复堆坐标，本地会自动圆滑、补点和加入轻微手抖。保持中等偏粗的彩铅手绘感，主轮廓12到18，内部细节7到11，圆润转角，禁止粗黑管线、尖角和大量细碎线条。先检查前后遮挡，身体和衣服线不能穿过脸、嘴或眼睛。若有底图，底图绝不能重画或清除：新增发型要依据识图 curves 和至少5个头顶 landmarks，用宽度18到30的同色重叠笔触铺成贴住头骨的大面积发片，发根沿原头顶，刘海落在脸部上缘，侧发接鬓角，不能画成悬空帽子、几根框线，不能重复五官或另画新人物；衣服必须从肩颈连接，袖子接双肩，用同色宽笔触铺出衣服面积并包住躯干。若无底图，就根据当前主题和修改要求完成一幅独立完整的画。不能替用户说话。';const current='当前主题：'+g.answer+'\n底图识图定位：'+(g.baseDescription||'无底图，请在空白画布独立作画')+'\n底图画布矩形：'+JSON.stringify(rect)+'\n此前要求：'+g.instruction+'\n'+S.me.name+'刚刚的真实修改要求：'+v;const raw=await chatAPI(dgRoleChatMessages(c,g,task,current),gameModelOptions(c,{max:DG_LINE_MAX,temp:.55}));if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}const next=dgNormalizePlan(obj,String(obj.answer||g.answer));if(!next.length)throw new Error('没有生成可用笔迹');if(String(obj.action||'').toLowerCase()==='replace'){g.strokes=[];g.revision++;}g.plan=next;g.aiStrokeIndex=0;g.instruction=(g.instruction+'；'+v).slice(-800);g.finishSpeech=await dgEnsureChineseSpeech(c,g,obj.finishSay,'完成修改');const start=await dgEnsureChineseSpeech(c,g,obj.startSay,'开始修改');if(start)dgAddDialogue('ta',start);g.busy=false;g.activity='';g.phase='drawing';dgSaveDraft(g);render();setTimeout(dgAnimateNext,520);return;}catch(e){if(_dg!==g)return;g.busy=false;g.activity='';toast((e&&e.message)||'修改画面失败');}if(_dg===g){dgSaveDraft(g);render();}}
//@@ private
async function dgRoleHint(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='role'||g.phase!=='drawing'||g.busy)return;g.busy=true;g.activity='正在回应';render();try{const task='\n'+S.me.name+'请你给一点提示。秘密题目是「'+g.answer+'」。请结合已经给过的提示，用你自己的说话方式透露一点点，但不要直接说出答案。只输出JSON：{"say":"你真正会给出的提示"}。';const raw=await chatAPI(dgRoleChatMessages(c,g,task,'请给我一点提示'),{aux:true,max:180,temp:.7});if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}let say=await dgEnsureChineseSpeech(c,g,obj.say||raw,'给出提示');if(!say)say=dgChineseSpeech(g.hint);if(say)dgAddDialogue('ta',say);g.hintIndex=(g.hintIndex||0)+1;}catch(e){toast((e&&e.message)||'角色暂时没有回应');}if(_dg===g){g.busy=false;g.activity='';dgSaveDraft(g);render();}}
async function dgGuideRole(){const g=_dg,c=g&&getC(g.cid);if(!g||!c||g.mode!=='photo'||g.busy||g.phase!=='drawing')return;const el=$('#dg_role_input'),v=String(el&&el.value||'').trim();if(!v){toast('先写下要 TA 修改或添加什么');return;}dgStopRuntime();dgAddDialogue('me',v);g.guesses.push({who:'me',text:v,kind:'guide'});g.busy=true;g.activity='正在构思';render();try{const rect=g.backgroundRect||{x:0,y:0,w:1000,h:1200},task='\n'+S.me.name+'正在自由模式里直接指导你修改当前画布。你必须理解ta的自然语言，例如不满意、重画、换颜色、添加发型、衣服或具体物体。只输出JSON：{"action":"append或replace","answer":"修改后的画面标题","startSay":"你开始修改时真正会说的话","finishSay":"改完后真正会说的话","strokes":[...]}。如果只是添加新物体用 append；涉及重画、删除、结构调整或换色用 replace，并输出完整的新叠加笔迹。画布宽1000高1200，使用24到44笔；每笔只输出3到8个决定形状的关键锚点，长外轮廓最多12个点，禁止重复堆坐标，本地会自动圆滑、补点和加入轻微手抖。保持中等偏粗的彩铅手绘感，主轮廓12到18，内部细节7到11，圆润转角，禁止粗黑管线、尖角和大量细碎线条。先检查前后遮挡，身体和衣服线不能穿过脸、嘴或眼睛。若有底图，底图绝不能重画或清除：新增发型要依据识图 curves 和至少5个头顶 landmarks，用宽度18到30的同色重叠笔触铺成贴住头骨的大面积发片，发根沿原头顶，刘海落在脸部上缘，侧发接鬓角，不能画成悬空帽子、几根框线，不能重复五官或另画新人物；衣服必须从肩颈连接，袖子接双肩，用同色宽笔触铺出衣服面积并包住躯干。若无底图，就根据当前主题和修改要求完成一幅独立完整的画。不能替用户说话。';const current='当前主题：'+g.answer+'\n底图识图定位：'+(g.baseDescription||'无底图，请在空白画布独立作画')+'\n底图画布矩形：'+JSON.stringify(rect)+'\n此前要求：'+g.instruction+'\n'+S.me.name+'刚刚的真实修改要求：'+v;const raw=await chatAPI(dgRoleChatMessages(c,g,task,current),{aux:true,max:DG_LINE_MAX,temp:.55});if(_dg!==g)return;let obj={};try{obj=parseObj(raw);}catch(_){}const next=dgNormalizePlan(obj,String(obj.answer||g.answer));if(!next.length)throw new Error('没有生成可用笔迹');if(String(obj.action||'').toLowerCase()==='replace'){g.strokes=[];g.revision++;}g.plan=next;g.aiStrokeIndex=0;g.instruction=(g.instruction+'；'+v).slice(-800);g.finishSpeech=await dgEnsureChineseSpeech(c,g,obj.finishSay,'完成修改');const start=await dgEnsureChineseSpeech(c,g,obj.startSay,'开始修改');if(start)dgAddDialogue('ta',start);g.busy=false;g.activity='';g.phase='drawing';dgSaveDraft(g);render();setTimeout(dgAnimateNext,520);return;}catch(e){if(_dg!==g)return;g.busy=false;g.activity='';toast((e&&e.message)||'修改画面失败');}if(_dg===g){dgSaveDraft(g);render();}}
//@@ end
function dgRecordMemory(won){if(!_dg||_dg.memoryRecorded||(!(_dg.strokes||[]).length&&!_dg.background&&!_dg.generatedArt&&!(_dg.dialogue||[]).length))return;const c=getC(_dg.cid);if(!c)return;_dg.memoryRecorded=true;const gameName=_dg.mode==='photo'?'我说你画':'你画我猜';c.gamesPlayed=c.gamesPlayed||[];if(c.gamesPlayed.indexOf(gameName)<0)c.gamesPlayed.push(gameName);c.drawGuessMemory=Array.isArray(c.drawGuessMemory)?c.drawGuessMemory:[];const who=_dg.mode==='me'?S.me.name:(c.remark||c.name),summary=_dg.mode==='photo'?who+'根据「'+(_dg.answer||'自由主题')+'」完成了自由画':who+'画了「'+(_dg.answer||'一幅画')+'」，'+(_dg.mode==='me'?(won?'角色猜中了':'角色参与了猜画'):(won?S.me.name+'猜中了':S.me.name+'参与了画画'));c.drawGuessMemory.unshift({time:Date.now(),answer:_dg.answer,drawer:_dg.mode,won:!!won,summary});if(c.drawGuessMemory.length>12)c.drawGuessMemory=c.drawGuessMemory.slice(0,12);gameSetHandoff(c.id,gameName,(_dg.dialogue||[]).map(x=>({who:x.who,text:x.text})));save();}
function renderDrawGuess(){if(!_dg)return'';const c=getC(_dg.cid);if(!c)return'';const setup=_dg.phase==='setup',drawing=_dg.phase==='drawing',meDraw=_dg.mode==='me',photo=_dg.mode==='photo',done=_dg.phase==='done',titlePlaceholder=photo?'例如：画一只趴在窗边的小猫':'写下这局你想画的题目',busyText=_dg.activity||'正在处理';return `<div class="dg-app"><div class="dg-nav"><button type="button" onclick="dgExit()">退出</button><div><b>${photo?'我说你画':'你画我猜'}</b><span>${esc(dgPhaseText(_dg))}</span></div><button type="button" class="danger" onclick="dgEnd()">结束</button></div><div class="dg-stage">
  ${_dg.roleSpeech?`<div class="dg-person role"><div class="dg-speech" id="dgRoleSpeech">${esc(_dg.roleSpeech)}</div></div>`:''}
  ${photo&&!done||setup&&meDraw?`<label class="dg-title-edit"><span>${photo?'这局想让 TA 画什么':'这局题目'}</span><input id="dg_room_title" maxlength="80" value="${esc(_dg.answer||'')}" placeholder="${titlePlaceholder}" oninput="dgSetRoomTitle(this.value)"></label>`:`<div class="dg-secret"><span>${meDraw?'你的题目':setup?'TA 正在保密选题':'秘密题目'}</span><b>${meDraw||done?esc(_dg.answer||'自由画'):'••••'}</b></div>`}
  <div class="dg-canvas-shell ${meDraw&&drawing?'active':''}"><canvas id="dgcanvas" aria-label="${photo?'我说你画':'你画我猜'}画布"></canvas><span class="dg-paper-grain"></span>${!meDraw&&drawing?`<div class="dg-ai-palette" aria-label="TA 的调色盘">${DG_COLORS.map((x,i)=>`<i class="dg-ai-swatch" data-i="${i}" style="--c:${x}"></i>`).join('')}</div><span class="dg-ai-brush" id="dgAiBrush" aria-hidden="true"></span>`:''}${_dg.busy?'<div class="dg-busy"><i></i><span>'+busyText+'</span></div>':''}</div>
  ${_dg.meSpeech?`<div class="dg-person me"><div class="dg-speech" id="dgMeSpeech">${esc(_dg.meSpeech)}</div></div>`:''}</div>
  ${setup?`<div class="dg-setupbar"><button type="button" class="primary" onclick="dgStartPrepared()">${meDraw?'开始画':'让 TA 开始画'}</button></div>`:''}
  ${meDraw&&drawing?`<div class="dg-tools"><div class="dg-tools-head"><span>画笔颜色</span><button type="button" class="primary" onclick="dgFinishDrawing()">画好了</button></div><div class="dg-palette">${DG_COLORS.map(x=>`<button type="button" class="dg-color ${(_dg.color||DG_COLORS[0])===x?'on':''}" style="--c:${x}" onclick="dgSetColor('${x}',this)"></button>`).join('')}</div><div class="dg-tool-row"><button type="button" onclick="dgUploadBase()">相册底图</button><button type="button" onclick="dgUndo()">撤回一笔</button><button type="button" onclick="dgClearCanvas()">清空画布</button><button type="button" onclick="dgArchive(false)">保存</button><span class="dg-width" onclick="dgSetWidth(8,this)"><i style="width:5px;height:5px"></i></span><span class="dg-width ${(_dg.width||13)===13?'on':''}" onclick="dgSetWidth(13,this)"><i style="width:9px;height:9px"></i></span><span class="dg-width" onclick="dgSetWidth(20,this)"><i style="width:13px;height:13px"></i></span></div></div>`:''}
  ${!meDraw&&drawing?`<div class="dg-guessbar dg-rolebar"><input id="dg_role_input" maxlength="120" placeholder="${photo?'告诉 TA 要添加什么、换什么颜色或哪里要改':'输入你猜的答案'}" onkeydown="if(event.key==='Enter'){event.preventDefault();${photo?'dgGuideRole()':'dgSubmitGuess()'}}"><button type="button" onclick="dgArchive(false)" ${_dg.busy?'disabled':''}>保存</button>${photo?`<button type="button" class="primary" onclick="dgGuideRole()" ${_dg.busy?'disabled':''}>发送</button>`:`<button type="button" onclick="dgRoleHint()" ${_dg.busy?'disabled':''}>提示</button><button type="button" class="primary" onclick="dgSubmitGuess()" ${_dg.busy?'disabled':''}>提交答案</button>`}</div>`:''}
  ${_dg.phase==='planning'&&!_dg.busy?`<div class="dg-guessbar"><span>刚才没有生成可用笔迹</span><button type="button" class="primary" onclick="dgGenerateRoleDrawing(true)">重新尝试</button></div>`:''}
  ${meDraw&&_dg.phase==='guessing'?`<div class="dg-hintbar"><input id="dg_hint_input" maxlength="36" placeholder="在这里给 TA 一点提示" onkeydown="if(event.key==='Enter'){event.preventDefault();dgSendHint()}"><button type="button" onclick="dgSendHint()" ${_dg.busy?'disabled':''}>发送提示</button><button type="button" class="primary" onclick="dgAskRoleGuess('')" ${_dg.busy?'disabled':''}>再看一次</button></div>`:''}
  ${done?`<div class="dg-finish"><button type="button" onclick="dgArchive(false)">保存画作</button><button type="button" onclick="dgNewRound()">再来一轮</button><button type="button" class="primary" onclick="dgEnd()">结束并记住</button></div>`:''}</div>`;}
function dgNewRound(){if(!_dg)return;const cid=_dg.cid;dgRecordMemory(_dg.phase==='done');dgDropDraft(_dg);dgStopRuntime();_dg=null;stack=[{p:'home'},{p:'gameshub'}];render();dgOpenSetup(cid);}
function dgExit(){if(!_dg)return openGames();dgStopRuntime();_dg.busy=false;dgSaveDraft(_dg);_dg=null;stack=[{p:'home'},{p:'gameshub'}];render();toast('画布草稿已保留');}
async function dgEnd(){if(!_dg)return openGames();const name=_dg.mode==='photo'?'我说你画':'你画我猜';if(!await uiConfirm('结束这局'+name+'？\n当前画布会保存到画作，角色也会记得这一轮画了什么。'))return;const g=_dg;dgStopRuntime();dgRecordMemory(g.phase==='done');const hadArt=!!(g.strokes.length||g.background||g.generatedArt),saved=!hadArt||await dgArchive(true);if(hadArt&&!saved)return;dgDropDraft(g);_dg=null;stack=[{p:'home'},{p:'gameshub'}];render();toast('这局已经保存');}
/* ===== 单独游戏空间 ===== */
let _gs=null;
function gsDraftStore(){S.me=S.me||{};if(!S.me.gameDrafts||typeof S.me.gameDrafts!=='object'||Array.isArray(S.me.gameDrafts))S.me.gameDrafts={};return S.me.gameDrafts;}
function gsDraftKey(kind,cid){return String(kind||'game')+'|'+String(cid||'');}
function gsDraftList(){return Object.values(gsDraftStore()).filter(d=>d&&d.cid&&getC(d.cid)).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0)).slice(0,12);}
function gsSaveDraft(g){if(!g||!g.cid)return false;const store=gsDraftStore(),key=gsDraftKey(g.kind,g.cid);store[key]={cid:g.cid,kind:g.kind,title:g.title,intro:g.intro,msgs:(g.msgs||[]).map(m=>({id:m.id||uid(),who:m.who,text:String(m.text||'')})),t:Math.max(0,+g.t||0),updatedAt:Date.now()};const keys=Object.keys(store);if(keys.length>12)keys.sort((a,b)=>(store[b].updatedAt||0)-(store[a].updatedAt||0)).slice(12).forEach(k=>delete store[k]);save();return true;}
function gsDropDraft(g){if(!g)return false;const store=gsDraftStore(),key=gsDraftKey(g.kind,g.cid);if(!store[key])return false;delete store[key];save();return true;}
function gsLoadDraft(kind,cid){const d=gsDraftStore()[gsDraftKey(kind,cid)];return d?{cid:d.cid,kind:d.kind,title:d.title||'游戏',intro:d.intro||'',msgs:(d.msgs||[]).map(m=>({id:m.id||uid(),who:m.who,text:String(m.text||'')})),t:Math.max(0,+d.t||30*60),busy:false,_tm:null}:null;}
function gsOpenDraft(d){if(!d)return false;if(_gs&&_gs._tm)clearInterval(_gs._tm);_gs={cid:d.cid,kind:d.kind,title:d.title||'游戏',intro:d.intro||'',msgs:(d.msgs||[]).map(m=>({id:m.id||uid(),who:m.who,text:String(m.text||'')})),t:Math.max(0,+d.t||30*60),busy:false,_tm:null};closeModal();go('gs');gsTimer();if(_gs.msgs.length)gsRender();else gsKick();return true;}
