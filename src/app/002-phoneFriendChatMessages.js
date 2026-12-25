function phoneFriendChatMessages(id){const p=phoneFriendState();id=(''+id).toUpperCase();return pfVisibleMsgList(p.messages,id).flatMap(m=>{const receipt=pfTransferReceiptMessage(m);return receipt?[m,receipt]:[m];}).sort((x,y)=>(x.time||0)-(y.time||0));}
//@@ private
function phoneFriendChatShowEarlier(id){id=(''+id).toUpperCase();const el=$('#pfchatbg'),oldHeight=el?el.scrollHeight:0;_pfFriendRenderLimit[id]=(_pfFriendRenderLimit[id]||60)+60;render();requestAnimationFrame(()=>{const next=$('#pfchatbg');if(next)next.scrollTop=Math.max(0,next.scrollHeight-oldHeight);});}
//@@ end
async function sendPhoneFriendBody(id,body,opt){id=(''+id).toUpperCase();body=(''+(body||'')).trim();opt=opt||{};const silent=!!opt.silent,transport=!!opt.transport;if(!body)return;if(body.length>PHONE_FRIEND_BODY_MAX){if(!transport)toast('这条消息太大，发不出去');return;}if(!silent&&_pfSendBusy[id]){toast('上一条还在发送');return;}const p=phoneFriendState();const localId='local_'+uid();body=pfTagOutgoing(body,localId);if(body.length>PHONE_FRIEND_BODY_MAX){if(!transport)toast('这条消息太大，发不出去');return;}if(!silent)_pfSendBusy[id]=true;
  if(S.couple&&S.couple.gags&&S.couple.gags[pfGagKey(id)]){if(!silent)delete _pfSendBusy[id];if(!transport)toast('这段聊天被ta禁言了，先去求ta解开');return;}
  pfStoreMessage({id:localId,from_id:p.id,to_id:id,body,created_at:new Date().toISOString(),time:Date.now()});
  pfSetSendState('friend',id,localId,'sending');if(opt.bill) addBill('out',opt.bill.amount,opt.bill.note);
  save();if(!silent)render();
  if(!silent&&S.settings.sound&&typeof playDing==='function')playDing();
  let submitted=false,confirmed=false;try{await pfEnsure();submitted=true;const m=await pfRpc('phone_friend_send_message',{p_from_id:p.id,p_secret:p.secret,p_to_id:id,p_body:body},30000);confirmed=true;pfStoreMessage(m);p.lastSync=0;save();phoneFriendSync(true);}
  catch(e){if(confirmed){if(!transport)toast('消息已发送，本机刷新暂时失败；请刷新聊天查看。');return;}const unknown=submitted&&!!e.pfSubmissionUnknown;if(unknown){pfSetSendState('friend',id,localId,'unknown');if(await pfRecoverSend('friend',id,body,p))return;}else pfSetSendState('friend',id,localId,'not-sent');if(opt.bill&&!unknown){addBill('in',opt.bill.amount,'发送失败退款：'+(opt.bill.refundName||'小手机转账'));const arr=pfMsgList(p.messages,id);if(arr.length){const i=arr.findIndex(x=>x.id===localId);if(i>=0)arr.splice(i,1);}}if(!transport)toast(!submitted?'连接未成功，消息尚未提交；请稍后重试。':e.message||'发送失败');}
  finally{if(!silent)delete _pfSendBusy[id];if(!silent&&cur().p==='pfchat'&&cur().id===id)render();}}
async function sendPhoneFriend(id){const ta=$('#pf_input'),text=(ta&&ta.value||'').trim();if(!text)return;if(ta){ta.value='';ta.style.height='auto';chatComposerStateSync(ta);}
  const voice=groupComposerVoiceOn('pffriend',id);
  sendPhoneFriendBody(id,voice?pfPack({type:'voice',text,dur:Math.max(1,Math.round(text.length/3))}):text);}
function pfSpyMsgText(m){if(!m)return '';if(m.recalled)return '[已撤回一条消息]';const p=pfMsgPayload(m);if(!p)return (m.text||'').replace(/\n/g,' ').slice(0,80);if(p.type==='sticker')return '[表情]'+(p.meaning?' '+p.meaning:'');if(p.type==='transfer'||p.type==='redpacket'){const got=m.received?('（'+(m.receivedBy?pfNameById(m.receivedBy):'对方')+'已收）'):'（未收）';return (p.type==='redpacket'?'[红包] ':'[转账] ')+'¥'+(+p.amount||0).toFixed(2)+(p.note?' '+p.note:'')+got;}return pfMsgPreview(m);}
function pfSpyLine(m,peer){const p=phoneFriendState();return '['+factStamp(m.time||Date.now())+'] '+(m.from===p.id?S.me.name:(peer||pfNameById(m.from)||'对方'))+'：'+pfSpyMsgText(m);}
function phoneFriendWechatDump(limit,since){try{const p=phoneFriendState(),out=[];limit=limit||12;since=+since||0;(p.friends||[]).forEach(f=>{const id=(''+(f.phone_id||f.id)).toUpperCase(),arr=pfMsgList(p.messages,id).filter(m=>(m.time||0)>since).slice(-limit);if(arr.length)out.push('【小手机好友｜真人｜'+pfFriendDisplayName(f)+'｜ID '+id+'】\n'+arr.map(m=>pfSpyLine(m,pfFriendDisplayName(f))).join('\n'));});
  (p.groups||[]).forEach(g=>{const gid=g.group_id||g.id,arr=pfMsgList(p.groupMessages,gid).filter(m=>(m.time||0)>since).slice(-limit);if(arr.length)out.push('【小手机群聊｜真人群｜'+pfGroupDisplayName(g)+'】\n'+arr.map(m=>pfSpyLine(m,pfNameById(m.from)||'成员')).join('\n'));});
  return out.length?'【小手机真人好友/群聊记录】\n说明：下面是'+S.me.name+'和真实小手机用户的聊天，不是虚拟角色记忆；必须按标题区分“一对一好友”和“群聊”，不要把不同会话混在一起。\n'+out.join('\n\n'):'';}catch(_){return '';}}
function phoneFriendActivity(since){try{const dump=phoneFriendWechatDump(4,since);if(!dump)return '';return '·她最近的小手机真人好友/群聊活动：\n'+dump+'\n';}catch(_){return '';}}
function wxLoginMsgBrief(m){const t=(msgToText(m)||previewOf(m)||'').replace(/\s+/g,' ').trim();return t?t.slice(0,90):'[消息]';}
function wxLoginSummaryLines(arr,whoFn,limit){arr=arr||[];limit=limit||10;return arr.slice(-limit).map(m=>'['+factStamp(m.time||m.t||Date.now())+'] '+whoFn(m)+'：'+wxLoginMsgBrief(m)).join('\n');}
function wxLoginMessageWho(m,cid,me,fallback){if(m&&m._wxlogin){const actor=getC(m._wxloginBy||cid),nm=m._wxloginByName||(actor&&wxLoginSelfName(actor))||'你';return nm+'（借'+me+'的账号代发）';}return fallback;}
function wxLoginWechatSummary(cid){const since=Date.now()-2*86400000,out=[],me=S.me.name||'我';
  S.contacts.filter(x=>!x.deleted&&x.id!==cid).forEach(x=>{const nm=x.remark||x.name,arr=msgs(x.id).filter(m=>!m._call&&(m.time||0)>=since);out.push('【角色好友｜'+nm+(typeof relLoginTag==='function'?relLoginTag(cid,x.id):'')+(x.star?'｜重点盯防':'')+'】最近两天 '+arr.length+' 条'+(arr.length?'\n'+wxLoginSummaryLines(arr,m=>wxLoginMessageWho(m,cid,me,m.role==='user'?me:nm),10):'\n（最近两天没有聊天）'));});
  (S.groups||[]).forEach(g=>{const arr=(g.msgs||[]).filter(m=>(m.time||0)>=since);out.push('【角色群聊｜'+g.name+'｜'+((g.members||[]).length+1)+'人】最近两天 '+arr.length+' 条'+(arr.length?'\n'+arr.slice(-12).map(m=>'['+factStamp(m.time||Date.now())+'] '+gnm(g,m.senderId)+'：'+gmText(m).replace(/\s+/g,' ').slice(0,90)).join('\n'):'\n（最近两天没有聊天）'));});
  try{const p=phoneFriendState();(p.friends||[]).forEach(f=>{const id=(''+(f.phone_id||f.id)).toUpperCase(),nm=pfFriendDisplayName(f),arr=pfMsgList(p.messages,id).filter(m=>(m.time||0)>=since);out.push('【小手机真人好友｜'+nm+'｜ID '+id+'】最近两天 '+arr.length+' 条'+(arr.length?'\n'+arr.slice(-10).map(m=>pfSpyLine(m,nm)).join('\n'):'\n（最近两天没有聊天）'));});
    (p.groups||[]).forEach(g=>{const gid=g.group_id||g.id,nm=pfGroupDisplayName(g),arr=pfMsgList(p.groupMessages,gid).filter(m=>(m.time||0)>=since);out.push('【小手机真人群聊｜'+nm+'】最近两天 '+arr.length+' 条'+(arr.length?'\n'+arr.slice(-12).map(m=>pfSpyLine(m,pfNameById(m.from)||'成员')).join('\n'):'\n（最近两天没有聊天）'));});}catch(_){}
  const body=out.join('\n\n')||'（最近两天没有其它微信聊天）';
  return '【最近两天微信上下文摘要】\n说明：这是'+me+'微信里最近两天的聊天摘要，包含角色好友、角色群聊、小手机真人好友和小手机真人群聊；已删除/已清空的聊天不会出现在这里。小手机开头的都是真人，不是虚拟角色；群聊要看每行发言人，别把群聊成员说混。\n'+body.slice(0,9000);
}
function pfNameById(id){id=(''+id).toUpperCase();const p=phoneFriendState();if(id===p.id)return S.me.name||'我';const f=phoneFriendById(id);return f?pfFriendDisplayName(f):id;}
const _pfGroupRenderLimit={};
function openPhoneFriendGroup(gid){phoneFriendSyncActive();wxChatRestore('friend-group:'+gid);_pfGroupRenderLimit[gid]=120;pfMarkGroupRead(gid);_scrollBottomOnce['pfgroup:'+gid]=Date.now();go('pfgroup',{gid});setTimeout(()=>phoneFriendMaybeSync(true),60);}
function pfGroupById(gid){return (phoneFriendState().groups||[]).find(g=>(g.group_id||g.id)===gid)||null;}
function pfGroupMessages(gid){const p=phoneFriendState();return pfMsgList(p.groupMessages,gid).slice().sort((a,b)=>(a.time||0)-(b.time||0));}
function pfGroupMemberById(g,id){id=(''+id).toUpperCase();return (g&&Array.isArray(g.members)?g.members:[]).find(m=>pfKeyOf(m)===id)||null;}
function pfGroupMemberName(g,m){const id=pfKeyOf(m),f=id&&phoneFriendById(id);if(id===phoneFriendState().id)return S.me.name||'我';return f?pfFriendDisplayName(f):((m&&(m.display_name||m.name))||id||'群成员');}
function pfGroupIsOwner(g){return !!(g&&(''+(g.owner_id||'')).toUpperCase()===phoneFriendState().id);}
function phoneFriendGroupShowEarlier(gid){const el=$('#pfgroupbg'),oldHeight=el?el.scrollHeight:0;_pfGroupRenderLimit[gid]=(_pfGroupRenderLimit[gid]||120)+120;render();requestAnimationFrame(()=>{const next=$('#pfgroupbg');if(next)next.scrollTop=Math.max(0,next.scrollHeight-oldHeight);});}
function phoneFriendManage(id){id=(''+id).toUpperCase();const f=phoneFriendById(id)||{phone_id:id,display_name:id};
  openModal(`<h3>${esc(pfFriendDisplayName(f))}</h3>
    <div class="it" onclick="phoneFriendRemark('${id}')"><span>备注</span><span class="v">${esc((phoneFriendState().remarks||{})[id]||'未设置')} ›</span></div>
    <div class="it danger" onclick="phoneFriendClearChat('${id}')"><span>清空聊天记录</span><span class="v">›</span></div>
    <div class="it danger" onclick="phoneFriendDeleteFriend('${id}')"><span>删除好友</span><span class="v">›</span></div>
    <button class="btn g" style="margin-top:10px" onclick="closeModal()">关闭</button>`);}
function phoneFriendRemark(id){const p=phoneFriendState(),f=phoneFriendById(id)||{display_name:id};openModal(`<h3>好友备注</h3><div class="field"><label>原昵称：${esc(phoneFriendName(f))}</label><input id="pfr_name" value="${esc((p.remarks||{})[id]||'')}" placeholder="给ta起个备注"></div><div class="btns"><button class="btn g" onclick="phoneFriendManage('${id}')">返回</button><button class="btn p" onclick="(function(){var p=phoneFriendState();p.remarks=p.remarks||{};var v=$('#pfr_name').value.trim();if(v)p.remarks['${id}']=v;else delete p.remarks['${id}'];save();closeModal();render();toast('已保存备注');})()">保存</button></div>`);}
async function phoneFriendClearChat(id){const p=phoneFriendState();if(!pfMsgList(p.messages,id).length){toast('没有聊天记录');return;}if(!await uiConfirm('清空和「'+pfFriendDisplayName(phoneFriendById(id))+'」的本地聊天记录？\n云端不会删除，对方那边不受影响。'))return;p.clearBefore[id]=Date.now();p.messages[id]=[];p.friendRead[id]=Date.now();p.lastSync=Date.now();save();closeModal();render();toast('已清空');}
async function phoneFriendDeleteFriend(id){id=(''+id).toUpperCase();const f=phoneFriendById(id);if(!f)return;if(!await uiConfirm('删除小手机好友「'+pfFriendDisplayName(f)+'」？\n会解除好友关系，并清空你本地和ta的聊天记录。'))return;
  const p=phoneFriendState();try{await pfRpc('phone_friend_delete_friend',{p_phone_id:p.id,p_secret:p.secret,p_friend_id:id},25000);}catch(e){toast(e.message||'删除失败');return;}
  p.friends=(p.friends||[]).filter(x=>(''+(x.phone_id||x.id)).toUpperCase()!==id);if(p.messages)delete p.messages[id];if(p.remarks)delete p.remarks[id];if(p.friendRead)delete p.friendRead[id];if(p.clearBefore)delete p.clearBefore[id];p.lastSync=0;save();closeModal();if(cur().p==='pfchat'||cur().p==='pffriends')openPhoneFriends();else render();toast('已删除好友');}
function phoneFriendGroupManage(gid){const g=pfGroupById(gid)||{group_id:gid,name:'小手机群聊'};
  openModal(`<h3>${esc(pfGroupDisplayName(g))}</h3>
    <div class="it" onclick="phoneFriendGroupMembers('${gid}')"><span>群成员</span><span class="v">${Math.max(1,+(g.member_count||0),(g.members||[]).length)}人 ›</span></div>
    <div class="it" onclick="phoneFriendGroupRemark('${gid}')"><span>群聊备注</span><span class="v">${esc((phoneFriendState().groupRemarks||{})[gid]||'未设置')} ›</span></div>
    <div class="it" onclick="pfGroupBubbleList('${gid}')"><span>群聊气泡美化</span><span class="v">每个人单独设置 ›</span></div>
    <div class="it" onclick="phoneFriendInviteToGroupModal('${gid}')"><span>邀请小手机好友进群</span><span class="v">›</span></div>
    <div class="it danger" onclick="phoneFriendClearGroup('${gid}')"><span>清空群聊天记录</span><span class="v">›</span></div>
    ${pfGroupIsOwner(g)?`<div class="it danger" onclick="phoneFriendDisbandGroup('${gid}')"><span>解散群聊</span><span class="v">仅群主 ›</span></div>`:`<div class="it danger" onclick="phoneFriendLeaveGroup('${gid}')"><span>退出群聊</span><span class="v">›</span></div>`}
    <button class="btn g" style="margin-top:10px" onclick="closeModal()">关闭</button>`);}
function phoneFriendGroupMembers(gid){const g=pfGroupById(gid);if(!g){toast('群聊资料正在同步，请稍后重试');return;}const p=phoneFriendState(),owner=(''+(g.owner_id||'')).toUpperCase(),canKick=pfGroupIsOwner(g),members=(Array.isArray(g.members)?g.members:[]).slice().sort((a,b)=>{const ai=pfKeyOf(a),bi=pfKeyOf(b);return ai===owner?-1:bi===owner?1:0;});
  openModal(`<h3>群成员（${members.length}）</h3><div class="hint">成员昵称和头像来自群资料，即使没有互加好友也可以查看。</div>${members.map(m=>{const id=pfKeyOf(m),isOwner=id===owner,isMe=id===p.id,action=canKick&&!isOwner&&!isMe?`<button class="minibtn" style="color:#ff6b7a" onclick="phoneFriendGroupRemoveMember('${gid}','${id}')">移出</button>`:'';return `<div class="it">${pfAvatarHTML(m,'sm')}<span style="flex:1;min-width:0"><b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(pfGroupMemberName(g,m))}</b><small style="color:#888">${esc(id)}${isOwner?' · 群主':isMe?' · 我':''}</small></span>${action}</div>`;}).join('')||'<div class="empty">成员资料正在同步</div>'}<button class="btn g" style="margin-top:10px" onclick="closeModal()">关闭</button>`);}
async function phoneFriendGroupRemoveMember(gid,memberId){const p=phoneFriendState(),g=pfGroupById(gid),m=g&&pfGroupMemberById(g,memberId);if(!g||!pfGroupIsOwner(g)){toast('只有群主可以移出成员');return;}if(!m||memberId===p.id||memberId===(''+g.owner_id).toUpperCase()){toast('不能移出群主');return;}if(!await uiConfirm('将「'+pfGroupMemberName(g,m)+'」移出群聊？',{danger:true}))return;
  try{const ok=await pfRpc('phone_friend_group_remove_member',{p_owner_id:p.id,p_secret:p.secret,p_group_id:gid,p_member_id:memberId},25000);if(ok!==true)throw new Error('该成员已不在群里');g.members=(g.members||[]).filter(x=>pfKeyOf(x)!==memberId);g.member_count=g.members.length;save();await phoneFriendSync(true,false,true);phoneFriendGroupMembers(gid);render();toast('已移出群聊');}
  catch(e){const msg=e&&e.message||'移出失败';toast(/Could not find|schema cache|好友云端表还没开通/i.test(msg)?'群成员管理尚未部署，请先更新云端补丁':msg);}}
function phoneFriendGroupRemark(gid){const p=phoneFriendState(),g=pfGroupById(gid)||{name:'小手机群聊'};openModal(`<h3>群聊备注</h3><div class="field"><label>原群名：${esc(g.name||'小手机群聊')}</label><input id="pfg_remark" value="${esc((p.groupRemarks||{})[gid]||'')}" placeholder="给这个群起个备注"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="(function(){var p=phoneFriendState();p.groupRemarks=p.groupRemarks||{};var v=$('#pfg_remark').value.trim();if(v)p.groupRemarks['${gid}']=v;else delete p.groupRemarks['${gid}'];save();closeModal();render();toast('已保存备注');})()">保存</button></div>`);}
async function phoneFriendClearGroup(gid){const p=phoneFriendState();if(!pfMsgList(p.groupMessages,gid).length){toast('没有群聊天记录');return;}if(!await uiConfirm('清空这个群的本地聊天记录？\n云端不会删除，其他成员不受影响。'))return;p.groupClearBefore[gid]=Date.now();p.groupMessages[gid]=[];p.groupRead[gid]=Date.now();p.lastSync=Date.now();save();closeModal();render();toast('已清空');}
async function phoneFriendDisbandGroup(gid){const p=phoneFriendState(),g=pfGroupById(gid);if(!g||!pfGroupIsOwner(g)){toast('只有群主可以解散群聊');return;}if(!await uiConfirm('确认解散「'+pfGroupDisplayName(g)+'」？\n\n群聊、成员、邀请和消息会从云端永久删除，所有成员下次同步后都将看不到这个群。',{danger:true}))return;
  try{const ok=await pfRpc('phone_friend_group_disband',{p_owner_id:p.id,p_secret:p.secret,p_group_id:gid},30000);if(ok!==true)throw new Error('群聊已不存在或你已不是群主');}
  catch(e){const msg=e&&e.message||'解散失败';toast(/Could not find|schema cache|好友云端表还没开通/i.test(msg)?'解散群聊功能尚未部署，请先更新云端补丁':msg);return;}
  p.groups=(p.groups||[]).filter(x=>(x.group_id||x.id)!==gid);if(p.groupMessages)delete p.groupMessages[gid];if(p.groupRemarks)delete p.groupRemarks[gid];if(p.groupRead)delete p.groupRead[gid];if(p.groupClearBefore)delete p.groupClearBefore[gid];if(p.groupBubbleStyles)delete p.groupBubbleStyles[gid];delete _pfGroupRenderLimit[gid];p.lastSync=0;save();closeModal();openPhoneFriends();toast('群聊已解散');try{await phoneFriendSync(true,false,true);}catch(_){}
}
async function phoneFriendLeaveGroup(gid){const p=phoneFriendState(),g=pfGroupById(gid);if(!g){toast('群聊资料正在同步，请稍后重试');return;}if(pfGroupIsOwner(g)){toast('群主不能直接退出，请先解散群聊');return;}if(!await uiConfirm('退出「'+pfGroupDisplayName(g)+'」？\n退出后群聊会从你的列表移除，其他成员和原有消息不受影响。',{danger:true}))return;
  try{const ok=await pfRpc('phone_friend_group_leave',{p_phone_id:p.id,p_secret:p.secret,p_group_id:gid},25000);if(ok!==true)throw new Error('你已不在这个群聊里');}
  catch(e){const msg=e&&e.message||'退出失败';toast(/Could not find|schema cache|好友云端表还没开通/i.test(msg)?'退出群聊功能尚未部署，请先更新云端补丁':msg);return;}
  p.groups=(p.groups||[]).filter(x=>(x.group_id||x.id)!==gid);if(p.groupMessages)delete p.groupMessages[gid];if(p.groupRemarks)delete p.groupRemarks[gid];if(p.groupRead)delete p.groupRead[gid];if(p.groupClearBefore)delete p.groupClearBefore[gid];if(p.groupBubbleStyles)delete p.groupBubbleStyles[gid];delete _pfGroupRenderLimit[gid];p.lastSync=0;save();closeModal();openPhoneFriends();toast('已退出群聊');try{await phoneFriendSync(true,false,true);}catch(_){}
}
function phoneFriendCreateGroupModal(){const fs=phoneFriendState().friends||[];if(fs.length<1){toast('先添加小手机好友');return;}window._pfGroupSel=[];
  openModal(`<h3>新建小手机群</h3><div class="field"><label>群名</label><input id="pfg_name" value="小手机群聊"></div>
    <div class="hint">选择要邀请进群的好友。对方会收到群聊邀请卡片，点同意后才会加入。</div>
    ${fs.map(f=>{const id=(''+(f.phone_id||f.id)).toUpperCase();return `<div class="it" onclick="pfGroupPick('${id}')">${pfAvatarHTML(f,'sm')}<span style="flex:1">${esc(pfFriendDisplayName(f))}</span><span class="v" id="pfg_${id}">＋</span></div>`;}).join('')}
    <div class="btns" style="margin-top:10px"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="phoneFriendCreateGroup()">创建群聊</button></div>`);}
function pfGroupPick(id){window._pfGroupSel=window._pfGroupSel||[];const i=window._pfGroupSel.indexOf(id);if(i>=0)window._pfGroupSel.splice(i,1);else window._pfGroupSel.push(id);const el=$('#pfg_'+id);if(el)el.textContent=i>=0?'＋':'✓';}
async function phoneFriendCreateGroup(){const ids=(window._pfGroupSel||[]).slice();if(!ids.length){toast('至少选一个好友');return;}const p=phoneFriendState(),name=(($('#pfg_name')&&$('#pfg_name').value)||'小手机群聊').trim().slice(0,40)||'小手机群聊';
  try{await pfEnsure();const g=await pfRpc('phone_friend_create_group',{p_owner_id:p.id,p_secret:p.secret,p_name:name,p_member_ids:[]},30000);const gid=(g&&g.group_id)||g;closeModal();toast('群聊已创建，已发送邀请');await phoneFriendSendGroupInvites(gid,ids);await phoneFriendSync(true);openPhoneFriendGroup(gid);}
  catch(e){toast(e.message||'创建失败');}}
function phoneFriendInviteToGroupModal(gid){const p=phoneFriendState(),g=pfGroupById(gid)||{},inGroup=new Set((g.members||[]).map(m=>(''+(m.phone_id||m.id||m)).toUpperCase()));inGroup.add(p.id);
  const fs=(p.friends||[]).filter(f=>!inGroup.has((''+(f.phone_id||f.id)).toUpperCase()));if(!fs.length){toast('没有可邀请的新好友');return;}window._pfGroupSel=[];
  openModal(`<h3>邀请进群</h3><div class="hint">选择要邀请进「${esc(pfGroupDisplayName(g))}」的好友。对方同意后才会加入。</div>
    ${fs.map(f=>{const id=(''+(f.phone_id||f.id)).toUpperCase();return `<div class="it" onclick="pfGroupPick('${id}')">${pfAvatarHTML(f,'sm')}<span style="flex:1">${esc(pfFriendDisplayName(f))}</span><span class="v" id="pfg_${id}">＋</span></div>`;}).join('')}
    <div class="btns" style="margin-top:10px"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="phoneFriendGroupAddMembers('${gid}')">邀请进群</button></div>`);}
async function phoneFriendGroupAddMembers(gid){const ids=(window._pfGroupSel||[]).slice();if(!ids.length){toast('至少选一个好友');return;}const p=phoneFriendState();
  try{await pfEnsure();await phoneFriendSendGroupInvites(gid,ids);toast('已发送群聊邀请');closeModal();await phoneFriendSync(true);openPhoneFriendGroup(gid);}
  catch(e){toast(e.message||'邀请失败');}}
async function phoneFriendSendGroupInvites(gid,ids){const p=phoneFriendState(),g=pfGroupById(gid)||{group_id:gid,name:'小手机群聊'};const invs=await pfRpc('phone_friend_group_invite',{p_phone_id:p.id,p_secret:p.secret,p_group_id:gid,p_invitee_ids:ids},30000);
  (Array.isArray(invs)?invs:[]).forEach(v=>{const to=(''+(v.invitee_id||v.to_id||'')).toUpperCase();if(to)sendPhoneFriendBody(to,pfPack({type:'group_invite',inviteId:v.id,groupId:gid,groupName:pfGroupDisplayName(g),inviterId:p.id,inviterName:S.me.name||'我'}),{silent:true});});}
async function pfGroupInviteAccept(mid,inviteId,ok){const p=phoneFriendState();let found=null;Object.keys(p.messages||{}).some(id=>{found=pfMsgList(p.messages,id).find(x=>x.id===mid);return !!found;});if(!found)return;found.inviteStatus=ok?'accepted':'declined';save();render();
  try{await pfRpc('phone_friend_group_accept_invite',{p_phone_id:p.id,p_secret:p.secret,p_invite_id:inviteId,p_accept:!!ok},25000);toast(ok?'已加入群聊':'已拒绝邀请');await phoneFriendSync(true);const pl=pfMsgPayload(found);if(ok&&pl&&pl.groupId)openPhoneFriendGroup(pl.groupId);}
  catch(e){found.inviteStatus='';save();render();toast(e.message||'操作失败');}}
async function sendPhoneFriendGroup(gid){const ta=$('#pfg_input'),text=(ta&&ta.value||'').trim();if(!text)return;const p=phoneFriendState();if(ta)ta.value='';
  if(ta){ta.style.height='auto';chatComposerStateSync(ta);}const voice=groupComposerVoiceOn('pfgroup',gid);sendPhoneFriendGroupBody(gid,voice?pfPack({type:'voice',text,dur:Math.max(1,Math.round(text.length/3))}):text);}
async function sendPhoneFriendGroupBody(gid,body,opt){body=(''+(body||'')).trim();opt=opt||{};if(!body)return;const silent=!!opt.silent;body=pfGroupOutgoingBody(gid,body);if(body.length>PHONE_FRIEND_BODY_MAX){if(!silent)toast('这条消息太大，发不出去');return;}const p=phoneFriendState(),localId='local_'+uid();body=pfTagOutgoing(body,localId);if(body.length>PHONE_FRIEND_BODY_MAX){if(!silent)toast('这条消息太大，发不出去');return;}
  if(S.couple&&S.couple.gags&&S.couple.gags[pfgGagKey(gid)]){if(!silent)toast('这个群聊被ta禁言了，先去求ta解开');return;}
  if(!silent&&typeof gmMutedUntil==='function'&&gmMutedUntil('pf',gid,p.id)){toast('你已被禁言');render();return;}
  pfStoreGroupMessage({id:localId,group_id:gid,from_id:p.id,body,time:Date.now()});pfSetSendState('group',gid,localId,'sending');if(opt.bill) addBill('out',opt.bill.amount,opt.bill.note);save();if(!silent)render();
  if(!silent&&S.settings.sound&&typeof playDing==='function')playDing();
  let submitted=false,confirmed=false;try{await pfEnsure();submitted=true;const m=await pfRpc('phone_friend_send_group_message',{p_from_id:p.id,p_secret:p.secret,p_group_id:gid,p_body:body},30000);confirmed=true;pfStoreGroupMessage(m);save();phoneFriendSync(true);}
  catch(e){if(confirmed){if(!silent)toast('消息已发送，本机刷新暂时失败；请刷新聊天查看。');return;}const unknown=submitted&&!!e.pfSubmissionUnknown;if(unknown){pfSetSendState('group',gid,localId,'unknown');if(await pfRecoverSend('group',gid,body,p))return;}else pfSetSendState('group',gid,localId,'not-sent');if(opt.bill&&!unknown){addBill('in',opt.bill.amount,'发送失败退款：'+(opt.bill.refundName||'小手机群转账'));const arr=pfMsgList(p.groupMessages,gid);if(arr.length){const i=arr.findIndex(x=>x.id===localId);if(i>=0)arr.splice(i,1);}}if(!silent)toast(!submitted?'连接未成功，消息尚未提交；请稍后重试。':e.message||'发送失败');return {pending:unknown};}
  finally{if(!silent&&cur().p==='pfgroup'&&cur().gid===gid)render();}}
function pfCardBody(type,amount,note){return pfPack({type,amount:+amount||0,note:(note||'').trim()});}
function phoneFriendTransferModal(id,type){id=(''+id).toUpperCase();paySendOpen(type==='redpacket'?'red':'transfer','pf',id);}
function phoneFriendTransferModalLegacy(id,type){id=(''+id).toUpperCase();const f=phoneFriendById(id)||{display_name:id};const red=type==='redpacket';
  openModal(`<h3>${red?'红包':'转账'}给 ${esc(pfFriendDisplayName(f))}</h3><div class="field"><label>金额</label><input id="pft_amt" type="number" step="0.01" placeholder="${red?'6.66':'13.14'}"></div><div class="field"><label>${red?'祝福语':'说明'}</label><input id="pft_note" placeholder="${red?'恭喜发财，大吉大利':'给你～'}"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="phoneFriendSendMoney('${id}','${type}')">${red?'塞钱':'转账'}</button></div>`);}
function phoneFriendSendMoney(id,type){const amt=+($('#pft_amt')&&$('#pft_amt').value);if(!amt){toast('填金额呀');return;}if(amt>S.me.balance){toast('余额不够啦（去钱包看看）');return;}const f=phoneFriendById(id)||{display_name:id},red=type==='redpacket',note=(($('#pft_note')&&$('#pft_note').value)||'').trim();
  closeModal();sendPhoneFriendBody(id,pfCardBody(type,amt,note),{bill:{amount:amt,note:(red?'发红包给':'转账给')+pfFriendDisplayName(f),refundName:pfFriendDisplayName(f)}});}
function phoneFriendGroupTransferModal(gid,type){if(type==='transfer'){groupPayPick('pf',gid);return;}if(type==='redpacket'){groupRpSendOpen(gid,'pf');return;}/* 群红包：个数 + 拼手气，大家来抢 *//* 群转账先选收款方 */paySendOpen(type==='redpacket'?'red':'transfer','pfg',gid);}
function phoneFriendGroupTransferModalLegacy(gid,type){const g=pfGroupById(gid)||{name:'小手机群聊'},red=type==='redpacket';
  openModal(`<h3>群${red?'红包':'转账'}</h3><div class="hint">${esc(pfGroupDisplayName(g))}</div><div class="field"><label>金额</label><input id="pft_amt" type="number" step="0.01" placeholder="${red?'6.66':'13.14'}"></div><div class="field"><label>${red?'祝福语':'说明'}</label><input id="pft_note" placeholder="${red?'恭喜发财，大吉大利':'给你～'}"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="phoneFriendGroupSendMoney('${gid}','${type}')">${red?'发红包':'转账'}</button></div>`);}
function phoneFriendGroupSendMoney(gid,type){const amt=+($('#pft_amt')&&$('#pft_amt').value);if(!amt){toast('填金额呀');return;}if(amt>S.me.balance){toast('余额不够啦（去钱包看看）');return;}const red=type==='redpacket',note=(($('#pft_note')&&$('#pft_note').value)||'').trim();closeModal();
  sendPhoneFriendGroupBody(gid,pfCardBody(type,amt,note),{bill:{amount:amt,note:'小手机群里'+(red?'发红包':'转账'),refundName:'小手机群转账'}});}
/* ===== 真人好友发表情包 =====
   她说「私人版本的真人好友发表情包显示不出来，我自己的显示不出来，网页版本的确实可以」。
   根子在存档的图片是怎么回填的：保存时大图会被换成 'idb:xxxx' 这么一个短引用，
   而 lazyStoredImagesOn()（私人 App、安卓、iOS 网页都算）读档时【不回填】——
   所以在她手机上 S.me.stickers[i].img 拿到的就是字符串 'idb:xxxx' 本身。
   原来这里直接把它塞进要发出去的包，isImg() 认不出 idb:，自己和对面都渲染成空白。
   桌面网页会完整回填，所以一直看不出问题，正好对上她说的「网页版可以」。
   真人好友的消息是要发到服务器的，包必须自带真图，不能带一个只有本机认识的引用。 */
async function pfStickerImage(s){const raw=String(s&&s.img||'');
  if(!isStoredImgRef(raw))return raw;
  const key=raw.slice(4);
  if(_imgCache[key])return _imgCache[key];
  try{const src=await imgGet(key);
    if(src){_imgCache[key]=src;_imgRev.set(src,key);_imgReady.add(key);return src;}}catch(_){}
  return '';}
async function pfStickerBody(s){const img=await pfStickerImage(s);
  if(!img)return {body:'',why:'这个表情图读不出来，重新上传一次试试'};
  const body=pfPack({type:'sticker',img,meaning:(s&&s.meaning)||''});
  if(!body)return {body:'',why:'这个表情打不开'};
  /* 真图比引用大得多，所以大小要在【读出真图之后】再判一次 */
  if(body.length>PHONE_FRIEND_BODY_MAX)return {body:'',why:'这个表情太大，先换个小一点的'};
  return {body,why:''};}
async function phoneFriendSendSticker(id,i){const s=(S.me.stickers||[])[i];if(!s)return;
  const r=await pfStickerBody(s);if(!r.body){toast(r.why);return;}
  const p=$('#pfpanel');if(p)p.classList.remove('show');sendPhoneFriendBody(id,r.body);}
async function phoneFriendGroupSendSticker(gid,i){const s=(S.me.stickers||[])[i];if(!s)return;
  const r=await pfStickerBody(s);if(!r.body){toast(r.why);return;}
  const p=$('#pfgpanel');if(p)p.classList.remove('show');sendPhoneFriendGroupBody(gid,r.body);}
function phoneFriendPanelToggle(panelId){const p=$('#'+panelId);if(!p)return;const show=!p.classList.contains('show');p.classList.toggle('show',show);if(show)warmStickerImages(S.me.stickers||[]).catch(()=>{});}
function pfDeleteSticker(i,panelId){if(!S.me.stickers||!S.me.stickers[i])return;S.me.stickers.splice(i,1);save();render();setTimeout(()=>{const p=$('#'+panelId);if(p)p.classList.add('show');},0);}
function pfImagePack(src){return pfPack({type:'image',img:src,desc:''});}
function phoneFriendSendImage(id){const p=$('#pfpanel');if(p)p.classList.remove('show');pickFile('image/*',async f=>{let src;try{src=await compress(f,620,.68);}catch(e){try{src=await readAsDataURL(f);}catch(_){toast('图片读取失败');return;}}let body=pfImagePack(src);if(!body||body.length>PHONE_FRIEND_BODY_MAX){try{src=await compress(f,420,.58);body=pfImagePack(src);}catch(_){body='';}}if(!body||body.length>PHONE_FRIEND_BODY_MAX){toast('图片太大，换一张小一点的');return;}sendPhoneFriendBody(id,body);});}
function phoneFriendGroupSendImage(gid){const p=$('#pfgpanel');if(p)p.classList.remove('show');pickFile('image/*',async f=>{let src;try{src=await compress(f,620,.68);}catch(e){try{src=await readAsDataURL(f);}catch(_){toast('图片读取失败');return;}}let body=pfImagePack(src);if(!body||body.length>PHONE_FRIEND_BODY_MAX){try{src=await compress(f,420,.58);body=pfImagePack(src);}catch(_){body='';}}if(!body||body.length>PHONE_FRIEND_BODY_MAX){toast('图片太大，换一张小一点的');return;}sendPhoneFriendGroupBody(gid,body);});}
function phoneFriendGroupPatModal(gid){const p=phoneFriendState(),g=pfGroupById(gid)||{members:[]},ids=['me'].concat(pfGroupMemberIds(g));const rows=ids.map(id=>{const me=id==='me',tid=me?p.id:id,f=me?null:phoneFriendById(id),nm=me?(S.me.name||'我'):(pfNameById(id)||id),avh=me?av(S.me.avatar,'sm'):pfAvatarHTML(f||{phone_id:id,display_name:nm},'sm');return `<div class="it" onclick="phoneFriendGroupPat('${gid}','${tid}')">${avh}<span style="flex:1">${esc(nm)}${me?'（我）':''}</span><span class="v">拍一拍</span></div>`;}).join('');
  const panel=$('#pfgpanel');if(panel)panel.classList.remove('show');openModal(`<h3>拍一拍</h3><div class="hint">会作为群消息发出去，群里所有人都能看见。</div><div class="section">${rows}</div><button class="btn g" style="margin-top:10px" onclick="closeModal()">取消</button>`);}
let _pfLastPat=null;
function phoneFriendGroupPat(gid,targetId){targetId=(''+(targetId||'')).toUpperCase();const key=gid+'|'+targetId,now=Date.now();if(_pfLastPat&&_pfLastPat.key===key&&now-_pfLastPat.t<900)return;_pfLastPat={key,t:now};const targetName=pfNameById(targetId)||targetId;closeModal();sendPhoneFriendGroupBody(gid,pfPack({type:'pat',targetId,targetName,fromName:S.me.name||'我'}));}
/* 她说真人好友这边「聊天框和角色的那种会看着舒服一点，功能不会在聊天框的上面，
   而是在聊天框的下面弹出来，跟那个微信角色的一样就行」——所以这里和微信角色、
   好友群聊共用同一套 chat-tools-panel（表情和功能各一页），功能项还是好友自己的。 */
function pfPanelHTML(id,local){
  const panelId=local?local.panelId:'pfpanel',stk=S.me.stickers||[];
  const image=local?local.image:`phoneFriendSendImage('${id}')`;
  const transfer=local?local.transfer:`document.getElementById('pfpanel').classList.remove('show');phoneFriendTransferModal('${id}','transfer')`;
  const redpacket=local?local.redpacket:`document.getElementById('pfpanel').classList.remove('show');phoneFriendTransferModal('${id}','redpacket')`;
  const sendSticker=local?local.sticker:i=>`phoneFriendSendSticker('${id}',${i})`;
  return `<div class="panel chat-tools-panel group-chat-tools" id="${panelId}" data-page="fn"><div class="chat-panel-pane chat-function-pane on"><div class="chat-function-viewport"><section class="chat-function-page"><button type="button" class="it" onclick="${image}"><span class="b">${svgIc('image',26,'currentColor')}</span><span>相册</span></button><button type="button" class="it" onclick="${transfer}"><span class="b">${svgIc('money',26,'currentColor')}</span><span>转账</span></button><button type="button" class="it" onclick="${redpacket}"><span class="b">${svgIc('redpacket',26,'currentColor')}</span><span>红包</span></button><button type="button" class="it" onclick="addSticker()"><span class="b">${svgIc('smile',26,'currentColor')}</span><span>添加表情</span></button><button type="button" class="it" onclick="openStickerBatchImport()"><span class="b">${svgIc('image',26,'currentColor')}</span><span>批量添加</span></button></section></div></div><div class="chat-panel-pane chat-emoji-pane"><div class="ppage"><div class="estk">${stk.map((s,i)=>`<div class="s" onclick="${sendSticker(i)}"><span class="x" onclick="event.stopPropagation();pfDeleteSticker(${i},'${panelId}')">×</span>${stickerImageHTML(s.img)}<small>${esc(s.meaning||'')}</small></div>`).join('')||'<div style="color:#777;font-size:12px;padding:8px">还没有自定义表情，点加号里的「添加表情」上传</div>'}</div></div></div></div>`;}
function pfGroupPanelHTML(gid){const stk=S.me.stickers||[];return `<div class="panel chat-tools-panel group-chat-tools" id="pfgpanel" data-page="fn"><div class="chat-panel-pane chat-function-pane on"><div class="chat-function-viewport"><section class="chat-function-page"><button type="button" class="it" onclick="phoneFriendGroupSendImage('${gid}')"><span class="b">${svgIc('image',26,'currentColor')}</span><span>相册</span></button><button type="button" class="it" onclick="document.getElementById('pfgpanel').classList.remove('show');phoneFriendGroupTransferModal('${gid}','transfer')"><span class="b">${svgIc('money',26,'currentColor')}</span><span>转账</span></button><button type="button" class="it" onclick="document.getElementById('pfgpanel').classList.remove('show');phoneFriendGroupTransferModal('${gid}','redpacket')"><span class="b">${svgIc('redpacket',26,'currentColor')}</span><span>红包</span></button><button type="button" class="it" onclick="phoneFriendGroupPatModal('${gid}')"><span class="b" style="font-size:24px">↟</span><span>拍一拍</span></button><button type="button" class="it" onclick="addSticker()"><span class="b">${svgIc('smile',26,'currentColor')}</span><span>添加表情</span></button><button type="button" class="it" onclick="openStickerBatchImport()"><span class="b">${svgIc('image',26,'currentColor')}</span><span>批量添加</span></button></section></div></div><div class="chat-panel-pane chat-emoji-pane"><div class="ppage"><div class="estk">${stk.map((s,i)=>`<div class="s" onclick="phoneFriendGroupSendSticker('${gid}',${i})"><span class="x" onclick="event.stopPropagation();pfDeleteSticker(${i},'pfgpanel')">×</span>${stickerImageHTML(s.img)}<small>${esc(s.meaning||'')}</small></div>`).join('')||'<div style="color:#777;font-size:12px;padding:8px">还没有自定义表情，点加号里的「添加表情」上传</div>'}</div></div></div></div>`;}
// 真人群转账可以指定收款人（payTo）：只有那个人能点收款，别人看到「转账给X」
function pfGroupTransferOpts(m,p,me,done){const to=String(p.payTo||'').toUpperCase(),forMe=!me&&(!to||to===String(phoneFriendState().id||'').toUpperCase()),toName=to&&!forMe?(p.payToName||pfNameById(to)||'群成员'):'';return {me,received:done,amount:p.amount,note:p.note,toName,click:forMe&&!done?`pfReceivePay('${m.id}')`:''};}
function pfBubblePart(m,me,bstyle){if(m&&m.recalled)return `<div class="bubble recalled">已撤回一条消息</div>`;const p=pfMsgPayload(m);if(!p){if(String(m.text||'').indexOf('[PF|')===0)return bubbleSingleHTML('[消息]','',bstyle,me);/* 别人@我的消息和普通消息一样是灰色气泡（@我的提醒照常） */return bubbleSingleHTML(m.text,'',bstyle,me);}
  if(p.type==='shopshare'&&typeof NorthMarketBusiness!=='undefined')return NorthMarketBusiness.shareCard(p.shopShare);if(p.type==='text')return bubbleSingleHTML(p.text||'','',bstyle,me);
  if(p.type==='pat')return bubbleSingleHTML(pfPatText(m,p),'',bstyle,me);
  if(p.type==='game_room_invite'){const g=mgrGame(p.game);return `<div class="card" style="width:250px;background:linear-gradient(145deg,#172033,#251f38);border:1px solid #4b5a78;box-shadow:0 8px 20px rgba(0,0,0,.22)" onclick="event.stopPropagation();openMixedGameRoom('${p.roomId}')"><div style="padding:13px"><div style="font-size:11px;color:#aeb9d4;margin-bottom:6px">${svgIc('dice',13,'#aeb9d4')} 多人游戏房间</div><div style="font-size:16px;color:#fff;font-weight:700">${esc(p.title||((g.e||'')+' '+g.n))}</div><div style="font-size:12px;color:#a9b1c5;line-height:1.6;margin-top:7px">房主：${esc(p.hostName||'小手机好友')}<br>等待所有真人玩家准备</div></div><div class="cfoot" style="color:#9fb0d8;background:rgba(255,255,255,.06)">点击进入房间</div></div>`;}
  if(p.type==='group_invite'){const st=m.inviteStatus||'',done=st==='accepted'||st==='declined';return `<div class="card" style="width:250px;background:linear-gradient(145deg,#291d34,#1c2636);border:1px solid #51415f" ${done||me?'':`onclick="event.stopPropagation()"`}><div style="padding:13px"><div style="font-size:11px;color:#d9b8ff;margin-bottom:6px">${svgIc('users',13,'#d9b8ff')} 小手机群聊邀请</div><div style="font-size:16px;color:#fff;font-weight:700">${esc(p.groupName||'小手机群聊')}</div><div style="font-size:12px;color:#b8b0c6;line-height:1.6;margin-top:7px">${me?'已发送邀请':'邀请人：'+esc(p.inviterName||'小手机好友')}</div>${(!me&&!done)?`<div style="display:flex;gap:8px;margin-top:12px"><button class="minibtn" style="background:#07c160;color:#fff" onclick="event.stopPropagation();pfGroupInviteAccept('${m.id}','${p.inviteId}',true)">同意</button><button class="minibtn" onclick="event.stopPropagation();pfGroupInviteAccept('${m.id}','${p.inviteId}',false)">拒绝</button></div>`:st?`<div style="font-size:12px;color:#9ea0aa;margin-top:10px">${st==='accepted'?'已同意':'已拒绝'}</div>`:''}</div><div class="cfoot" style="color:#bda8d8;background:rgba(255,255,255,.06)">群聊邀请</div></div>`;}
  if(p.type==='game_room_ready'||p.type==='game_room_start'||p.type==='game_room_chat')return bubbleSingleHTML(pfMsgPreview(m),'',bstyle,me);
  /* 兜一层：修复之前已经发出去的那些消息里存的是 idb: 引用，
     在她自己这台机器上还能从图库里取出来显示 */
  if(p.type==='sticker'){const stk=storedImageDisplaySource(p.img);
    return `<div class="stickermsg">${isImg(stk)?`<img src="${stk}">`:''}${p.meaning?`<div class="stkm">${esc(p.meaning)}</div>`:''}${!me?`<button class="minibtn pfcollect" onclick="event.stopPropagation();pfSaveSticker('${m.id}')">收藏</button>`:''}</div>`;}
  if(p.type==='voice')return bubbleSingleHTML('◖ )))  '+(p.text||'语音消息'),'group-voice-bubble',bstyle,me);
  if(p.type==='image')return `<div class="imagemsg" onclick="event.stopPropagation();${p.img?`viewImg('${p.img||''}')`:''}">${isImg(p.img)?`<img src="${p.img}">`:(p.cleaned?'[图片缓存已清理]':'[图片]')}</div>`;
  if(p.type==='transfer'&&m&&m.to){const view=pfTransferView(m);
    if(view)return payCard('t',view,pfMsgIsMine(m),PF_CID_PREFIX+pfMsgFriendId(m));}
  if(p.type==='redpacket'&&pfRpLucky(p)){const st=pfRpState(m,p);return rpCardHTML({me,opened:me?st.done:!!(st.mine||st.done),note:p.note,status:st.mine&&!me?'已领取':st.done?'已被领完':'',click:`redpOpen('pf','','${m.id}')`});}
  if(p.type==='redpacket'){const done=!!m.received,byMe=String(m.receivedBy||'').toUpperCase()===String(phoneFriendState().id||'').toUpperCase(),grp=!m.to,status=done?(me?(grp?'已被领完':'已被领取'):(byMe||!grp?'已领取':'已被领完')):'';
    return rpCardHTML({me,opened:done,note:p.note,status,click:`redpOpen('pf','','${m.id}')`});}
  if(p.type==='transfer'){const done=!!m.received;return groupTransferCardHTML(pfGroupTransferOpts(m,p,me,done));}
  return bubbleSingleHTML(pfMsgPreview(m),'',bstyle,me);}
function pfPatName(id,fallback){const p=phoneFriendState();id=(''+(id||'')).toUpperCase();if(id&&id===p.id)return '你';return (id&&pfNameById(id))||fallback||'成员';}
function pfPatSuffix(m,pl){const p=phoneFriendState(),fromId=String(m&&m.from||'').toUpperCase(),targetId=String(pl&&pl.targetId||'').toUpperCase(),raw=String(S.me&&S.me.wxPatText||'').trim();if(!raw||targetId!==p.id||fromId===p.id)return '';return raw.startsWith('的')||/^[，。！？、；：,.!?;:]/.test(raw)?raw:'的'+raw;}
function pfPatText(m,pl){pl=pl||pfMsgPayload(m)||{};const from=pfPatName(m&&m.from,pl.fromName),target=pfPatName(pl.targetId,pl.targetName);return from+'拍了拍'+target+pfPatSuffix(m,pl);}
function pfPatRow(m){return `<div class="pfpat">${esc(pfPatText(m))}</div>`;}
function pfRecalledRow(){return '<div class="pfrecalled">已撤回一条消息</div>';}
function pfReceivePay(mid,quiet){const p=phoneFriendState();let found=null,kind='friend',name='小手机好友';
  Object.keys(p.messages||{}).some(id=>{const m=pfMsgList(p.messages,id).find(x=>x.id===mid);if(m){const f=phoneFriendById(id);found=m;name=f?pfFriendDisplayName(f):id;return true;}return false;});
  if(!found)Object.keys(p.groupMessages||{}).some(gid=>{const m=pfMsgList(p.groupMessages,gid).find(x=>x.id===mid);if(m){found=m;kind='group';name=pfNameById(m.from)||'群成员';return true;}return false;});
  const pay=found&&pfMsgPayload(found);if(!found||!pay||found.received||!(pay.type==='transfer'||pay.type==='redpacket'))return;if(pay.payTo&&String(pay.payTo).toUpperCase()!==String(p.id||'').toUpperCase()){toast('这笔转账不是给你的');return;}found.received=true;found.receivedBy=p.id;addBill('in',+pay.amount||0,'收到 '+name+' 的'+(pay.type==='redpacket'?'红包':'转账'));save();render();if(!quiet)toast('已收款 +¥'+(+pay.amount||0).toFixed(2));
  if(!String(found.id||'').startsWith('local_'))pfRpc('phone_friend_mark_received',{p_phone_id:p.id,p_secret:p.secret,p_message_id:found.id},20000).then(()=>phoneFriendSync(true)).catch(e=>{toast((e&&e.message)||'领取回执同步失败');});}
function pfSaveSticker(mid){const p=phoneFriendState();let found=null;Object.keys(p.messages||{}).some(id=>{found=pfMsgList(p.messages,id).find(x=>x.id===mid);return !!found;});if(!found)Object.keys(p.groupMessages||{}).some(gid=>{found=pfMsgList(p.groupMessages,gid).find(x=>x.id===mid);return !!found;});const pl=found&&pfMsgPayload(found);if(!pl||pl.type!=='sticker'||!pl.img){toast('这个表情收藏不了');return;}S.me.stickers=S.me.stickers||[];if(S.me.stickers.some(s=>s.img===pl.img)){toast('已经收藏过啦');return;}S.me.stickers.push({img:pl.img,meaning:pl.meaning||''});save();toast('已收藏到我的表情');}
/* 点气泡弹出消息操作。真人好友的气泡以前没有任何点击入口，撤回只能靠时间戳旁边那颗小按钮，找不到就等于功能不存在；
   气泡内的「收藏」「撤回」早就写着 event.stopPropagation()，本来就是按"外层有这层菜单"设计的，这里把缺的那一层补回来。 */
function pfMsgMenu(mid,scope,key){
  if(String(mid||'').startsWith('pf-receipt:'))return;
  const p=phoneFriendState(),list=scope==='group'?pfMsgList(p.groupMessages,key):pfMsgList(p.messages,key),m=list.find(x=>x.id===mid);
  if(!m||m.recalled)return;
  const me=m.from===p.id,pl=pfMsgPayload(m),pending=String(mid||'').startsWith('local_');
  const text=pl?(pl.type==='text'?String(pl.text||''):''):String(m.text||'');
  const canSticker=!me&&pl&&pl.type==='sticker'&&pl.img;
  openModal(`<h3>消息操作</h3>
    ${text?`<button class="btn g" style="margin-bottom:8px" onclick="pfCopyMsgText('${mid}','${scope}','${key}')">复制文字</button>`:''}
    ${canSticker?`<button class="btn g" style="margin-bottom:8px" onclick="closeModal();pfSaveSticker('${mid}')">收藏这个表情</button>`:''}
    ${me?`<button class="btn d" style="margin-bottom:8px" onclick="closeModal();phoneFriendRecallMessage('${mid}','${scope}','${key}')">撤回这条消息</button>`:''}
    ${me&&pending?`<div class="hint" style="margin:-4px 0 8px">这条还在发送，要等它同步到云端才能撤回。</div>`:''}
    <button class="btn g" onclick="closeModal()">取消</button>`);
}
function pfCopyMsgText(mid,scope,key){const p=phoneFriendState(),list=scope==='group'?pfMsgList(p.groupMessages,key):pfMsgList(p.messages,key),m=list.find(x=>x.id===mid);if(!m)return;const pl=pfMsgPayload(m),text=pl?(pl.type==='text'?String(pl.text||''):''):String(m.text||'');if(!text){toast('这条没有可复制的文字');return;}closeModal();Promise.resolve(copyTextCompat(text)).then(ok=>toast(ok?'已复制':'复制失败，请长按手动选择'));}
async function phoneFriendRecallMessage(mid,scope,gidOrId){const p=phoneFriendState();let found=null;if(scope==='group'){found=pfMsgList(p.groupMessages,gidOrId).find(x=>x.id===mid);}else{found=pfMsgList(p.messages,gidOrId).find(x=>x.id===mid);}
  if(!found||found.from!==p.id||found.recalled)return;if(String(mid||'').startsWith('local_')){toast('消息还在发送，稍后再撤回');return;}if(!await uiConfirm('撤回这条小手机消息？'))return;found.recalled=true;found.text='';save();render();
  pfRpc('phone_friend_recall_message',{p_phone_id:p.id,p_secret:p.secret,p_message_id:mid},25000).then(()=>phoneFriendSync(true)).catch(e=>toast(e.message||'云端撤回失败'));}
let _pfAtTimer=null;
function pfAtStart(ev,gid,id){try{ev.preventDefault();ev.stopPropagation();}catch(_){}clearTimeout(_pfAtTimer);_pfAtTimer=setTimeout(()=>{const ta=$('#pfg_input'),nm=pfNameById(id)||id;if(ta){ta.value=(ta.value||'')+'@'+nm+' ';ta.focus();}toast('@'+nm);},460);}
function pfAtEnd(){clearTimeout(_pfAtTimer);_pfAtTimer=null;}
let _pfTapLast=null;
//@@ web
function pfGroupAvatarTap(ev,gid,id){try{ev.preventDefault();ev.stopPropagation();}catch(_){}const now=Date.now(),key=gid+'|'+((''+id).toUpperCase());if(_pfTapLast&&_pfTapLast.key===key&&now-_pfTapLast.t<340){_pfTapLast=null;pfAtEnd();phoneFriendGroupPat(gid,id);return;}_pfTapLast={key,t:now};pfAtEnd();}
//@@ private
function pfGroupAvatarTap(ev,gid,id){try{ev.preventDefault();ev.stopPropagation();}catch(_){}const now=Date.now(),key=gid+'|'+((''+id).toUpperCase());if(_pfTapLast&&_pfTapLast.key===key&&now-_pfTapLast.t<341){_pfTapLast=null;pfAtEnd();phoneFriendGroupPat(gid,id);return;}_pfTapLast={key,t:now};pfAtEnd();}
//@@ end
function pfGroupAvatarDouble(ev,gid,id){try{ev.preventDefault();ev.stopPropagation();}catch(_){}pfAtEnd();_pfTapLast=null;phoneFriendGroupPat(gid,id);}
/* 授权只由后台明确移出；网页版本更新和服务故障不能让现有用户退出。 */
if(window.NorthLicense)window.NorthLicense.init({baseUrl:GATE_URL,apiKey:GATE_KEY,epoch:SHARE_EPOCH,endpoints:[
  {id:'primary',baseUrl:GATE_URL,apiKey:GATE_KEY},
  {id:'license-failover',baseUrl:LICENSE_FAILOVER_URL,apiKey:LICENSE_FAILOVER_KEY},
]});
function gateOK(){if(NORTH_PREVIEW)return true;if(!SHARE_GATE)return true;try{
//@@ private
  if(window.NorthPrivateDeviceSyncClient&&NorthPrivateDeviceSyncClient.gateAllowed())return true;
//@@ end
  if(window.NorthLicense&&NorthLicense.session())return true;
  return localStorage.getItem('yibei_unlocked')===String(SHARE_EPOCH);
}catch(e){return false;}}
//@@ web
const APP_VER='v1991 · 五子棋落子与结算、温度开关和主副模型思考测试';
//@@ private
const APP_VER='v1951 · 手动更新与重生成、拉黑追联修复';
//@@ end
const VOICE_MAX_CHARS=300;
const VOICE_MAX_SECONDS=60;
const VOICE_AUDIO_TTL_MS=24*60*60*1000;
const DEFAULT_TTS_VOICE='male-qn-qingse';
function defState(){return{
  settings:{
    chat:{base:'https://vg.v1api.cc/v1',key:'',model:'gpt-4o-mini',temp:0.8,maxTokens:4096,offlineMaxTokens:4096,letterMaxTokens:4096,callMaxTokens:4096},chatRoutes:[],chatRouteActive:0,ttsRoutes:[],ttsRouteActive:0,
    aux:{base:'',key:'',model:''},
    search:{mode:'jina',base:'https://s.jina.ai',key:'',model:''},
    vision:{base:'',key:'',model:''},
hist:12, histUnit:'rounds', timeAware:true, timeZone:'', memoryFreq:1, onlineMemoryRecall:4, onlineSummaryRecall:4, onlineRecallTotal:6, replyDelay:2, sound:true, incomingRing:'default', incomingRingSongId:'', showMoodTag:true, roleMomentImages:true, web:{enabled:false}, summaryRounds:16, summaryModel:'main', offSummaryModel:'main', offlineWechatLive:true, proactiveIdleMin:0, callProb:35, callSilentMin:3, callPace:1, videoVisionIntervalMin:0, videoVisionMaxPerCall:6, screenShareRealtimeVision:false, screenShareSpeechVision:false, manualReply:true, initiative:true, personaGuard:true,
    voiceAuto:true, voiceProgressive:false, tts:{base:'',key:'',model:'',voice:''}, stt:{base:'',key:'',model:'',relay:false}, imgGen:false, imgModel:'gpt-image-2', imgBase:'', imgKey:''
  },
  me:{name:'我',wxid:'wx_'+Math.random().toString(36).slice(2,9),avatar:'🐱',signature:'这个人很懒，什么都没写～',persona:'',city:'',age:18,adultConsent:true,balance:520.00,bills:[],momentCover:'',lockBg:'',uiMaterial:'glass',appIconPack:'black',locked:true,lockNotes:[],status:'',place:'',battery:null,charging:false,onlineMode:'auto',steps:0,stepDate:stepDayKey(),sleep:{active:null,records:[]},appUsage:{date:'',used:{},bonus:{}}},
  worldbook:[],
  worldbookCategories:[],
  contacts:[],
  messages:{},
  moments:[],
  alarms:[],
  groups:[],
  couple:null,
  weather:null,
  spy:{},
  offline:{},
  offlineFocus:null,
  cohabitation:{enabled:false,paused:true,cid:'',homes:{}},
  cinema:{selectedCid:'',settings:{danmaku:true,autoComment:true,autoVision:false,voiceComment:false,chatPanelHeight:104,readerPaneHeight:0,replyCount:1,companionMode:'soft',autoLimit:4},sessions:[],library:[],progress:{}},
  shop:{cart:[],results:[],q:'',orders:[],cs:{msgs:[]},co:{on:false,cid:null,pace:'slow',feed:[],hisPending:[],myPending:[],lastActTs:0}},
  food:{cart:[],results:[],q:''},
  calendar:[],
  x:{profile:{handle:'@yibei_0414',bio:'做一只无忧无虑的小猫～',fans:328,following:12,cover:'',netCommentTone:'mixed',netCommentCustomOn:false,netCommentCustom:''},tweets:[],dms:[],following:[],blocked:[],circle:{},users:{}},
  friendRequests:[],
  friendDiscovery:{enabled:false,freq:180,max:2,today:'',n:0,nextAt:0},
  mail:[],
  phoneapp:{tab:'recents',line:'main',aliasNum:'',recents:[],sms:{},read:{},contacts:[],voicemail:[],favorites:[],blocked:{},keypad:'',rolePhones:{},roleAvatars:{},regions:{},aliasThreads:{},simCall:null,trash:[],stranger:{enabled:false,freq:60,max:3,today:'',n:0,nextAt:0,smsEnabled:false,smsFreq:90,smsMax:3,smsToday:'',smsN:0,smsNextAt:0}},
  _proactiveDone:{},
  _proactiveCount:{},
  _mailCount:{},
  _rolePushReceipts:[]
};}
const CORE_IDB_KEY='__core_state',RECOVERY_IDB_KEY='__recovery_state',RECOVERY_HISTORY_IDB_KEY='__recovery_history_state',CORE_INLINE_LIMIT=3.5*1024*1024;
let _bootFreshInstall=false;
//@@ web
let _coreBootRef=null,_coreOverflowMode=false,_coreMirrorWrite=Promise.resolve(true),_coreQueuedSave=null,_coreLogicalBytes=0,_coreSavePending=false,_coreFailureAt=0,_appBootFinished=false,_recoverySnapshotAt=0,_recoverySnapshotWrite=Promise.resolve(true),_androidOrphanCoreProbe=false,_idbOpenFailure='';
//@@ private
let _coreBootRef=null,_coreOverflowMode=false,_coreMirrorWrite=Promise.resolve(true),_coreQueuedSave=null,_coreLogicalBytes=0,_coreSavePending=false,_coreFailureAt=0,_appBootFinished=false,_recoverySnapshotAt=0,_recoverySnapshotWrite=Promise.resolve(true),_androidOrphanCoreProbe=false;
//@@ end
let S=load();
function normalizeLoadedState(){try{S.me=S.me||{};S.me.uiMaterial='glass';if(!['blue','pink','gray','black'].includes(S.me.appIconPack))S.me.appIconPack='black';S.me.theme='';if(typeof S.me.locked!=='boolean')S.me.locked=true;if(!Array.isArray(S.me.lockNotes))S.me.lockNotes=[];}catch(_){}
  try{S.settings=S.settings||{};if(!Object.prototype.hasOwnProperty.call(S.settings,'videoVisionIntervalMin')){const legacy=Number(S.settings.videoVisionIntervalSec);S.settings.videoVisionIntervalMin=Number.isFinite(legacy)?(legacy<=0?0:Math.max(1,Math.min(60,Math.round(legacy/60)))):0;}delete S.settings.videoVisionIntervalSec;}catch(_){}
  try{S.settings=S.settings||{};if(!S.settings.initiativeSchedulerV2){(S.contacts||[]).forEach(c=>{if(c)delete c._initiative;});S._proactiveCount={};S.settings.initiativeSchedulerV2=1;}}catch(_){}
  try{S.settings=S.settings||{};if(!S.settings.initiativeSchedulerV3){(S.contacts||[]).forEach(c=>{if(c)delete c._initiative;});S._proactiveCount={};S.settings.initiativeSchedulerV3=1;}}catch(_){}
  try{S.settings=S.settings||{};if(!S.settings.proactiveIdlePerRoleV1){const legacy=Math.max(0,Math.min(1440,Number(S.settings.proactiveIdleMin)||0));(S.contacts||[]).forEach(c=>{if(!c)return;c.proactive=c.proactive||{enabled:false,start:9,end:23,times:2};if(c.proactive.idleMin==null)c.proactive.idleMin=legacy;});S.settings.proactiveIdlePerRoleV1=1;}}catch(_){}
  try{S.settings=S.settings||{};if(!S.settings.roleAutonomyV1){delete S.settings.humanLike;delete S.settings.currentActivity;if(S.settings.callProb!=null)S.settings.callProb=Math.max(0,Math.min(100,+S.settings.callProb||0));if(S.couple)delete S.couple.extremeLove;(S.contacts||[]).forEach(c=>{if(!c)return;delete c.traits;delete c.power;delete c.affection;delete c.affectionLocked;delete c.mood;delete c.moodVal;delete c.moodAt;delete c.coldUntil;delete c.emotionTailUntil;delete c.emotionTailReason;delete c._dialogueEmotion;delete c.suspicion;delete c._currentActivity;delete c._esc;});S.settings.roleAutonomyV1=1;}}catch(_){}
  try{repairRunawaySummaries();}catch(_){}
  // 把旧的默认绘图模型切到更适合日常照片的新默认；如果用户自己填了别的名字，就尊重原设置
  try{if(S.settings&&!S.settings.imgModelV3){if(!S.settings.imgModel||S.settings.imgModel==='gpt-4o-image')S.settings.imgModel='gpt-image-2';S.settings.imgModelV3=1;}}catch(_){}}
normalizeLoadedState();
function mergeStateData(d,opt){const n=Object.assign(defState(),d||{});if(opt&&opt.keepPhoneFriend){const old=S&&S.me&&S.me.phoneFriend,has=d&&d.me&&d.me.phoneFriend&&d.me.phoneFriend.id;if(old&&!has){n.me=n.me||{};n.me.phoneFriend=old;}if(n.messages&&n.messages.__idb==='messages'&&S.messages&&!S.messages.__idb)n.messages=S.messages;}return n;}
//@@ private
// PRIVATE_ACCOUNT_BOOT_IDENTITY_V2: load() runs before the later account UI let.
// A TDZ exception must not skip the immutable native bootstrap identity.
function privateAccountDataIdentity(){
  let active='';
  try{if(typeof _privatePhoneAccount!=='undefined'&&_privatePhoneAccount.loaded)active=_privatePhoneAccount.loggedIn?String(_privatePhoneAccount.userId||''):'guest';}catch(_){}
  if(!active){const account=window.__SMALL_PHONE_NATIVE_ACCOUNT__||window.__SMALL_PHONE_ACCOUNT__||window.__SMALL_PHONE_MAC_ACCOUNT__;active=String(account&&account.userId||'guest');}
  const identity=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(active)?active.toLowerCase():'guest';
  try{if(typeof _privateNativeCoreHeads!=='undefined')for(const key of _privateNativeCoreHeads.keys())if(String(key).endsWith('|json')&&!String(key).startsWith(identity+'|'))_privateNativeCoreHeads.delete(key);}catch(_){}
  try{if(typeof _privateCoreBootConflict!=='undefined'&&_privateCoreBootConflict&&_privateCoreBootConflict.owner!==identity)_privateCoreBootConflict=null;}catch(_){}
  return identity;
}
function privateAccountLegacyIdentity(){const value=window.__SMALL_PHONE_LEGACY_OWNER__;return typeof value==='string'?value:value&&value.userId||'guest';}
function privateAccountStateIdentity(){try{if(S&&S._deviceSyncOwner)return String(S._deviceSyncOwner);}catch(_){}return privateAccountDataIdentity();}
function privateAccountAutonomyAllowed(){return window.__SMALL_PHONE_ACCOUNT_SYNC__!==true||!!(window.NorthPrivateDeviceSyncClient&&NorthPrivateDeviceSyncClient.backgroundAllowed());}
function privateAccountStorageReady(){return !window.__SMALL_PHONE_NATIVE_ACCOUNT__||window.__SMALL_PHONE_NATIVE_ACCOUNT__.storageReady!==false;}
function privateAccountShellMatches(data){if(window.__SMALL_PHONE_ACCOUNT_SYNC__!==true||window.__SMALL_PHONE_MAC__===true)return true;const active=privateAccountDataIdentity(),stored=String(data&&data._deviceSyncOwner||'');return stored?stored===active:privateAccountLegacyIdentity()===active;}
//@@ end
function load(){
//@@ web
if(NORTH_RESCUE_SLOT&&!NORTH_PREVIEW){
  // The selected archive is always in its own database. Never seed over a failed read.
  _coreBootRef={ver:1,savedAt:0,recovery:true};
  _coreOverflowMode=true;
  return mergeStateData(coreBootShell(0));
}
//@@ private
if(!privateAccountStorageReady()){_coreBootRef={ver:1,savedAt:0,sourceBlocked:true};_coreOverflowMode=true;return mergeStateData(coreBootShell(0));}
//@@ end
if(NORTH_PREVIEW){const s=previewSeed(NORTH_PREVIEW_PARAMS);if(String(NORTH_PREVIEW_PARAMS).includes('restrictedapps')){s.couple=s.couple||{};s.couple.locks={moments:{preview:true},douyin:{preview:true},music:{preview:true},cinema:{preview:true},browser:{preview:true},games:{preview:true}};}return s;}let raw=null;try{raw=localStorage.getItem(KEY);if(!raw){
//@@ private
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true){_coreBootRef={ver:1,savedAt:0,discover:true};_coreOverflowMode=true;return mergeStateData(coreBootShell(0));}
//@@ end
if(NORTH_ANDROID)_androidOrphanCoreProbe=true;return seed();}const v=JSON.parse(raw);
//@@ private
if(!privateAccountShellMatches(v)){_coreBootRef={ver:1,savedAt:0,accountSwitch:true};_coreOverflowMode=true;const initial=mergeStateData(coreBootShell(0));initial._deviceSyncOwner=privateAccountDataIdentity();return initial;}
//@@ end
if(v&&v.settings){
//@@ private
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&!v.__coreIdb){_coreBootRef={ver:1,savedAt:+v._persistedAt||0,inlineJSON:raw};_coreOverflowMode=true;}
//@@ end
if(v.__coreIdb){_coreBootRef=v.__coreIdb;_coreOverflowMode=true;}return mergeStateData(v);}}catch(e){}if(raw){_coreBootRef={ver:1,savedAt:0,recovery:true};_coreOverflowMode=true;return mergeStateData(coreBootShell(0));}if(NORTH_ANDROID)_androidOrphanCoreProbe=true;return seed();}
let _bootImagesPromise=null;
let _saveTimer=null,_saveIdleHandle=0,_savePending=false,_saveLast=0,_saveOkLast=0;
const PRIVATE_NATIVE_SAVE_GAP_MS=15000;
//@@ web
const WECHAT_TAIL_KEY=northArchiveName('yibei_wechat_tail_v1');
const TASK_DAILY_JOURNAL_KEY=northArchiveName('yibei_task_daily_v1');
const SOCIAL_DAILY_JOURNAL_KEY=northArchiveName('yibei_social_daily_v1');
let _socialDailyJournalStamp='';
//@@ private
const WECHAT_TAIL_KEY='yibei_wechat_tail_v1';
//@@ end
function isQuotaError(e){const n=(e&&e.name||'')+' '+(e&&e.message||'');return /quota|storage|exceeded|full/i.test(n);}
function storedTextBytes(v){v=String(v||'');try{return new Blob([v]).size;}catch(_){try{return unescape(encodeURIComponent(v)).length;}catch(__){return v.length*2;}}}
function recoveryStateStats(d){d=d&&typeof d==='object'?d:{};const accounts=Math.max(1,Array.isArray(d.me&&d.me.accounts)?d.me.accounts.length:0),contacts=Array.isArray(d.contacts)?d.contacts.filter(c=>c&&!c.deleted).length:0,moments=Array.isArray(d.moments)?d.moments.length:0,groups=Array.isArray(d.groups)?d.groups.length:0;let messages=0,memories=0;const ms=d.messages&&typeof d.messages==='object'?d.messages:{};Object.keys(ms).forEach(k=>{if(Array.isArray(ms[k]))messages+=ms[k].length;});(d.contacts||[]).forEach(c=>{if(!c)return;messages+=Array.isArray(c.mail)?c.mail.length:0;memories+=(Array.isArray(c.memory)?c.memory.length:0)+(Array.isArray(c.summaries)?c.summaries.length:0);Object.values(c._accountMemory||{}).forEach(x=>{memories+=Array.isArray(x)?x.length:0;});Object.values(c._accountSummaries||{}).forEach(x=>{memories+=Array.isArray(x)?x.length:0;});(Array.isArray(c.aiMemoryImports)?c.aiMemoryImports:[]).forEach(x=>{memories+=Array.isArray(x&&x.chunks)?x.chunks.length:0;});});const pf=d.me&&d.me.phoneFriend||{};[pf.messages,pf.groupMessages].forEach(store=>{if(!store||typeof store!=='object')return;Object.keys(store).forEach(k=>{if(Array.isArray(store[k]))messages+=store[k].length;});});const score=accounts*40+contacts*140+messages*3+memories*12+moments*5+groups*20;return {accounts,contacts,messages,memories,moments,groups,score};}
function recoveryStateMeaningful(st){return !!(st&&(st.accounts>1||st.contacts||st.messages||st.memories||st.moments||st.groups));}
//@@ web
function queueRecoverySnapshot(json,savedAt,force){savedAt=+savedAt||Date.now();if(!force&&_recoverySnapshotAt&&savedAt-_recoverySnapshotAt<300000)return _recoverySnapshotWrite;let data;try{data=JSON.parse(json);}catch(_){return Promise.resolve(false);}const stats=recoveryStateStats(data);if(!recoveryStateMeaningful(stats))return Promise.resolve(false);_recoverySnapshotAt=savedAt;_recoverySnapshotWrite=_recoverySnapshotWrite.then(async()=>{const old=await imgGet(RECOVERY_IDB_KEY),oldSavedAt=+(old&&old.savedAt)||0,oldStats=old&&old.stats||null;if(old&&old.json&&oldSavedAt>savedAt)return false;if(old&&old.json&&oldStats&&recoveryStateMeaningful(oldStats)&&(+oldStats.score||0)>(+stats.score||0)){const history=await imgGet(RECOVERY_HISTORY_IDB_KEY),historyStats=history&&history.stats||null;if(!history||!history.json||!recoveryStateMeaningful(historyStats)||(+oldStats.score||0)>(+historyStats.score||0)||oldSavedAt>(+history.savedAt||0))await imgPut(RECOVERY_HISTORY_IDB_KEY,old);}await imgPut(RECOVERY_IDB_KEY,{ver:1,savedAt,json,stats});return true;}).catch(()=>false);return _recoverySnapshotWrite;}
function coreBootShell(savedAt){const d=defState();return {settings:d.settings,me:d.me,__coreIdb:{ver:1,savedAt:+savedAt||Date.now()},_fresh:false};}
//@@ private
function queueRecoverySnapshot(json,savedAt){savedAt=+savedAt||Date.now();if(_recoverySnapshotAt&&savedAt-_recoverySnapshotAt<300000)return _recoverySnapshotWrite;let data;try{data=JSON.parse(json);}catch(_){return Promise.resolve(false);}const owner=String(data._deviceSyncOwner||privateAccountDataIdentity()),stats=recoveryStateStats(data);if(!recoveryStateMeaningful(stats))return Promise.resolve(false);_recoverySnapshotAt=savedAt;_recoverySnapshotWrite=_recoverySnapshotWrite.then(async()=>{const old=await imgGet(RECOVERY_IDB_KEY),oldSavedAt=+(old&&old.savedAt)||0,oldStats=old&&old.stats||null;if(old&&old.json&&oldSavedAt>savedAt)return false;if(old&&old.json&&oldStats&&recoveryStateMeaningful(oldStats)&&(+oldStats.score||0)>(+stats.score||0)){const history=await imgGet(RECOVERY_HISTORY_IDB_KEY),historyStats=history&&history.stats||null;if(!history||!history.json||!recoveryStateMeaningful(historyStats)||(+oldStats.score||0)>(+historyStats.score||0)||oldSavedAt>(+history.savedAt||0))await imgPut(RECOVERY_HISTORY_IDB_KEY,old);}await imgPut(RECOVERY_IDB_KEY,{ver:1,savedAt,json,stats,owner});return true;}).catch(()=>false);return _recoverySnapshotWrite;}
function coreBootShell(savedAt){const d=defState();return {settings:d.settings,me:d.me,_deviceSyncOwner:privateAccountStateIdentity(),__coreIdb:{ver:1,savedAt:+savedAt||Date.now()},_fresh:false};}
//@@ end
function writeCoreBootShell(savedAt){localStorage.setItem(KEY,JSON.stringify(coreBootShell(savedAt)));_coreBootRef={ver:1,savedAt:+savedAt||Date.now()};}
function queueCoreMirror(json,savedAt,activateOverflow){_coreQueuedSave={json,savedAt,activateOverflow:!!activateOverflow};
//@@ private
  _coreQueuedSave.owner=privateAccountStateIdentity();
//@@ end
_coreLogicalBytes=storedTextBytes(json);if(_coreSavePending)return _coreMirrorWrite;_coreSavePending=true;
  _coreMirrorWrite=(async()=>{let ok=true;while(_coreQueuedSave){const job=_coreQueuedSave;_coreQueuedSave=null;try{
//@@ web
await imgPut(CORE_IDB_KEY,{ver:1,savedAt:job.savedAt,json:job.json});
//@@ private
await imgPut(CORE_IDB_KEY,{ver:1,savedAt:job.savedAt,json:job.json,owner:job.owner});
//@@ end
queueRecoverySnapshot(job.json,job.savedAt);if(job.activateOverflow||_coreOverflowMode){_coreOverflowMode=true;writeCoreBootShell(job.savedAt);}_saveOkLast=Date.now();_coreFailureAt=0;ok=true;}catch(e){ok=false;storageSaveFailure(e,true);}}_coreSavePending=false;return ok;})();return _coreMirrorWrite;}
function cancelScheduledSave(){if(_saveTimer){clearTimeout(_saveTimer);_saveTimer=null;}if(_saveIdleHandle&&typeof cancelIdleCallback==='function')try{cancelIdleCallback(_saveIdleHandle);}catch(_){}_saveIdleHandle=0;}
function saveNow(){try{const _a=(S.me&&S.me.accounts||[]).find(x=>x.id===(S.me&&S.me.active||'main'));if(_a){if(S.me.balance!=null)_a.balance=S.me.balance;if(S.me.bills)_a.bills=S.me.bills;}}catch(_){}
  cancelScheduledSave();_savePending=false;
//@@ web
  if(typeof window!=='undefined'&&window.__northBootReady===false&&!_appBootFinished)return false;
  if((_coreBootRef||(typeof _androidOrphanCoreProbe!=='undefined'&&_androidOrphanCoreProbe))&&!_appBootFinished)return true;
//@@ private
  if(_coreBootRef&&!_appBootFinished)return true;
//@@ end
  const savedAt=Date.now();musicManifestQueueSave(savedAt);let json;try{S._persistedAt=savedAt;json=northNativeTimedJSON(S,_imgReplacer,'core-save');}catch(e){storageSaveFailure(e,false);return false;}
  const bytes=storedTextBytes(json),nativeCore=privateNativeCoreStorageKey(CORE_IDB_KEY),overflow=nativeCore||_coreOverflowMode||bytes>CORE_INLINE_LIMIT;_coreLogicalBytes=bytes;_saveLast=savedAt;
  if(overflow){_coreOverflowMode=true;queueCoreMirror(json,savedAt,true);if(typeof privatePhoneCloudMarkDirty==='function')privatePhoneCloudMarkDirty(savedAt);return true;}
  try{localStorage.setItem(KEY,json);queueRecoverySnapshot(json,savedAt);_saveOkLast=savedAt;if(typeof privatePhoneCloudMarkDirty==='function')privatePhoneCloudMarkDirty(savedAt);return true;}catch(e){if(isQuotaError(e)){_coreOverflowMode=true;queueCoreMirror(json,savedAt,true);if(typeof privatePhoneCloudMarkDirty==='function')privatePhoneCloudMarkDirty(savedAt);if(Date.now()-_coreFailureAt>60000){_coreFailureAt=Date.now();toast('核心存档偏大，正在自动迁入大容量存储');}return true;}storageSaveFailure(e,false);return false;}}
function saveNowAsync(){const ok=saveNow();return _coreOverflowMode?_coreMirrorWrite.then(Boolean):Promise.resolve(ok);}
//@@ web
function save(delay){if(NORTH_PREVIEW)return true;socialDailyJournalWrite();_savePending=true;cancelScheduledSave();const requested=delay==null?350:Math.max(0,delay),native=privateNativeAppOn(),gap=native&&requested>0&&_saveLast?Math.max(0,PRIVATE_NATIVE_SAVE_GAP_MS-(Date.now()-_saveLast)):0,d=native&&requested>0?Math.max(700,requested,gap):requested,idle=(native||NORTH_ANDROID)&&d>0&&typeof requestIdleCallback==='function';if(!idle){_saveTimer=setTimeout(saveNow,d);return;}_saveTimer=setTimeout(()=>{_saveTimer=null;_saveIdleHandle=requestIdleCallback(()=>{_saveIdleHandle=0;if(_savePending)saveNow();},{timeout:2600});},d);}
//@@ private
function save(delay){if(typeof window!=='undefined'&&window.NorthPrivateDeviceSyncClient)NorthPrivateDeviceSyncClient.markDirty(Date.now());if(NORTH_PREVIEW)return true;_savePending=true;cancelScheduledSave();const requested=delay==null?350:Math.max(0,delay),native=privateNativeAppOn(),gap=native&&requested>0&&_saveLast?Math.max(0,PRIVATE_NATIVE_SAVE_GAP_MS-(Date.now()-_saveLast)):0,d=native&&requested>0?Math.max(700,requested,gap):requested,idle=native&&d>0&&typeof requestIdleCallback==='function';if(!idle){_saveTimer=setTimeout(saveNow,d);return;}_saveTimer=setTimeout(()=>{_saveTimer=null;_saveIdleHandle=requestIdleCallback(()=>{_saveIdleHandle=0;if(_savePending)saveNow();},{timeout:2600});},d);}
//@@ end
/* ===== 图片转存 IndexedDB（把大图从 localStorage 这个~5MB小盒子挪进大空间；内存里的 S 始终是完整图，渲染层一律不变）===== */
//@@ web
let _imgCache={},_imgRev=new Map(),_imgReady=new Set(),_imgSeq=0,_heavy={},_heavyStamp={},_heavyReady=new Set(),_messageArchiveWrite=Promise.resolve(),_imageReferenceCompactTimer=0,_imgGCWrite=Promise.resolve();
//@@ private
let _imgCache={},_imgRev=new Map(),_imgReady=new Set(),_imgSeq=0,_heavy={},_heavyStamp={},_heavyReady=new Set(),_messageArchiveWrite=Promise.resolve(),_imageReferenceCompactTimer=0,_imgGCWrite=Promise.resolve(),_recoveryInlineSave=false;
//@@ end
const PRIVATE_IMAGE_CACHE_CHAR_LIMIT=48*1024*1024,IOS_WEB_IMAGE_CACHE_CHAR_LIMIT=24*1024*1024;
const IMG_DB_VERSION=2;
//@@ web
function imgDB(){return new Promise((res,rej)=>{let settled=false,r=null,timer=0;const fail=err=>{if(settled)return;settled=true;clearTimeout(timer);const e=err||r&&r.error||new Error('IndexedDB unavailable');_idbOpenFailure=String(e&&e.message||e||'IndexedDB unavailable').slice(0,160);rej(e);};try{r=indexedDB.open(northArchiveName('yibeiImg'),IMG_DB_VERSION);}catch(e){fail(e);return;}timer=setTimeout(()=>fail(new Error('IndexedDB open timeout')),7000);r.onupgradeneeded=e=>{const db=e.target.result;if(!db.objectStoreNames.contains('img'))db.createObjectStore('img');};r.onsuccess=e=>{if(settled){try{e.target.result.close();}catch(_){}return;}settled=true;clearTimeout(timer);_idbOpenFailure='';const db=e.target.result;db.onversionchange=()=>{try{db.close();}catch(_){}};res(db);};r.onerror=()=>fail(r.error||new Error('IndexedDB open failed'));r.onblocked=()=>fail(new Error('IndexedDB open blocked'));});}
//@@ private
function privateScopedDatabaseName(base,owner){if(window.__SMALL_PHONE_ACCOUNT_SYNC__!==true||window.__SMALL_PHONE_MAC__===true)return base;const active=owner||privateAccountDataIdentity();return active===privateAccountLegacyIdentity()?base:base+'-account-'+active;}
function privateImageDatabaseName(owner){return privateScopedDatabaseName('yibeiImg',owner);}
function imgDB(owner){return new Promise((res,rej)=>{let settled=false;const r=indexedDB.open(privateImageDatabaseName(owner),IMG_DB_VERSION),fail=()=>{if(settled)return;settled=true;rej(r.error||new Error('IndexedDB unavailable'));};r.onupgradeneeded=e=>{const db=e.target.result;if(!db.objectStoreNames.contains('img'))db.createObjectStore('img');};r.onsuccess=e=>{if(settled){try{e.target.result.close();}catch(_){}return;}settled=true;const db=e.target.result;db.onversionchange=()=>{try{db.close();}catch(_){}};res(db);};r.onerror=fail;r.onblocked=fail;});}
//@@ end
function privateNativeCoreStorageKey(k){return (k===CORE_IDB_KEY||k===RECOVERY_IDB_KEY||k===RECOVERY_HISTORY_IDB_KEY)&&typeof window!=='undefined'&&window.__SMALL_PHONE_PRIVATE__===true&&window.__SMALL_PHONE_MAC__!==true&&window.SmallPhoneNative&&typeof window.SmallPhoneNative.request==='function';}
//@@ private
let _privateCoreVerifiedOwner='';
const _privateNativeCoreHeads=new Map();
//@@ end
async function privateNativeCorePut(k,v){v=v&&typeof v==='object'?v:{};const args={key:k,ver:+v.ver||1,savedAt:+v.savedAt||Date.now(),stateJSON:String(v.json||'')};if(v.stats&&typeof v.stats==='object')args.stats=v.stats;
//@@ private
  let capturedOwner=String(v.owner||'');if(!capturedOwner&&typeof v.json==='string')try{capturedOwner=String(JSON.parse(v.json)._deviceSyncOwner||'');}catch(_){}args.owner=capturedOwner||privateAccountLegacyIdentity();
  const headKey=args.owner+'|'+k;
  if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&k===CORE_IDB_KEY){if(!_privateNativeCoreHeads.has(headKey))await privateNativeCoreGet(k,{primaryOnly:true});if(!_privateNativeCoreHeads.has(headKey))throw new Error('本机主存档缺少可核实的保存版本');args.expectedSHA256=_privateNativeCoreHeads.get(headKey);}
  // PRIVATE_CORE_NATIVE_AUTHORITY_V1: successful account-scoped native CAS owns future core startup.
  if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&k===CORE_IDB_KEY)args.stats=Object.assign({},args.stats,{nativeAuthority:1});
  const previousJSON=_privateNativeCoreHeads.get(headKey+'|json');
//@@ end
  let last;for(let attempt=0;attempt<3;attempt++){try{const r=await window.SmallPhoneNative.request('storage.put',args);if(!r||r.saved!==true)throw new Error('Native storage write failed');
//@@ private
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&r.skippedOlderWrite===true){const error=new Error('本机存档版本已变化，本次写入未确认，原有数据保留');error.code='CORE_REVISION_CHANGED';throw error;}
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&k===CORE_IDB_KEY){if(!/^[a-f0-9]{64}$/.test(r.contentSHA256||'')||!/^[a-f0-9]{64}$/.test(r.stateSHA256||''))throw new Error('本机存档保存回执缺少指纹');_privateNativeCoreHeads.set(headKey,r.contentSHA256);_privateNativeCoreHeads.set(headKey+'|json',args.stateJSON);_privateNativeCoreHeads.set(headKey+'|nativeAuthority',args.stats?.nativeAuthority===1);return {contentSHA256:r.contentSHA256,stateSHA256:r.stateSHA256,parentSHA256:r.parentSHA256,stats:args.stats,previousJSON};}
//@@ end
return;}catch(e){
//@@ private
/* PRIVATE_CORE_RECEIPT_READBACK_V1: 丢失回执不重放已提交写入；仅承认同一正文、版本和父指纹。 */
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&k===CORE_IDB_KEY&&privateAccountStateIdentity()===args.owner&&!/storage_account_changed/.test(String(e&&e.message||e))){
  try{const found=await privateVerifyCoreMirror(await privateNativeCoreGet(k,{primaryOnly:true,trackHead:false}));
    if(privateAccountStateIdentity()===args.owner&&found&&found.stateHashVerified===true&&/^[a-f0-9]{64}$/.test(found.contentSHA256||'')&&found.ver===args.ver&&found.savedAt===args.savedAt&&found.json===args.stateJSON&&found.parentSHA256===args.expectedSHA256&&found.stats?.nativeAuthority===args.stats?.nativeAuthority){
      _privateNativeCoreHeads.set(headKey,found.contentSHA256);_privateNativeCoreHeads.set(headKey+'|json',args.stateJSON);_privateNativeCoreHeads.set(headKey+'|nativeAuthority',args.stats?.nativeAuthority===1);
      return {contentSHA256:found.contentSHA256,stateSHA256:found.stateSHA256,parentSHA256:found.parentSHA256,stats:args.stats,previousJSON};
    }
  }catch(_){}
}
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true&&k===CORE_IDB_KEY&&privateAccountStateIdentity()!==args.owner){const changed=new Error('storage_account_changed');throw changed;}
if(e&&e.code==='CORE_REVISION_CHANGED'||/storage_revision_changed|storage_account_changed/.test(String(e&&e.message||e)))throw e;
//@@ end
last=e;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,300*(attempt+1)));}}throw last||new Error('Native storage write failed after retry');}
//@@ web
async function privateNativeCoreGet(k){const r=await window.SmallPhoneNative.request('storage.get',{key:k});if(!r||!r.found)return null;let stateJSON=typeof r.stateJSON==='string'?r.stateJSON:'';if(r.chunked===true){const token=String(r.transferToken||''),total=Math.max(0,+r.totalBytes||0),decoder=new TextDecoder('utf-8'),parts=[];let offset=0,turns=0;try{if(!token||!total)throw new Error('Native storage transfer metadata missing');while(offset<total&&turns++<4096){const row=await window.SmallPhoneNative.request('storage.get.chunk',{key:k,transferToken:token,offset}),b64=String(row&&row.chunkBase64||''),next=+((row&&row.nextOffset)||0);if(!b64||next<=offset||next>total)throw new Error('Native storage chunk invalid');const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);parts.push(decoder.decode(bytes,{stream:row.done!==true}));offset=next;if(row.done===true)break;}if(offset!==total)throw new Error('Native storage transfer incomplete');stateJSON=parts.join('');}catch(e){window.SmallPhoneNative.request('storage.get.release',{key:k,transferToken:token}).catch(()=>{});throw e;}}if(stateJSON){const v={ver:+r.ver||1,savedAt:+r.savedAt||0,json:stateJSON};if(r.stats&&typeof r.stats==='object')v.stats=r.stats;return v;}return r.value||null;}
function privateNativeCoreDelete(k){return window.SmallPhoneNative.request('storage.delete',{key:k}).then(()=>{});}
function imgPutIDB(k,v){return imgDB().then(db=>new Promise((res,rej)=>{let tx;try{tx=db.transaction('img','readwrite');tx.objectStore('img').put(v,k);}catch(e){try{db.close();}catch(_){}rej(e);return;}const done=(ok,e)=>{try{db.close();}catch(_){}ok?res():rej((e&&e.target&&e.target.error)||tx.error||new Error('IndexedDB write failed'));};tx.oncomplete=()=>done(true);tx.onerror=e=>done(false,e);tx.onabort=e=>done(false,e);}));}
async function imgPutIDBWithRetry(k,v){if(String(k).indexOf('__audio_')===0)_audioPutAt.set(String(k),Date.now());let last;for(let attempt=0;attempt<3;attempt++){try{await imgPutIDB(k,v);return;}catch(e){last=e;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,180*(attempt+1)));}}throw last||new Error('IndexedDB write failed after retry');}
//@@ private
async function privateNativeCoreGet(k,opt){opt=opt||{};const owner=privateAccountStateIdentity(),r=await window.SmallPhoneNative.request('storage.get',{key:k,owner,backup:opt.backup===true,primaryOnly:opt.primaryOnly===true});if(r&&r.unreadable===true)throw new Error('本机存档文件存在但无法核实，已停止自动读取');if(!r||typeof r.found!=='boolean')throw new Error('本机存档读取未确认');if(!r.found){if(opt.backup!==true&&opt.trackHead!==false)_privateNativeCoreHeads.set(owner+'|'+k,'absent');return null;}if(opt.backup===true&&r.backup!==true)throw new Error('Native storage bridge does not support backup-only reads');if(opt.primaryOnly===true&&r.primaryOnly!==true)throw new Error('Native storage bridge does not support primary-only reads');let stateJSON=typeof r.stateJSON==='string'?r.stateJSON:'';if(r.chunked===true){const token=String(r.transferToken||''),total=Math.max(0,+r.totalBytes||0),decoder=new TextDecoder('utf-8'),parts=[];let offset=0,turns=0;try{if(!token||!total)throw new Error('Native storage transfer metadata missing');while(offset<total&&turns++<4096){const row=await window.SmallPhoneNative.request('storage.get.chunk',{key:k,owner,transferToken:token,offset}),b64=String(row&&row.chunkBase64||''),next=+((row&&row.nextOffset)||0);if(!b64||next<=offset||next>total)throw new Error('Native storage chunk invalid');const raw=atob(b64),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);parts.push(decoder.decode(bytes,{stream:row.done!==true}));offset=next;if(row.done===true)break;}if(offset!==total)throw new Error('Native storage transfer incomplete');stateJSON=parts.join('');}catch(e){window.SmallPhoneNative.request('storage.get.release',{key:k,owner,transferToken:token}).catch(()=>{});throw e;}}if(stateJSON){const v={ver:+r.ver||1,savedAt:+r.savedAt||0,json:stateJSON};if(/^[a-f0-9]{64}$/.test(r.sourceApproval||''))v.sourceApproval=r.sourceApproval;if(/^[a-f0-9]{64}$/.test(r.contentSHA256||'')){v.contentSHA256=r.contentSHA256;if(opt.backup!==true&&opt.trackHead!==false){_privateNativeCoreHeads.set(owner+'|'+k,r.contentSHA256);if(k===CORE_IDB_KEY){_privateNativeCoreHeads.set(owner+'|'+k+'|json',stateJSON);_privateNativeCoreHeads.set(owner+'|'+k+'|nativeAuthority',r.stats?.nativeAuthority===1);}}}if(/^[a-f0-9]{64}$/.test(r.stateSHA256||''))v.stateSHA256=r.stateSHA256;if(r.parentSHA256)v.parentSHA256=r.parentSHA256;if(r.stats&&typeof r.stats==='object')v.stats=r.stats;return v;}return r.value||null;}
function privateNativeCoreDelete(k){return window.SmallPhoneNative.request('storage.delete',{key:k,owner:privateAccountStateIdentity()}).then(()=>{});}
function imgPutIDB(k,v,owner){return imgDB(owner).then(db=>new Promise((res,rej)=>{let tx;try{tx=db.transaction('img','readwrite');tx.objectStore('img').put(v,k);}catch(e){try{db.close();}catch(_){}rej(e);return;}const done=(ok,e)=>{try{db.close();}catch(_){}ok?res():rej((e&&e.target&&e.target.error)||tx.error||new Error('IndexedDB write failed'));};tx.oncomplete=()=>done(true);tx.onerror=e=>done(false,e);tx.onabort=e=>done(false,e);}));}
async function imgPutIDBWithRetry(k,v,owner){
  owner=owner||privateAccountStateIdentity();
  if(String(k).indexOf('__audio_')===0)_audioPutAt.set(String(k),Date.now());let last;for(let attempt=0;attempt<3;attempt++){try{await imgPutIDB(k,v,owner);return;}catch(e){last=e;if(attempt<2)await new Promise(resolve=>setTimeout(resolve,180*(attempt+1)));}}throw last||new Error('IndexedDB write failed after retry');}
//@@ end
const _audioPutAt=new Map();
//@@ web
function imgPut(k,v){if(privateNativeCoreStorageKey(k))return privateNativeCorePut(k,v).catch(()=>imgPutIDBWithRetry(k,v));return imgPutIDBWithRetry(k,v);}
function imgGetIDBOnce(k){return imgDB().then(db=>new Promise(res=>{let value=null,tx;try{tx=db.transaction('img','readonly');const q=tx.objectStore('img').get(k);q.onsuccess=()=>{value=q.result;};q.onerror=()=>{};}catch(_){try{db.close();}catch(__){}res(null);return;}const done=()=>{try{db.close();}catch(_){}res(value);};tx.oncomplete=done;tx.onerror=done;tx.onabort=done;})).catch(()=>null);}
async function imgGetIDB(k){_idbOpenFailure='';let value=await imgGetIDBOnce(k);if(value!=null||!_idbOpenFailure)return value;await new Promise(resolve=>setTimeout(resolve,240));_idbOpenFailure='';value=await imgGetIDBOnce(k);return value;}
//@@ private
function imgPut(k,v){
 const owner=v&&typeof v==='object'&&v.owner||privateAccountStateIdentity();
 if(!privateNativeCoreStorageKey(k))return imgPutIDBWithRetry(k,v,owner);
 return privateNativeCorePut(k,v).then(meta=>{
  // PRIVATE_CORE_NATIVE_DURABLE_V1: one durable native core; the old IDB core is recovery evidence only.
  if(k===CORE_IDB_KEY&&window.__SMALL_PHONE_ACCOUNT_SYNC__===true)return;
  if(window.__SMALL_PHONE_ACCOUNT_SYNC__!==true)return;
  const value=Object.assign({},v);for(const field of ['contentSHA256','stateSHA256','parentSHA256','stats'])if(meta&&meta[field])value[field]=meta[field];
  return imgPutIDBWithRetry(k,value,owner);
 }).catch(error=>{
  if(k===CORE_IDB_KEY&&window.__SMALL_PHONE_ACCOUNT_SYNC__===true||error?.code==='CORE_REVISION_CHANGED'||/storage_revision_changed|storage_account|account.*changed|账号.*变化/i.test(String(error?.message||error)))throw error;
  return imgPutIDBWithRetry(k,v,owner);
 });
}
function imgGetIDB(k){return imgDB().then(db=>new Promise(res=>{let value=null,tx;try{tx=db.transaction('img','readonly');const q=tx.objectStore('img').get(k);q.onsuccess=()=>{value=q.result;};q.onerror=()=>{};}catch(_){try{db.close();}catch(__){}res(null);return;}const done=()=>{try{db.close();}catch(_){}res(value);};tx.oncomplete=done;tx.onerror=done;tx.onabort=done;})).catch(()=>null);}
// PRIVATE_CORE_SOURCE_GUARD_V1: timestamps are write times, not proof of data ancestry.
async function privateAlignApprovedCore(record){
  if(!record||!/^[a-f0-9]{64}$/.test(record.sourceApproval||''))throw new Error('恢复来源尚未确认');
  const owner=privateAccountDataIdentity(),key='__device_sync_v2_'+owner+'_bootstrap_before';
  const check=()=>{if(privateAccountDataIdentity()!==owner)throw new Error('账号已变化，已停止迁移');};
  const current=await imgGetIDB(CORE_IDB_KEY);check();
  if(JSON.stringify(current||null)!==JSON.stringify(record.approvedBefore||null))throw new Error('核对期间备用存档发生变化，已停止迁移');
  const saved={version:2,owner,sourceSHA256:record.sourceApproval,previousCore:current||null,previousInline:_coreBootRef&&_coreBootRef.inlineJSON||null};
  let archivedExpected=saved;
  const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('smallphone-account-sync-v2-'+owner,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('state'))request.result.createObjectStore('state');};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
  try{
    await new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),request=store.get(key);let failure=null;request.onsuccess=()=>{const prior=request.result;if(prior&&prior.sourceSHA256!==record.sourceApproval){failure=new Error('另一份迁移前存档已保留，不能覆盖');tx.abort();}else if(!prior)store.put(saved,key);else archivedExpected=prior;};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(failure||tx.error||new Error('迁移前存档未保存'));});
    const verified=await new Promise((resolve,reject)=>{const tx=db.transaction('state','readonly'),request=tx.objectStore('state').get(key);let value;request.onsuccess=()=>{value=request.result;};tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(tx.error);});check();
    if(!verified||verified.owner!==owner||verified.sourceSHA256!==record.sourceApproval||JSON.stringify(verified)!==JSON.stringify(archivedExpected))throw new Error('迁移前存档读回核验失败');
  }finally{db.close();}
  check();await privateRepairCoreMirror(record,current);check();
  const aligned=await imgGetIDB(CORE_IDB_KEY);check();if(!aligned||aligned.json!==record.json)throw new Error('备用存档核验未通过，原始来源保留');
}
async function privateRepairCoreMirror(record,expectedMirror){
  const owner=privateAccountDataIdentity(),value={ver:record.ver,savedAt:record.savedAt,json:record.json,owner};
  for(const key of ['contentSHA256','stateSHA256','parentSHA256'])if(record[key])value[key]=record[key];
  await privateCommitCoreMirror(value,owner,{expectedMirror:expectedMirror||record.repairExpectedMirror});
  if(privateAccountDataIdentity()!==owner)throw new Error('账号已变化，已停止迁移');
  const verified=await imgGetIDB(CORE_IDB_KEY);
  if(verified&&(verified.json!==record.json||verified.contentSHA256!==value.contentSHA256)){const error=new Error('备用存档在核验期间出现另一版本，原有数据保留');error.code='CORE_REVISION_CHANGED';throw error;}
  if(!verified)throw new Error('本机备用存档保存未核实');
}
async function privateVerifyCoreMirror(record){
  if(!record||!record.stateSHA256)return record;
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(record.json));
  const digest=Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('');
  if(digest!==record.stateSHA256)throw new Error('备用存档指纹与内容不符，已停止自动读取');
  return Object.assign({},record,{stateHashVerified:true});
}
/* PRIVATE_CORE_MIRROR_CAS_V1: 迟到的旧镜像不能覆盖另一轮已完成的存档。 */
function privateCommitCoreMirror(value,owner,opt){
  opt=opt||{};
  const changed=()=>{const e=new Error('本机备用存档已变化，本次旧写入已停止');e.code='CORE_REVISION_CHANGED';return e;};
  if(typeof _privateNativeCoreHeads!=='undefined'&&_privateNativeCoreHeads.get(owner+'|'+CORE_IDB_KEY+'|nativeAuthority')===true)return Promise.reject(changed());
  const raw=x=>{if(!x)return null;const v=Object.assign({},x);delete v.stateHashVerified;return v;};
  return imgDB(owner).then(db=>new Promise((resolve,reject)=>{
    let failure=null,tx;
    try{if(privateAccountDataIdentity()!==owner)throw changed();tx=db.transaction('img','readwrite');const store=tx.objectStore('img'),get=store.get(CORE_IDB_KEY);
      get.onsuccess=()=>{const current=get.result,explicit=Object.prototype.hasOwnProperty.call(opt,'expectedMirror')&&opt.expectedMirror!==undefined;
        const allowed=explicit?JSON.stringify(raw(current))===JSON.stringify(raw(opt.expectedMirror)):!current||current.json===value.json||current.contentSHA256&&current.contentSHA256===value.parentSHA256||typeof opt.previousJSON==='string'&&current.json===opt.previousJSON;
        if(privateAccountDataIdentity()!==owner||!allowed){failure=changed();tx.abort();return;}store.put(value,CORE_IDB_KEY);};
      tx.oncomplete=()=>{db.close();resolve();};tx.onerror=tx.onabort=()=>{db.close();reject(failure||tx.error||new Error('备用存档提交失败'));};
    }catch(e){db.close();reject(e);}
  }));
}
let _privateCoreBootConflict=null;
/* PRIVATE_CORE_EXPLICIT_PRIMARY_REVIEW_V1: protected differences require an explicit choice and two verified archives. */
/* PRIVATE_CORE_RUNTIME_REVIEW_V1: 完整比较差异，任何人工选择先双原文归档，再确认原生权威，不覆盖旧网页备用。 */
function privateCoreJSONSame(a,b){if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const keys=Object.keys(a);return keys.length===Object.keys(b).length&&keys.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&privateCoreJSONSame(a[k],b[k]));}
function privateCoreOnlyRuntimeDiff(left,right){try{const a=JSON.parse(left),b=JSON.parse(right);delete a.presence;delete b.presence;delete a.roleBody;delete b.roleBody;return privateCoreJSONSame(a,b);}catch(_){return false;}}
function privateSetCoreBootConflict(a,b,left,right){
  _privateCoreBootConflict=null;
  if(a&&b&&a.stateHashVerified===true&&b.stateHashVerified===true&&/^[a-f0-9]{64}$/.test(a.contentSHA256||'')&&/^[a-f0-9]{64}$/.test(b.contentSHA256||''))_privateCoreBootConflict={native:a,mirror:b,owner:privateAccountDataIdentity(),runtimeOnly:privateCoreOnlyRuntimeDiff(left,right)};
}
async function privateConfirmCoreRuntimeChoice(ticket){
  const owner=privateAccountDataIdentity(),same=(a,b)=>a&&b&&a.contentSHA256===b.contentSHA256&&a.stateSHA256===b.stateSHA256&&a.json===b.json;
  if(!ticket||ticket!==_privateCoreBootConflict||ticket.owner!==owner)throw new Error('存档确认已失效，请重新加载后核对');
  const check=async()=>{if(privateAccountDataIdentity()!==owner)throw new Error('账号已变化，已停止处理');const a=await privateVerifyCoreMirror(await privateNativeCoreGet(CORE_IDB_KEY,{primaryOnly:true})),b=await privateVerifyCoreMirror(await imgGetIDB(CORE_IDB_KEY));if(!same(a,ticket.native)||!same(b,ticket.mirror))throw new Error('核对期间存档已变化，原有数据保留');};
  await check();
  const key='__core_runtime_review_v1_'+owner+'_'+ticket.native.contentSHA256+'_'+ticket.mirror.contentSHA256;
  const clean=v=>{const r=Object.assign({},v);delete r.stateHashVerified;return r;},archive={version:1,owner,native:clean(ticket.native),mirror:clean(ticket.mirror),inline:localStorage.getItem(KEY)};
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open('smallphone-account-sync-v2-'+owner,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('state'))r.result.createObjectStore('state');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  try{await new Promise((resolve,reject)=>{let failure;const tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),get=store.get(key);get.onsuccess=()=>{if(get.result&&JSON.stringify(get.result)!==JSON.stringify(archive)){failure=new Error('原始存档已保留，不能覆盖');tx.abort();}else if(!get.result)store.put(archive,key);};tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(failure||tx.error);});
    const verified=await new Promise((resolve,reject)=>{let v;const tx=db.transaction('state','readonly'),get=tx.objectStore('state').get(key);get.onsuccess=()=>{v=get.result;};tx.oncomplete=()=>resolve(v);tx.onerror=tx.onabort=()=>reject(tx.error);});if(JSON.stringify(verified)!==JSON.stringify(archive))throw new Error('两份原始存档尚未完整保留，已停止处理');
  }finally{db.close();}
  await check();
  const saved=await privateNativeCorePut(CORE_IDB_KEY,{owner,ver:ticket.native.ver,savedAt:ticket.native.savedAt,json:ticket.native.json,stats:ticket.native.stats});
  const verified=await privateVerifyCoreMirror(await privateNativeCoreGet(CORE_IDB_KEY,{primaryOnly:true}));
  if(privateAccountDataIdentity()!==owner||!verified||verified.json!==ticket.native.json||verified.contentSHA256!==saved.contentSHA256||verified.stats?.nativeAuthority!==1)throw new Error('主存档确认尚未核实，两份原文仍保留');
  _privateCoreBootConflict=null;
}
function privateRenderCoreRuntimeReview(){
  const ticket=_privateCoreBootConflict,card=document.querySelector('#app .bootcard');if(!ticket||!card||card.querySelector('[data-core-runtime-review]'))return;
  card.style.cssText='width:100%;max-width:none;color:#eee;text-align:center;border:1px solid rgba(255,255,255,.22);';const title=card.querySelector('.boottitle');if(title){title.textContent='本机存档需要确认';title.style.cssText='font-size:20px;font-weight:650;color:#f5f5f7;margin:10px 0 14px;';}const msg=card.querySelector('.bootmsg');if(msg)msg.textContent=ticket.runtimeOnly?'已完整核对：两份存档的角色、记忆、设置和聊天索引一致；差异仅限在线与身体状态。继续将使用原生主存档的状态，并先完整保留两份原件。':'两份存档的内容存在差异，系统不会按保存时间自动选择。只有确认要保留当前手机原生主存档时再继续；点击后将先完整保留并核验两份原文，不采用备用版本或旧设备数据。';
  const btn=document.createElement('button');btn.className='bootbtn';btn.dataset.coreRuntimeReview='1';btn.textContent='保留当前主存档并继续';btn.style.cssText='width:100%;border:1px solid rgba(255,255,255,.32);background:#1677ee;color:white;font:inherit;cursor:pointer;';
  btn.onclick=async()=>{btn.disabled=true;btn.textContent='正在保留两份原件…';try{await privateConfirmCoreRuntimeChoice(ticket);location.reload();}catch(e){btn.disabled=false;btn.textContent='保留当前主存档并继续';if(msg)msg.textContent=String(e&&e.message||'处理未完成，原件保留');}};
  for(const a of card.querySelectorAll('a.bootbtn')){if(/repair\.html/.test(a.getAttribute('href')||''))a.style.display='none';else{a.classList.add('secondary');a.textContent='重新读取';}}
  if(msg)msg.insertAdjacentElement('afterend',btn);else card.appendChild(btn);
  const old=document.getElementById('coreBootReviewDialog');if(old){old.close();old.remove();}const dialog=document.createElement('dialog');dialog.id='coreBootReviewDialog';dialog.style.cssText='position:fixed;top:50%;left:50%;right:auto;bottom:auto;transform:translate(-50%,-50%);margin:0;border:0;background:transparent;padding:0;color:#eee;text-align:center;width:min(90vw,360px);max-height:90dvh;overflow:auto;';dialog.appendChild(card);document.body.appendChild(dialog);dialog.addEventListener('cancel',event=>event.preventDefault());dialog.showModal();
}
window.__northBootConflictPrompt=privateRenderCoreRuntimeReview;
/* PRIVATE_CORE_CONFLICT_EVIDENCE_V1: 只记本机指纹/数量/固定栏目，不选档、不写存档、不记录正文或密钥。 */
function privateLogCoreConflict(a,b,left,right){
  try{
    if(typeof window.__smallPhoneNativeDiag!=='function'&&!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.smallPhoneNative))return;
    const digest=x=>/^[a-f0-9]{64}$/.test(x||'')?x:'missing',first=JSON.parse(left||'{}'),second=JSON.parse(right||'{}');
    const emit=(event,fields)=>{if(typeof window.__smallPhoneNativeDiag==='function'){window.__smallPhoneNativeDiag(event,fields,0);return;}window.webkit.messageHandlers.smallPhoneNative.postMessage({action:'diagnostics.append',payload:{event,fields}});};
    emit('boot.core.conflict.fingerprints',{nativeHash:digest(a&&a.contentSHA256),mirrorHash:digest(b&&b.contentSHA256),nativeParent:digest(a&&a.parentSHA256),mirrorParent:digest(b&&b.parentSHA256),nativeState:digest(a&&a.stateSHA256),mirrorState:digest(b&&b.stateSHA256),mirrorVerified:!!(b&&b.stateHashVerified)});
    const count=v=>Array.isArray(v)?v.length:0;
    emit('boot.core.conflict.counts',{nativeTime:+(a&&a.savedAt)||0,mirrorTime:+(b&&b.savedAt)||0,nativeContacts:count(first.contacts),mirrorContacts:count(second.contacts),nativeNotes:count(first.me&&first.me.lifeNotes),mirrorNotes:count(second.me&&second.me.lifeNotes),nativeArchived:!!(first.messages&&first.messages.__idb),mirrorArchived:!!(second.messages&&second.messages.__idb)});
    const keys=['settings','me','contacts','messages','moments','couple','mail','cohabitation','presence','weather','roleBody','friendDiscovery','groups'];
    emit('boot.core.conflict.sections',{changedKeys:keys.filter(k=>JSON.stringify(first[k])!==JSON.stringify(second[k])).join(','),chatConfigSame:JSON.stringify(first.settings&&first.settings.chat)===JSON.stringify(second.settings&&second.settings.chat),messagesSame:JSON.stringify(first.messages)===JSON.stringify(second.messages),protectedStateSame:typeof privateCoreOnlyRuntimeDiff==='function'&&privateCoreOnlyRuntimeDiff(left,right)});
  }catch(_){}
}
function privateSelectStoredCore(a,b){
  const parse=record=>{if(!record)return null;let state;try{state=JSON.parse(record.json);}catch(_){throw new Error('本机核心存档无法完整核对，已停止自动读取');}if(!state||!state.settings||!privateAccountShellMatches(state))throw new Error('本机存档账号归属不符，已停止自动读取');const content=Object.assign({},state);delete content._persistedAt;delete content._deviceSyncOwner;delete content.__coreIdb;return JSON.stringify(content);};
  const left=parse(a);
  if(a&&a.stateHashVerified===true&&a.stats?.nativeAuthority===1&&/^[a-f0-9]{64}$/.test(a.contentSHA256||''))return a;
  const mirrorJSON=parse(b);
  if(a&&/^[a-f0-9]{64}$/.test(a.sourceApproval||'')){const before=b?Object.assign({},b):null;if(before)delete before.stateHashVerified;return Object.assign({},a,{approvedBefore:before});}
  // PRIVATE_CORE_LINEAGE_V1: only a verified predecessor permits crash repair.
  if(a&&b&&b.stateHashVerified===true&&/^[a-f0-9]{64}$/.test(b.contentSHA256||'')&&a.parentSHA256===b.contentSHA256)return Object.assign({},a,{repairMirror:true,repairExpectedMirror:b});
  const sameLogical=left===mirrorJSON||typeof privateCoreJSONSame==='function'&&privateCoreJSONSame(JSON.parse(left),JSON.parse(mirrorJSON));
  if(a&&b&&sameLogical&&a.stateHashVerified===true&&b.stateHashVerified===true&&/^[a-f0-9]{64}$/.test(a.contentSHA256||'')&&a.contentSHA256!==b.contentSHA256)return Object.assign({},a,{repairMirror:true,repairExpectedMirror:b});
  if(a&&b&&!sameLogical){if(typeof privateSetCoreBootConflict==='function')privateSetCoreBootConflict(a,b,left,mirrorJSON);if(typeof privateLogCoreConflict==='function')privateLogCoreConflict(a,b,left,mirrorJSON);throw new Error('原生存档与备用存档内容不一致，已停止自动选取；保存时间不能证明哪份数据正确');}
  return a&&b?((+b.savedAt||0)>(+a.savedAt||0)?b:a):a||b||null;
}
//@@ end
function newestStoredCore(a,b){
//@@ private
if(window.__SMALL_PHONE_ACCOUNT_SYNC__===true)return privateSelectStoredCore(a,b);
//@@ end
if(!a)return b||null;if(!b)return a;return (+b.savedAt||0)>(+a.savedAt||0)?b:a;}
//@@ web
function imgGet(k){if(privateNativeCoreStorageKey(k))return Promise.all([privateNativeCoreGet(k).catch(()=>null),imgGetIDB(k)]).then(rows=>newestStoredCore(rows[0],rows[1]));return imgGetIDB(k);}
//@@ private
async function imgGet(k){
 if(!privateNativeCoreStorageKey(k))return imgGetIDB(k);
 if(window.__SMALL_PHONE_ACCOUNT_SYNC__!==true)return Promise.all([privateNativeCoreGet(k).catch(()=>null),imgGetIDB(k)]).then(rows=>newestStoredCore(rows[0],rows[1]));
 const primary=await privateVerifyCoreMirror(await privateNativeCoreGet(k,{primaryOnly:true}));
 if(k===CORE_IDB_KEY&&primary?.stats?.nativeAuthority===1)return privateSelectStoredCore(primary,null);
 return newestStoredCore(primary,await privateVerifyCoreMirror(await imgGetIDB(k)));
}
//@@ end
function imgAll(){return imgDB().then(db=>new Promise(res=>{const out={};let tx;try{tx=db.transaction('img','readonly');const cur=tx.objectStore('img').openCursor();cur.onsuccess=e=>{const c=e.target.result;if(c){if(String(c.key).indexOf('__')!==0)out[c.key]=c.value;c.continue();}};cur.onerror=()=>{};}catch(_){try{db.close();}catch(__){}res(out);return;}const done=()=>{try{db.close();}catch(_){}res(out);};tx.oncomplete=done;tx.onerror=done;tx.onabort=done;})).catch(()=>({}));}
function imgKeys(){return imgDB().then(db=>new Promise(res=>{const out=[];let tx;try{tx=db.transaction('img','readonly');const cur=tx.objectStore('img').openKeyCursor();cur.onsuccess=e=>{const c=e.target.result;if(c){out.push(String(c.key));c.continue();}};cur.onerror=()=>{};}catch(_){try{db.close();}catch(__){}res(out);return;}const done=()=>{try{db.close();}catch(_){}res(out);};tx.oncomplete=done;tx.onerror=done;tx.onabort=done;})).catch(()=>[]);}
function imageRefKeys(root){const keys=new Set(),seen=typeof WeakSet!=='undefined'?new WeakSet():null;(function walk(o){if(!o||typeof o!=='object')return;if(seen){if(seen.has(o))return;seen.add(o);}for(const k in o){const v=o[k];if(typeof v==='string'&&v.indexOf('idb:')===0)keys.add(v.slice(4));else if(v&&typeof v==='object')walk(v);}})(root);return [...keys].filter(Boolean);}
function privateTrimImageMemoryCache(extraKeys){if(!lazyStoredImagesOn())return 0;const rows=Object.entries(_imgCache||{}),sizeOf=v=>typeof v==='string'?v.length:0,limit=NORTH_IOS_WEBKIT&&!privateNativeAppOn()?IOS_WEB_IMAGE_CACHE_CHAR_LIMIT:NORTH_ANDROID&&!privateNativeAppOn()?24*1024*1024:PRIVATE_IMAGE_CACHE_CHAR_LIMIT;let total=rows.reduce((n,x)=>n+sizeOf(x[1]),0);if(total<=limit)return 0;const keep=new Set([...(extraKeys||[]),...privateBootImageKeys(),...(typeof routeCriticalStoredImageKeys==='function'?routeCriticalStoredImageKeys():[]),...(typeof visibleStoredImageKeys==='function'?visibleStoredImageKeys():[])]);let removed=0;for(const [key,value] of rows){if(total<=limit)break;if(keep.has(key)||String(key).indexOf('__')===0)continue;delete _imgCache[key];if(value)_imgRev.delete(value);total-=sizeOf(value);removed++;}return removed;}
function imgManyChunk(keys){return imgDB().then(db=>new Promise(res=>{const out={};let tx;try{tx=db.transaction('img','readonly');const store=tx.objectStore('img');keys.forEach(k=>{const q=store.get(k);q.onsuccess=()=>{if(q.result!=null)out[k]=q.result;};q.onerror=()=>{};});}catch(_){try{db.close();}catch(__){}res(out);return;}const done=()=>{try{db.close();}catch(_){}res(out);};tx.oncomplete=done;tx.onerror=done;tx.onabort=done;})).catch(()=>({}));}
