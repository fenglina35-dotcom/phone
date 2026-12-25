function saveSettings(){if(!chatModelFormReady())return false;const g=id=>$('#'+id).value.trim();
  const routes=chatRoutesInit(),routeActive=S.settings.chatRouteActive;
//@@ web
  S.settings.chat={base:g('s_cbase')||'https://vg.v1api.cc/v1',key:g('s_ckey'),model:g('s_cmodel')||'gpt-4o-mini',temp:$('#s_ctemp').value||0.8,tempEnabled:!$('#s_ctemp').disabled,maxTokens:$('#s_cmax').value||4096,offlineMaxTokens:$('#s_cmax_offline').value||4096,letterMaxTokens:$('#s_cmax_letter').value||4096,callMaxTokens:$('#s_cmax_call')?$('#s_cmax_call').value||0:(S.settings.chat&&S.settings.chat.callMaxTokens)||0};
  S.settings.chat.streaming=!!($('#s_cstream')&&$('#s_cstream').checked);S.settings.chat.reasoningEnabled=!!($('#s_reasoning_on')&&$('#s_reasoning_on').checked);S.settings.chat.reasoningEffort=['low','high','max'].includes(g('s_reasoning_effort'))?g('s_reasoning_effort'):'high';S.settings.aux={base:g('s_xbase'),key:g('s_xkey'),model:g('s_xmodel'),reasoningEnabled:$('#s_xreasoning_on')?$('#s_xreasoning_on').checked:routes[routeActive].aux.reasoningEnabled,reasoningEffort:$('#s_xreasoning_effort')?g('s_xreasoning_effort'):routes[routeActive].aux.reasoningEffort,streaming:!!($('#s_xstream')&&$('#s_xstream').checked)};
//@@ private
  S.settings.chat={base:g('s_cbase')||'https://vg.v1api.cc/v1',key:g('s_ckey'),model:g('s_cmodel')||'gpt-4o-mini',temp:$('#s_ctemp').value||0.8,maxTokens:$('#s_cmax').value||4096,offlineMaxTokens:$('#s_cmax_offline').value||4096,letterMaxTokens:$('#s_cmax_letter').value||4096,callMaxTokens:$('#s_cmax_call')?$('#s_cmax_call').value||0:(S.settings.chat&&S.settings.chat.callMaxTokens)||0};
  S.settings.chat.streaming=!!($('#s_cstream')&&$('#s_cstream').checked);S.settings.chat.reasoningEnabled=!!($('#s_reasoning_on')&&$('#s_reasoning_on').checked);S.settings.chat.reasoningEffort=['low','high','max'].includes(g('s_reasoning_effort'))?g('s_reasoning_effort'):'high';S.settings.aux={base:g('s_xbase'),key:g('s_xkey'),model:g('s_xmodel'),streaming:!!($('#s_xstream')&&$('#s_xstream').checked)};
//@@ end
  routes[routeActive]=chatRouteCopy(Object.assign({},S.settings.chat,{aux:S.settings.aux}));
  S.settings.search={streaming:$('#s_sestream')?$('#s_sestream').checked===true:(S.settings.search||{}).streaming===true,mode:(S.settings.search&&S.settings.search.mode)||'jina',base:($('#s_sebase')?$('#s_sebase').value.trim():''),key:($('#s_sekey')?$('#s_sekey').value.trim():''),model:($('#s_semodel')?$('#s_semodel').value.trim():((S.settings.search||{}).model||''))};
  {const ov=S.settings.vision||{};S.settings.vision={base:g('s_vbase'),key:g('s_vkey'),model:g('s_vmodel'),fallbackModel:g('s_vfallback'),protocols:ov.protocols||{},lastGoodModel:ov.lastGoodModel||'',chatImageFailedKey:ov.chatImageFailedKey||'',chatImageFailedAt:+ov.chatImageFailedAt||0};}
  const oldTts=S.settings.tts||{},tbase=g('s_tbase'),tkey=g('s_tkey'),explicitTts=oldTts.enabled===true||oldTts.enabled===false;
  S.settings.tts={provider:($('#s_tprovider')?$('#s_tprovider').value.trim():(oldTts.provider||'')),base:tbase,key:tkey,model:g('s_tmodel'),voice:g('s_tvoice'),group:($('#s_tgroup')?$('#s_tgroup').value.trim():(oldTts.group||'')),enabled:explicitTts?!!oldTts.enabled:!!(tbase&&(tkey||($('#s_tprovider')&&$('#s_tprovider').value.trim()==='fishmcp'))),relay:!!oldTts.relay,relayLang:oldTts.relayLang||''};
  {const voiceRoutes=ttsRoutesInit(),voiceRouteActive=S.settings.ttsRouteActive;voiceRoutes[voiceRouteActive]=ttsRouteCopy(S.settings.tts);}
  {const oldStt=S.settings.stt||{};S.settings.stt={base:g('s_sbase'),key:g('s_skey'),model:g('s_smodel'),lang:sttLangCode(($('#s_slang')&&$('#s_slang').value)||(oldStt.lang)),relay:!!oldStt.relay};}
  if($('#s_imgmodel'))S.settings.imgModel=g('s_imgmodel')||'gpt-image-2';
  if($('#s_ibase'))S.settings.imgBase=g('s_ibase');if($('#s_ikey'))S.settings.imgKey=g('s_ikey');if($('#s_ibase'))imgRouteSync();
const oldVideoVisionInterval=videoVisionIntervalMin(),oldCallProb=effCallProb();
S.settings.hist=Math.max(2,Math.min(100,+$('#s_hist').value||12));S.settings.histUnit='rounds';S.settings.replyDelay=$('#s_delay').value||0;S.settings.summaryRounds=Math.max(0,Math.min(100,+$('#s_sum').value||0));S.settings.summaryModel=($('#s_summarymodel')&&$('#s_summarymodel').value)==='aux'?'aux':'main';S.settings.offSummaryModel=($('#s_offsummarymodel')&&$('#s_offsummarymodel').value)==='aux'?'aux':'main';S.settings.callSilentMin=Math.max(0,Math.min(60,parseInt($('#s_callsilent').value,10)||0));S.settings.callPace=Math.max(.8,Math.min(2,parseInt(($('#s_callpace')&&$('#s_callpace').value)||100,10)/100||1));S.settings.videoVisionIntervalMin=Math.max(0,Math.min(60,parseInt(($('#s_vvision_interval')&&$('#s_vvision_interval').value)||'0',10)||0));delete S.settings.videoVisionIntervalSec;S.settings.videoVisionMaxPerCall=Math.max(1,Math.min(100,parseInt(($('#s_vvision_max')&&$('#s_vvision_max').value)||'6',10)||6));S.settings.phoneVoiceOffset=Math.max(-600,Math.min(1200,parseInt(($('#s_phoffset')&&$('#s_phoffset').value)||S.settings.phoneVoiceOffset||0,10)||0));
  if(oldVideoVisionInterval!==videoVisionIntervalMin()&&_call&&_call.kind==='video'&&_call.state==='active'&&callVideoSourceOn())callVideoVisionArm();if(_call&&_call.kind==='video'&&_call.state==='active')callScreenRealtimeArm();save();if(oldCallProb!==effCallProb())(S.contacts||[]).filter(c=>c&&c.proactive&&c.proactive.serverPush).forEach(c=>roleServerPushSync(c,true));chatRouteRefreshUI();ttsRouteRefreshUI();toast('已保存 '+CHAT_ROUTE_NAMES[routeActive]+' 和 '+TTS_ROUTE_NAMES[S.settings.ttsRouteActive]+' ✅');return true;}
function clearPhoneFriendChatsKeepPeople(p,now){p=p||{};now=+now||Date.now();p.messages={};p.groupMessages={};p.friendRead={};p.groupRead={};p.clearBefore=p.clearBefore||{};p.groupClearBefore=p.groupClearBefore||{};
  (p.friends||[]).forEach(f=>{const id=(''+(f&&((f.phone_id||f.id))||'')).toUpperCase();if(id)p.clearBefore[id]=now;});
  (p.groups||[]).forEach(g=>{const id=g&&(g.group_id||g.id);if(id)p.groupClearBefore[id]=now;});
  p.lastSync=now;p._forceFullSync=0;return p;}
function clearMusicChatsKeepLibrary(m){if(!m)return m;m.chat=[];m.session=null;return m;}
// 一键清空所有数据：清掉聊天/活动痕迹，保留美化、真人关系和音乐库
async function clearAllData(){if(typeof jointMemoryAnyEnabled==='function'&&jointMemoryAnyEnabled()){toast('有角色开启了共同记忆，请先在共同记忆里协商处理，或自行撤回授权后再重置');jointMemoryPermissions();return;}
  if(!await uiConfirm('确定清空所有数据吗？\n\n会清掉：角色聊天和记忆、真人私聊/群聊消息、一起听聊天、朋友圈、X/抖音、查手机、线下约会、钱包账单、日历、任务、心情、信箱等记录。\n会保留：全部美化、你和角色的人设头像、形象工作室与衣柜、API设置、真人好友和群关系、音乐/歌词/封面/背景。\n\n清空后无法恢复！建议先「导出备份」。'))return;
  if(!await uiConfirm('最后确认：真的现在清空吗？\n点确定立刻开始，不可撤销。'))return;
  if(_bootImagesPromise)try{await _bootImagesPromise;}catch(_){}
  const old=S,fresh=defState(),now=Date.now(),beauty=beautyPackFrom(old),pf=old.me&&old.me.phoneFriend,music=old.music;
  fresh.settings=old.settings;// 保留 API 设置
  const m=old.me||{};
  ['name','wxid','avatar','signature','persona','city','birthday'].forEach(k=>{if(m[k]!=null)fresh.me[k]=m[k];});// 我的人设·头像·生日
  ['widgets','theme','wxTheme','uiMaterial','appIconPack','appIconRim','statusBarColor','homeClockColor','homeDashboard','homeSweetie','homeVinylColor','glassWidgetAppearances','_glassAppearanceSchema','homeBg','lockBg','callBg','appLayout','homeLayout','appDock','homeReferenceAppSlots','appIcons','appIconTone','appTextTone','momentCover','status','place','wColor','wCardColor','wOpacity','petColor','wPic','homeAvMe','homeAvTa'].forEach(k=>{if(m[k]!=null)fresh.me[k]=m[k];});// 全部主屏/微信外观
  /* CLEAR_ALL_KEEP_STUDIO_V1（2026-10-22 她说：一键清空所有数据后「我的形象工作室」打不开）：原来清空时整个账号列表被丢掉，我的形象工作室挂在当前账号上，按钮找不到账号就没反应；角色的形象工作室也没在保留字段里。现在保留每个账号的身份资料和形象工作室（余额、账单照旧清掉）、当前用的是哪个账号，以及每个角色的形象工作室。 */
  const ACC_KEEP=['id','name','wxid','avatar','persona','signature','city','age','adultConsent','imageStudio'];
  fresh.me.accounts=(Array.isArray(m.accounts)?m.accounts:[]).filter(a=>a&&typeof a==='object').map(a=>{const n={bills:[]};ACC_KEEP.forEach(k=>{if(a[k]!=null)n[k]=a[k];});return n;});
  if(m.active)fresh.me.active=m.active;
  const KEEP=['id','name','avatar','relation','wxid','signature','persona','city','greeting','msgMin','msgMax','noSticker','gender','callme','selfcall','catchphrase','traits','power','voice','model','taskN','pinned','proactive','chatBg','bubbleStyle','imageStudio','birthday'];
  fresh.contacts=(old.contacts||[]).filter(c=>c&&!c.deleted).map(c=>{const n={};KEEP.forEach(k=>{if(c[k]!=null)n[k]=c[k];});if(!n.proactive)n.proactive={enabled:false,start:9,end:23,times:2};return n;});
  fresh.worldbook=old.worldbook||[];// 保留世界书（你写的设定，不是聊天痕迹）
  fresh.worldbookCategories=old.worldbookCategories||[];// 分类只整理查看，也随世界书一起保留
  if(pf)fresh.me.phoneFriend=clearPhoneFriendChatsKeepPeople(pf,now);// 真人好友/群关系保留，只清消息
  if(music)fresh.music=clearMusicChatsKeepLibrary(music);// 歌曲、歌词、音频和音乐美化保留，只清聊天/当前会话
  S=fresh;
  try{mergeBeautyPack(beauty);}catch(_){}// 恢复所有美化字段，避免清空时遗漏壁纸/气泡/图标
  try{initAccounts();}catch(_){}// 账号列表立刻整理好，形象工作室等按钮清空后马上能用
  try{delete _heavy.messages;_heavyReady.delete('messages');await imgDel('__messages');}catch(_){}
  if(pf){try{const key=pfMsgStoreKey();delete _heavy['pfMessages:'+key];_heavyReady.delete('pfMessages:'+key);await imgDel(key);}catch(_){}try{const key=pfGroupMsgStoreKey();delete _heavy['pfGroupMessages:'+key];_heavyReady.delete('pfGroupMessages:'+key);await imgDel(key);}catch(_){}}
  save();try{imgGC();}catch(_){}
  try{closeModal();}catch(_){}
  try{home();}catch(_){render();}
  toast('已清空记录；美化、真人关系和音乐库已保留');
}
function requestNotificationPermission(){return new Promise(res=>{let done=false,finish=p=>{if(done)return;done=true;res(p||Notification.permission||'default');};try{const out=Notification.requestPermission(finish);if(out&&typeof out.then==='function')out.then(finish).catch(()=>finish('default'));}catch(_){finish('default');}});}
function reqNotify(){if(!('Notification'in window)){toast('这设备不支持通知');return;}registerSW().finally(()=>requestNotificationPermission().then(p=>toast(p==='granted'?'已允许后台通知🔔':'未允许')));}
/* MODEL_PROBE_VALIDATION_V1：接通不等于模型可用；测试必须读完并验证正文，不自动重试计费。 */
function modelProbeText(data){
 if(!data||typeof data!=='object'||data.error)throw new Error('接口返回错误或无有效模型结果');
 const choice=Array.isArray(data.choices)&&data.choices[0],message=choice&&choice.message,finish=String(choice&&choice.finish_reason||'');
 if(/length|max_tokens/i.test(finish))throw new Error('回复达到输出上限，未完整返回；本次不能判定测试成功');
 if(finish!=='stop')throw new Error('回复未正常结束（'+(finish||'缺少结束状态')+'），本次未通过验证');
 const content=message&&message.content;
 let text=typeof content==='string'?content:Array.isArray(content)?content.filter(x=>x&&x.type==='text'&&typeof x.text==='string').map(x=>x.text).join(''):'';
 text=typeof wechatStripReasoningEnvelope==='function'?wechatStripReasoningEnvelope(text):text.trim();
 if(message&&message.refusal||!text.trim())throw new Error('模型没有返回可用正文（可能只有思考或拒绝结果）');
 if(/^\s*(?:<!doctype|<html|<head|<body)/i.test(text))throw new Error('返回的是网页内容，不是有效测试回复');
 return text;
}
//@@ web
async function modelProbeRead(res,ms,readErrorBody=false){
//@@ private
async function modelProbeRead(res,ms){
//@@ end
 let timer;try{
  const raw=await Promise.race([res.text(),new Promise((_,reject)=>{timer=setTimeout(()=>{try{if(res.body)res.body.cancel().catch(()=>{});}catch(_){}reject(new Error('读取模型回复超时，本次未通过验证'));},ms||45000);})]);
//@@ web
  if(!res.ok&&!readErrorBody)throw new Error(apiErrorCN(res.status,raw));
//@@ private
  if(!res.ok)throw new Error(apiErrorCN(res.status,raw));
//@@ end
  return raw;
 }finally{clearTimeout(timer);}
}
async function modelProbeResponse(res,ms,stream){
 const raw=await modelProbeRead(res,ms);let data,actualStream=false;
 if(stream&&/^\s*(?:data:|event:|:)/.test(raw)){
  if(typeof NorthRequestDiagnostics==='undefined')throw new Error('流式读取模块未加载，本次无法验证');
  data=await NorthRequestDiagnostics.read({ok:true,status:res.status,headers:{get:()=> 'text/event-stream'},text:async()=>raw},null,{stream:true,timeout:ms||45000});actualStream=true;
 }else try{data=JSON.parse(raw);}catch(_){throw new Error('HTTP '+res.status+'，但返回的不是有效'+(stream?'模型响应':'非流式 JSON')+'，不能算模型测试成功');}
 return {text:modelProbeText(data),data,actualStream};
}
/* MODEL_PROBE_MODES_V1：切换仅限这一笔测试，第二次计费请求须由用户确认。 */
async function modelProbeModes(output,base,key,body,label,timeout,initialMode){
 const ticket=(output._modelProbeTicket||0)+1;output._modelProbeTicket=ticket;
 const active=()=>output._modelProbeTicket===ticket&&output.isConnected!==false;
 const initial=typeof initialMode==='boolean'?initialMode:S.settings.chatStreaming===true,mode=flag=>flag?'流式':'非流式';let firstError='';
 for(let attempt=0;attempt<2;attempt++){
  const stream=attempt?!initial:initial;
  if(!active())return null;output.style.color='#999';output.textContent=label+' · 正在测试'+mode(stream)+'…';
  try{
   const res=await fetchT(base.replace(/\/+$/,'')+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({...body,stream})},timeout||45000);
   const result=await modelProbeResponse(res,timeout||45000,stream);if(!active())return null;
   const actual=stream&&!result.actualStream?'（接口实际返回非流式 JSON，未验证真正的流式输出）':'';
   output.style.color='#19a463';output.textContent='✅ '+label+'连接成功，已收到完整模型正文 · '+mode(stream)+'请求'+actual+'（仅验证本次短测）'+(attempt?'\n'+mode(initial)+'测试失败：'+firstError+'\n本次换用'+mode(stream)+'请求后通过；可在使用前检查流式设置，测试没有修改任何模型的开关。':'');
   return {...result,usedAlternate:attempt===1,requestedStream:stream};
  }catch(e){
   if(!active())return null;const reason=apiCaughtCN(e);output.style.color='#e85';
   if(attempt){output.textContent='❌ '+label+'本次两种模式均测试失败\n'+mode(initial)+'：'+firstError+'\n'+mode(stream)+'：'+reason+'\n尚不能仅凭本次结果确定是站点、网络还是配置问题。';return null;}
   firstError=reason;output.textContent='❌ '+label+mode(stream)+'测试失败：'+reason+'\n'+mode(!stream)+'尚未测试，暂不能判定模型不可用。';
   const retry=await uiConfirm(mode(stream)+'测试未通过。是否换用'+mode(!stream)+'再测一次？\n会额外调用一次模型，可能消耗额度；不会修改任何已保存的流式设置。');
   if(!retry||!active())return null;
  }
 }
 return null;
}
async function modelProbeSearch(res){
 const raw=await modelProbeRead(res),trimmed=raw.trim();let valid=false;
 try{const data=JSON.parse(raw);valid=!data.error&&Array.isArray(data.data)&&data.data.some(x=>x&&typeof x.title==='string'&&x.title.trim()&&/^https?:\/\//i.test(x.url||''));}
 catch(_){valid=!/^<(?:!doctype|html|head|body)/i.test(trimmed)&&/(?:URL Source:|\]\()\s*https?:\/\//i.test(raw);}
 if(!valid)throw new Error('接口已接通，但没有返回可验证的搜索结果');
}

//@@ web
// CHAT_REASONING_PROBE_V1 仅判断结构化证据，不记录或展示模型的推理内容。
function chatReasoningVerdict(data,status){
 const error=data&&data.error;
 if(status>=400||error){
  const msg=String(error&&error.message||error||'');
  if(/reasoning|thinking|推理|思考/i.test(msg)&&/unsupported|not support|not allowed|unknown|invalid|unrecognized|不支持|无效|不允许/i.test(msg))return '接口拒绝了当前推理参数或强度，可换一档再试。';
  return ({401:'密钥验证失败。',403:'接口拒绝访问。',429:'请求过于频繁或额度不足。'})[status]||'请求失败（HTTP '+status+'），无法判断思考能力。';
 }
 const choice=data&&data.choices&&data.choices[0],m=choice&&choice.message;
 if(!m)return '响应格式异常，无法判断思考能力。';
 const usage=data.usage||{},tokens=(usage.completion_tokens_details||{}).reasoning_tokens||usage.reasoning_tokens;
 const text=x=>typeof x==='string'&&!!x.trim();
 if(Number.isInteger(tokens)&&tokens>0)return '检测到推理用量（'+tokens+' tokens）。';
 if(text(m.reasoning_content)||text(m.reasoning)||Array.isArray(m.reasoning_details)&&m.reasoning_details.some(x=>x&&(text(x.text)||text(x.summary)||text(x.data))))return '检测到接口返回的推理字段。';
 if(choice.finish_reason==='length')return '回复被截断，未检测到推理证据。';
 return text(m.content)?'收到正文，但没有推理证据。接口可能隐藏了思考或忽略了参数。':'没有可验证的回复，无法判断思考能力。';
}
async function testChatReasoning(aux,button){
 const out=$(aux?'#reasonX':'#reasonC');
 if(!out||button.disabled)return;
 const read=id=>String(($('#'+id)||{}).value||'').trim();
 const config=()=>({base:((aux&&read('s_xbase'))||read('s_cbase')).replace(/\/+$/,''),key:(aux&&read('s_xkey'))||read('s_ckey'),model:read(aux?'s_xmodel':'s_cmodel'),reasoningEnabled:true,reasoningEffort:read(aux?'s_xreasoning_effort':'s_reasoning_effort')||'high',tempEnabled:false});
 const cfg=config(),slot=aux?'副模型':'主模型';
 if(!cfg.base||!cfg.key||!cfg.model){out.textContent='先填好'+slot+'的地址、密钥和模型名。';return;}
 const err=chatModelTypeError(cfg.model,slot);if(err){out.textContent=err;return;}
 const ticket=out._modelProbeTicket=(out._modelProbeTicket||0)+1;
 const label=slot+' · '+cfg.model+' · '+cfg.reasoningEffort+'　';
 button.disabled=true;out.textContent=label+'正在测试…';
 let result='连接失败或超时，无法判断思考能力。';
 try{
  const body=chatCompletionBody([{role:'user',content:'一排座位，从左数第七个也是从右数第九个。共有几个座位？只回答数字。'}],{max:2048},cfg,false);
  body.stream=false;
  const res=await fetchT(cfg.base+'/chat/completions',{method:'POST',redirect:'error',credentials:'omit',headers:{'Content-Type':'application/json',Authorization:'Bearer '+cfg.key},body:JSON.stringify(body)},90000);
  const raw=await modelProbeRead(res,90000,true);
  let data=null;try{data=JSON.parse(raw);}catch(_){}
  result=chatReasoningVerdict(data,res.status);
 }catch(_){}
 finally{
  button.disabled=false;
  if(out._modelProbeTicket===ticket&&out.isConnected!==false)out.textContent=JSON.stringify(config())===JSON.stringify(cfg)?label+result:'配置已变更，请重新测试。';
 }
}
function modelProbeBody(model,base,content,max,useChatTemperature=true,aux=false){
 const id=aux?'#s_xreasoning':'#s_reasoning',on=$(id+'_on'),effort=$(id+'_effort'),saved=S.settings.chat||{},slot=aux?S.settings.aux||{}:saved;
 const temperature=useChatTemperature?($('#s_ctemp')||{value:saved.temp,disabled:saved.tempEnabled===false}):null;
 const cfg={model,base,temp:temperature?temperature.value:undefined,tempEnabled:!temperature||!temperature.disabled,maxTokens:max||256,reasoningEnabled:on?on.checked===true:slot.reasoningEnabled===true,reasoningEffort:effort?effort.value:slot.reasoningEffort};
//@@ private
function modelProbeBody(model,base,content,max){
 const on=$('#s_reasoning_on'),effort=$('#s_reasoning_effort'),saved=S.settings.chat||{};
 const cfg={model,base,maxTokens:max||256,reasoningEnabled:on?on.checked===true:saved.reasoningEnabled===true,reasoningEffort:effort?effort.value:saved.reasoningEffort};
//@@ end
 const body=chatCompletionBody([{role:'user',content}],{max:max||256},cfg,false);
 // MODEL_PROBE_SHORT_REPLY_V1: the tiny probe budget is for a bounded answer, not a discussion of the word.
 if(!max)body.messages.unshift({role:'system',content:'这是 API 连接测试。只输出一个汉字“在”，不要解释，也不要添加其他文字。'});
 body.stream=false;return body;
}
async function modelProbeImage(url){
 if(typeof url!=='string'||!/^https?:\/\/|^data:image\//i.test(url))throw new Error('没有可验证的图片地址');
 await new Promise((resolve,reject)=>{const img=new Image(),timer=setTimeout(()=>finish(new Error('图片加载超时，尚未验证出图成功')),30000);function finish(err){clearTimeout(timer);img.onload=img.onerror=null;if(err){img.src='';reject(err);}else resolve();}img.onload=()=>finish(img.naturalWidth>0&&img.naturalHeight>0?null:new Error('返回的图片无法显示'));img.onerror=()=>finish(new Error('图片地址无法加载，尚未验证出图成功'));img.src=url;});
}
async function testConn(){const o=$('#testOut');o.style.color='#999';o.textContent='测试中…';
  const base=$('#s_cbase').value.trim().replace(/\/+$/,''),key=$('#s_ckey').value.trim(),model=$('#s_cmodel').value.trim()||'gpt-4o-mini';
  if(!base||!key){o.style.color='#e85';o.textContent='先填地址和 Key';return;}
  await modelProbeModes(o,base,key,modelProbeBody(model,base,'说"在"'),'模型',45000,$('#s_cstream')?$('#s_cstream').checked===true:undefined);}

let _taskBusy=false;
let _pageHiddenMark=0;
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)_pageHiddenMark=Date.now();});
function fetchT(url,opt,ms){const ac=new AbortController(),timeoutMs=ms||25000;let timedOut=false;const t=setTimeout(()=>{timedOut=true;ac.abort();},timeoutMs);return fetch(url,Object.assign({},opt||{},{signal:ac.signal})).catch(e=>{try{e.transportName=String(e.name||'');e.transportTimedOut=timedOut;e.transportTimeoutMs=timeoutMs;}catch(_){}throw e;}).finally(()=>clearTimeout(t));}
async function testModel(bId,kId,mId,outId,defM){const o=$('#'+outId);if(!o)return;o.style.color='#999';o.textContent='测试中…';
  const base=($('#'+bId).value.trim()||'').replace(/\/+$/,'');const key=$('#'+kId).value.trim();const model=$('#'+mId).value.trim()||defM;
  const fb=($('#s_cbase').value.trim()||'').replace(/\/+$/,''),fk=$('#s_ckey').value.trim();
  const ub=base||fb,uk=key||fk;
  const typeErr=chatModelTypeError(model,mId==='s_xmodel'?'辅助模型':'主聊天模型');if(typeErr){o.style.color='#e85';o.textContent='❌ '+typeErr;try{$('#'+mId).focus();$('#'+mId).select();}catch(_){}return;}
  if(!ub||!uk){o.style.color='#e85';o.textContent='先填地址和Key';return;}
  if(!model){o.style.color='#e85';o.textContent='先填模型名';return;}
  const routeIndex=Math.max(0,Math.min(CHAT_ROUTE_NAMES.length-1,parseInt(S.settings&&S.settings.chatRouteActive,10)||0)),slot=mId==='s_xmodel'?'副模型':'主模型',target=CHAT_ROUTE_NAMES[routeIndex]+' · '+slot+'「'+model+'」';
//@@ web
  await modelProbeModes(o,ub,uk,modelProbeBody(model,ub,'说"在"',undefined,true,mId==='s_xmodel'),target,45000,$(mId==='s_xmodel'?'#s_xstream':'#s_cstream')?$(mId==='s_xmodel'?'#s_xstream':'#s_cstream').checked===true:undefined);}
//@@ private
  await modelProbeModes(o,ub,uk,modelProbeBody(model,ub,'说"在"'),target,45000,$(mId==='s_xmodel'?'#s_xstream':'#s_cstream')?$(mId==='s_xmodel'?'#s_xstream':'#s_cstream').checked===true:undefined);}
//@@ end

function testMain(){testModel('s_cbase','s_ckey','s_cmodel','testC','gpt-4o-mini');}
function testAux(){testModel('s_xbase','s_xkey','s_xmodel','testX','');}
/* 「测试主模型」使用短提示和至少256 token正文额度，通话发的是上万字符、上千 token、190 秒超时。
   两者差两个数量级，所以测试通过完全不代表通话打得通。这一条按通话的真实规模发一次。 */
function callScaleFiller(chars){const unit='这是一次按真实通话规模构造的连通性测试，用来把上下文占到通话那么大，好看清这条线路扛不扛得住。';const times=Math.max(1,Math.ceil(chars/unit.length));return unit.repeat(times).slice(0,chars);}
async function testCallScale(){const o=$('#testCall');if(!o)return;
  const base=(($('#s_cbase')||{value:''}).value||'').trim().replace(/\/+$/,''),key=(($('#s_ckey')||{value:''}).value||'').trim(),model=(($('#s_cmodel')||{value:''}).value||'').trim();
  if(!base||!key||!model){o.style.color='#e85';o.textContent='先填地址、Key 和模型名';return;}
  const max=Math.max(200,Math.min(8192,parseInt(($('#s_cmax_call')||{value:''}).value,10)||parseInt(($('#s_cmax')||{value:''}).value,10)||900)),chars=18000;
  const request=modelProbeBody(model,base,'只回三个字：我在。',max);request.messages.unshift({role:'system',content:callScaleFiller(chars)});const body=JSON.stringify(request);
  if(!await uiConfirm('这会按真实通话的大小真发一次请求：上下文约 '+chars+' 字符，回复上限 '+max+' token，最长等 190 秒。会真实消耗额度，继续吗？'))return;
  o.style.color='#999';o.textContent='测试中…按通话规模发，最长要等 190 秒';
  const started=Date.now(),secs=()=>((Date.now()-started)/1000).toFixed(1);
  await modelProbeModes(o,base,key,request,'通话规模测试',190000,$('#s_cstream')?$('#s_cstream').checked===true:undefined);}

function saveTestedSearch(mode,seb,sek,sem){const old=S.settings.search||{},base=((seb&&seb.value.trim())||(mode==='jina'?'https://s.jina.ai':'')),key=(sek&&sek.value.trim())||'',model=(sem&&sem.value.trim())||old.model||'';S.settings.search={streaming:$('#s_sestream')?$('#s_sestream').checked===true:old.streaming===true,mode,base:base.replace(/\/+$/,''),key,model};S.settings.web=Object.assign({},S.settings.web||{},{enabled:true});save();}
async function testSE(){const o=$('#testSE');if(!o)return;o.style.color='#999';o.textContent='测试中…';
  const mode=(S.settings.search||{}).mode||'jina';const seb=$('#s_sebase'),sek=$('#s_sekey'),sem=$('#s_semodel');
  try{
    if(mode==='model'){const a=S.settings.chat;const base=(((seb&&seb.value.trim())||a.base||'')).replace(/\/+$/,'');const key=(sek&&sek.value.trim())||a.key;const model=(sem&&sem.value.trim())||a.model;
      if(!base||!key){o.style.color='#e85';o.textContent='先填地址和Key';return;}
//@@ web
      const result=await modelProbeModes(o,base,key,modelProbeBody(model,base,'回个"在"',undefined,false),'联网模型',45000,$('#s_sestream')?$('#s_sestream').checked===true:(S.settings.search||{}).streaming===true);
//@@ private
      const result=await modelProbeModes(o,base,key,modelProbeBody(model,base,'回个"在"'),'联网模型',45000,$('#s_sestream')?$('#s_sestream').checked===true:(S.settings.search||{}).streaming===true);
//@@ end
      if(result&&!result.usedAlternate){saveTestedSearch(mode,seb,sek,sem);o.textContent+='；已保存。本次未验证实时联网能力。';}
      else if(result)o.textContent+='；本次未保存配置，也未验证实时联网能力。';
    }else{const base=(((seb&&seb.value.trim())||'https://s.jina.ai')).replace(/\/+$/,'');const key=(sek&&sek.value.trim());const h={'Accept':'text/plain','X-Respond-With':'no-content'};if(key)h['Authorization']='Bearer '+key;
      const r=await fetchT(base+'/'+encodeURIComponent('OpenAI'),{headers:h});
      await modelProbeSearch(r);saveTestedSearch(mode,seb,sek,sem);o.style.color='#19a463';o.textContent='✅ 已收到搜索结果，已保存并启用角色联网';}
  }catch(e){o.style.color='#e85';o.textContent='❌ '+apiCaughtCN(e);}}
function visionTestImage(){try{const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let code='';for(let i=0;i<4;i++)code+=chars[Math.floor(Math.random()*chars.length)];const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');x.fillStyle='#f7f7f4';x.fillRect(0,0,640,480);x.fillStyle='#e84b55';x.fillRect(42,45,150,115);x.fillStyle='#3d7ee8';x.beginPath();x.arc(535,105,66,0,Math.PI*2);x.fill();x.fillStyle='#202124';x.font='bold 112px sans-serif';x.textAlign='center';x.fillText(code,320,320);x.font='30px sans-serif';x.fillText('请读出上面的四位验证码',320,390);return {dataURL:c.toDataURL('image/jpeg',.9),code};}catch(_){return null;}}
async function testVision(mode){mode=mode||'auto';const o=$('#testV');if(!o)return;o.style.color='#999';o.textContent=mode==='chat'?'正在只测试聊天模型看图…':mode==='backup'?'正在只测试备用识图…':'正在测试自动切换且不会并发重复…';
  const old=JSON.stringify(S.settings.vision||{}),oldObj=S.settings.vision||{};S.settings.vision={base:($('#s_vbase').value.trim()||'').replace(/\/+$/,''),key:$('#s_vkey').value.trim(),model:$('#s_vmodel').value.trim(),fallbackModel:($('#s_vfallback').value||'').trim(),protocols:oldObj.protocols||{},lastGoodModel:oldObj.lastGoodModel||'',chatImageFailedKey:oldObj.chatImageFailedKey||'',chatImageFailedAt:+oldObj.chatImageFailedAt||0};
  const hasExternalBackup=!!(S.settings.vision.base&&S.settings.vision.key&&S.settings.vision.model);if(mode==='backup'&&!hasExternalBackup&&!aiCoreOn()){try{S.settings.vision=JSON.parse(old);}catch(_){}o.style.color='#e85';o.textContent='先把备用识图的地址、Key 和模型填写完整';return;}
  try{const card=visionTestImage();if(!card)throw new Error('测试图片生成失败');const txt=await visionAPI(card.dataURL,'请查看图片中央的大字，只回复四位验证码，不要解释。',mode==='chat'?{forceChat:true,primaryOnly:true}:mode==='backup'?{backupOnly:true}:{forceChat:true});if((''+txt).toUpperCase().replace(/[^A-Z0-9]/g,'')!==card.code)throw new Error('接口有回复，但没读出随机验证码 '+card.code+'，不能算真正识图');save();const vi=_visionLast||{},way=vi.protocol==='anthropic'?'Claude原生图片协议':vi.protocol==='openai'?'兼容图片协议':vi.protocol==='relay-chat'?'内置聊天线路':vi.protocol==='relay-vision'?'内置备用线路':'图片协议';o.style.color='#19a463';o.textContent=vi.fallback?'✅ 备用识图成功：'+vi.model+' · '+way+(mode==='auto'?'（确认是在聊天模型失败后才接管）':''):'✅ 聊天模型直接看图成功：'+vi.model+' · '+way+'（本次只请求了聊天线路）';toast('图片理解路线已严格验证并保存');}
  catch(e){try{S.settings.vision=JSON.parse(old);save(0);}catch(_){}o.style.color='#e85';o.textContent=e.name==='AbortError'?'❌ 超时：模型或中转响应太慢':'❌ '+(e.message||'识图失败').slice(0,170);}}
async function testImg(){const o=$('#testImgO');if(!o)return;o.style.color='#999';o.textContent='真生成一张测试图中…（约30-60秒，别急）';
  const base=((($('#s_ibase')&&$('#s_ibase').value.trim())||(S.settings.chat&&S.settings.chat.base)||'').replace(/\/+$/,''));
  const key=($('#s_ikey')&&$('#s_ikey').value.trim())||(S.settings.chat&&S.settings.chat.key)||'';
  const model=($('#s_imgmodel')&&$('#s_imgmodel').value.trim())||S.settings.imgModel||'gpt-image-2';
  if(!base||!key){o.style.color='#e85';o.textContent='先填接口地址和Key（留空会用聊天模型的，但聊天那栏也得先填好）';return;}
  const t0=Date.now();
  try{const out=await imageGenerateExternal(base,key,model,'一只可爱的小猫坐在窗台上，阳光明媚，真实照片质感','1024x1024'),sec=Math.round((Date.now()-t0)/1000),url=out&&out.url;
    await modelProbeImage(url);o.style.color='#19a463';o.innerHTML='✅ 出图成功（'+sec+'秒，'+esc(out.endpoint||'image')+'）这个模型能用 👍'+(typeof url==='string'&&url.indexOf('http')===0?'　<a href="'+esc(url)+'" target="_blank" style="color:#54a0ff">点开看</a>':'');
  }catch(e){o.style.color='#e85';o.textContent='❌ '+apiCaughtCN(e);}}
async function testSTT(){const o=$('#testS');if(!o)return;const base=((($('#s_sbase')||{}).value)||'').trim().replace(/\/+$/,''),key=((($('#s_skey')||{}).value)||'').trim(),model=((($('#s_smodel')||{}).value)||'').trim()||'whisper-1',lang=sttLangCode(((($('#s_slang')||{}).value)||'zh-CN')),saved=S.settings.stt||{};if(!base||!key){o.style.color='#e85';o.textContent='先填语音转文字接口地址和 API Key';return;}if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||typeof MediaRecorder==='undefined'){o.style.color='#e85';o.textContent='当前浏览器不能录音，请用 Safari/Chrome 并允许麦克风权限';return;}let stream=null;try{o.style.color='#d7a8bf';o.textContent='🎙️ 正在录音，请说一句话（5秒）…';stream=await navigator.mediaDevices.getUserMedia({audio:true});const types=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'],type=types.find(t=>!MediaRecorder.isTypeSupported||MediaRecorder.isTypeSupported(t))||'',chunks=[],mr=type?new MediaRecorder(stream,{mimeType:type}):new MediaRecorder(stream),stopped=new Promise((resolve,reject)=>{mr.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};mr.onstop=resolve;mr.onerror=e=>reject((e&&e.error)||new Error('录音失败'));});mr.start(250);await new Promise(resolve=>setTimeout(resolve,5000));mr.stop();await stopped;stream.getTracks().forEach(t=>t.stop());stream=null;const blob=new Blob(chunks,{type:mr.mimeType||type||'audio/webm'});if(!blob.size)throw new Error('没有录到声音，请检查麦克风权限');o.textContent='录音完成，正在让模型识别并检查时间轴…';S.settings.stt={base,key,model,lang};const j=await sttRequest(blob,{timestamps:true,lang}),text=String(j&&j.text||'').replace(/\s+/g,' ').trim(),rows=Array.isArray(j&&j.segments)?j.segments:Array.isArray(j&&j.chunks)?j.chunks:[],timed=rows.some(x=>{const ts=x&&x.timestamp||x&&x.timestamps||[],a=Number(x&&x.start!=null?x.start:ts[0]),b=Number(x&&x.end!=null?x.end:ts[1]);return Number.isFinite(a)&&Number.isFinite(b)&&b>a;});if(!text&&!rows.some(x=>typeof x.text==='string'&&x.text.trim()))throw new Error('接口已响应，但没有识别到文字；请对着麦克风清楚说一句再试');save(0);if(timed){o.style.color='#19a463';o.textContent='✅ 测试成功：能识别语音，也能返回影片字幕时间轴。识别到“'+(text||String(rows[0]&&rows[0].text||'').trim()).slice(0,36)+'”';}else{o.style.color='#d99b38';o.textContent='⚠️ 能识别语音，但这个模型没有返回分段时间轴：微信语音可用，影片“一键提取字幕”不可用。识别到“'+text.slice(0,36)+'”';}}catch(e){S.settings.stt=saved;o.style.color='#e85';o.textContent='❌ '+((e&&e.message)||apiCaughtCN(e)||'测试失败').slice(0,180);}finally{if(stream)stream.getTracks().forEach(t=>t.stop());}}
async function testTTS(){
  const o=$('#testT');if(!o)return;
  const value=id=>String(($('#'+id)||{}).value||'').trim(),provider=value('s_tprovider'),base=value('s_tbase').replace(/\/+$/,''),key=value('s_tkey'),model=value('s_tmodel'),voice=value('s_tvoice'),group=value('s_tgroup');
  if(!base||(!key&&provider!=='fishmcp')){o.style.color='#e85';o.textContent='请先填写外置语音接口地址和 API Key；此测试不会调用内置语音';return;}
  const externalConfig={provider,base,key,model,voice,group};
  audioUnlock();o.style.color='#999';o.textContent='正在测试填写的外置语音接口…';
  try{initAudio();const testOptions={externalConfig,tries:1,languageBoost:'auto'};testOptions.throwExternalError=true;const ab=await ttsArr('喵～ 测试成功啦',{voice:{engine:'api',ttsVoice:voice}},testOptions);
    if(ab){const buf=await decodeBuf(ab);if(buf){audioUnlock();const played=await playBuf(buf);o.style.color=played?'#19a463':'#d99b38';o.textContent=played?'✅ 外置语音生成成功（已播放）':'⚠️ 外置接口已生成语音，但本次播放被手机系统拦住了，请再点一次测试';}else{o.style.color='#d99b38';o.textContent='⚠️ 外置接口返回数据，但音频格式暂时无法播放';}}
    else{o.style.color='#e85';o.textContent='❌ 外置接口未返回语音，请检查地址、Key 和音色；未使用内置语音';}
  }catch(e){o.style.color='#e85';o.textContent='❌ 外置语音测试失败：'+e.message;}
}
// 拉取海螺账号下的可用音色（系统音色 + 你克隆的），点一下填入「默认音色」
let _voiceList=[],_voiceQ='';
const VOICE_PRESETS=[
  {id:'qingshouyin20260726',name:'青受音',clone:true,preset:true},
  {id:'xiayizhou20260725',name:'夏以昼',clone:true,preset:true},
  {id:'phonevoice20260709b',name:'月岛萤',clone:true,preset:true},
  {id:'phonevoice20260709a',name:'御叔',clone:true,preset:true}
];
function mergeVoicePresets(list){const out=Array.isArray(list)?list.slice():[],seen=new Set(out.map(v=>String(v&&v.id||'')));VOICE_PRESETS.forEach(v=>{if(!seen.has(v.id))out.unshift(v);});return out;}
function fishVoiceItems(d){const raw=Array.isArray(d)?d:(Array.isArray(d&&d.items)?d.items:(Array.isArray(d&&d.results)?d.results:(Array.isArray(d&&d.data)?d.data:(Array.isArray(d&&d.models)?d.models:[]))));
  return raw.map(v=>{const id=v&&String(v.id||v._id||v.reference_id||v.model_id||'').trim(),name=v&&String(v.title||v.name||v.display_name||v.description||id||'Fish 音色').trim();return id?{id,name,clone:true}:null;}).filter(Boolean);}
async function pullVoices(){const base=($('#s_tbase')?$('#s_tbase').value.trim().replace(/\/+$/,''):'');const key=($('#s_tkey')?$('#s_tkey').value.trim():'');
  toast('正在拉取外置账号音色…');
  try{if(!base||!key){toast('请先填写外置语音接口地址和 API Key');return;}
    const provider=ttsProviderKind({provider:($('#s_tprovider')?$('#s_tprovider').value:''),base}),group=($('#s_tgroup')?$('#s_tgroup').value.trim():''),cfg={provider,base,key,model:($('#s_tmodel')?$('#s_tmodel').value.trim():''),group};
    if(!['mossland','fish','minimax'].includes(provider)){toast('当前支持拉取 MiniMax 海螺、Mossland 或 Fish 音色');return;}
    const r=await externalTtsRelay(cfg,{operation:'list_voices'}),d=await r.json().catch(()=>null);
    if(provider==='mossland'){const rows=(d&&d.data)||[];_voiceList=rows.map(v=>({id:String(v&&v.id||''),name:String(v&&v.name||v&&v.id||'Mossland 音色'),clone:true})).filter(v=>v.id);if(!_voiceList.length){toast('Mossland账号里没有可用音色');return;}}
    else if(provider==='fish'){_voiceList=fishVoiceItems(d);if(!_voiceList.length){toast('Fish账号里没拉到音色，先确认克隆已完成');return;}}
    else{if(!d||(d.base_resp&&d.base_resp.status_code!==0))throw new Error((d&&d.base_resp&&d.base_resp.status_msg)||'海螺没有返回音色');const clones=(d.voice_cloning||[]).map(v=>({id:v.voice_id,name:v.voice_name||'我的克隆',clone:true})),sys=(d.system_voice||[]).map(v=>({id:v.voice_id,name:v.voice_name||v.voice_id}));_voiceList=mergeVoicePresets(clones.concat(sys));}
    _voiceQ='';showVoicePicker();
  }catch(e){toast('拉取失败：'+String((e&&e.message)||e||'检查地址、Key 和网络').slice(0,180));}}
function showVoicePicker(){const q=(_voiceQ||'').toLowerCase();
  const list=_voiceList.filter(v=>!q||(''+v.id).toLowerCase().indexOf(q)>=0||(''+v.name).toLowerCase().indexOf(q)>=0);
  openModal(`<h3>选个音色（共${_voiceList.length}个）</h3>
    <div class="field"><input id="vp_q" placeholder="搜名字或ID…" value="${esc(_voiceQ)}" oninput="_voiceQ=this.value;showVoicePicker();setTimeout(()=>{var e=document.getElementById('vp_q');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);}},0)"></div>
    <div style="max-height:50vh;overflow:auto">${list.slice(0,150).map(v=>`<div class="it" onclick="pickVoice('${esc(v.id)}')" style="cursor:pointer"><span>${v.clone?'<b style="color:#ffb83b">我的克隆 · </b>':''}${esc(v.name)}<br><small style="color:#888">${esc(v.id)}</small></span><span class="v">选</span></div>`).join('')||'<div class="empty" style="padding:20px">没有匹配的</div>'}${list.length>150?'<div class="hint" style="padding:8px">只显示前150个，用搜索找更快</div>':''}</div>
    <button class="btn g" style="margin-top:8px" onclick="closeModal()">关闭</button>`);}
function pickVoice(id){const el=$('#s_tvoice');if(el)el.value=id;if(typeof closeModal==='function')closeModal();toast('已选音色：'+id);}
function pickTtsModel(m){const el=$('#s_tmodel');if(el)el.value=m;toast('已选模型：'+m);}
function pickTtsProvider(base,model,provider){const b=$('#s_tbase'),m=$('#s_tmodel'),p=$('#s_tprovider');if(b)b.value=base;if(m)m.value=model;if(p)p.value=provider||'';if(typeof NorthFishMcp!=='undefined')NorthFishMcp.refreshPanel();toast('已填语音平台与模型：'+model);}

/* ---------- 世界书 ---------- */
let _worldbookCategoryFilter='all';
function worldbookCategoryRows(){const rows=Array.isArray(S.worldbookCategories)?S.worldbookCategories:[],seen=new Set();return rows.filter(x=>{const id=String(x&&x.id||''),name=String(x&&x.name||'').trim();if(!/^[a-z0-9_-]{1,80}$/i.test(id)||!name||seen.has(id))return false;seen.add(id);return true;});}
function worldbookEntryCategoryId(w){const id=String(w&&w.categoryId||'');return id&&worldbookCategoryRows().some(x=>String(x.id)===id)?id:'';}
function worldbookCategoryName(id){const row=worldbookCategoryRows().find(x=>String(x.id)===String(id||''));return row?String(row.name):'未分类';}
function worldbookCategoryFilterSet(id){id=String(id||'all');if(id!=='all'&&id!=='uncategorized'&&!worldbookCategoryRows().some(x=>String(x.id)===id))id='all';_worldbookCategoryFilter=id;render();}
function worldbookCategoryFilteredRows(){const all=S.worldbook||[],id=_worldbookCategoryFilter;if(id==='all')return all.slice();if(id==='uncategorized')return all.filter(w=>!worldbookEntryCategoryId(w));return all.filter(w=>worldbookEntryCategoryId(w)===id);}
function worldbookCategoryCleanName(v){return String(v||'').replace(/\s+/g,' ').trim().slice(0,24);}
function worldbookCategoryNameError(name,skipId){if(!name)return'请填写分类名称';if(name==='全部'||name==='未分类')return'“全部”和“未分类”是系统筛选名称';if(worldbookCategoryRows().some(x=>String(x.id)!==String(skipId||'')&&String(x.name).toLowerCase()===name.toLowerCase()))return'已经有同名分类';return'';}
function worldbookModal(html){openModal(html);const m=$('#modal');if(!m)return;m.classList.add('worldbook-modal','dy-solid-modal');m.classList.remove('gamehub-modal','dy-solid-light','dy-solid-wx','dy-solid-dy','dy-solid-pet');}
// WORLDBOOK_ARCHIVE_V1: real archive actions and counts; grouping never changes injection order.
let _worldbookSearch='';
function worldbookAttr(value){return esc(value).replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function worldbookActionId(id){return worldbookAttr(JSON.stringify(String(id)));}

function worldbookSearchSet(value){_worldbookSearch=String(value||'').slice(0,200);const old=$('#wb_search'),pos=old&&old.selectionStart;render();const el=$('#wb_search');if(el){el.focus();if(pos!=null)el.setSelectionRange(pos,pos);}}
function worldbookIconIndex(w){const n=String(w&&w.name||'');return /微信|电话|朋友圈/.test(n)?2:/扮演|角色|身份/.test(n)?3:/约会|恋爱/.test(n)?4:/小黑屋|禁闭|密室|锁/.test(n)?5:/游戏|怪谈|剧场/.test(n)?6:7;}
function worldbookScopesOn(){return WORLD_SCOPE_OPTIONS.some(([k])=>worldbookScopeOn(k));}
function worldbookScopesToggle(){S.settings=S.settings||{};if(worldbookScopesOn()){S.settings._worldbookAppsBeforePause=Object.fromEntries(WORLD_SCOPE_OPTIONS.map(([k])=>[k,worldbookScopeOn(k)]));S.settings.worldbookApps=Object.fromEntries(WORLD_SCOPE_OPTIONS.map(([k])=>[k,false]));}else{const old=S.settings._worldbookAppsBeforePause;S.settings.worldbookApps=old&&WORLD_SCOPE_OPTIONS.some(([k])=>old[k]!==false)?{...old}:Object.fromEntries(WORLD_SCOPE_OPTIONS.map(([k])=>[k,true]));delete S.settings._worldbookAppsBeforePause;}save();render();}
function worldbookScopeSettings(){worldbookModal(`<h3>允许这些软件吃世界书</h3><div class="hint">按软件选择共享范围。停用软件后，该软件不会读取世界书；不会删除档案。</div><div class="section">${WORLD_SCOPE_OPTIONS.map(([k,t])=>`<label class="avline"><span>${esc(t)}</span><button type="button" class="sw ${worldbookScopeOn(k)?'on':''}" role="switch" aria-checked="${worldbookScopeOn(k)}" aria-label="${esc(t)}使用世界书" onclick="worldbookScopeToggle('${k}')"></button></label>`).join('')}</div><button class="btn p" onclick="closeModal()">完成</button>`);}
function worldbookScopeToggle(k){toggleWorldScope(k);worldbookScopeSettings();}
function worldbookHelp(){worldbookModal(`<h3>世界书使用说明</h3><div class="wb-help"><p>世界书 = 给所有角色共享的设定/常识。已启用的“常驻”档案每次生效；“关键词”档案在对话命中关键词时注入。可为每本档案指定作用角色。</p><p>“常用档案”是你手动置顶的收藏，和“常驻”触发方式是两件事；置顶、分类与搜索只改变列表，不改变注入顺序或触发规则。</p><p>分类只方便你整理和查看，不会改变作用角色与生效范围。</p><p>支持导入 TXT、MD、JSON，导入只会追加，不会覆盖现有内容；TXT/MD 会作为一条常驻世界书。导入默认进入“未分类”，重复内容会跳过。</p><p>顶上的“本 / 启用”只计算真实世界书。“允许这些软件吃世界书”是共享范围设置，不占世界书本数；它的总开关停用后，再打开会恢复你原先的软件选择。</p></div><button class="btn p" onclick="closeModal()">知道了</button>`);}
function worldbookPinToggle(id){const w=(S.worldbook||[]).find(x=>x.id===id);if(!w)return;w.pinned=!w.pinned;save();closeModal();render();}
function worldbookDuplicate(id){const w=(S.worldbook||[]).find(x=>x.id===id);if(!w)return;S.worldbook.push({...w,id:uid(),name:String(w.name||'未命名')+'（副本）',enabled:false,contacts:(w.contacts||[]).slice()});save();closeModal();render();toast('已复制，副本默认停用');}
function worldbookExport(id){const w=(S.worldbook||[]).find(x=>x.id===id);if(!w)return;downloadBlob(new Blob([JSON.stringify({worldbook:[w]},null,2)],{type:'application/json'}),String(w.name||'世界书').replace(/[\\/:*?"<>|]/g,'_')+'.json');}
async function worldbookDeleteAsk(id){const w=(S.worldbook||[]).find(x=>x.id===id);if(!w)return;if(await uiConfirm('删除世界书“'+(w.name||'未命名')+'”？内容将从当前档案库移除。',{danger:true,yes:'删除'}))delWorld(id);}
function worldbookEntryMenu(id){const w=(S.worldbook||[]).find(x=>x.id===id);if(!w)return;const j=worldbookActionId(id);worldbookModal(`<h3>${esc(w.name||'未命名')}</h3><div class="wb-menu"><button class="btn g" onclick="editWorld(${j})">编辑内容、分类与触发方式</button><button class="btn g" onclick="worldbookPinToggle(${j})">${w.pinned?'移出常用档案':'设为常用档案'}</button><button class="btn g" onclick="worldbookDuplicate(${j})">复制档案（副本默认停用）</button><button class="btn g" onclick="worldbookExport(${j})">导出 JSON</button><button class="btn d" onclick="worldbookDeleteAsk(${j})">删除档案</button></div><button class="btn g" onclick="closeModal()">取消</button>`);}
function renderWorldbook(){
 const categories=worldbookCategoryRows();if(_worldbookCategoryFilter!=='all'&&_worldbookCategoryFilter!=='uncategorized'&&!categories.some(x=>String(x.id)===_worldbookCategoryFilter))_worldbookCategoryFilter='all';
 const all=(S.worldbook||[]).filter(Boolean),q=_worldbookSearch.trim().toLocaleLowerCase(),rows=worldbookCategoryFilteredRows().filter(w=>!q||[w.name,w.content,w.keys,worldbookCategoryName(w.categoryId)].join('\n').toLocaleLowerCase().includes(q)),pinned=rows.filter(w=>w.pinned),other=rows.filter(w=>!w.pinned),system=_worldbookCategoryFilter==='all'&&(!q||'允许这些软件吃世界书 系统 共享范围'.includes(q));
 const count=id=>id==='all'?all.length:id==='uncategorized'?all.filter(w=>!worldbookEntryCategoryId(w)).length:all.filter(w=>worldbookEntryCategoryId(w)===id).length,chip=(id,label)=>`<button type="button" class="${_worldbookCategoryFilter===id?'on':''}" aria-pressed="${_worldbookCategoryFilter===id}" onclick="worldbookCategoryFilterSet('${id}')">${id==='all'?'<span class="wb-paw"><svg viewBox="0 0 24 24"><ellipse cx="5" cy="7" rx="2.3" ry="3"/><ellipse cx="11" cy="4" rx="2.3" ry="3"/><ellipse cx="17" cy="7" rx="2.3" ry="3"/><ellipse cx="21" cy="12" rx="2" ry="2.8"/><path d="M5 17q1-5 6-5t7 5q3 6-4 4-3-1-5 0-6 2-4-4Z"/></svg></span> ':''}${esc(label)} ${count(id)}</button>`;
 const card=w=>{const id=worldbookActionId(w.id),category=worldbookEntryCategoryId(w);return `<article class="wb-row" data-world-id="${worldbookAttr(w.id)}"><button type="button" class="wb-row-main" onclick="editWorld(${id})"><i class="wb-art wb-art-${worldbookIconIndex(w)}" aria-hidden="true"></i><span><b>${esc(w.name||'未命名')}</b><small>${esc(String(w.content||'').replace(/\s+/g,' ').slice(0,110)||'还没有填写内容')}</small></span></button><div class="wb-tags"><button type="button" onclick="editWorld(${id})">${w.always?'常驻':'关键词'}</button><button type="button" class="category" onclick="editWorld(${id})">${esc(category?worldbookCategoryName(category):'未分类')}</button></div><button type="button" class="wb-switch ${w.enabled?'on':''}" role="switch" aria-checked="${!!w.enabled}" aria-label="启用${worldbookAttr(w.name||'未命名')}" onclick="toggleWorld(${id})"><i></i></button><button type="button" class="wb-more" aria-label="${worldbookAttr(w.name||'未命名')}更多操作" onclick="worldbookEntryMenu(${id})">···</button></article>`;};
 return `<div class="worldbook-archive"><div class="nav wb-nav"><button class="l" aria-label="返回" onclick="back()">‹</button><div class="t"><b>世界书</b><small>LORE ARCHIVE</small></div><div class="r"><button onclick="worldbookCategoryManage()">分类</button><span>│</span><button onclick="worldbookImportFile()">导入</button><button class="wb-plus" aria-label="新建世界书" onclick="editWorld()">＋</button></div></div><div class="wb-scroll"><section class="wb-hero"><i class="wb-art wb-art-0" aria-hidden="true"></i><div><h2>猫猫档案库</h2><p>把角色需要记住的世界，整理在这里。</p></div><div class="wb-stats"><span><b>${all.length}</b><small>本</small></span><span><b>${all.filter(w=>w.enabled).length}</b><small>启用</small></span></div></section><button class="wb-helpbar" onclick="worldbookHelp()" title="分类只方便你整理和查看，不改变生效规则"><i>ⓘ</i><span>世界书会为角色补充共享设定与常识</span><b>查看说明 ›</b></button><label class="wb-search"><span aria-hidden="true"><svg viewBox="0 0 32 28"><path d="M10 8q6-3 12 0l-6 7Z" fill="currentColor"/><path d="M16 14v4m0 0q-4 6-8 0m8 0q4 6 8 0M2 12l6 2M1 18l7-1M24 14l6-2m-6 5 7 1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></span><input type="search" id="wb_search" placeholder="搜索世界书" aria-label="搜索世界书" value="${worldbookAttr(_worldbookSearch)}" oninput="worldbookSearchSet(this.value)"></label><div class="wb-tabs" role="group" aria-label="世界书分类">${chip('all','全部')}${chip('uncategorized','未分类')}${categories.map(x=>chip(String(x.id),String(x.name))).join('')}</div>
 ${(system||pinned.length)?`<section class="wb-group"><header><h3>常用档案</h3><span>${pinned.length+(system?1:0)} 个档案</span></header>${system?`<article class="wb-row wb-system"><button type="button" class="wb-row-main" onclick="worldbookScopeSettings()"><i class="wb-art wb-art-1" aria-hidden="true"></i><span><b>允许这些软件吃世界书</b><small>已允许 ${WORLD_SCOPE_OPTIONS.filter(([k])=>worldbookScopeOn(k)).length} 类软件使用设定</small></span></button><button type="button" class="wb-switch ${worldbookScopesOn()?'on':''}" role="switch" aria-checked="${worldbookScopesOn()}" aria-label="允许软件使用世界书" onclick="worldbookScopesToggle()"><i></i></button><button type="button" class="wb-more" aria-label="共享范围更多操作" onclick="worldbookScopeSettings()">···</button></article>`:''}${pinned.map(card).join('')}</section>`:''}
 ${other.length?`<section class="wb-group"><header><h3>其他档案</h3><span>${other.length} 个档案</span></header>${other.map(card).join('')}</section>`:(!pinned.length&&!system?'<div class="wb-empty">'+(q?'没有找到匹配的档案':all.length?'这个分类里还没有内容':'还没有世界书，点下方新建档案')+'</div>':'')}
 <button class="wb-create" onclick="editWorld()"><span><svg viewBox="0 0 32 32"><path d="M3 11q7-2 13 2 6-4 13-2v18q-7-3-13 0-6-3-13 0Zm13 2v16M8 10 9 3l6 6m4 0 6-6 1 7"/></svg></span>新建世界书</button><div class="wb-footer" aria-hidden="true"></div></div></div>`;
}
function toggleWorld(id){const w=S.worldbook.find(x=>x.id===id);if(!w)return;w.enabled=!w.enabled;save();render();}
function editWorld(id){const w=id?S.worldbook.find(x=>x.id===id):{id:uid(),name:'',keys:'',content:'',enabled:true,always:false,contacts:[],categoryId:_worldbookCategoryFilter!=='all'&&_worldbookCategoryFilter!=='uncategorized'?_worldbookCategoryFilter:'',_new:true};
  if(!w)return;const wc=w.contacts||[];const cs=S.contacts.filter(c=>!c.deleted),categoryId=worldbookEntryCategoryId(w),categories=worldbookCategoryRows();
  worldbookModal(`<h3>${id?'编辑':'新建'}世界书</h3>
    <div class="field"><label>名称</label><input id="w_name" value="${worldbookAttr(w.name)}" placeholder="比如：世界观/某个地点"></div>
    <div class="field"><label>分类（只用于整理查看）</label><select id="w_category" style="width:100%;border:1px solid #38383a;border-radius:8px;padding:9px;background:#2c2c2e;color:#eee"><option value="">未分类</option>${categories.map(x=>`<option value="${worldbookAttr(x.id)}" ${String(x.id)===categoryId?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>
    <div class="field"><label>触发关键词（逗号分隔，常驻可不填）</label><input id="w_keys" value="${worldbookAttr(w.keys)}" placeholder="苏州,公司"></div>
    <div class="field"><label>内容</label><textarea id="w_content" rows="4">${esc(w.content)}</textarea></div>
    <div class="field"><label class="avline">常驻（每次都生效）<span class="sw ${w.always?'on':''}" id="w_always" onclick="this.classList.toggle('on')"></span></label></div>
    <div class="field"><label>对谁生效（都不选=所有角色共享）</label>
      ${cs.length?cs.map(c=>`<label class="avline" style="font-weight:400">${esc(c.remark||c.name)}<span class="sw ${wc.indexOf(c.id)>=0?'on':''}" data-ct="${c.id}" onclick="this.classList.toggle('on')"></span></label>`).join(''):'<div style="font-size:12px;color:#999">还没有角色</div>'}</div>
    <div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="saveWorld(${worldbookActionId(w.id)},${!!w._new})">保存</button></div>
    ${id?`<button class="btn d" style="margin-top:10px" onclick="worldbookDeleteAsk(${worldbookActionId(w.id)})">删除</button>`:''}`);}
function saveWorld(id,isNew){const contacts=[...document.querySelectorAll('[data-ct].on')].map(e=>e.getAttribute('data-ct')),selected=String($('#w_category')&&$('#w_category').value||''),categoryId=worldbookCategoryRows().some(x=>String(x.id)===selected)?selected:'';
  const w={id,name:$('#w_name').value.trim()||'未命名',keys:$('#w_keys').value.trim(),content:$('#w_content').value.trim(),enabled:true,always:$('#w_always').classList.contains('on'),contacts,categoryId};
  if(isNew)S.worldbook.push(w);else{const i=S.worldbook.findIndex(x=>x.id===id);if(i<0)return;w.enabled=S.worldbook[i].enabled;w.pinned=!!S.worldbook[i].pinned;S.worldbook[i]=w;}
  save();closeModal();render();}
function delWorld(id){S.worldbook=S.worldbook.filter(x=>x.id!==id);save();closeModal();render();}
function worldbookCategoryManage(){const rows=worldbookCategoryRows();worldbookModal(`<h3>世界书分类</h3><div class="hint">分类只改变列表的整理方式，不会改变任何世界书的顺序、生效条件或作用角色。适合按“人物、地点、规则、剧情、资料”等你自己的习惯创建。</div><div class="field" style="display:flex;gap:8px;align-items:center"><input id="worldbook_category_new" maxlength="24" placeholder="新分类名称" style="min-width:0;flex:1"><button class="minibtn" onclick="worldbookCategoryCreate()">添加</button></div><div style="max-height:46vh;overflow:auto">${rows.length?rows.map(x=>{const n=(S.worldbook||[]).filter(w=>worldbookEntryCategoryId(w)===String(x.id)).length;return `<div class="section"><div class="it"><span style="flex:1;min-width:0"><b>${esc(x.name)}</b><small style="display:block;color:#888">${n} 条</small></span><button class="minibtn" onclick="worldbookCategoryRename(${worldbookActionId(x.id)})">改名</button><button class="minibtn" style="color:#ff6b6b" onclick="worldbookCategoryDelete(${worldbookActionId(x.id)})">删除</button></div></div>`;}).join(''):'<div class="empty" style="padding:20px">还没有自定义分类</div>'}</div><button class="btn g" style="margin-top:10px" onclick="closeModal();render()">完成</button>`);}
function worldbookCategoryCreate(){const el=$('#worldbook_category_new'),name=worldbookCategoryCleanName(el&&el.value),err=worldbookCategoryNameError(name);if(err){toast(err);return;}S.worldbookCategories=Array.isArray(S.worldbookCategories)?S.worldbookCategories:[];S.worldbookCategories.push({id:uid(),name});save();worldbookCategoryManage();toast('已添加分类');}
function worldbookCategoryRename(id){const row=worldbookCategoryRows().find(x=>String(x.id)===String(id));if(!row)return;worldbookModal(`<h3>修改分类名称</h3><div class="field"><input id="worldbook_category_rename" maxlength="24" value="${worldbookAttr(row.name)}"></div><div class="btns"><button class="btn g" onclick="worldbookCategoryManage()">返回</button><button class="btn p" onclick="worldbookCategoryRenameSave(${worldbookActionId(id)})">保存</button></div>`);}
function worldbookCategoryRenameSave(id){const row=worldbookCategoryRows().find(x=>String(x.id)===String(id)),el=$('#worldbook_category_rename'),name=worldbookCategoryCleanName(el&&el.value),err=worldbookCategoryNameError(name,id);if(!row)return;if(err){toast(err);return;}row.name=name;save();worldbookCategoryManage();toast('分类名称已保存');}
async function worldbookCategoryDelete(id){const row=worldbookCategoryRows().find(x=>String(x.id)===String(id));if(!row)return;const n=(S.worldbook||[]).filter(w=>String(w&&w.categoryId||'')===String(id)).length;if(!await uiConfirm('删除分类“'+row.name+'”？\n'+(n?('其中 '+n+' 条世界书会回到“未分类”，内容不会删除。'):'这个空分类会被删除。')))return;(S.worldbook||[]).forEach(w=>{if(String(w&&w.categoryId||'')===String(id))w.categoryId='';});S.worldbookCategories=(S.worldbookCategories||[]).filter(x=>String(x&&x.id)!==String(id));if(_worldbookCategoryFilter===String(id))_worldbookCategoryFilter='uncategorized';save();closeModal();render();toast('分类已删除，世界书内容仍保留');}
function worldbookFileBase(name){return String(name||'导入世界书').replace(/\.[^.]+$/,'').trim()||'导入世界书';}
function worldbookJSONList(data){if(Array.isArray(data))return data;if(!data||typeof data!=='object')return[];if(Array.isArray(data.worldbook))return data.worldbook;let e=data.entries||(data.character_book&&data.character_book.entries)||(data.data&&data.data.character_book&&data.data.character_book.entries);if(Array.isArray(e))return e;if(e&&typeof e==='object')return Object.values(e);if(data.content||data.text||data.description)return[data];return[];}
function worldbookImportRows(data,fileName,plainText){const base=worldbookFileBase(fileName);if(data==null){const content=String(plainText||'').replace(/^\uFEFF/,'').trim();return content?[{name:base,keys:'',content:content.slice(0,100000),enabled:true,always:true,contacts:[]}]:[];}return worldbookJSONList(data).slice(0,500).map((x,i)=>{x=x&&typeof x==='object'?x:{};let keys=x.keys!=null?x.keys:(x.key!=null?x.key:(x.keywords!=null?x.keywords:''));if(Array.isArray(keys))keys=keys.join(',');else keys=String(keys||'');let content=x.content!=null?x.content:(x.text!=null?x.text:(x.description!=null?x.description:''));if(content&&typeof content==='object')content=JSON.stringify(content);content=String(content||'').trim().slice(0,100000);const contacts=Array.isArray(x.contacts)?x.contacts.filter(cid=>(S.contacts||[]).some(c=>c&&!c.deleted&&c.id===cid)):[];return{name:String(x.name||x.comment||x.title||(base+(i?' '+(i+1):''))).trim().slice(0,80)||base,keys:keys.trim().slice(0,1000),content,enabled:x.enabled!==false&&x.disable!==true,always:x.always===true||x.constant===true||!keys.trim(),contacts};}).filter(x=>x.content);}
function worldbookReadText(f){return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(new Error('文件读取失败，请重新选择'));r.readAsText(f);});}
function worldbookMergeRows(rows){S.worldbook=S.worldbook||[];let added=0,skipped=0;rows.forEach(w=>{const duplicate=S.worldbook.some(x=>x&&String(x.name||'').trim()===w.name&&String(x.keys||'').trim()===w.keys&&String(x.content||'').trim()===w.content);if(duplicate){skipped++;return;}S.worldbook.push(Object.assign({},w,{id:uid(),categoryId:''}));added++;});if(added){save();render();}toast(added?'已导入 '+added+' 条世界书'+(skipped?'，跳过 '+skipped+' 条重复内容':''):(skipped?'这些内容已经导入过了':'文件里没有可导入的世界书内容'));return{added,skipped};}
async function worldbookImportRead(f){try{if(!f)throw new Error('没有选择文件');if((+f.size||0)>4*1024*1024)throw new Error('文件超过 4MB，请拆分后再导入');const text=await worldbookReadText(f),isJson=/\.json$/i.test(f.name||'')||/json/i.test(f.type||'');let data=null;if(isJson){try{data=JSON.parse(text.replace(/^\uFEFF/,''));}catch(_){throw new Error('JSON 格式不正确，请检查文件后重试');}}const rows=worldbookImportRows(data,f.name,text);worldbookMergeRows(rows);}catch(e){toast((e&&e.message)||'世界书文件导入失败');}}
function worldbookImportFile(){pickFile('.json,.txt,.md,application/json,text/plain,text/markdown',f=>worldbookImportRead(f));}

/* ---------- 查他手机 ---------- */
function openSpy(){if(S.couple&&S.couple.cid&&getC(S.couple.cid)){go('spy',{id:S.couple.cid});return;}
  toast('查手机只对恋人开放💞 先去角色资料页绑定情侣空间');}
let _spyUnlock={},_spyPin='',_spyWrong={},_spyApp=null,_spyShake=false,_spyEnter={},_spyLockUntil={},_spyLockTimer=null,_spyDiaryUnlock={},_spyDiaryPin='',_spyDiaryWrong={},_spyDiaryShake=false,_spyDiaryCaught={},_spyDiaryEntry=-1,_spyDiaryOpening={},_spyDiaryOpenError={};
function spyStartLockTimer(id){if(_spyLockTimer)clearInterval(_spyLockTimer);_spyLockTimer=setInterval(()=>{
  if(!(_spyLockUntil[id]&&Date.now()<_spyLockUntil[id])){clearInterval(_spyLockTimer);_spyLockTimer=null;}
  if(cur().p==='spy')render();},1000);}
function spyLogView(id){const t=_spyEnter[id];if(!t)return;_spyEnter[id]=0;const dur=Math.round((Date.now()-t)/1000);if(dur<3)return;const d=S.spy[id];if(!d)return;d.viewLog=d.viewLog||[];d.viewLog.unshift({ts:Date.now(),dur,accountId:String(actId())});if(d.viewLog.length>40)d.viewLog=d.viewLog.slice(0,40);save();}
function spyPwd(c){const sp=getSpy(c);if(!sp.pwd||!/^\d{4}$/.test(''+sp.pwd)){sp.pwd=String(1000+Math.floor(Math.random()*9000));save();}return sp.pwd;}
function spyDiaryDefaultPwd(c){const raw=S.couple&&S.couple.cid===c.id&&S.couple.startDate||'',m=String(raw).match(/^\d{4}-(\d{2})-(\d{2})$/);if(m)return m[1]+m[2];const d=new Date(+c.createdAt||Date.now());return String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');}
function spyDiaryPwd(c){const sp=getSpy(c);if(!sp.diaryPwd||!/^\d{4}$/.test(''+sp.diaryPwd)){sp.diaryPwd=spyDiaryDefaultPwd(c);save();}return sp.diaryPwd;}
function spyDiaryLockScreen(id,c){const pin=_spyDiaryPin||'',wrong=_spyDiaryWrong[id]||0,dots=[0,1,2,3].map(i=>`<span style="width:13px;height:13px;border-radius:50%;border:1.5px solid #ad8a62;display:inline-block;margin:0 15px;${i<pin.length?'background:#feca57;border-color:#feca57':''}"></span>`).join(''),key=n=>`<button onclick="spyDiaryPinInput('${id}','${n}')" style="width:58px;height:58px;border:1px solid #41352b;border-radius:50%;background:#211b17;color:#f5e7d5;font-size:24px">${n}</button>`,pad=`<div style="display:grid;grid-template-columns:repeat(3,58px);gap:14px 22px;justify-content:center;margin-top:18px">${[1,2,3,4,5,6,7,8,9].map(key).join('')}<button onclick="spyOpen('${id}','')" style="border:0;background:none;color:#8c8177;font-size:13px">返回</button>${key(0)}<button onclick="spyDiaryPinDel('${id}')" style="border:0;background:none;color:#b7aa9d;font-size:22px">⌫</button></div>`;return `<div class="nav" style="background:#15110f"><span class="l" onclick="spyOpen('${id}','')" style="color:#d8c7b4">‹</span><span class="t" style="color:#f1dfca">私人日记</span><span class="r"></span></div><div class="scroll" style="background:linear-gradient(180deg,#17120f,#0c0a09);text-align:center"><div style="width:70px;height:70px;border:1px solid #4a3a2d;border-radius:24px;margin:48px auto 0;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,#2c221c,#17120f)">${svgIc('book',31,'#d8b78f',1.5)}</div><div style="color:#f0ddc7;font-size:18px;font-weight:650;margin-top:18px">此日记已锁定</div><div style="color:#8f8174;font-size:13px;margin-top:8px">输入 ${esc(c.remark||c.name)} 的日记本密码</div><div class="${_spyDiaryShake?'pinshake':''}" style="margin-top:24px">${dots}</div>${wrong?`<div style="color:#fa6969;font-size:12px;margin-top:12px">密码错误 · ta已经发现</div>`:'<div style="height:27px"></div>'}${pad}<div style="height:28px"></div></div>`;}
function spyDiaryBusted(id){if(_spyDiaryCaught[id])return;_spyDiaryCaught[id]=true;const c=getC(id);if(c&&!c.blocked)scheduleFeatureReply(id,featureEventNote('日记密码首次输错',S.me.name+'刚才偷偷打开你手机里的私人日记本，并且第一次就输错了日记密码。你立刻发现ta正在试图看你的日记。请完全按你本人性格、你们当前关系和最近上下文发消息反应：可以质问、紧张、吃醋、委屈、强势、逗ta、追问想看哪一篇，或选择告诉/不告诉密码；不要像安全通知，也不要固定套话。'),120);toast('日记密码输错，ta已经发现了…');}
function spyDiaryPinInput(id,n){if((_spyDiaryPin||'').length>=4)return;_spyDiaryPin=(_spyDiaryPin||'')+n;if(_spyDiaryPin.length>=4){const c=getC(id);if(c&&_spyDiaryPin===String(spyDiaryPwd(c))){_spyDiaryUnlock[id]=true;_spyDiaryPin='';_spyDiaryWrong[id]=0;_spyDiaryShake=false;_spyDiaryOpenError[id]=false;render();setTimeout(()=>spyDiaryOpenToday(id,false),0);}else{_spyDiaryPin='';_spyDiaryWrong[id]=(_spyDiaryWrong[id]||0)+1;_spyDiaryShake=true;spyDiaryBusted(id);render();setTimeout(()=>{_spyDiaryShake=false;if(cur().p==='spy'&&_spyApp==='diary')render();},520);}return;}render();}
function spyDiaryPinDel(id){_spyDiaryPin=(_spyDiaryPin||'').slice(0,-1);render();}
function spyLockAvatar(c){const v=c&&((c._spyAppearance&&c._spyAppearance.avatar)||c.avatar);if(isImg(v))return `<img src="${v}" style="width:100%;height:100%;object-fit:cover">`;if(isStoredImgRef(v)){const key=v.slice(4),src=_imgCache[key];if(src)return `<img src="${src}" style="width:100%;height:100%;object-fit:cover">`;return `<div class="avatar" data-idb-avatar="${esc(key)}" style="width:100%;height:100%;border-radius:0">${_avIc('user')}</div>`;}return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:46px;background:linear-gradient(135deg,#3a3a44,#23232a)">${esc(v||'🙂')}</div>`;}
function renderSpy(id){const c=getC(id);if(!c)return '';
  const nav=t=>`<div class="nav"><span class="l" onclick="back()">‹</span><span class="t">${t}</span><span class="r"></span></div>`;
  if(!(S.couple&&S.couple.cid===id))return shellPageNav('📵 查手机')+`<div class="scroll" style="background:#000"><div class="empty" style="padding:60px 24px;line-height:2">查手机只对【恋人】开放～<br>先去ta资料页 <b>💞 绑定情侣空间</b>，再开 <b>允许查我手机</b>，才能偷看ta的手机。</div></div>`;
  const sp=getSpy(c);
  if(!sp.granted)return shellPageNav((c.remark||c.name)+'的手机')+`<div class="scroll" style="background:#000"><div class="empty" style="padding:60px 24px;line-height:2">还没拿到查看权限～<br>去 <b>${esc(c.remark||c.name)} 的资料页</b> 开「允许查我手机」，或在聊天里求ta同意💗</div></div>`;
  spyPwd(c);
  if(!_spyUnlock[id])return spyLockScreen(id,c);
  if(_spyApp)return spyAppView(id,c,_spyApp);
  return spyHome(id,c,S.spy[id]);}
function spyLockScreen(id,c){const now=new Date();const wk=['周日','周一','周二','周三','周四','周五','周六'][now.getDay()];const pin=_spyPin||'',ui=spyAppearance(c),arg=esc(jq(id)),name=ui.name||c.remark||c.name||'角色';
  const wrong=_spyWrong[id]||0,lockUntil=_spyLockUntil[id]||0,locked=lockUntil>Date.now(),left=Math.ceil((lockUntil-Date.now())/1000);
  if(locked&&!_spyLockTimer)setTimeout(()=>spyStartLockTimer(id),0);
  const dots=[0,1,2,3].map(i=>`<span class="spy-lock-dot ${i<pin.length?'filled':''}"></span>`).join('');
  const av2=spyLockAvatar(c);
  const letters=['','', 'ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
  const key=n=>`<button class="spy-glass spy-lock-key" aria-label="${n}" onclick="spyPin(${arg},'${n}')" ${locked?'disabled':''}><span>${n}</span>${letters[n]?`<small>${letters[n]}</small>`:''}</button>`;
  const pad=`<div class="spy-lock-pad">${[1,2,3,4,5,6,7,8,9].map(key).join('')}<button class="spy-lock-action" onclick="spyExit(${arg})">取消</button>${key(0)}<button class="spy-lock-action" aria-label="删除一位" onclick="spyPinDel(${arg})" ${locked?'disabled':''}>⌫</button></div>`;
  return `<div class="spy-desktop spy-lock-screen">${ui.lockWallpaper?`<div class="spy-wallpaper" aria-hidden="true">${av(ui.lockWallpaper)}</div>`:''}<nav class="spy-home-nav"><button class="spy-glass spy-nav-button" aria-label="返回" onclick="spyExit(${arg})">‹</button><span>手机密码</span><span class="spy-lock-nav-spacer"></span></nav><div class="scroll spy-lock-scroll"><div class="spy-lock-clock"><div>${hm()}</div><p>${now.getMonth()+1}月${now.getDate()}日 ${wk}</p></div><div class="spy-lock-role"><div class="spy-lock-avatar">${av2}</div><p>正在查看</p><strong>${esc(name)}</strong></div><p class="spy-lock-prompt">输入 ${esc(name)} 的手机密码</p><div class="spy-lock-dots ${_spyShake?'pinshake':''}" aria-label="已输入${pin.length}位密码">${dots}</div><div class="spy-lock-error" role="status">${locked?`密码错误，请 ${left} 秒后重试`:(wrong?'密码错误':'')}</div>${pad}</div></div>`;}
function spyPin(id,n){if(_spyLockUntil[id]&&Date.now()<_spyLockUntil[id])return;/* 1分钟重试锁定期间不接受输入 */
  if((_spyPin||'').length>=4)return;_spyPin=(_spyPin||'')+n;
  if(_spyPin.length>=4){const c=getC(id);if(_spyPin===String(spyPwd(c))){_spyUnlock[id]=true;_spyPin='';_spyWrong[id]=0;_spyShake=false;_spyEnter[id]=Date.now();recordVisit(id,'被翻了手机');if(!S.spy[id]){render();spyRefresh(id);}else render();}
    else{_spyWrong[id]=(_spyWrong[id]||0)+1;_spyPin='';_spyShake=true;if(_spyWrong[id]>=3)spyBusted(id);if(_spyWrong[id]>=3){_spyLockUntil[id]=Date.now()+60000;spyStartLockTimer(id);}render();setTimeout(()=>{_spyShake=false;if(cur().p==='spy')render();},520);}return;}
  render();}
function spyPinDel(id){if(_spyLockUntil[id]&&Date.now()<_spyLockUntil[id])return;_spyPin=(_spyPin||'').slice(0,-1);render();}
function spyExit(id){spyLogView(id);_spyUnlock[id]=false;_spyDiaryUnlock[id]=false;_spyDiaryPin='';_spyDiaryCaught[id]=false;_spyDiaryEntry=-1;_spyDiaryOpening[id]=false;_spyDiaryOpenError[id]=false;_spyApp=null;_spyPin='';_spyShake=false;back();}
function spyOpen(id,app){if(_spyApp==='diary'&&app!=='diary'){_spyDiaryUnlock[id]=false;_spyDiaryPin='';_spyDiaryWrong[id]=0;_spyDiaryShake=false;_spyDiaryCaught[id]=false;_spyDiaryEntry=-1;_spyDiaryOpenError[id]=false;}if(app==='settings'&&_spyApp!=='settings')_spySettingsViews.set(spySettingsKey(id),'');_spyApp=app==='events'?null:(app||null);if(cur().p==='spy')render();}
function spyDiaryOpenEntry(id,index){_spyDiaryEntry=Math.max(0,+index||0);render();}
function spyDiaryCloseEntry(){_spyDiaryEntry=-1;render();}
function spyDiaryToggleFavorite(id,index){const sp=S.spy&&S.spy[id],e=sp&&sp.diaryLog&&sp.diaryLog[index];if(!e)return;e.favorite=!e.favorite;if(e.favorite)delete e.expiresAt;else e.expiresAt=Date.now()+86400000;save();render();}
// The diary's own refresh rewrites today's entry; the phone-wide refresh never touches the diary.
async function spyDiaryRewriteToday(id){const c=getC(id),sp=S.spy&&S.spy[id];if(!c||!sp||!_spyDiaryUnlock[id])return;if(_spyDiaryOpening[id]||_roleDiaryBusy){toast('日记正在写，别急~');return;}roleDiaryPrune(sp,Date.now());const index=roleDiaryTodayIndex(sp);if(index<0)return spyDiaryOpenToday(id,false);_spyDiaryOpening[id]=true;_roleDiaryBusy=true;render();let ok=false;try{ok=await roleDiaryGenerateDay(c,sp,roleDiaryDayStart(Date.now()),sp.diaryLog[index]);}finally{_roleDiaryBusy=false;_spyDiaryOpening[id]=false;if(cur().p==='spy'&&_spyApp==='diary')render();}toast(ok?'今天的日记已经重写':'这次没写成，稍后再试');}
async function spyDiaryOpenToday(id,openEntry){const c=getC(id),sp=S.spy&&S.spy[id];if(!c||!sp||!_spyDiaryUnlock[id])return;roleDiaryPrune(sp,Date.now());let index=roleDiaryTodayIndex(sp);if(index>=0){if(openEntry)_spyDiaryEntry=index;_spyDiaryOpenError[id]=false;if(cur().p==='spy'&&_spyApp==='diary')render();return;}if(_spyDiaryOpening[id]||_roleDiaryBusy)return;_spyDiaryOpening[id]=true;_roleDiaryBusy=true;_spyDiaryOpenError[id]=false;if(cur().p==='spy'&&_spyApp==='diary')render();try{const ok=await roleDiaryGenerateDay(c,sp,roleDiaryDayStart(Date.now()));index=ok?roleDiaryTodayIndex(sp):-1;if(index>=0&&openEntry)_spyDiaryEntry=index;else if(index<0)_spyDiaryOpenError[id]=true;}finally{_roleDiaryBusy=false;_spyDiaryOpening[id]=false;if(cur().p==='spy'&&_spyApp==='diary')render();}}
function spyDiaryCard(id,e,i,compact){const preview=String(e&&e.text||'').replace(/\s+/g,' ').slice(0,compact?42:62);return `<article onclick="spyDiaryOpenEntry('${id}',${i})" style="margin-bottom:11px;padding:${compact?'13px 15px':'16px'};border:1px solid rgba(122,92,73,.18);border-radius:18px;background:linear-gradient(145deg,#fffaf5,#f4ebe3);box-shadow:0 9px 24px rgba(55,35,24,.11);color:#4b3930;cursor:pointer"><div style="display:flex;align-items:center;gap:9px"><b style="flex:1;font:650 15px/1.25 ui-serif,Georgia,serif">${esc(e.date||'未注明日期')}</b><span style="font-size:11px;color:#a38f7e">${esc(e.time||'')}</span><button onclick="event.stopPropagation();spyDiaryToggleFavorite('${id}',${i})" style="border:0;border-radius:999px;padding:5px 10px;background:${e.favorite?'#e7c7d0':'#eadfd6'};color:#72515a;font-size:10px">${e.favorite?'已收藏':'收藏'}</button></div><div style="height:1px;background:linear-gradient(90deg,#d9b8b0,transparent);margin:10px 0 8px"></div><p style="margin:0;color:#806f65;font-size:12px;line-height:1.65;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(preview||'空白页')}</p><div style="margin-top:7px;color:#ad998b;font-size:10px;text-align:right">点开阅读</div></article>`;}
function spyDiaryListHTML(id,d){roleDiaryPrune(d,Date.now());const log=Array.isArray(d.diaryLog)?d.diaryLog:[],today=roleDiaryTodayIndex(d),saved=log.map((e,i)=>({e,i})).filter(x=>x.i!==today);if(_spyDiaryOpening[id])return `<div style="min-height:72vh;padding:0 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#735e50;text-align:center;background:radial-gradient(circle at 50% 38%,rgba(234,201,205,.38),transparent 42%)"><div style="width:72px;height:72px;border-radius:25px;border:1px solid rgba(126,91,70,.2);background:linear-gradient(145deg,#fffaf5,#eadfd6);display:flex;align-items:center;justify-content:center;box-shadow:0 14px 32px rgba(55,35,24,.13)">${svgIc('book',31,'#9c6f77',1.5)}</div><div style="margin-top:20px;font:650 17px ui-serif,Georgia,serif;letter-spacing:1px">正在打开</div><div style="margin-top:8px;color:#a28d7d;font-size:12px">请稍等片刻</div></div>`;const todayBlock=today>=0?spyDiaryCard(id,log[today],today,false):`<article onclick="spyDiaryOpenToday('${id}',true)" style="padding:22px 18px;border:1px solid rgba(122,92,73,.18);border-radius:20px;background:linear-gradient(145deg,#fffaf5,#f2e6dc);box-shadow:0 10px 26px rgba(55,35,24,.11);color:#4b3930;text-align:center;cursor:pointer"><div style="width:52px;height:52px;border-radius:18px;margin:0 auto 13px;background:#ead5d8;display:flex;align-items:center;justify-content:center">${svgIc('book',24,'#93656f',1.5)}</div><div style="font:650 16px ui-serif,Georgia,serif">今天的日记</div><div style="margin-top:7px;color:#a08c7d;font-size:11px">${_spyDiaryOpenError[id]?'暂时没有打开，点一下再试':'点一下打开'}</div></article>`;return `<div style="padding:18px 13px 30px;background:linear-gradient(180deg,#efe5db,#e8d9cf);min-height:100%"><section><div style="padding:2px 5px 11px;color:#8d7564;font-size:11px;letter-spacing:1.5px">今天的日记</div>${todayBlock}</section>${saved.length?`<section style="margin-top:24px"><div style="padding:2px 5px 11px;color:#8d7564;font-size:11px;letter-spacing:1.5px">日记记录 · ${saved.length}</div>${saved.map(x=>spyDiaryCard(id,x.e,x.i,true)).join('')}</section>`:''}</div>`;}
function spyDiaryEntryView(id,c,d){roleDiaryPrune(d,Date.now());const e=d.diaryLog&&d.diaryLog[_spyDiaryEntry];if(!e){_spyDiaryEntry=-1;return spyAppView(id,c,'diary');}return `<div style="position:absolute;inset:0;display:flex;flex-direction:column;background:#eee5dc"><div class="nav" style="background:#f7f0e9;border-bottom:1px solid #dfd0c4;color:#4b3930"><span class="l" onclick="spyDiaryCloseEntry()" style="color:#765f50">‹</span><span class="t" style="font-family:ui-serif,Georgia,serif;color:#4b3930">${esc(e.date||'私人日记')}</span><span class="r" onclick="spyDiaryToggleFavorite('${id}',${_spyDiaryEntry})" style="color:#a26d7b;font-size:12px">${e.favorite?'已收藏':'收藏'}</span></div><div class="scroll" style="background:linear-gradient(145deg,#efe3d8,#e6d7cc);padding:16px 13px 28px"><article style="min-height:calc(100% - 20px);border:1px solid rgba(117,85,67,.2);border-radius:22px;padding:24px 22px 40px;background:#fffaf4;box-shadow:0 16px 36px rgba(56,36,25,.16);color:#493a32"><header style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:1px solid #d9aaa9;padding-bottom:12px;margin-bottom:9px"><div><div style="font:700 19px/1.25 ui-serif,Georgia,serif;letter-spacing:.5px">${esc(e.date||'')}</div><div style="margin-top:5px;color:#aa8d7c;font-size:10px;letter-spacing:1.4px">${e.favorite?'ARCHIVED NOTE':'PRIVATE NOTE'}</div></div><time style="color:#9b8172;font:12px ui-monospace,SFMono-Regular,monospace">${esc(e.time||'')}</time></header><div style="min-height:420px;padding:2px 3px;font:15px/32px ui-serif,'Songti SC','STSong',serif;letter-spacing:.35px;white-space:pre-wrap;word-break:break-word;background:repeating-linear-gradient(to bottom,transparent 0,transparent 31px,rgba(202,145,150,.22) 31px,rgba(202,145,150,.22) 32px)">${esc(e.text||'')}</div></article></div></div>`;}
function spyBusted(id){const c=getC(id);if(c&&!c.blocked)scheduleFeatureReply(id,featureEventNote('手机密码连续输错',S.me.name+'在偷偷试你的手机密码，连输了好几次错的、被你逮到了。你发现ta在查你手机；按你人设反应，并自己决定要不要把密码告诉ta。'),120);toast('输错太多次，ta察觉到了…');}
const SPY_APPS=[['wechat','微信','💬','#07c160'],['album','相册','🖼️','#c084fc'],['bank','银行','🏦','#22c55e'],['diary','日记','日','#fb7185'],['todo','今日日程','📋','#f59e0b'],['shop','购物','🛒','#fb923c'],['calls','通话','📞','#38bdf8'],['trips','行程','✈','#5a6b8c'],['browser','浏览器','🌐','#34d399'],['contacts','通讯录','👤','#f472b6'],['grudge','记仇本','📓','#ef4444'],['lifelog','小事簿','事','#a78bfa'],['date','约会','🌹','#ff8fab'],['watch','监控我','🔍','#6366f1'],['settings','设置','⚙️','#8e8e93']];
const SPYICON={wechat:'chat',album:'image',bank:'bank',diary:'book',todo:'calendar',shop:'bag',calls:'phone',browser:'globe',contacts:'user',grudge:'notebook',trips:'route',lifelog:'notebook',date:'glass',watch:'search',settings:'gear'};
const _spyHomePage={};
function spyAppearance(c){return c&&c._spyAppearance&&typeof c._spyAppearance==='object'?c._spyAppearance:{};}
function spyAppearanceImage(id,key){if(!['cover','avatar','wallpaper','lockWallpaper'].includes(key))return;const c=getC(id);if(!c)return;pickFile('image/*',async f=>{try{const src=key==='avatar'?await compressSquare(f,512,.9):await compressChatBackground(f);if(!src)return;try{await primeImageForSave(src);}catch(_){}if(getC(id)!==c)return;c._spyAppearance=Object.assign({},spyAppearance(c),{[key]:src});save();render();toast('已保存这位角色的手机外观');}catch(_){toast('图片读取失败，请换一张图片试试');}});}
function spyAppearanceName(id){const c=getC(id);if(!c)return;let button=$('#spyDisplayName');if(!button){_spyApp=null;render();button=$('#spyDisplayName');}if(!button)return;const arg=esc(jq(id));button.outerHTML='<input class="spy-profile-name spy-name-input" id="spyAppearanceName" aria-label="角色手机显示名字" maxlength="24" enterkeyhint="done" value="'+esc(spyAppearance(c).name||c.remark||c.name||'')+'" onblur="spyAppearanceNameSave('+arg+')" onkeydown="spyAppearanceNameKey(event,'+arg+')">';const input=$('#spyAppearanceName');if(input){input.focus();input.select();}}
function spyAppearanceNameKey(event,id){if(event.key==='Enter'){event.preventDefault();event.currentTarget.blur();}else if(event.key==='Escape'){event.preventDefault();event.currentTarget.dataset.cancel='1';event.currentTarget.blur();}}
function spyAppearanceNameSave(id){const c=getC(id),el=$('#spyAppearanceName');if(!c||!el)return;if(el.dataset&&el.dataset.cancel==='1'){render();return;}const name=String(el.value||'').trim().slice(0,24);if(!name){render();return;}const previous=spyAppearance(c).name||c.remark||c.name||'';if(name!==previous){c._spyAppearance=Object.assign({},spyAppearance(c),{name});save();}render();}
function spyAppearanceWallpaperReset(id){const c=getC(id);if(!c)return;c._spyAppearance=Object.assign({},spyAppearance(c));delete c._spyAppearance.wallpaper;save();render();}
function spyAppearanceLockWallpaperReset(id){const c=getC(id);if(!c)return;c._spyAppearance=Object.assign({},spyAppearance(c));delete c._spyAppearance.lockWallpaper;save();render();}
function spyHomePageChanged(el,id){if(!el||!el.clientWidth)return;const page=Math.max(0,Math.min(Math.max(1,Math.ceil((SPY_APPS.length-4)/8))-1,Math.round(el.scrollLeft/el.clientWidth)));_spyHomePage[actId()+'@'+id]=page;const dots=el.parentNode.querySelectorAll('.spy-page-dot');dots.forEach((dot,i)=>{dot.classList.toggle('active',i===page);dot.setAttribute('aria-current',i===page?'true':'false');});}
function spyHomeMount(id){const el=$('#spyHomePages');if(!el)return;const page=Math.min(Math.max(1,Math.ceil((SPY_APPS.length-4)/8))-1,_spyHomePage[actId()+'@'+id]||0);el.scrollLeft=page*el.clientWidth;spyHomePageChanged(el,id);}
function spyHomePageGo(id,page){const el=$('#spyHomePages');if(!el)return;_spyHomePage[actId()+'@'+id]=page;el.scrollTo({left:page*el.clientWidth,behavior:'smooth'});}
function spyAppearanceSettings(id,c){const arg=esc(jq(id)),ui=spyAppearance(c);return `<section class="spy-appearance-settings"><h3>角色手机外观</h3><p>手机壁纸、拨号盘背景与卡片封面分别保存，只影响这位角色的手机。</p><div class="spy-appearance-actions"><button onclick="spyAppearanceImage(${arg},'wallpaper')">${ui.wallpaper?'更换手机壁纸':'设置手机壁纸'}</button>${ui.wallpaper?`<button onclick="spyAppearanceWallpaperReset(${arg})">恢复默认壁纸</button>`:''}<button onclick="spyAppearanceImage(${arg},'lockWallpaper')">${ui.lockWallpaper?'更换拨号盘背景':'设置拨号盘背景'}</button>${ui.lockWallpaper?`<button onclick="spyAppearanceLockWallpaperReset(${arg})">恢复默认拨号盘背景</button>`:''}<button onclick="spyAppearanceImage(${arg},'cover')">更换卡片封面</button><button onclick="spyAppearanceImage(${arg},'avatar')">更换圆形头像</button><button onclick="spyAppearanceName(${arg})">修改显示名字</button></div></section>`;}
function spyHome(id,c,d){/* SPY_SINGLE_REFRESH_ENTRY_V1 */const ui=spyAppearance(c),arg=esc(jq(id)),name=ui.name||c.remark||c.name||'角色',pageCount=Math.max(1,Math.ceil((SPY_APPS.length-4)/8)),page=Math.min(pageCount-1,_spyHomePage[actId()+'@'+id]||0),words=String(d&&d.messageToYou||'').replace(/\s+/g,' ').trim().slice(0,60),location=String(d&&d.location||'地区暂未更新');
  const tile=a=>`<button class="spy-home-app" onclick="spyOpen(${arg},${esc(jq(a[0]))})"><span class="spy-glass spy-app-icon">${svgIc(SPYICON[a[0]]||'route',30,'currentColor',1.8)}</span><span class="spy-app-label">${esc(a[1])}</span></button>`,upper=SPY_APPS.slice(0,8).concat(SPY_APPS.slice(12));
  const pages=Array.from({length:pageCount},(_,n)=>`<section class="spy-app-page" aria-label="第${n+1}页应用">${upper.slice(n*8,n*8+8).map(tile).join('')}${n===pageCount-1?`<button class="spy-glass spy-reset-archive" onclick="spyReset(${arg})">重置存档</button>`:''}</section>`).join(''),dock=`<section class="spy-glass spy-app-dock" aria-label="底部常用应用">${SPY_APPS.slice(8,12).map(tile).join('')}</section>`;
  return `<div class="spy-desktop">${ui.wallpaper?`<div class="spy-wallpaper" aria-hidden="true">${av(ui.wallpaper)}</div>`:''}<nav class="spy-home-nav"><button class="spy-glass spy-nav-button" aria-label="返回" onclick="spyExit(${arg})">‹</button><span>${esc(name)}的手机</span><button class="spy-glass spy-nav-button" aria-label="刷新角色手机" onclick="spyRefresh(${arg})" ${_spyBusy?'disabled':''}>${_spyBusy?'…':svgIc('refresh',19,'currentColor')}</button></nav><div class="scroll spy-home-scroll" id="spyAppScroll" data-render-scroll-key="spy-home:${esc(id)}"><article class="spy-profile-card"><button class="spy-profile-cover" aria-label="更换角色卡片封面" onclick="spyAppearanceImage(${arg},'cover')">${ui.cover?av(ui.cover):'<span class="spy-cover-orbit" aria-hidden="true"></span>'}</button><div class="spy-glass spy-profile-info"><button class="spy-profile-avatar" aria-label="更换角色圆形头像" onclick="spyAppearanceImage(${arg},'avatar')">${av(ui.avatar||c.avatar)}</button><button class="spy-profile-name" id="spyDisplayName" aria-label="修改角色显示名字" onclick="spyAppearanceName(${arg})">${esc(name)}</button><p class="spy-profile-words">${esc(words||'点右上角刷新，看看今天想对你说什么。')}</p><div class="spy-profile-location">${svgIc('location',15,'currentColor')}<span>${esc(location)}</span></div></div></article><div class="spy-app-pages" id="spyHomePages" onscroll="spyHomePageChanged(this,${arg})">${pages}</div><div class="spy-page-dots" aria-label="应用分页">${Array.from({length:pageCount},(_,i)=>`<button class="spy-page-dot ${page===i?'active':''}" aria-label="第${i+1}页" aria-current="${page===i}" onclick="spyHomePageGo(${arg},${i})"></button>`).join('')}</div>${dock}${d&&d.time?`<div class="spy-home-updated">更新于 ${hm(d.time)}</div>`:''}</div></div>`;}
async function spyWxDel(id,key){const c=getC(id);const d=S.spy[id]||{};let name='';
  if(key.indexOf('wxintro_')===0){const i=+key.slice(8);name=(c._gotFromMe||[])[i]||'好友';if(!await uiConfirm('把「'+name+'」从ta微信里删掉？\nta过一会儿可能会发现…'))return;if(c._gotFromMe)c._gotFromMe.splice(i,1);if(d.wechat)d.wechat=d.wechat.filter(w=>w.who!==name);}
  else if(key.indexOf('wx_')===0){const i=+key.slice(3);name=((d.wechat||[])[i]||{}).who||'好友';if(!await uiConfirm('把「'+name+'」从ta微信里删掉？\nta过一会儿可能会发现…'))return;if(d.wechat)d.wechat.splice(i,1);}
  else return;
  save();_spyApp='wechat';render();toast('已删除好友「'+name+'」');
  if(c&&!c.blocked)setTimeout(()=>{const cc=getC(id);if(cc&&!cc.blocked)scheduleReply(id,'[系统：你刚发现'+S.me.name+'偷偷动了你手机、把你微信里的好友「'+name+'」给删了！你有点意外又有点不爽/吃醋，质问ta为什么删你好友、是不是不想你跟「'+name+'」联系。按你人设反应。]');},(180+Math.floor(Math.random()*180))*1000);}
function spyWxPerson(id,name){const friends=S.hisWx&&S.hisWx[id]&&S.hisWx[id].friends||[],f=friends.find(x=>x.name===name||(x.alias||[]).includes(name));if(f&&f.relKey)return {relKey:f.relKey};
  const link=relLinksOf(id).find(v=>[relPromptName(v.other),relName(v.other),v.otherIsMy,(v.otherIsMy||'').replace(/^亲/,'')].concat(relKinGroup(v.otherIsMy)||[]).includes(name));if(link)return {relKey:link.other};
  const contact=(S.contacts||[]).find(x=>!x.deleted&&(x.name===name||x.remark===name));return {avatar:f&&f.avatar||contact&&contact.avatar||''};}
function spyWxList(id,c,d){const items=[];const seen={};
  items.push({k:'wxme',name:hisMeRemark(id),avatar:S.me.avatar,prev:spyLastPrev(id),pin:true});
  (c._gotFromMe||[]).forEach((nm,i)=>{const w=(d.wechat||[]).find(x=>x.who===nm);
    items.push(Object.assign({k:'wxintro_'+i,name:nm,prev:w?((w.lines&&w.lines[w.lines.length-1])||''):'（'+S.me.name+'介绍你加的好友）',del:true},spyWxPerson(id,nm)));seen[nm]=1;});
  (d.wechat||[]).forEach((w,i)=>{if(seen[w.who])return;items.push(Object.assign({k:'wx_'+i,name:w.who||'某人',prev:(w.lines&&w.lines[w.lines.length-1])||'',del:true},spyWxPerson(id,w.who)));});
  (d.groups||[]).forEach((gp,i)=>items.push({k:'wxg_'+i,name:(gp.name||'群聊'),avatar:'👥',prev:(gp.lines&&gp.lines[gp.lines.length-1])||'',grp:true}));
  return items;}
function renderSpyWxChat(id,c,d,key){if(key==='wxme')return renderHisChat(id,'__me',{rows:hisChatRows(id,'__me'),name:hisMeRemark(id)});
  const intro=key.indexOf('wxintro_')===0,group=key.indexOf('wxg_')===0,index=+(key.slice(intro?8:group?4:3)),name=intro?(c._gotFromMe||[])[index]||'好友':group?((d.groups||[])[index]||{}).name||'群聊':((d.wechat||[])[index]||{}).who||'某人',record=intro?(d.wechat||[]).find(w=>w.who===name):group?(d.groups||[])[index]:(d.wechat||[])[index],friend=Object.assign({name},group?{avatar:'👥'}:spyWxPerson(id,name));
  const rows=((record&&record.lines)||[]).map((line,i)=>{const raw=String(line||''),match=raw.match(/^([^:：]{1,40})[:：]/),who=match?match[1].trim():'',mine=['他','我','自己',c.name,c.remark].filter(Boolean).includes(who);return {id:'spy-view-'+i,r:mine?'me':'ta',type:'text',c:match?raw.slice(match[0].length):raw,_spySpeaker:group&&!mine?who:'',_spyPerson:group&&!mine?spyWxPerson(id,who):null};});
  return renderHisChat(id,'spy:'+key,{rows,friend,name});}
function spyLastPrev(id){const m=msgs(id).filter(x=>!x._call);const lm=m[m.length-1];return lm?previewOf(lm):'';}
function spyAlbumHTML(d){let arr=d&&d.album;if(!arr)return '<div class="empty" style="padding:34px">相册是空的</div>';
  if(typeof arr==='string')arr=arr.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  else if(!Array.isArray(arr))arr=Object.keys(arr||{}).map(k=>arr[k]);
  const rows=(arr||[]).map(a=>{if(a==null)return '';let img='',txt='';
    if(typeof a==='string'){txt=a;}
    else if(typeof a==='object'){img=a.url||a.src||a.image||a.img||a.photo||'';txt=a.text||a.desc||a.caption||a.title||a.name||a.content||'';}
    else txt=String(a);
    const pic=img&&isImg(img)?`<img src="${img}" style="width:100%;max-height:220px;object-fit:cover;border-radius:9px;margin-bottom:${txt?'8px':'0'}" onerror="this.style.display='none'">`:'';
    const line=txt?`<div style="color:#ccc;font-size:13px;line-height:1.6;white-space:pre-wrap">${esc(txt)}</div>`:'';
    if(!pic&&!line)return '';
    return `<div style="background:#1c1c1e;border-radius:10px;padding:10px;margin-bottom:8px">${pic}${line}</div>`;}).filter(Boolean).join('');
  return rows?'<div style="padding:12px">'+rows+'</div>':'<div class="empty" style="padding:34px">相册是空的</div>';}
function spyTravelEntries(id){
    const account=String(actId()||'main'),t=S.travel||{},entries=[];
    const add=(kind,list,api)=>{for(const o of list||[]){if(String(o.accountId||'main')!==account)continue;const own=NorthHotelData.roleOrder(o)&&String(o.cid)===String(id),party=(o.people||[]).some(p=>p.id==='role:'+id)||kind==='hotel'&&tvHotelVisibleToRole(o,id);if(!own&&!party)continue;if(api&&!(kind==='ticket'?api.visible(o,'ticket'):api.visible(o)))continue;if(kind==='hotel'&&typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.visible(o,'hotel'))continue;entries.push({kind,o,own,api});}};
    add('flight',(t.trips||[]).filter(o=>o.flightV2),typeof NorthFlightBooking!=='undefined'?NorthFlightBooking:null);
    add('train',(t.trips||[]).filter(o=>o.railV2),typeof NorthTrainBooking!=='undefined'?NorthTrainBooking:null);
    add('ticket',t.ticketOrders,typeof NorthTravelOrders!=='undefined'?NorthTravelOrders:null);
    add('concert',t.concertOrders,typeof NorthConcertBooking!=='undefined'?NorthConcertBooking:null);
    add('taxi',t.taxiOrders,typeof NorthTravelTaxi!=='undefined'?NorthTravelTaxi:null);
    add('hotel',t.hotels,null);
    add('legacy',(t.trips||[]).filter(o=>!o.flightV2&&!o.railV2),null);
    entries.sort((a,b)=>(+b.o.ts||0)-(+a.o.ts||0));
    return entries;}

const _spyTravelViews=new Map();
function spyTravelKey(id){return String(actId()||'main')+'@'+id;}
function spyTravelView(id,orders){_spyTravelViews.set(spyTravelKey(id),!!orders);render();}
function spyTravelOrderRows(id){return spyTravelEntries(id).map(({kind,o,own,api})=>({kind:kind==='legacy'?'flight':kind,id:String(o.id||''),ts:+o.ts||+o.time||0,title:kind==='hotel'?o.hotelName||'酒店住宿':kind==='ticket'?o.name||'旅行门票':kind==='concert'?o.title||o.artist||'演唱会':(o.from||'')+' → '+(o.to||''),summary:(own?'角色预订 · ':'同行行程 · ')+(api&&api.summary?api.summary(o):kind==='hotel'?tvHotelSummary(o):[o.from+' → '+o.to,o.date,o.no].filter(Boolean).join(' · ')),amount:+(o.price!=null?o.price:o.amount)||0,status:['cancelled','refunded'].includes(o.status)?'已退款':o.status==='done'||o.status==='completed'?'已完成':o.status==='traveling'?'出行中':kind==='taxi'&&api&&api.summary?api.summary(o).split(' · ').find(x=>/等待司机|司机已到达|已确认上车/.test(x))||'行程中':'预订成功'}));}
function renderSpyTravel(id){const orders=!!_spyTravelViews.get(spyTravelKey(id)),t=document.createElement('template');t.innerHTML=NorthTravelHome.renderInspection(orders?spyTravelOrderRows(id):undefined);t.content.querySelectorAll('[onclick]').forEach(e=>e.setAttribute('onclick','hisWxSimulatedButton()'));t.content.querySelectorAll('[onkeydown]').forEach(e=>e.setAttribute('onkeydown',"if(event.key==='Enter'){event.preventDefault();hisWxSimulatedButton()}"));t.content.querySelectorAll('form').forEach(e=>e.setAttribute('onsubmit','event.preventDefault();hisWxSimulatedButton()'));t.content.querySelectorAll('input').forEach(e=>{e.readOnly=true;e.setAttribute('onclick','hisWxSimulatedButton()');});const back=t.content.querySelector(orders?'.ctr-order-head button':'.ctr-back');if(back)back.setAttribute('onclick',orders?`spyTravelView('${id}',false)`:`spyOpen('${id}','')`);const mine=t.content.querySelector('.ctr-account');if(mine)mine.setAttribute('onclick',`spyTravelView('${id}',true)`);return t.innerHTML;}
function spyNewFriendRows(id){const d=(S.spy&&S.spy[id])||{},c=getC(id)||{},rows=[],seen=new Set(),add=(name,note,when,status)=>{name=String(name||'').trim();if(!name||seen.has(name))return;seen.add(name);rows.push({name,note:String(note||''),when:String(when||''),status:['pending','accepted','rejected'].includes(status)?status:'accepted'});};(d.contacts||[]).forEach(x=>add(x.name,x.note,x.added,x.status));(d.friends||[]).forEach(x=>typeof x==='string'?add(x,'最近添加的朋友'):add(x.name||x.who,x.note||x.reason,x.added,x.status));(c._gotFromMe||[]).forEach(x=>add(x,'推荐的朋友'));(c._pushedToMe||[]).forEach(x=>add(x,'角色推荐的朋友'));const current=new Set([...rows.map(x=>x.name),...(d.wechat||[]).map(x=>String(x&&x.who||'').trim())]);((S.hisWx&&S.hisWx[id]&&S.hisWx[id].friends)||[]).filter(x=>x&&(!c._spyArchiveEpoch||[x.name,...(Array.isArray(x.alias)?x.alias:[])].some(n=>current.has(String(n||'').trim())))).forEach(x=>add(x.name,x.relation));return rows;}
function spyNewFriendsHTML(id){const rows=spyNewFriendRows(id);return rows.length?`<section class="nf-group"><h4>角色联系人<span>${rows.length}</span></h4>${rows.map(x=>friendRequestCard({person:{name:x.name},status:x.status,source:'角色通讯录',msg:x.note||'已添加到通讯录',when:x.when,avatarHTML:hisWxFriendAvatar(spyWxPerson(id,x.name),40)},{id})).join('')}</section>`:'<div class="nf-empty"><i>＋</i><b>暂时没有新的朋友</b><span>刷新角色手机后，新生成的联系人会显示在这里</span></div>';}
/* End role travel and new-friends inspection. */

/* Role settings share the current iOS settings layout, with existing role-only actions. */
const _spySettingsViews=new Map();
function spySettingsKey(id){return String(actId()||'main')+'@'+id;}
function spySettingsCategory(key){const base=settingsCategoryMeta(key),sub={appearance:'壁纸、拨号盘背景、卡片封面与显示资料',data:'手机与微信登录密码、授权状态和手机存档',network:'角色手机号与微信登录'};return Object.assign({},base,{title:key==='appearance'?'外观与主屏幕':base.title,subtitle:sub[key]||base.subtitle});}
function spySettingsOpen(id,view){if(!getC(id)||!['','appearance','data','network','name','password','phone'].includes(view))return;_spySettingsViews.set(spySettingsKey(id),view);render();}
function spySettingsBack(id){const view=_spySettingsViews.get(spySettingsKey(id))||'';if(!view)return spyOpen(id,'');spySettingsOpen(id,{name:'appearance',password:'data',phone:'network'}[view]||'');}

function spySettingsItemBadge(key){const icons={
  wallpaper:{a:'#58c9fa',b:'#2380dc',p:'<rect x="5" y="2.8" width="14" height="18.4" rx="3"/><circle cx="9.2" cy="7.8" r="1.5"/><path d="M5.3 16.2l4-4 3 2.8 2.8-3.2 3.6 4.4M10 18.6h4"/>'},
  keypad:{a:'#bb95fc',b:'#7853d9',p:'<rect x="5" y="2.8" width="14" height="18.4" rx="3"/><path d="M9 6.4h6"/><g fill="currentColor" stroke="none"><circle cx="8.5" cy="10" r=".9"/><circle cx="12" cy="10" r=".9"/><circle cx="15.5" cy="10" r=".9"/><circle cx="8.5" cy="13.6" r=".9"/><circle cx="12" cy="13.6" r=".9"/><circle cx="15.5" cy="13.6" r=".9"/><circle cx="12" cy="17.2" r=".9"/></g>'},
  cover:{a:'#ffbd70',b:'#eb8544',p:'<rect x="3" y="4.5" width="18" height="15" rx="2.8"/><circle cx="8" cy="9" r="1.6"/><path d="M3.4 16l5-4.6 4 3.8 3.1-2.9 5.1 4.2"/>'},
  avatar:{a:'#5ed4c2',b:'#279e94',p:'<circle cx="12" cy="8" r="3.3"/><path d="M5.2 20v-1.4a6.8 6.8 0 0113.6 0V20"/>'},
  name:{a:'#ff98b3',b:'#df6086',p:'<rect x="3" y="5" width="18" height="14" rx="2.8"/><circle cx="8" cy="10.1" r="1.8"/><path d="M5.5 15a2.5 2.5 0 015 0M13.5 10h4M13.5 14h3"/>'},
  password:{a:'#839ffc',b:'#526ad6',p:'<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3M12 14v3"/>'},
  refresh:{a:'#81cf88',b:'#3b9b60',p:'<path d="M19.2 8.2A7.5 7.5 0 006.4 5.6L3.5 8.5M3.5 4v4.5H8M4.8 15.8a7.5 7.5 0 0012.8 2.6l2.9-2.9M16 15.5h4.5V20"/>'},
  reset:{a:'#f09a81',b:'#d46756',p:'<path d="M4.5 8h15v11a2 2 0 01-2 2h-11a2 2 0 01-2-2V8z"/><rect x="3" y="3" width="18" height="5" rx="1.4"/><path d="M9 12h6M9.2 17h5.6"/>'},
  phone:{a:'#6cbfee',b:'#417fc9',p:'<path d="M8.3 3.4l2 4.2-2.3 2.1a14.7 14.7 0 006.3 6.3l2.1-2.3 4.2 2c.6.3.8 1 .6 1.6l-1 2.4c-.3.7-1 1.1-1.7 1A18.6 18.6 0 013.3 5.5c-.1-.7.3-1.4 1-1.7l2.4-1c.6-.2 1.3 0 1.6.6z"/>'},
  permission:{a:'#b4a0ea',b:'#8470bd',p:'<path d="M12 2.5l8 3.2v5.1c0 4.7-3.4 8.3-8 10.7-4.6-2.4-8-6-8-10.7V5.7zM8.5 11.7l2.5 2.5 4.5-4.8"/>'},
  location:{a:'#78cfcf',b:'#389fa7',p:'<path d="M19 9.5c0 5-7 11.5-7 11.5S5 14.5 5 9.5a7 7 0 1114 0z"/><circle cx="12" cy="9.5" r="2.5"/>'}
};const m=icons[key]||icons.wallpaper;return `<i class="ios-settings-icon spy-settings-item-icon" data-spy-settings-icon="${esc(key)}" style="--icon-a:${m.a};--icon-b:${m.b}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${m.p}</svg></i>`;}
function spySettingsRow(id,title,sub,action,icon,preview){return `<button type="button" class="ios-settings-row spy-settings-action" onclick="${esc(action)}">${spySettingsItemBadge(icon||'wallpaper')}<span><b>${esc(title)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span>${preview?`<span class="spy-settings-thumbnail">${av(preview,'sm')}</span>`:''}<em>›</em></button>`;}
function renderSpySettings(id,c){
  const view=_spySettingsViews.get(spySettingsKey(id))||'',ui=spyAppearance(c),arg=esc(jq(id)),sp=getSpy(c);
  if(!view)return settingsHomeHTML('',id);
  const row=(title,sub,action,icon,preview)=>spySettingsRow(id,title,sub,action,icon,preview),open=v=>`spySettingsOpen(${jq(id)},${jq(v)})`,image=k=>`spyAppearanceImage(${jq(id)},${jq(k)})`;
  let title=['appearance','data','network'].includes(view)?spySettingsCategory(view).title:{name:'显示名字',password:'手机与微信登录密码',phone:'角色手机号'}[view],body='',note='';
  if(view==='appearance'){
    body=`<div class="ios-settings-group">${row('手机壁纸',ui.wallpaper?'已设置 · 点击更换':'使用默认壁纸',image('wallpaper'),'wallpaper',ui.wallpaper)}${ui.wallpaper?row('恢复默认手机壁纸','',`spyAppearanceWallpaperReset(${jq(id)})`,'wallpaper'):''}${row('拨号盘背景',ui.lockWallpaper?'已设置 · 点击更换':'使用默认背景',image('lockWallpaper'),'keypad',ui.lockWallpaper)}${ui.lockWallpaper?row('恢复默认拨号盘背景','',`spyAppearanceLockWallpaperReset(${jq(id)})`,'keypad'):''}</div><div class="ios-settings-group">${row('卡片封面',ui.cover?'已设置 · 点击更换':'设置角色主页封面',image('cover'),'cover',ui.cover)}${row('圆形头像','设置角色手机主页头像',image('avatar'),'avatar',ui.avatar||c.avatar)}${row('显示名字',ui.name||c.remark||c.name,open('name'),'name')}</div>`;note='外观设置会保存在这位角色的手机中。';
  }else if(view==='data'){
    body=`<div class="ios-settings-group">${row('手机与微信登录密码','修改后，手机解锁和微信登录使用同一新密码',open('password'),'password')}</div><div class="ios-settings-group"><div class="ios-settings-row spy-settings-status">${spySettingsItemBadge('permission')}<span><b>查看手机授权</b></span><small>${sp.granted?'已授权':'未授权'}</small></div><div class="ios-settings-row spy-settings-status">${spySettingsItemBadge('location')}<span><b>实时位置授权</b></span><small>${sp.loc?'已授权':'未授权'}</small></div></div><div class="ios-settings-group">${row('刷新手机内容','读取此刻的手机内容与最新记录',`spyRefresh(${jq(id)})`,'refresh')}${_spyLastRaw&&_spyLastRaw.id===id?row('看模型原话','上次刷新失败时模型写了什么','spyRawShow()','refresh'):''}${row('重置手机存档','清除查手机存档，下次刷新重新生成',`spyReset(${jq(id)})`,'reset')}</div>`;note='授权状态由角色现有的授权流程决定。重置手机存档前会再次确认，聊天与记忆保留。';
  }else if(view==='network'){
    body=`<div class="ios-settings-group">${row('手机号',sp.phone||'未设置',open('phone'),'phone')}</div>`;note='这个号码用于登录角色微信和找回密码。';
  }else if(view==='name'){
    body=`<section class="spy-settings-form"><label for="spyAppearanceName">角色手机显示名字</label><input id="spyAppearanceName" maxlength="24" enterkeyhint="done" value="${esc(ui.name||c.remark||c.name||'')}" onkeydown="if(event.key==='Enter'){event.preventDefault();spyAppearanceNameSave(${arg})}"><button onclick="spyAppearanceNameSave(${arg})">保存名字</button></section>`;note='更新角色手机主页与设置页的显示名字。';
  }else if(view==='password'){
    const pw=spyPwd(c);body=`<section class="spy-settings-form"><label for="spynewpw">新的四位数字密码</label><input id="spynewpw" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="输入新密码" onkeydown="if(event.key==='Enter'){event.preventDefault();spyChangePwd(${arg})}"><button onclick="spyChangePwd(${arg})">保存密码</button><p>当前密码：<b>${esc(pw)}</b></p></section>`;note='手机解锁与微信登录会同步使用新密码。角色之后可能发现密码被修改。';
  }else if(view==='phone'){
    body=`<section class="spy-settings-form"><label for="spyphone">角色微信登录手机号</label><input id="spyphone" type="tel" inputmode="numeric" maxlength="15" autocomplete="off" value="${esc(sp.phone||'')}" placeholder="输入手机号" onkeydown="if(event.key==='Enter'){event.preventDefault();spySetPhone(${arg})}"><button onclick="spySetPhone(${arg})">保存手机号</button></section>`;note='角色记得这个号码。忘记密码时，可以通过这个号码找回，并向角色索取验证码。';
  }
  return `<div class="nav settings-detail-nav"><button class="l spy-settings-back" onclick="spySettingsBack(${arg})">‹</button><span class="t">${esc(title)}</span><span class="r"></span></div><div class="scroll ios-settings spy-settings-detail" id="settingsscroll"><h1>${esc(title)}</h1>${body}<p class="spy-settings-note">${esc(note)}</p></div>`;
}
/* End role settings. */
function spyAppView(id,c,app){const d=S.spy[id]||{};
  if(app==='diary'&&!_spyDiaryUnlock[id])return spyDiaryLockScreen(id,c);
  if(app==='diary'&&_spyDiaryEntry>=0)return spyDiaryEntryView(id,c,d);
  const sec=(t,col,inner)=>`<div class="section" style="margin:12px"><div style="padding:10px 14px;font-weight:600;color:${col}">${t}</div>${inner}</div>`;
  const itlist=arr=>(arr&&arr.length)?arr.map(b=>`<div class="it"><span style="font-size:13px;color:#ccc">${esc(typeof b==='string'?b:(b.item||b.who||''))}</span></div>`).join(''):'<div class="it"><span class="v">无</span></div>';
  const navbar=t=>`<div class="nav" style="background:#161616"><span class="l" onclick="${((app.indexOf('wx')===0||app.indexOf('pf')===0)&&app!=='wechat')?`spyOpen('${id}','wechat')`:`spyOpen('${id}','')`}" style="color:#ccc">‹</span><span class="t" style="color:#eee">${t}</span><span class="r"></span></div>`;
  const bub=(mine,txt)=>`<div style="display:flex;margin:6px 12px;${mine?'justify-content:flex-end':''}"><div style="max-width:72%;padding:8px 11px;border-radius:13px;font-size:14px;line-height:1.45;background:${mine?'#1f8f4d':'#262628'};color:#fff">${esc(txt)}</div></div>`;
  const wxchat=(t,lines)=>navbar(t)+`<div class="scroll" style="background:#0e0e0e">${lines||'<div class="empty" style="padding:40px;color:#888">还没有聊天记录</div>'}<div style="height:20px"></div></div>`;
  if(app.indexOf('pf_')===0||app.indexOf('pfg_')===0){_spyApp='wechat';return spyAppView(id,c,'wechat');}
  if(app==='wxme'||app.indexOf('wxintro_')===0||app.indexOf('wxg_')===0||app.indexOf('wx_')===0)return renderSpyWxChat(id,c,d,app);
  if(app==='trips')return renderSpyTravel(id);
  if(app.indexOf('pf_')===0){const pid=app.slice(3).toUpperCase(),f=phoneFriendById(pid),p=phoneFriendState();const body=phoneFriendChatMessages(pid).slice(-40).map(m=>{const mine=m.from===p.id;return `<div style="margin:6px 12px;${mine?'text-align:right':''}"><div style="font-size:10px;color:#666;margin-bottom:2px">${esc(ymd(m.time||Date.now())+' '+hm(m.time||Date.now()))}</div><div style="display:inline-block;max-width:74%;padding:8px 11px;border-radius:13px;font-size:14px;text-align:left;background:${mine?'#1f8f4d':'#262628'};color:#fff">${esc(pfSpyMsgText(m))}</div></div>`;}).join('');
    return wxchat(esc(f?pfFriendDisplayName(f):pid),body);}
  if(app.indexOf('pfg_')===0){const gid=app.slice(4),g=pfGroupById(gid),p=phoneFriendState();const body=pfGroupMessages(gid).slice(-50).map(m=>{const mine=m.from===p.id,who=pfNameById(m.from)||'成员';return `<div style="margin:6px 12px;${mine?'text-align:right':''}">${!mine?`<div style="font-size:11px;color:#888;margin-bottom:2px">${esc(who)} · ${esc(ymd(m.time||Date.now())+' '+hm(m.time||Date.now()))}</div>`:`<div style="font-size:10px;color:#666;margin-bottom:2px">${esc(ymd(m.time||Date.now())+' '+hm(m.time||Date.now()))}</div>`}<div style="display:inline-block;max-width:74%;padding:8px 11px;border-radius:13px;font-size:14px;text-align:left;background:${mine?'#1f8f4d':'#262628'};color:#fff">${esc(pfSpyMsgText(m))}</div></div>`;}).join('');
    return wxchat(esc(g?pfGroupDisplayName(g):'小手机群聊'),body);}
  if(app==='wechat')return renderHisWxHome(id,c,d,true);
  if(app==='settings')return renderSpySettings(id,c);

  let title='',body='';
  if(app==='album')return typeof renderRolePhotoAlbum==='function'?renderRolePhotoAlbum(id):navbar('图库')+'<div class="empty" style="padding:34px">图库组件尚未加载，请稍后重新打开。</div>';
  else if(app==='bank'){title='银行 / 钱包';body=spyBankPanelHTML(id,c,d);if(typeof familyRoleBank==='function')body+=familyRoleBank(id);if(typeof northMarketRoleBank==='function')body+=northMarketRoleBank(id);}
  else if(app==='diary'){title='私人日记';body=spyDiaryListHTML(id,d);}
  else if(app==='todo'){title='今日日程';body=spyTodoPage(id,d);}
  else if(app==='shop')return renderShop(id);
  else if(app==='calls')return renderPhoneApp(id);
  else if(app==='browser')return renderBrowser(id);
  else if(app==='contacts')return renderNewFriends(id);
  else if(app==='grudge'){title='记仇本';body=spyGrudgeSec(id);}
  else if(app==='lifelog'){title='小事簿';body=spyLifeNoteSec(id);}
  else if(app==='date'){title='约会';body=spyOfflineSec(id)||'<div class="empty" style="padding:34px">还没有约会记录</div>';}
  else if(app==='watch'){title='监控我';body=spyMonitorPage(id);}
  else{title='？';body='<div class="empty" style="padding:34px">空</div>';}
  if(app==='watch'){const j=spyOrganizerArg(id);return `<div class="spy-organizer spy-monitor-studio"><div class="so-nav"><button aria-label="返回角色手机" onclick="spyOpen(${j},'')">‹</button><b>监控我</b><button aria-label="刷新监控概览" onclick="spyMonitorRefresh()">${svgIc('refresh',23,'currentColor')}</button></div><div class="scroll so-scroll sm-scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:watch">${body}</div></div>`;}
  if(app==='lifelog'){const j=spyOrganizerArg(id);return `<div class="spy-organizer spy-life-studio"><div class="so-nav"><button aria-label="返回角色手机" onclick="spyOpen(${j},'')">‹</button><b>小事簿</b><button aria-label="刷新小事簿" onclick="spyLifeNoteRefresh()">${svgIc('refresh',23,'currentColor')}</button></div><div class="scroll so-scroll sl-scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:lifelog">${body}</div></div>`;}
  if(app==='date'){const j=spyOrganizerArg(id);return `<div class="spy-organizer spy-date-studio"><div class="so-nav"><button aria-label="返回角色手机" onclick="spyOpen(${j},'')">‹</button><b>约会</b><button aria-label="刷新约会记录" onclick="spyDateRefresh()">${svgIc('refresh',23,'currentColor')}</button></div><div class="scroll so-scroll sd-scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:date">${body}</div></div>`;}
  if(app==='todo'||app==='grudge'){const j=spyOrganizerArg(id);return `<div class="spy-organizer ${app==='grudge'?'so-red':''}"><div class="so-nav"><button aria-label="返回角色手机" onclick="spyOpen(${j},'')">‹</button><b>${title}</b><button aria-label="刷新角色资料" onclick="spyRefresh(${j})">${_spyBusy?'…':svgIc('refresh',23,'currentColor')}</button></div><div class="scroll so-scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:${app}">${body}</div></div>`;}
  if(app==='bank')return `<div class="spy-bank-studio"><div class="nav sb-nav"><button class="l" aria-label="返回角色手机" onclick="spyOpen('${id}','')">‹</button><b>银行 / 钱包</b><button class="r" aria-label="刷新银行资料" onclick="spyRefresh('${id}')">${_spyBusy?'…':svgIc('refresh',22,'currentColor')}</button></div><div class="scroll sb-scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:bank">${body}</div></div>`;
  if(app==='diary')return `<div class="nav spy-diary-nav" style="background:linear-gradient(180deg,#6f5243,#5d4437);border-bottom:1px solid #4b362b;color:#f7ede3"><span class="l" onclick="spyOpen('${id}','')" style="color:#ead8c7">‹</span><span class="t" style="color:#f7ede3;font-family:ui-serif,Georgia,serif;letter-spacing:1px">${title}</span><span class="r" onclick="spyDiaryRewriteToday('${id}')" aria-label="重写今天的日记">${_spyDiaryOpening[id]?'…':svgIc('refresh',19,'#ead8c7')}</span></div><div class="scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:${esc(app)}" style="background:#e8d9cf">${body}</div>`;
  return `<div class="nav"><span class="l" onclick="spyOpen('${id}','')">‹</span><span class="t">${title}</span><span class="r" onclick="spyRefresh('${id}')">${_spyBusy?'…':svgIc('refresh',19,'#ccc')}</span></div><div class="scroll" id="spyAppScroll" data-render-scroll-key="spy:${esc(id)}:${esc(app)}" style="background:#000">${body}<div style="height:20px"></div></div>`;}
