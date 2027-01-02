function phoneInspectionWechatOnly(text){const t=String(text||'').replace(/[\[【][^\]】]*[\]】]/g,'');return !phoneInspectionNonWechatIntent(t)&&/(?:只|仅|就)?(?:想|要|需要|打算)?(?:查|查看|看|登录|翻|检查|打开)(?:一下|一遍)?[^。！？!?\\n]{0,10}(?:微信|朋友圈)|(?:微信|朋友圈)[^。！？!?\\n]{0,10}(?:查|查看|看|登录|翻|检查|打开)/.test(t);}
function routePhoneInspectionTags(content,c,requestText){let out=String(content||''),wxRe=/[\[【]\s*登录微信\s*[\]】]/g,remoteRe=/[\[【]\s*(?:申请)?远程操控(?:手机)?\s*[\]】]/g;const hasWx=wxRe.test(out);wxRe.lastIndex=0;const hasRemote=remoteRe.test(out);remoteRe.lastIndex=0;if(!hasWx&&!hasRemote)return out;if(!requestText&&hasRemote&&!hasWx&&_remoteIntentPurpose[c.id])return out;const ctx=String(requestText||'')+'\n'+out,restoreAll=phoneInspectionRestoreAllPermissionsIntent(ctx),onlyWx=phoneInspectionWechatOnly(ctx),ownNonWx=phoneInspectionNonWechatIntent(out),remember=purpose=>{_remoteIntentPurpose[c.id]=purpose;_remoteIntentContext[c.id]=ctx.slice(-1600);};
  if(hasWx&&!hasRemote&&ownNonWx){out=out.replace(wxRe,'');out+='\n[申请远程操控]';remember('inspect_phone');return out;}
  if(hasRemote){if(hasWx)out=out.replace(wxRe,'');remember(restoreAll?'restore_all_permissions':(onlyWx&&!(S.couple&&S.couple.cid===c.id&&S.couple.wxLoginAuth))?'restore_wx':'inspect_phone');return out;}
  return out;}
//@@ web
function companionApplyReadTags(content,c,outcome){let changed=false,out=String(content||''),st=companionState(),actor=(c&&(c.remark||c.name))||'绑定角色';out=out.replace(/[\[【]\s*(伴生刷新定位|查看伴生状态)\s*[\]】]/g,(mm,act)=>{let ok=false;if(st&&st.roleAccess&&companionReady(st)){const r=companionApplyAction(st,act==='伴生刷新定位'?'location':'view',{by:'role',actor});ok=!!r.ok;if(ok)changed=true;}roleInterceptDiagnosticAction(outcome,ok);return '';});return {content:out,changed};}
//@@ private
function companionApplyReadTags(content,c){let changed=false,out=String(content||''),st=companionState(),actor=(c&&(c.remark||c.name))||'绑定角色';out=out.replace(/[\[【]\s*(伴生刷新定位|查看伴生状态)\s*[\]】]/g,(mm,act)=>{if(!(st&&st.roleAccess&&companionReady(st)))return '';const r=companionApplyAction(st,act==='伴生刷新定位'?'location':'view',{by:'role',actor});if(r.ok)changed=true;return '';});return {content:out,changed};}
//@@ end
function applyAuxTags(content,c,id){try{if(wechatNaturalOn()){const thoughts=[...String(content||'').matchAll(/[\[【]\s*内心\s*[|｜:：]\s*([^\]】]*)[\]】]/g)];if(thoughts.length)setNaturalInnerThought(c,thoughts[thoughts.length-1][1]);}consumeMomentCommands(content,c,{toast:false});consumeDouyinCommands(content,c,{toast:false});consumeCoupleGoalTags(content,c);consumeWeddingCalendarTags(content,c);const sp=(content.match(/(?:密码|password|密碼)\D{0,8}(\d{4})/i)||[])[1]||null;applyControlTags(content,c,id,sp);applyGrudgeTags(content,c);applyStarTags(content);cohabConsumeOnlineState(content,c,id);}catch(e){} }
function rolePhonePasswordDigits(value){const map={零:'0',〇:'0',一:'1',二:'2',两:'2',三:'3',四:'4',五:'5',六:'6',七:'7',八:'8',九:'9'},chars=String(value||'').replace(/[０-９]/g,ch=>String(ch.charCodeAt(0)-0xFF10)).match(/[0-9零〇一二两三四五六七八九]/g)||[];if(chars.length!==4)return'';return chars.map(ch=>map[ch]||ch).join('');}
function rolePhonePasswordIntent(content){const text=String(content||'').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/[^。！？!?\n]{0,24}(?:日记本?|日记\s*(?:App|应用))[^。！？!?\n]{0,20}(?:密码|解锁码)[^。！？!?\n]{0,24}/gi,' ').replace(/\s+/g,' ').trim();if(!text)return'';const negative=/(?:密码|解锁码).{0,12}(?:还是|仍是|保持|没变|未变|不变)|(?:没|没有|还没|并没|未|别|不要|不想|不会|不能).{0,10}(?:改|换|设|重设).{0,10}(?:密码|解锁)|(?:密码|解锁码).{0,10}(?:没|没有|还没|并没|未).{0,8}(?:改|换|变)/;if(negative.test(text))return'';const d='[0-9０-９零〇一二两三四五六七八九]',token='('+d+'(?:[\\s·•,，、._-]*'+d+'){3})(?!'+d+')',pwd='(?:(?:手机|解锁|锁屏)\\s*)?密码|解锁码',patterns=[new RegExp('(?:新(?:的)?(?:手机|解锁|锁屏)?密码|新解锁码)\\s*(?:是|为|用|改成|换成|设成|：|:)?\\s*'+token,'i'),new RegExp('(?:'+pwd+')\\s*(?:已经|现在|又)?\\s*(?:改成|改为|换成|换为|设成|设为|设置为|重设为)\\s*[：:是]?\\s*'+token,'i'),new RegExp('(?:'+pwd+')\\s*(?:已经|现在|又)?\\s*(?:改好(?:了)?|改完(?:了)?|换好(?:了)?|换完(?:了)?|设置好(?:了)?|设好(?:了)?|重设好(?:了)?)\\s*[,，。！？!：:]?\\s*(?:新(?:的)?(?:手机|解锁|锁屏)?密码\\s*)?(?:是|为|用|：|:)?\\s*'+token,'i'),new RegExp('(?:改好(?:了)?|改完(?:了)?|换好(?:了)?|换完(?:了)?|设置好(?:了)?|设好(?:了)?|重设好(?:了)?)[^。！？!?\\n]{0,28}(?:新(?:的)?(?:手机|解锁|锁屏)?密码|(?:'+pwd+')|新的)\\s*(?:是|为|用|：|:)?\\s*'+token,'i'),new RegExp('(?:以后|之后|从现在开始)[^。！？!?\\n]{0,18}'+token+'[^。！？!?\\n]{0,10}(?:当|做|作为|用作)?\\s*(?:'+pwd+')','i'),new RegExp('(?:我的|我这台|现在的|目前的)\\s*(?:'+pwd+')\\s*(?:是|为|用|：|:)\\s*'+token,'i')];for(const re of patterns){const m=text.match(re),digits=m&&rolePhonePasswordDigits(m[1]);if(digits)return digits;}if(new RegExp('(?:'+pwd+')[^。！？!?\\n]{0,10}(?:改了|换了|重设了|改好(?:了)?|换好(?:了)?|设置好(?:了)?)(?:[。！!]|$)|(?:改好(?:了)?|换好(?:了)?|设置好(?:了)?)[^。！？!?\\n]{0,10}(?:'+pwd+')(?:[。！!]|$)','i').test(text))return'random';return'';}
function rolePhonePasswordApply(c,value){if(!c)return false;const sp=getSpy(c),fixed=rolePhonePasswordDigits(value),next=fixed||String(1000+Math.floor(Math.random()*9000));sp.pwd=next;if(typeof _spyUnlock!=='undefined')_spyUnlock[c.id]=false;return true;}
function roleDiaryPasswordIntent(content){const text=String(content||'').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/\s+/g,' ').trim();if(!text||/(?:日记本?|日记\s*(?:App|应用)).{0,12}(?:密码|解锁码).{0,10}(?:没变|不变|还是|保持)|(?:不|没|别|不要).{0,8}(?:改|换).{0,8}(?:日记本?|日记\s*(?:App|应用)).{0,6}(?:密码|解锁码)/i.test(text))return'';const d='[0-9０-９零〇一二两三四五六七八九]',token='('+d+'(?:[\\s·•,，、._-]*'+d+'){3})(?!'+d+')',pwd='(?:私人)?日记(?:本|\\s*(?:App|应用))?(?:的)?(?:密码|解锁码)',patterns=[new RegExp('(?:'+pwd+')\\s*(?:已经|现在|又)?\\s*(?:改成|改为|换成|换为|设成|设为|设置为|重设为|是|为|：|:)\\s*'+token,'i'),new RegExp('(?:新(?:的)?'+pwd+')\\s*(?:是|为|用|：|:)?\\s*'+token,'i'),new RegExp('(?:把|将)\\s*(?:'+pwd+')\\s*(?:改|换|设|重设)[^。！？!?\\n]{0,10}'+token,'i')];for(const re of patterns){const m=text.match(re),digits=m&&rolePhonePasswordDigits(m[1]);if(digits)return digits;}return new RegExp('(?:'+pwd+')[^。！？!?\\n]{0,10}(?:改了|换了|重设了|改好(?:了)?|换好(?:了)?|设置好(?:了)?)(?:[。！!]|$)','i').test(text)?'random':'';}
function roleDiaryPasswordApply(c,value){if(!c)return false;const sp=getSpy(c),fixed=rolePhonePasswordDigits(value),next=fixed||String(1000+Math.floor(Math.random()*9000));sp.diaryPwd=next;if(typeof _spyDiaryUnlock!=='undefined')_spyDiaryUnlock[c.id]=false;return true;}
// 处理"上锁/禁言"控制指令：无论写在哪都强制生效，并从文本里抹掉（不显示、无系统提示）
/* 指令里的 App 名对不上时：先本地按别名/显示名找；仍找不到，调用一次模型把名字对应到已授权可锁的 App，再执行。
   没授权或对应后仍执行不了就不执行，也不在聊天里留任何提示。 */
let _controlRetrying=false;
function controlTargetName(act,arg){return String(arg||'').replace(/(?:[\|｜、,，\s]*)(?:仅内置|只内置|仅外置|只外置|内外同时)(?:[\|｜、,，\s]*)/g,' ').replace(/[\|｜\s]*\d+\s*(?:分钟)?\s*$/,'').replace(/^[\|｜\s]+|[\|｜\s]+$/g,'').trim();}
function controlNameKnown(name,st){if(!name||/全部|所有|全锁|全/.test(name))return true;if(_appKeys(name,Object.keys(LOCKABLE),()=>true).length)return true;const dual=!!(st&&st.roleAccess);return !!(dual&&companionExternalTargetsByText(st,name).length);}
function controlAvailableNames(){const st=companionState(),gr=(S.couple&&S.couple.grant)||{},dual=!!(st&&st.roleAccess);return [...new Set(Object.keys(LOCKABLE).filter(k=>gr[k]).map(k=>LOCKABLE[k]).concat(dual&&Array.isArray(st.apps)?st.apps.map(a=>a&&a.name).filter(Boolean):[]))];}
async function controlResolveUnknownApps(list,c,id,pwd,requestText,decisionText){const state=S,owner=typeof actId==='function'?actId():'',latest=()=>typeof msgs==='function'?[...msgs(c.id)].reverse().find(m=>m.role==='user'&&m.type!=='sys'):null,turn=latest(),callSession=typeof _call!=='undefined'&&_call&&_call.id===id?_call.session:'';if(!list.length||!(S.couple&&c&&S.couple.cid===c.id))return false;const names=controlAvailableNames(),asked=[...new Set(list.map(x=>x.name).filter(Boolean))];let map={};if(names.length&&asked.length){try{const r=await chatAPI([{role:'system',content:'你是App名称对照器。把每个原名对应到“可用App”里指同一个App的那一个名字；确实没有对应的填空字符串。只输出一个JSON对象，键是原名，值是可用App里的原样名字。\n可用App：'+names.join('、')},{role:'user',content:JSON.stringify(asked)}],{max:200,aux:true});map=JSON.parse(stripJSON(r))||{};}catch(_){map={};}}
  if(S!==state||(typeof actId==='function'?actId():'')!==owner||latest()!==turn||c.deleted||c.blocked||callSession&&(typeof _call==='undefined'||!_call||_call.session!==callSession)||!(S.couple&&S.couple.cid===c.id))return false;const fixed=[],failed=[];list.forEach(x=>{const to=String(map[x.name]||'').trim();if(to&&names.includes(to))fixed.push('['+x.act+'|'+String(x.arg).replace(x.name,to)+']');else failed.push(x.name);});
//@@ web
  let done=false;if(fixed.length){_controlRetrying=true;try{applyControlTags(fixed.join('\n'),c,id,pwd,requestText||'',undefined,decisionText||'');done=_ctFired;}finally{_controlRetrying=false;}}
//@@ private
  let done=false;if(fixed.length){_controlRetrying=true;try{applyControlTags(fixed.join('\n'),c,id,pwd,requestText||'',decisionText||'');done=_ctFired;}finally{_controlRetrying=false;}}
//@@ end
  return done;}
function roleActionEnvelopeContent(content){content=String(content||'');
  content=String(content||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,block=>block.replace(/[\[【][^\[【\]】\n]*[\]】]/g,''));
  const hiddenRanges=[],hiddenHead=/[\[【]\s*(?:内心|心情|状态|思考|推理)\s*[|｜:：]/g;let hiddenMatch;
  while((hiddenMatch=hiddenHead.exec(content))){let depth=0,end=content.length;for(let i=hiddenMatch.index;i<content.length;i++){if(/[\[【]/.test(content[i]))depth++;else if(/[\]】]/.test(content[i])&&--depth===0){end=i+1;break;}}hiddenRanges.push({start:hiddenMatch.index,end,head:hiddenMatch[0].length});hiddenHead.lastIndex=end;}
  hiddenRanges.reverse().forEach(r=>{const block=content.slice(r.start,r.end),closed=/[\]】]$/.test(block),body=block.slice(r.head,closed?-1:undefined).replace(/[\[【][^\[【\]】\n]*[\]】]/g,'');content=content.slice(0,r.start)+block.slice(0,r.head)+body+(closed?block.slice(-1):'')+content.slice(r.end);});
  return content;
}
function roleGrudgeJailPrompt(c){const n=(c.grudges||[]).filter(x=>!x.done).length;if(n<8||!S.couple||S.couple.cid!==c.id||!S.couple.jailAuth||S.jail&&S.jail.active)return '';return '\n\n# 记仇已达到必须处理的门槛\n当前有 '+n+' 笔未解决的事；第8笔已经到线，不用等第9笔。这一轮必须主动明确提出带对方进小黑屋，把这些事逐一谈清，不能无限拖延。先用你自己的人设、情绪和当前上下文自然说出这个决定，再另起一行输出 [关小黑屋|你自己写的具体原因]。不提供固定台词，不照抄规则或统一口吻；指令原因也由你依据真实旧账填写。只有你真正说给对方听、表达已经送达后才执行进入；条数本身不执行关人，内心、动作、假设、威胁或只有隐藏指令都不算开口。授权撤销或对方明确要求停止时尊重原有停止规则。到了这一步，记仇规则里的「可以先忍着」「别反复提同一笔旧账」都不再适用。';}
/* GRUDGE_JAIL_PIN_V1（2026-10-21 她发现满8条他没拉她进小黑屋）：原来的提醒埋在近十万字的说明中间，他看漏了。
   满8条时在微信和电话里，每次在她最新一句话后面再贴一张小纸条；怎么开口仍由他自己决定，说出口后才进入。共同生活不贴（她定的）。 */
function roleGrudgeJailPin(c){if(!roleGrudgeJailPrompt(c))return '';const n=(c.grudges||[]).filter(x=>!x.done).length;return '\n\n# 小纸条：该算账了\n你的记仇小本本里有 '+n+' 笔还没解决，已经到了第8笔的线。这一轮由你自己开口，用你自己的话告诉'+S.me.name+'你要带ta进小黑屋，把这些事一件件谈清楚；说完再另起一行 [关小黑屋|你自己写的原因]。现在「可以先忍着」「别反复翻旧账」都不算数了。怎么说、什么语气都由你决定，不用固定台词。';}
// GRUDGE_JAIL_ANNOUNCE_V1: command + delivered role announcement, never a count-driven jump.
function roleJailAnnounced(text,c){let visible=String(text||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' ').replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ');let before;do{before=visible;visible=visible.replace(/\[[^\[\]]*\]|【[^【】]*】/g,' ');}while(visible!==before);return visible.split(/[。！？!?\n；;]/).some(cl=>/(?:小黑屋|禁闭室|禁闭)/.test(cl)&&/(?:关|进|去|带|来|走|等着)/.test(cl)&&!/(?:不(?:会|能|想|打算|准备|用|必|要|许|准)?(?:把你|将你|带你|让你|你)?(?:关|带|进|去)|别(?:把你|带你|你)?(?:关|带|进|去)|没(?:有)?(?:决定|答应|同意)|再这样|再敢|如果|要是|除非|否则|不然|下次|以后|明天|待会|晚点|等你|考虑|也许|可能|要不要|想不想|是否|吗|么)/.test(cl))||(typeof roleJailAnnouncedNatural==='function'&&roleJailAnnouncedNatural(text,c));}
/* GRUDGE_JAIL_NATURAL_V1（2026-10-21 她截图：他说「你刚才自己说的“我进小黑屋跟你说清楚”」「进来了」「门关了，北」，程序却不认，没让她进）：
   这一条回复里提到过小黑屋（引号里的也算），又有一句不带否定、不带条件的「进来了 / 门关了 / 跟我进 / 走吧」，就算他说出口了。 */
/* GRUDGE_JAIL_CONTEXT_V1（2026-10-22 01:20 她截图）：满八条时他说「嗯。是我的问题。进来吧。」「不管哪个，先生替你开门。进来。」，这两条都没再说小黑屋三个字（前面一直在说），「不管」又被当成否定，她没进去。现在：满八条且两小时内最近16条聊天提到过小黑屋，也算说的是小黑屋；补「进来。」「现在进来」「替你/给你开门」「门开了」；「不管/不论/无论」不算否定。拒绝、威胁、条件、问句、改天照旧不算。 */
function roleJailRecentTalk(c){if(!c||typeof msgs!=='function'||typeof roleGrudgeJailPrompt!=='function'||!roleGrudgeJailPrompt(c))return false;const now=Date.now();return (msgs(c.id)||[]).slice(-16).some(m=>{if(!m||(m.role!=='assistant'&&m.role!=='user')||m.type==='sys'||now-(+m.time||0)>7200000)return false;let t=String(m.content||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' '),b;do{b=t;t=t.replace(/\[[^\[\]]*\]/g,' ');}while(t!==b);return /小黑屋|禁闭室|禁闭/.test(t);});}
function roleJailAnnouncedNatural(text,c){const raw=String(text||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' ');let all=raw,before;do{before=all;all=all.replace(/\[[^\[\]]*\]|【[^【】]*】/g,' ');}while(all!==before);if(!/小黑屋|禁闭室|禁闭/.test(all)&&!(typeof roleJailRecentTalk==='function'&&roleJailRecentTalk(c)))return false;const visible=all.replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ');return visible.split(/[。！？!?\n；;]/).some(cl=>(/(?:进来了|进来吧|进去了|进去吧|门关了|关上门|把门关|关门了|锁上门|带你进|跟我进|跟我走|走吧|这就进|现在就进|现在进来|[替给帮]你开门|门开了)/.test(cl)||/^[\s，,]*(?:那就|现在|给我|就)?进来[\s~～…]*$/.test(cl))&&!/(?:[没不别]|如果|要是|除非|否则|不然|下次|以后|明天|待会|晚点|等你|考虑|也许|可能|再这样|再敢|吗|么)/.test(cl.replace(/不管|不论|无论/g,'')));}
/* GRUDGE_JAIL_FORGOT_TAG_V1（她定的）：满八条、小黑屋授权开着、当前情侣时，他已经清楚说出口但忘了发 [关小黑屋|…]，也照样进去。 */
function roleGrudgeJailForgotTag(c,tags,spoken){if(!c||!Array.isArray(tags)||tags.some(t=>/(?:关小黑屋|关禁闭|禁闭)/.test(t)))return false;if(!roleGrudgeJailPrompt(c)||!roleJailAnnounced(spoken,c))return false;tags.push('[关小黑屋|把记仇本上攒下的几件事一件件说清楚]');return true;}
function roleJailTakeTags(content,tags){return roleActionEnvelopeContent(content).replace(/[\[【]\s*(?:关小黑屋|关禁闭|禁闭)\s*(?:[|｜:：]\s*[^\]】]*)?[\]】]/g,t=>{tags.push(t);return '';});}
function roleAllLockAnnounced(text){const visible=String(text||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' ').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ');return visible.split(/[。！？!?\n；;]/).some(cl=>!/(?:明天|下次|以后|待会|晚点|等你|如果|要是|除非)/.test(cl)&&companionAllControlClauseAction(cl.replace(/锁起来|锁了/g,'锁上'))==='lock');}
//@@ web
function applyControlTags(content,c,id,statedPwd,requestText,outcome,decisionText,announcementSaved){
//@@ private
function applyControlTags(content,c,id,statedPwd,requestText,decisionText,announcementSaved){
//@@ end
  if(!content||!(S.couple&&S.couple.cid===c.id))return content;
  // Action-like tags inside an inner thought are observations, never commands.
  content=String(content||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,block=>block.replace(/[\[【][^\[【\]】\n]*[\]】]/g,''));
  const hiddenRanges=[],hiddenHead=/[\[【]\s*(?:内心|心情|状态|思考|推理)\s*[|｜:：]/g;let hiddenMatch;
  while((hiddenMatch=hiddenHead.exec(content))){let depth=0,end=content.length;for(let i=hiddenMatch.index;i<content.length;i++){if(/[\[【]/.test(content[i]))depth++;else if(/[\]】]/.test(content[i])&&--depth===0){end=i+1;break;}}hiddenRanges.push({start:hiddenMatch.index,end,head:hiddenMatch[0].length});hiddenHead.lastIndex=end;}
  hiddenRanges.reverse().forEach(r=>{const block=content.slice(r.start,r.end),closed=/[\]】]$/.test(block),body=block.slice(r.head,closed?-1:undefined).replace(/[\[【][^\[【\]】\n]*[\]】]/g,'');content=content.slice(0,r.start)+block.slice(0,r.head)+body+(closed?block.slice(-1):'')+content.slice(r.end);});
  content=content.replace(/[\[【]\s*(?:罚任务|惩罚任务|罚写检讨|罚检讨)\s*[|｜:：]\s*([^\]】]+)[\]】]/g,(mm,arg)=>{taskPunishAddTask(c,arg);return '';});/* TASK_PUNISH_V1 */
  function unlockVeto(arg){const keys=_appKeys(String(arg||''),Object.keys(LOCKABLE),()=>true),aliases=Object.keys(APPNAME2KEY),target=[String(arg||'').trim(),...keys.map(k=>LOCKABLE[k]),...aliases.filter(a=>keys.includes(APPNAME2KEY[a]))].filter(Boolean),visible=String(decisionText||content).replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' ').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ');return visible.split(/[。！？!?\n；;，,]/).some(cl=>/(?:不给|不会|不能|不想|不准|不许|不允许|不要|暂不|先不|不|别|没).{0,12}(?:解锁|解开|开锁|解除锁定|放开|解)|(?:解锁|解开).{0,5}(?:不行|不可以|不允许|免谈)/.test(cl)&&(target.some(a=>cl.includes(a))||!aliases.concat(Object.values(LOCKABLE)).some(a=>cl.includes(a))));}
  content=routePhoneInspectionTags(content,c,'');
//@@ web
  const companionReads=companionApplyReadTags(content,c,outcome);content=companionReads.content;
//@@ private
  const companionReads=companionApplyReadTags(content,c);content=companionReads.content;
//@@ end
  _collarTagFired=false;
  // 他凭自己心意改手机密码：优先执行指令标签，也兼容“我把密码改成 1234 了”这类自然口头表达。
//@@ web
  let diaryPwdChanged=false;content=content.replace(/[\[【]\s*改日记密码\s*(?:[\|｜:：]\s*([^\]】]{1,24}))?\s*[\]】]/g,(mm,nn)=>{const ok=roleDiaryPasswordApply(c,rolePhonePasswordDigits(nn||'')||'random');diaryPwdChanged=ok||diaryPwdChanged;roleInterceptDiagnosticAction(outcome,ok);return '';});const naturalDiaryPwd=roleDiaryPasswordIntent(content);if(naturalDiaryPwd)diaryPwdChanged=roleDiaryPasswordApply(c,naturalDiaryPwd)||diaryPwdChanged;
  let phonePwdChanged=false;content=content.replace(/[\[【]\s*改密码\s*(?:[\|｜:：]\s*([^\]】]{1,24}))?\s*[\]】]/g,(mm,nn)=>{const ok=rolePhonePasswordApply(c,rolePhonePasswordDigits(nn||'')||'random');phonePwdChanged=ok||phonePwdChanged;roleInterceptDiagnosticAction(outcome,ok);return '';});const naturalPhonePwd=rolePhonePasswordIntent(content);if(naturalPhonePwd)phonePwdChanged=rolePhonePasswordApply(c,naturalPhonePwd)||phonePwdChanged;
  content=content.replace(/[\[【]\s*登录微信\s*[\]】]/g,()=>{const ok=!!(S.couple.wxLoginAuth&&!wxRealLoginEnabled(c.id)&&!wxLoginActive()&&!rolePhoneInspectionLaneActive()&&!(typeof _call!=='undefined'&&_call));if(ok)setTimeout(()=>wxDoLogin(c.id),300);roleInterceptDiagnosticAction(outcome,ok);return '';});
  content=content.replace(/[\[【]\s*(?:申请)?远程操控(?:手机)?\s*[\]】]/g,()=>{const ok=!wxLoginActive()&&!remoteControlActive()&&!rolePhoneInspectionLaneActive()&&!(typeof _call!=='undefined'&&_call);if(ok)setTimeout(()=>remoteControlRequest(c.id),320);roleInterceptDiagnosticAction(outcome,ok);return '';});
  const _lockPlan=typeof lockUntilPrepare==='function'?lockUntilPrepare(content):null,_lockBefore=_lockPlan?lockUntilSnapshot():null;if(_lockPlan)content=_lockPlan.content;let allControlAction=companionRequestedAllControlAction(content,requestText);if(allControlAction==='unlock'&&unlockVeto('全部应用'))allControlAction='';const allLockAllowed=announcementSaved===true&&roleAllLockAnnounced(decisionText||content);if(allControlAction==='lock'&&!allLockAllowed){content=companionStripSupersededAllControlTags(content,'lock');allControlAction='';}let allControlChanged=false;if(allControlAction){allControlChanged=!!companionDispatchRoleAll(allControlAction,{actor:c.remark||c.name,announcementSaved,decisionText:decisionText||content});if(allControlChanged)content=companionStripSupersededAllControlTags(content,allControlAction);if(outcome)roleInterceptDiagnosticAction(outcome,allControlChanged);}
//@@ private
  let diaryPwdChanged=false;content=content.replace(/[\[【]\s*改日记密码\s*(?:[\|｜:：]\s*([^\]】]{1,24}))?\s*[\]】]/g,(mm,nn)=>{diaryPwdChanged=roleDiaryPasswordApply(c,rolePhonePasswordDigits(nn||'')||'random')||diaryPwdChanged;return '';});const naturalDiaryPwd=roleDiaryPasswordIntent(content);if(naturalDiaryPwd)diaryPwdChanged=roleDiaryPasswordApply(c,naturalDiaryPwd)||diaryPwdChanged;
  let phonePwdChanged=false;content=content.replace(/[\[【]\s*改密码\s*(?:[\|｜:：]\s*([^\]】]{1,24}))?\s*[\]】]/g,(mm,nn)=>{phonePwdChanged=rolePhonePasswordApply(c,rolePhonePasswordDigits(nn||'')||'random')||phonePwdChanged;return '';});const naturalPhonePwd=rolePhonePasswordIntent(content);if(naturalPhonePwd)phonePwdChanged=rolePhonePasswordApply(c,naturalPhonePwd)||phonePwdChanged;
  content=content.replace(/[\[【]\s*登录微信\s*[\]】]/g,()=>{if(S.couple.wxLoginAuth&&!wxRealLoginEnabled(c.id)&&!wxLoginActive()&&!(typeof _call!=='undefined'&&_call))setTimeout(()=>wxDoLogin(c.id),300);return '';});
  content=content.replace(/[\[【]\s*(?:申请)?远程操控(?:手机)?\s*[\]】]/g,()=>{if(!wxLoginActive()&&!remoteControlActive()&&!(typeof _call!=='undefined'&&_call))setTimeout(()=>remoteControlRequest(c.id),320);return '';});
  content=content.replace(/[\[【]\s*请求屏幕共享\s*(?:[|｜:：]\s*([^\]】]*))?[\]】]/g,(mm,why)=>{if(typeof ChatScreen!=='undefined'&&!(typeof _call!=='undefined'&&_call))setTimeout(()=>ChatScreen.ask(c.id,why),320);return '';});
  const _lockPlan=typeof lockUntilPrepare==='function'?lockUntilPrepare(content):null,_lockBefore=_lockPlan?lockUntilSnapshot():null;if(_lockPlan)content=_lockPlan.content;let allControlAction=companionRequestedAllControlAction(content,requestText);if(allControlAction==='unlock'&&unlockVeto('全部应用'))allControlAction='';const allLockAllowed=announcementSaved===true&&roleAllLockAnnounced(decisionText||content);if(allControlAction==='lock'&&!allLockAllowed){content=companionStripSupersededAllControlTags(content,'lock');allControlAction='';}let allControlChanged=false;if(allControlAction){allControlChanged=!!companionDispatchRoleAll(allControlAction,{actor:c.remark||c.name,announcementSaved,decisionText:decisionText||content});if(allControlChanged)content=companionStripSupersededAllControlTags(content,allControlAction);}
//@@ end
  const gr=S.couple.grant||{},gauth=S.couple.gagAuth||[];let changed=companionReads.changed||phonePwdChanged||diaryPwdChanged||allControlChanged;const np=()=>statedPwd||genPwd(),unknownTargets=[],deniedTargets=[],notices=allControlChanged?[allControlAction==='lock'?'锁定了全部 App':'解锁了全部 App']:[];
  let out=content.replace(/[\[【]\s*(锁定|上锁|解锁|禁言|解禁|限时|加时)\s*[\|｜:：]\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{
    if(act==='解锁'&&unlockVeto(arg))return '';if((act==='锁定'||act==='上锁')&&companionAllExternalIntent(arg)&&!allLockAllowed)return '';
//@@ web
    arg=(arg||'').replace(/[「」『』\x22\x27《》]/g,'').trim();const st=companionState(),dual=!!(st&&st.roleAccess),scopeText=(arg.match(/仅内置|只内置|仅外置|只外置|内外同时/g)||[]).pop()||'',rawArg=arg.replace(/(?:[\|｜、,，\s]*)(?:仅内置|只内置|仅外置|只外置|内外同时)(?:[\|｜、,，\s]*)/g,' ').trim(),roleTarget=dual&&companionScope(scopeText)!=='internal'?companionResolveRoleActionTarget(st,c,rawArg,content):{text:rawArg,scope:'',resolved:false},cleanArg=roleTarget.text,scope=dual?(companionScope(scopeText)||roleTarget.scope||companionRoleScopeForText(st,cleanArg)):'internal',actor=c.remark||c.name;let ok=false;
    if(act==='锁定'||act==='上锁'){if(dual){ok=companionDispatchRoleByText('lock',cleanArg,{scope,actor,announcementSaved,decisionText:decisionText||content});if(ok)changed=true;}else{let keys=[...new Set(_appKeys(cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];keys=keys.filter(k=>!(S.couple.locks&&S.couple.locks[k]));if(keys.length){S.couple.locks=S.couple.locks||{};const pwd=np();keys.forEach(k=>S.couple.locks[k]={pwd,time:Date.now()});ok=changed=true;}}}
    else if(act==='限时'){const parts=cleanArg.split(/[\|｜、,，\s]+/).filter(Boolean),mins=parseInt((parts.find(p=>/\d/.test(p))||'').replace(/[^\d]/g,''),10),nmPart=parts.filter(p=>!/^\d+$/.test(p)).join('、');if(mins>0){if(dual){ok=companionDispatchRoleByText('limit',nmPart||cleanArg,{minutes:mins,scope,actor});if(ok)changed=true;}else{const keys=[...new Set(_appKeys(nmPart||cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];if(keys.length){S.couple.timeLimit=S.couple.timeLimit||{};keys.forEach(k=>S.couple.timeLimit[k]=mins);ok=changed=true;}}}}
    else if(act==='加时'){const parts=cleanArg.split(/[\|｜、,，\s]+/).filter(Boolean),mins=parseInt((parts.find(p=>/\d/.test(p))||'').replace(/[^\d]/g,''),10),nmPart=parts.filter(p=>!/^\d+$/.test(p)).join('、'),keys=[...new Set(_appKeys(nmPart||cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];if(keys.length&&mins>0){const au=ensureUsage();keys.forEach(k=>{au.bonus[k]=(au.bonus[k]||0)+mins*60;if(S.couple.locks&&S.couple.locks[k]&&S.couple.locks[k].auto)delete S.couple.locks[k];});ok=changed=true;}}
    else if(act==='解锁'){if(companionAllExternalIntent(cleanArg)&&/想得美|才怪|没同意|不同意|不答应|不允许/.test(String(content||'').replace(/[\[【][^\]】]*[\]】]/g,'')))return'';let keys;if(dual){ok=companionDispatchRoleByText('unlock',cleanArg,{scope,actor});if(ok)changed=true;}else if(S.couple.locks){keys=_appKeys(cleanArg,Object.keys(S.couple.locks),k=>S.couple.locks[k]);[...new Set(keys)].forEach(k=>delete S.couple.locks[k]);if(keys.length)ok=changed=true;}}
    else if(act==='禁言'){const nm=cleanArg.split(/[、,，\|]/)[0].trim(),tgt=gagFind(nm,true);if(tgt){ok=!!gagSetKey(tgt.key,np());if(ok)changed=true;}}
    else if(act==='解禁'){const nm=cleanArg.split(/[、,，\|]/)[0].trim(),ts=gagLockedFromText(nm);if(ts.length){ts.forEach(t=>{if(gagDelKey(t.key))ok=true;});if(ok)changed=true;}else{const tgt=gagFind(nm,false);if(tgt){ok=!!gagDelKey(tgt.key);if(ok)changed=true;}}}
    if(!ok&&['锁定','上锁','解锁','限时','加时'].includes(act)){const nm=controlTargetName(act,rawArg);if(nm&&!controlNameKnown(nm,st))unknownTargets.push({act,arg:rawArg,name:nm});else if(nm&&!/全部|所有|全锁|全/.test(nm)&&act!=='解锁'&&!dual&&!_appKeys(nm,Object.keys(LOCKABLE),k=>gr[k]).length)deniedTargets.push(nm);}
    if(ok&&/^(?:锁定|上锁|解锁)$/.test(act))notices.push(({锁定:'锁定了',上锁:'锁定了',解锁:'解锁了',禁言:'禁言了',解禁:'解除了禁言：',限时:'设了每日限时：',加时:'多给了时间：'}[act]||act)+'「'+String(cleanArg||'').replace(/[|｜]+/g,' ').trim()+'」');roleInterceptDiagnosticAction(outcome,ok);return '';
//@@ private
    const _prevChanged=changed;changed=false;try{
    arg=(arg||'').replace(/[「」『』\x22\x27《》]/g,'').trim();const st=companionState(),dual=!!(st&&st.roleAccess),scopeText=(arg.match(/仅内置|只内置|仅外置|只外置|内外同时/g)||[]).pop()||'',rawArg=arg.replace(/(?:[\|｜、,，\s]*)(?:仅内置|只内置|仅外置|只外置|内外同时)(?:[\|｜、,，\s]*)/g,' ').trim(),roleTarget=dual&&companionScope(scopeText)!=='internal'?companionResolveRoleActionTarget(st,c,rawArg,content):{text:rawArg,scope:'',resolved:false},cleanArg=roleTarget.text,scope=dual?(companionScope(scopeText)||roleTarget.scope||companionRoleScopeForText(st,cleanArg)):'internal',actor=c.remark||c.name;
    if(act==='锁定'||act==='上锁'){if(dual){if(companionDispatchRoleByText('lock',cleanArg,{scope,actor,announcementSaved,decisionText:decisionText||content}))changed=true;}else{let keys=[...new Set(_appKeys(cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];keys=keys.filter(k=>!(S.couple.locks&&S.couple.locks[k]));if(keys.length){S.couple.locks=S.couple.locks||{};const pwd=np();keys.forEach(k=>S.couple.locks[k]={pwd,time:Date.now()});changed=true;}}}
    else if(act==='限时'){const parts=cleanArg.split(/[\|｜、,，\s]+/).filter(Boolean),mins=parseInt((parts.find(p=>/\d/.test(p))||'').replace(/[^\d]/g,''),10),nmPart=parts.filter(p=>!/^\d+$/.test(p)).join('、');if(mins>0){if(dual){if(companionDispatchRoleByText('limit',nmPart||cleanArg,{minutes:mins,scope,actor}))changed=true;}else{const keys=[...new Set(_appKeys(nmPart||cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];if(keys.length){S.couple.timeLimit=S.couple.timeLimit||{};keys.forEach(k=>S.couple.timeLimit[k]=mins);changed=true;}}}}
    else if(act==='加时'){const parts=cleanArg.split(/[\|｜、,，\s]+/).filter(Boolean),mins=parseInt((parts.find(p=>/\d/.test(p))||'').replace(/[^\d]/g,''),10),nmPart=parts.filter(p=>!/^\d+$/.test(p)).join('、'),keys=[...new Set(_appKeys(nmPart||cleanArg,Object.keys(LOCKABLE),k=>gr[k]))];if(keys.length&&mins>0){const au=ensureUsage();keys.forEach(k=>{au.bonus[k]=(au.bonus[k]||0)+mins*60;if(S.couple.locks&&S.couple.locks[k]&&S.couple.locks[k].auto)delete S.couple.locks[k];});changed=true;}}
    else if(act==='解锁'){if(companionAllExternalIntent(cleanArg)&&/想得美|才怪|没同意|不同意|不答应|不允许/.test(String(content||'').replace(/[\[【][^\]】]*[\]】]/g,'')))return'';let keys;if(dual){if(companionDispatchRoleByText('unlock',cleanArg,{scope,actor}))changed=true;}else if(S.couple.locks){keys=_appKeys(cleanArg,Object.keys(S.couple.locks),k=>S.couple.locks[k]);[...new Set(keys)].forEach(k=>delete S.couple.locks[k]);if(keys.length)changed=true;}}
    else if(act==='禁言'){const nm=cleanArg.split(/[、,，\|]/)[0].trim(),tgt=gagFind(nm,true);if(tgt){gagSetKey(tgt.key,np());changed=true;}}
    else if(act==='解禁'){const nm=cleanArg.split(/[、,，\|]/)[0].trim(),ts=gagLockedFromText(nm);if(ts.length){ts.forEach(t=>gagDelKey(t.key));changed=true;}else{const tgt=gagFind(nm,false);if(tgt){gagDelKey(tgt.key);changed=true;}}}
    }finally{if(!changed&&['锁定','上锁','解锁','限时','加时'].includes(act)){const st=companionState(),nm=controlTargetName(act,arg);if(nm&&!controlNameKnown(nm,st))unknownTargets.push({act,arg:String(arg||''),name:nm});else if(nm&&!/全部|所有|全锁|全/.test(nm)&&act!=='解锁'&&!(st&&st.roleAccess)&&!_appKeys(nm,Object.keys(LOCKABLE),k=>gr[k]).length)deniedTargets.push(nm);}if(changed&&/^(?:锁定|上锁|解锁)$/.test(act))notices.push(({锁定:'锁定了',上锁:'锁定了',解锁:'解锁了',禁言:'禁言了',解禁:'解除了禁言：',限时:'设了每日限时：',加时:'多给了时间：'}[act]||act)+'「'+String(arg||'').replace(/仅内置|只内置|仅外置|只外置|内外同时/g,'').replace(/[|｜]+/g,' ').trim()+'」');changed=changed||_prevChanged;}return '';
//@@ end
  });
  if(_lockPlan)lockUntilCommit(_lockPlan,_lockBefore,c,decisionText||content);
//@@ web
  out=out.replace(/[\[【]\s*(扣款|没收零花|扣光|清空零花|冻结亲属卡|解冻亲属卡)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{let ok=false;if(S.couple.walletAuth){const nm=(c.remark||c.name);
    if(act==='扣款'||act==='没收零花'){const amt=+(((arg||'').match(/[\d.]+/)||[0])[0])||0;const actual=Math.min(amt,Math.max(0,S.me.balance));if(actual>0){addBill('out',actual,'被'+nm+'扣的零花钱');ok=true;}}
    else if(act==='扣光'||act==='清空零花'){const actual=Math.max(0,S.me.balance);if(actual>0){addBill('out',actual,'被'+nm+'扣光了零花钱');ok=true;}}
    else if(act==='冻结亲属卡'){S.couple.cardFrozen=true;ok=true;}
    else if(act==='解冻亲属卡'){S.couple.cardFrozen=false;ok=true;}}if(ok)changed=true;roleInterceptDiagnosticAction(outcome,ok);
//@@ private
  out=out.replace(/[\[【]\s*(扣款|没收零花|扣光|清空零花|冻结亲属卡|解冻亲属卡)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{changed=true;if(S.couple.walletAuth){const nm=(c.remark||c.name);
    if(act==='扣款'||act==='没收零花'){const amt=+(((arg||'').match(/[\d.]+/)||[0])[0])||0;const actual=Math.min(amt,Math.max(0,S.me.balance));if(actual>0)addBill('out',actual,'被'+nm+'扣的零花钱');}
    else if(act==='扣光'||act==='清空零花'){const actual=Math.max(0,S.me.balance);if(actual>0)addBill('out',actual,'被'+nm+'扣光了零花钱');}
    else if(act==='冻结亲属卡')S.couple.cardFrozen=true;
    else if(act==='解冻亲属卡')S.couple.cardFrozen=false;}
//@@ end
    return '';});
//@@ web
  out=out.replace(/[\[【]\s*(关小黑屋|关禁闭|禁闭|原谅)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{let ok=false;const reason=(arg||'').replace(/[「」『』\x22\x27]/g,'').trim();
    if(act==='原谅'){emotionAfterForgive(c);ok=true;}
    else if(S.couple.jailAuth&&!(S.jail&&S.jail.active)&&announcementSaved===true&&roleJailAnnounced(decisionText,c)){const account=actId();setTimeout(()=>{if(actId()!==account||getC(c.id)!==c||c.deleted||c.blocked||!S.couple||S.couple.cid!==c.id||!S.couple.jailAuth||S.jail&&S.jail.active)return;enterJail(c.id,reason,false);},600);ok=true;}
    if(ok)changed=true;roleInterceptDiagnosticAction(outcome,ok);return '';});
//@@ private
  out=out.replace(/[\[【]\s*(关小黑屋|关禁闭|禁闭|原谅)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{changed=true;const reason=(arg||'').replace(/[「」『』\x22\x27]/g,'').trim();
    if(act==='原谅'){emotionAfterForgive(c);}
    else if(S.couple.jailAuth&&!(S.jail&&S.jail.active)&&announcementSaved===true&&roleJailAnnounced(decisionText,c)){const account=actId();setTimeout(()=>{if(actId()!==account||getC(c.id)!==c||c.deleted||c.blocked||!S.couple||S.couple.cid!==c.id||!S.couple.jailAuth||S.jail&&S.jail.active)return;enterJail(c.id,reason,false);},600);}
    return '';});
//@@ end
  // 挂项圈/摘项圈（归属标记）
//@@ web
  out=out.replace(/[\[【]\s*(?:挂|换|改|戴|套|加|上)项圈\s*[\|｜:：]\s*([^\]】]+)[\]】]/g,(mm,t)=>{const title=collarRelationshipTitle(t);_collarTagFired=true;if(title){changed=true;S.me.collar={text:title,by:c.id,ts:Date.now()};}roleInterceptDiagnosticAction(outcome,!!title);return '';});
  out=out.replace(/[\[【]\s*(?:摘|取|解|去|卸|拿|下)项圈\s*[\]】]/g,()=>{changed=true;_collarTagFired=true;S.me.collar=null;roleInterceptDiagnosticAction(outcome,true);return '';});
//@@ private
  out=out.replace(/[\[【]\s*(?:挂|换|改|戴|套|加|上)项圈\s*[\|｜:：]\s*([^\]】]+)[\]】]/g,(mm,t)=>{const title=collarRelationshipTitle(t);_collarTagFired=true;if(title){changed=true;S.me.collar={text:title,by:c.id,ts:Date.now()};}return '';});
  out=out.replace(/[\[【]\s*(?:摘|取|解|去|卸|拿|下)项圈\s*[\]】]/g,()=>{changed=true;_collarTagFired=true;S.me.collar=null;return '';});
//@@ end
  // 替她发朋友圈（以她名义）
//@@ web
  out=out.replace(/[\[【]\s*替发朋友圈\s*[\|｜:：]\s*([^\]】]+)[\]】]/g,(mm,t)=>{const tx=cleanMomentText(t),ok=!!tx;if(ok){changed=true;S.moments.unshift({id:uid(),authorId:'me',text:tx,images:[],time:Date.now(),likes:[],comments:[],acct:actId(),byTa:c.id});}roleInterceptDiagnosticAction(outcome,ok);return '';});
//@@ private
  out=out.replace(/[\[【]\s*替发朋友圈\s*[\|｜:：]\s*([^\]】]+)[\]】]/g,(mm,t)=>{changed=true;const tx=cleanMomentText(t);if(tx){S.moments.unshift({id:uid(),authorId:'me',text:tx,images:[],time:Date.now(),likes:[],comments:[],acct:actId(),byTa:c.id});}return '';});
//@@ end
  // 出门报备审批：批准 / 驳回
//@@ web
  out=out.replace(/[\[【]\s*(批准|驳回)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{const op=[...msgs(c.id)].reverse().find(x=>x.type==='outpass'&&x.status==='pending');if(!op){roleInterceptDiagnosticAction(outcome,false);return '';}changed=true;op.status=(act==='批准')?'approved':'rejected';op.reason=(arg||'').replace(/[「」『』\x22\x27]/g,'').trim();op.decTs=Date.now();roleInterceptDiagnosticAction(outcome,true);return '';});
//@@ private
  out=out.replace(/[\[【]\s*(批准|驳回)\s*[\|｜:：]?\s*([^\]】]*)[\]】]/g,(mm,act,arg)=>{const op=[...msgs(c.id)].reverse().find(x=>x.type==='outpass'&&x.status==='pending');if(!op)return '';changed=true;op.status=(act==='批准')?'approved':'rejected';op.reason=(arg||'').replace(/[「」『』\x22\x27]/g,'').trim();op.decTs=Date.now();return '';});
//@@ end
  if(unknownTargets.length&&!_controlRetrying)void controlResolveUnknownApps(unknownTargets,c,id,statedPwd,requestText,content);
  if(notices.length)/* 只有真的锁上或解锁时弹一下系统提示，自动消失，不写进聊天。 */toast((c.remark||c.name)+notices.join('，'),2600);
  _ctFired=changed;if(changed){save();if(cur().p==='wechat'||cur().p==='home'||cur().p==='chat'||cur().p==='couple')render();}
  return out;}
let _ctFired=false,_collarTagFired=false,_collarT={};
// 只有角色本人明确说“已经设置/更换/取下”时才允许兜底；普通提到项圈绝不能改头衔。
async function maybeCollarIntent(reply,c){if(_collarTagFired)return;if(!c||c.blocked||!isMain()||!(S.couple&&S.couple.cid===c.id))return;
  let lu='';const _ms=msgs(c.id);for(let i=_ms.length-1;i>=0;i--){if(_ms[i].role==='user'&&_ms[i].type!=='sys'){lu=msgToText(_ms[i])||'';break;}}
  const roleSaid=String(reply||''),explicitSet=/(?:我|给你|替你|把你的).{0,14}(?:项圈|印记|归属标记).{0,18}(?:改成|换成|写成|刻成|设成|设为|叫作|挂上|戴上)|(?:项圈|印记|归属标记).{0,12}(?:现在|已经).{0,12}(?:是|叫|写着)/.test(roleSaid),explicitRemove=/(?:我|给你|替你|把你的).{0,12}(?:项圈|印记|归属标记).{0,12}(?:摘掉|取下|解开|卸下)|(?:项圈|印记|归属标记).{0,8}(?:摘了|取了|拿掉了)/.test(roleSaid);if(!explicitSet&&!explicitRemove)return;
  const ctx=('用户上一句：'+lu+'\n角色本句：'+roleSaid);
  const now=Date.now();if(now-(_collarT[c.id]||0)<6000)return;_collarT[c.id]=now;
  try{const r=await chatAPI([{role:'system',content:'下面是'+S.me.name+'和"'+(c.remark||c.name)+'"的对话。判断"'+(c.remark||c.name)+'"是否给'+S.me.name+'【设置/更改/取下了"项圈(归属印记)"】。\n· 设置或更改了→提取最终要显示的那几个字(简短、就是印记本身,别带引号/emoji/多余的话)。\n· 取下了→remove为true。\n· 只是普通聊天、没动项圈→set空字符串、remove为false。\n只输出JSON：{"set":"印记文字或空","remove":true或false}。例："现在是：主人的专属小狗"→{"set":"主人的专属小狗","remove":false}'},{role:'user',content:ctx}],{max:80,aux:true});
    const d=parseObj(r);if(!d)return;
    if(d.remove){if(S.me.collar){S.me.collar=null;save();if(cur().p==='wechat')render();}return;}
    const t=collarRelationshipTitle(d.set);if(t){S.me.collar={text:t,by:c.id,ts:Date.now()};save();if(cur().p==='wechat')render();}
  }catch(e){}}
const APP_NLWORDS={pixelhome:['像素少女'],pet:['电子宠物'],browser:['浏览器','搜索','上网'],games:['游戏大厅','打游戏','游戏'],x:['推特','微博','X'],douyin:['抖音','短视频','刷视频'],food:['外卖','点餐'],shop:['购物','淘宝','商城'],moments:['朋友圈','动态'],mail:['信箱','邮箱','邮件'],phoneapp:['电话','电话短信','短信','信息','通讯录','拨号','来电','通话'],offline:['线下约会','线下','约会'],roleplay:['角色扮演','扮演','剧情','play'],tale:['规则怪谈','怪谈','规则'],dread:['惊悚抉择','惊悚选择','恐怖选择','惊辣选择','精辣选择','抉择'],music:['音乐','听歌','歌曲','一起听'],calendar:['日历','日程'],spy:['查他手机','查岗','查手机']};
// 模型常常"只用嘴说锁了"而不发指令——这里直接解析ta的话，把锁/禁言真正落地，并用ta说出口的密码
function companionAllControlClauseAction(clause){const text=String(clause||'').replace(/[「」『』“”"']/g,' ').replace(/\s+/g,' ').trim();if(!text||/[？?]/.test(text))return'';const all=/(?:全部|所有|每一个|每个|一个不留|统统|一律)[^。！？!?\n；;]{0,18}(?:App|应用|软件|程序)|(?:App|应用|软件|程序)[^。！？!?\n；;]{0,18}(?:全部|全都|都|所有|每一个|每个|一个不留|统统|一律)|(?:全部锁定|全部上锁|全部锁住|一键全锁|全锁|全给[^。！？!?\n；;]{0,8}锁|全部解锁|全部解开|解除全锁|一键全解|全解)/i;if(!all.test(text))return'';const control=/(?:锁掉|锁上|锁住|锁定|锁好|封掉|禁用|全锁|解锁|解开|解好|解除锁定|解除全锁|恢复使用|放开|全解)/;if(!control.test(text))return'';const negative=/(?:没有|没|未|并未|不曾|不|别|不要|不准|不能|不会|不想|并不|不是)[^。！？!?\n；;]{0,18}(?:锁|封|禁用|解锁|解开|解除|恢复|放开)|(?:锁|封|禁用|解锁|解开|解除|恢复|放开|换回|拿回)[^。！？!?\n；;]{0,8}(?:不成|不了|不到|不回|不起|不掉)|(?:换不回|拿不回|要不回|不能恢复)[^。！？!?\n；;]{0,10}(?:全部|所有)|(?:再|如果|要是|除非)[^。！？!?\n；;]{0,28}(?:就|才)[^。！？!?\n；;]{0,16}(?:锁|封|禁用|解锁|解开|解除)/;if(negative.test(text))return'';const partial=/(?:只|仅|先|最多|就)[^。！？!?\n；;]{0,10}(?:\d{1,2}|一|二|两|三|四|五|六|七|八|九|十)\s*(?:个|款|种)|(?:\d{1,2}|一|二|两|三|四|五|六|七|八|九|十)\s*(?:个|款|种)[^。！？!?\n；;]{0,10}(?:App|应用|软件|程序|解锁|解开|锁定|锁上)/;if(partial.test(text))return'';const unlock=/(?:全部|全都|所有|每一个|每个|一个不留|统统|一律|一键)[^。！？!?\n；;]{0,18}(?:解锁|解开|解好|解除锁定|解除全锁|恢复使用|放开|全解)|(?:解锁|解开|解好|解除锁定|解除全锁|恢复使用|放开|全解)[^。！？!?\n；;]{0,18}(?:全部|全都|所有|每一个|每个|一个不留|统统|一律)|(?:解除|取消)[^。！？!?\n；;]{0,12}(?:全部|全都|所有)[^。！？!?\n；;]{0,12}(?:锁定|锁住|限制)|(?:全部解锁|全部解开|解除全锁|一键全解|全解)/;const lock=/(?:全部|全都|所有|每一个|每个|一个不留|统统|一律|一键)[^。！？!?\n；;]{0,18}(?:锁掉|锁上|锁住|锁定|锁好|封掉|禁用|全锁)|(?:锁掉|锁上|锁住|锁定|锁好|封掉|禁用|全锁)[^。！？!?\n；;]{0,18}(?:全部|全都|所有|每一个|每个|一个不留|统统|一律)|(?:全部锁定|全部上锁|全部锁住|一键全锁|全锁)/;const actions=[];if(unlock.test(text))actions.push('unlock');if(lock.test(text)&&!/(?:解锁|解开|解除[^。！？!?\n；;]{0,18}锁|取消[^。！？!?\n；;]{0,18}锁|全解)/.test(text))actions.push('lock');return actions.length===1?actions[0]:'';}
function companionNaturalAllControlAction(reply){const text=String(reply||'').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ').trim();if(!text||/(?:想得美|才怪|没同意|不同意|不答应|不允许|不能全部|不会全部|等你|等到|先.+再|除非|如果|要是)/.test(text))return'';const actions=new Set();for(const clause of text.match(/[^。！!\n；;]+[。！!\n；;]?/g)||[]){const action=companionAllControlClauseAction(clause);if(action)actions.add(action);}return actions.size===1?[...actions][0]:'';}
function companionRequestedAllControlAction(content,requestText){if(/想得美|才怪|没同意|不同意|不答应|不允许/.test(String(content||'').replace(/[\[【][^\]】]*[\]】]/g,'')))return'';const re=/[\[【]\s*(锁定|上锁|解锁)\s*[\|｜:：]\s*([^\]】]*)[\]】]/g;let m;while((m=re.exec(String(content||'')))){const action=m[1]==='解锁'?'unlock':'lock',target=String(m[2]||'').replace(/(?:[\|｜、,，\s]*)(?:仅内置|只内置|仅外置|只外置|内外同时)(?:[\|｜、,，\s]*)/g,' ').trim();if(companionAllExternalIntent(target))return action;}return'';}
function companionStripSupersededAllControlTags(content,action){return String(content||'').replace(/[\[【]\s*(锁定|上锁|解锁)\s*[\|｜:：]\s*([^\]】]*)[\]】]/g,(mm,act)=>((act==='解锁'?'unlock':'lock')===action?'':mm));}
/* 说和做分开：角色说的话（威胁、条件、玩笑、以后再说）永远不直接锁/解锁；只有指令标签会执行。
   角色嘴上像是“已经做了”却没写指令时，先在本地排除威胁/条件/疑问/否定/将来，剩下的才回头问角色本人一次，
   只执行角色这次回出来的指令标签。 */
const CONTROL_CLAIM_WORD=/锁|解开|解了|解禁|禁言|封|放开|限时|加时|多玩|扣|没收|冻结|解冻|罚/;
function controlClaimCandidates(reply){const text=String(reply||'').replace(/<(think|analysis|reasoning)\b[^>]*>[\s\S]*?(?:<\/\1>|$)/gi,' ').replace(/[\[【][^\]】]*[\]】]/g,' ').replace(/[“「『\x22][^”」』\x22]*[”」』\x22]/g,' ');return (text.match(/[^。！!？?\n；;]+[。！!？?\n；;]?/g)||[]).map(x=>x.trim()).filter(cl=>{if(!cl||!CONTROL_CLAIM_WORD.test(cl))return false;if(/[？?]\s*$/.test(cl)||/(?:吗|呢|么|嘛)[。！!…~～]*$/.test(cl))return false;if(/(?:再|敢|要是|如果|假如|万一|的话|不然|否则|除非|等(?:你|会|下|到|我)|待会|一会儿|晚点|明天|下次|以后|回头|考虑|看你|看表现|听话就|乖就|想得美|才怪|没同意|不同意|不答应|不会|不能|不想|不许|不准|别想|还没|没有|没给|不给|失败|没成功)/.test(cl))return false;return /(?:了|好了|掉了|住了|上了|开了|已经|已|这就|现在就|马上|立刻|先给你|给你(?:解|开|锁|放)|都给你|帮你(?:解|开))/.test(cl);});}
//@@ web
async function controlClaimConfirm(reply,c,id,opt){opt=opt||{};if(!(S.couple&&c&&S.couple.cid===c.id))return false;const claims=controlClaimCandidates(reply);if(!claims.length)return false;const prompt='[程序确认，只回指令，不要说任何话]\n你刚才说：「'+claims.join(' ').slice(0,300)+'」。\n程序只执行指令标签，不会根据说的话去锁或解锁。'+(typeof companionControlLedgerForParser==='function'?companionControlLedgerForParser():'')+'\n目标已经是那个状态就不用再写。如果你这一轮已经真的决定、并且要此刻生效，就只输出对应的指令标签，每行一个，例如 [锁定|App名|到07:00]、[解锁|App名]、[禁言|名字]、[解禁|名字]、[限时|App名|分钟]、[加时|App名|分钟]、[扣款|金额]、[原谅]。如果只是威胁、吓唬、讲条件、开玩笑、以后再说，或者你其实没有决定，只输出 [不执行]。';let r='';try{r=await (typeof opt.ask==='function'?opt.ask(prompt):chatAPI([{role:'system',content:buildSystem(c)},{role:'user',content:String(opt.userText||'')},{role:'assistant',content:String(reply||'')},{role:'user',content:prompt}],{max:200}));}catch(_){return false;}const tags=String(r||'').match(/[\[【]\s*(?:锁定|上锁|解锁|禁言|解禁|限时|加时|扣款|没收零花|扣光|清空零花|冻结亲属卡|解冻亲属卡|原谅)\s*(?:[\|｜:：][^\]】\n]*)?[\]】]/g)||[];if(!(S.couple&&S.couple.cid===c.id)||typeof opt.isCurrent==='function'&&!opt.isCurrent())return false;const declined=!tags.length||/[\[【]\s*不执行\s*[\]】]/.test(String(r||''));if(!declined)applyControlTags(tags.join('\n'),c,id,opt.statedPwd||null,opt.userText||'',undefined,String(reply||''),opt.announcementSaved===true);const done=!declined&&_ctFired;return done;}
//@@ private
async function controlClaimConfirm(reply,c,id,opt){opt=opt||{};if(!(S.couple&&c&&S.couple.cid===c.id))return false;const claims=controlClaimCandidates(reply);if(!claims.length)return false;const prompt='[程序确认，只回指令，不要说任何话]\n你刚才说：「'+claims.join(' ').slice(0,300)+'」。\n程序只执行指令标签，不会根据说的话去锁或解锁。'+(typeof companionControlLedgerForParser==='function'?companionControlLedgerForParser():'')+'\n目标已经是那个状态就不用再写。如果你这一轮已经真的决定、并且要此刻生效，就只输出对应的指令标签，每行一个，例如 [锁定|App名|到07:00]、[解锁|App名]、[禁言|名字]、[解禁|名字]、[限时|App名|分钟]、[加时|App名|分钟]、[扣款|金额]、[原谅]。如果只是威胁、吓唬、讲条件、开玩笑、以后再说，或者你其实没有决定，只输出 [不执行]。';let r='';try{r=await (typeof opt.ask==='function'?opt.ask(prompt):chatAPI([{role:'system',content:buildSystem(c)},{role:'user',content:String(opt.userText||'')},{role:'assistant',content:String(reply||'')},{role:'user',content:prompt}],{max:200}));}catch(_){return false;}const tags=String(r||'').match(/[\[【]\s*(?:锁定|上锁|解锁|禁言|解禁|限时|加时|扣款|没收零花|扣光|清空零花|冻结亲属卡|解冻亲属卡|原谅)\s*(?:[\|｜:：][^\]】\n]*)?[\]】]/g)||[];if(!(S.couple&&S.couple.cid===c.id)||typeof opt.isCurrent==='function'&&!opt.isCurrent())return false;const declined=!tags.length||/[\[【]\s*不执行\s*[\]】]/.test(String(r||''));if(!declined)applyControlTags(tags.join('\n'),c,id,opt.statedPwd||null,opt.userText||'',String(reply||''),opt.announcementSaved===true);const done=!declined&&_ctFired;return done;}
//@@ end
 function deliveryActionSource(value){return String(value||'').replace(/[［｛]/g,'[').replace(/[］｝]/g,']');}
 function deliveryStructuredActionTags(value){const source=deliveryActionSource(value),out=[];for(let i=0;i<source.length;i++){const open=source[i];if(open!=='['&&open!=='【')continue;const head=source.slice(i).match(/^[\[【]\s*(真实外卖|点外卖)\s*[|｜:：]/i);if(!head)continue;const close=open==='【'?'】':']';let depth=0,end=-1;for(let j=i;j<source.length;j++){const ch=source[j];if(ch==='\r'||ch==='\n')break;if(ch===open)depth++;else if(ch===close&&--depth===0){end=j;break;}}if(end<0)continue;const raw=source.slice(i,end+1),body=raw.slice(head[0].length,-1).trim();out.push({start:i,end:end+1,kind:head[1],body:body,normalized:'['+head[1]+'|'+body+']'});i=end;}return out;}
 function deliveryIsolateStructuredActions(value){const source=deliveryActionSource(value),tags=deliveryStructuredActionTags(source);if(!tags.length)return source;let out='',cursor=0;tags.forEach(tag=>{out+=source.slice(cursor,tag.start);if(out&&!/[\r\n]$/.test(out))out+='\n';out+=tag.normalized;if(tag.end<source.length&&!/^[\r\n]/.test(source.slice(tag.end)))out+='\n';cursor=tag.end;});return out+source.slice(cursor);}
 function deliveryReplaceStructuredActions(value,replacer){const source=deliveryActionSource(value),tags=deliveryStructuredActionTags(source);if(!tags.length)return source;let out='',cursor=0;tags.forEach(tag=>{out+=source.slice(cursor,tag.start)+String(replacer(tag)||'');cursor=tag.end;});return out+source.slice(cursor);}
 function normTag(line){let t=deliveryActionSource(line).trim(),actions=deliveryStructuredActionTags(t);if(actions.length===1&&actions[0].start===0&&actions[0].end===t.length)t=actions[0].normalized;t=t.replace(/｜/g,'|').replace(/\[\s+/,'[').replace(/\s+\]/,']').trim();
  t=normalizeStickerTags(t);t=t.replace(new RegExp('^\\[\\s*('+TAGWORDS+')\\s*[|:：，,、\\s]+','i'),'[$1|');
  return t;}
function roleThoughtRecencyText(c,value,now){const text=String(value||''),quote=(text.match(/(?:你|她|他|对方|ta).{0,6}(?:刚才|刚刚|方才).{0,8}(?:让我|叫我|喊我).{0,4}(滚|走开|别烦)/i)||[])[1];if(!quote||typeof roleInteractionRows!=='function')return text;const rows=roleInteractionRows(c).filter(x=>x&&x.role==='user'&&String(x.text||'').includes(quote));if(!rows.length)return '';now=+now||Date.now();return rows.some(x=>+x.at<=now&&now-(+x.at)<600000)?text:text.replace(/(?:你|她|他|对方|ta).{0,6}(?:刚才|刚刚|方才).{0,8}(?:让我|叫我|喊我).{0,4}(?:滚|走开|别烦)/gi,cl=>cl.replace(/刚才|刚刚|方才/g,'之前'));}
//@@ web
function setNaturalInnerThought(c,value){if(!c||!wechatNaturalOn()||(typeof S!=='undefined'&&S&&S.settings&&S.settings.showMoodTag===false))return false;rememberValidInnerThought(c);const text=naturalInnerThoughtText(typeof roleThoughtRecencyText==='function'?roleThoughtRecencyText(c,value,Date.now()):value);if(!text)return false;c.innerThought=text;c.innerThoughtAt=Date.now();c.innerThoughtMissingAt=0;rememberValidInnerThought(c);return true;}
//@@ private
function setNaturalInnerThought(c,value){if(!c||!wechatNaturalOn())return false;rememberValidInnerThought(c);const text=naturalInnerThoughtText(typeof roleThoughtRecencyText==='function'?roleThoughtRecencyText(c,value,Date.now()):value);if(!text)return false;c.innerThought=text;c.innerThoughtAt=Date.now();c.innerThoughtMissingAt=0;rememberValidInnerThought(c);return true;}
//@@ end
//@@ web
function normalizeHiddenThoughtFormats(value){return String(value||'').replace(/[［]([ \t]*(?:内心|心情(?!值))[^\n［］]*)］/g,'[$1]').replace(/(^|\n)[ \t]*[\[【][ \t]*(内心|心情(?!值))[ \t]*[\]】][ \t]*([^\n\]】]{1,160}?)[\]】]?[ \t]*(?=\r?\n|$)/g,(m,lead,kind,text)=>lead+'['+kind+'|'+String(text||'').trim()+']').replace(/[\[【]\s*(内心(?:想法)?|心情(?=\s*[|｜:：]))\s*(?:[|｜:：]\s*)?([^\[\]【】]{0,160})[\]】]/g,(m,kind,text)=>'['+(kind==='心情'?'心情':'内心')+'|'+String(text||'').replace(/\s+/g,' ').trim()+']');}
//@@ private
function normalizeHiddenThoughtFormats(value){return String(value||'').replace(/(^|\n)\s*[\[【]\s*(内心|心情(?!值))\s*[\]】]\s*([^\n\]】]{1,160}?)[\]】]?\s*(?=\n|$)/g,(m,lead,kind,text)=>lead+'['+kind+'|'+String(text||'').trim()+']').replace(/[\[【]\s*内心\s*(?:[|｜:：]\s*)?([^\[\]【】]{1,160})[\]】]/g,(m,text)=>'[内心|'+String(text||'').replace(/\s+/g,' ').trim()+']');}
//@@ end
function hiddenThoughtTagPresent(line){return /[\[【]\s*(?:内心|心情(?!值))\s*(?:[|｜:：]\s*)?[^\]】]*[\]】]/.test(normalizeHiddenThoughtFormats(line));}
//@@ web
function stripHiddenThoughtTags(line,c){return normalizeHiddenThoughtFormats(line).replace(/[\[【]\s*应用处理\s*[|｜]\s*(?:提醒|锁定)\s*[\]】]/g,'').replace(/[\[【]\s*(内心|心情(?!值))\s*(?:[|｜:：]\s*)?([^\]】]*)\s*[\]】]/g,(m,kind,value)=>{value=String(value||'').trim();if(c&&(kind==='内心'||wechatNaturalOn()))setNaturalInnerThought(c,value);else if(c&&kind==='心情'&&value){const mood=honestMoodText(c,value);c.mood=typeof moodInnerMonologue==='function'?moodInnerMonologue(c,mood):mood;}return '';}).replace(/[ \t]{2,}/g,' ').trim();}
//@@ private
function stripHiddenThoughtTags(line,c){return normalizeHiddenThoughtFormats(line).replace(/[\[【]\s*应用处理\s*[|｜]\s*(?:提醒|锁定)\s*[\]】]/g,'').replace(/[\[【]\s*(内心|心情(?!值))\s*(?:[|｜:：]\s*)?([^\]】]*)\s*[\]】]/g,(m,kind,value)=>{value=String(value||'').trim();if(c&&kind==='内心')setNaturalInnerThought(c,value);else if(c&&kind==='心情'&&!wechatNaturalOn()&&value){const mood=honestMoodText(c,value);c.mood=typeof moodInnerMonologue==='function'?moodInnerMonologue(c,mood):mood;}return '';}).replace(/[ \t]{2,}/g,' ').trim();}
//@@ end
const LEAKRE=new RegExp('^\\[('+TAGWORDS+')(\\||\\]|$)');
const CONTROL_TAG_RE=new RegExp('[\\[【]\\s*(?:'+TAGWORDS+')(?:\\s*[\\|｜:：][^\\]】]*)?\\s*[\\]】]','g');
function stripCallControlTags(line,c,id,keepActions){let t=normTag(line);
  t=stripHiddenThoughtTags(t,c);
  t=t.replace(/[\[【]\s*心情值\s*[\|｜:：]\s*([+\-]?\d{1,3})\s*[\]】]/g,(m,n)=>{if(c&&id)adjMood(id,parseInt(n,10)||0);return '';});
  t=t.replace(CONTROL_TAG_RE,'').replace(/\[[^\]]*\]/g,'');
  if(!keepActions)t=t.replace(/【[^】]*】/g,'');
  return t.trim();}
const CARD_RE=/^[\[【]\s*(转账|红包|位置|图片|照片|文件)\s*[\|｜]\s*([^\]】]*)[\]】]$/;
/* CARD_LINE_RECOVER_V1：金额前面带 ¥/￥、后面带 元/块 也认（以前「[转账|¥520|爱你]」会出一张 0 元的转账） */function parsePayCardLine(line){let s=(''+(line||'')).trim(),m=s.match(/^[\[【]\s*(转账|红包)\s*[\|｜:：，,、\s]+[¥￥]?\s*([0-9]+(?:\.[0-9]{1,2})?)\s*(?:元|块钱|块|RMB|rmb)?\s*(?:[\|｜:：，,、\s]+([^\]】]*))?[\]】]$/);if(!m){/* TRANSFER_DESCRIPTION_CARD_V1：只接收完整、明确的历史卡片描述；普通叙述和疑问不执行。 */const d=s.match(/^[\[【]我给你转了\s+[¥￥]\s*([0-9]+(?:\.[0-9]{1,2})?)(?:，\s*备注「([^」\n]*)」)?\s*[\]】]$/);return d?{kind:'转账',type:'transfer',amount:+d[1],note:d[2]||''}:null;}return {kind:m[1],type:m[1]==='红包'?'redpacket':'transfer',amount:+m[2]||0,note:(m[3]||'').trim()};}
function cleanPhotoDescText(t){return (t||'').replace(/^[\s:：,，。；;]+|[\s\]】]+$/g,'').replace(/[|｜]/g,'，').trim().slice(0,420);}
function sanitizeRolePhotoScene(t){return String(t||'').replace(/(?:露出|展示|看清|拍清|要看|看看)?\s*(?:完整)?\s*(?:正脸|侧脸|脸部|面部|五官)|露脸|看镜头/g,'手机完全遮住脸').replace(/对镜自拍|镜子自拍|镜中自拍|自拍/g,'手机完全遮住脸的对镜自拍').replace(/手机完全遮住脸(?:手机完全遮住脸)+/g,'手机完全遮住脸').replace(/\s+/g,' ').trim();}
/* PHOTO_LINE_RECOVER_V1：她说角色发照片常常变成文字——模型没写 [图片|…]，而是写「我发了一张照片，书房台灯下……」「（发了一张照片：……）」
   「【照片】……」「给你拍了张照片：……」，或者第一行「我发了一张照片」、第二行才写画面。以前只认「……照片，画面是……」一种，后台服务器发来的消息更是一种都不认。
   现在这些写法都认回 [图片|描述]；描述太短、是问句或只是聊天（「我发了张照片你看到没？」「给你看看」）就仍当文字。 */
const PHOTO_INTRO_RE=/^(?:我\s*)?(?:刚\s*|刚刚\s*)?(?:给你|向你|跟你)?\s*(?:又\s*)?(?:发|发送|发了|发来|发过去|拍|拍了|拍下|拍下了|传了|甩了)\s*(?:一|1)?\s*(?:张|个|幅)?\s*(?:照片|图片|相片|自拍|图)(?:\s*(?:给你|过去|过来))?/;
const PHOTO_LABEL_RE=/^[\s,，。；;:：—\-~～]*(?:画面是|画面为|画面里是|画面：|画面:|内容是|描述是|照片是|照片里是|照片里|图片是|图里是|拍的是|上面是)\s*[:：]?\s*/;
function photoLineUnwrap(s){let t=String(s||'').trim();for(let k=0;k<2;k++){const m=t.match(/^(?:（([\s\S]*)）|\(([\s\S]*)\)|\*([\s\S]*)\*)$/);if(!m)break;t=String(m[1]||m[2]||m[3]||'').trim();}return t;}
function photoDescLooksReal(d){d=String(d||'').trim();return d.length>=6&&!/^[\[【]/.test(d)&&!/[？?]\s*$/.test(d)&&!/(吗|没|呢|吧|嘛|啊|呀)[。！!～~…]*\s*$/.test(d)&&!/^(?:给你看|你看|看看|看到|给你瞧|收到)/.test(d);}
function photoIntroRest(line){let t=photoLineUnwrap(line);const tag=t.match(/^[\[【（(*]\s*((?:我\s*)?(?:刚\s*)?(?:给你|向你)?(?:发|发了|发来|拍了|给你拍了)[^\]】）)*]{0,8}(?:照片|图片|相片|自拍)|照片|图片|相片|自拍)\s*[\]】）)*]\s*([\s\S]*)$/);if(tag)return {rest:tag[2].replace(/^[\s,，。；;:：—\-~～]+/,'').trim(),labeled:false,wrapped:true};const m=t.match(PHOTO_INTRO_RE);if(!m)return null;let rest=t.slice(m[0].length);const lab=rest.match(PHOTO_LABEL_RE);if(lab)rest=rest.slice(lab[0].length);else rest=rest.replace(/^[\s,，。；;:：—\-~～*]+/,'');return {rest:rest.replace(/\*+\s*$/,'').trim(),labeled:!!lab,wrapped:t!==String(line||'').trim()};}
function normalizeImageLine(line){
  let s=(line||'').trim(),m;if(!s)return s;
  m=s.match(/^[\[【]\s*(图片|照片|自拍)\s*[\|｜:：]\s*([\s\S]*?)[\]】]$/);
  if(m)return '[图片|'+cleanPhotoDescText(m[2])+']';
  m=s.match(/^[\[【]\s*(?:我\s*)?(?:给你|向你)?(?:发|发送|发了|发来|拍|拍了)\s*(?:一张|张|个)?\s*(?:照片|图片|自拍)(?:\s*[,，。；;:：]\s*(?:画面是|画面为|内容是|描述是|照片是|图片是))?\s*[:：]?\s*([\s\S]*?)[\]】]$/);
  if(m&&m[1].trim())return '[图片|'+cleanPhotoDescText(m[1])+']';
  const r=photoIntroRest(s);
  if(r&&r.rest&&((r.labeled||r.wrapped)?r.rest.length>=4&&!/[？?]\s*$/.test(r.rest):photoDescLooksReal(r.rest)))return '[图片|'+cleanPhotoDescText(r.rest)+']';
  return s;
}
/* 第一行只写「我发了一张照片」「[发了一张照片]」，画面写在下一行：并成一张照片 */
/* 「原话不过滤」一直开着（modelOutputUnfiltered 恒为 true），角色回复和后台消息都走原样显示，只认行首的 [图片|…]；这里只把确实是「发了照片+画面」的整行换成标签，别的话一个字不动 */
function rawPhotoLine(line){const t=normalizeImageLine(String(line==null?'':line).trim());return /^\[图片\|[^\]]+\]$/.test(t)?t:line;}
function photoIntroOnly(line){const r=photoIntroRest(line);return !!r&&(!r.rest||/^(?:给你看看|给你看|你看看|你看|看看)[。！!～~…]*$/.test(r.rest));}
function mergePhotoIntroLines(lines){const out=[];lines=Array.isArray(lines)?lines:[];for(let i=0;i<lines.length;i++){const line=lines[i],next=lines[i+1];if(photoIntroOnly(line)&&next!=null&&photoDescLooksReal(photoLineUnwrap(next))){out.push('[图片|'+cleanPhotoDescText(photoLineUnwrap(next))+']');i++;continue;}out.push(line);}return out;}
function isPhotoPromptFragment(line){
  const s=(line||'').trim();if(!s||s.length>160)return false;
  return /(低头|侧影|背影|逆光|遮挡|脸看不清|不露正脸|自然光|无文字水印|真实照片|照片质感|俯拍|手持感|构图|镜头|光线|背景|不换背景|水印|自拍|男友视角)/.test(s)&&!/[吗呢吧呀哦哈？?！!]/.test(s);
}
/* 生成照片的提示词：贴合角色身形气质、不露脸、场景照描述。
   【必须简短】——长提示词会让生图明显变慢甚至超时失败，所以人设只取要点、整体压到200字内。 */
/* ROLE_PHOTO_CANDID_V1：角色「生活抓拍·不露脸」拍照风格（聊天设置里按角色开关，默认关）。
   她说角色照片张张都是拿手机挡脸，太死板。原来的写法在三层都把模型推向手机挡脸：charImgPrompt 的构图锁和「人物构图优先选」把手机挡脸排第一，
   sanitizeRolePhotoScene 还把描述里的「自拍」改成「手机完全遮住脸的对镜自拍」，genImage 最后加的英文规则也要求用手机挡住整张脸、尽量别把头裁出去。
   开启后：照片说明由 rolePhotoCandidPrompt 单独生成，不经过上面任何一段；每张从手、身体局部、背影、逆光侧影、他的视角、影子倒影里挑一种构图；
   genImage 里再认一次（设置项、照片说明里的标记、角色开关任一命中都算），换成新的英文规则，并删掉任何残留的旧写法。关掉就和原来完全一样。 */
const ROLE_PHOTO_CANDID_MARK='【拍照风格·生活抓拍不露脸】';
const ROLE_PHOTO_CANDID_SHOTS=[
  {key:'hands',label:'手部特写',cn:'手部特写：他的一只或两只手正拿着、握着或摆弄这件事里的东西（杯子、方向盘、书、钢笔、袖扣、手表），手是画面主角，手指修长、骨节分明、比例自然，带一点小臂和挽起的袖口；头和脸不在画面里',en:'close-up of his hands holding or using an object from the scene, long elegant fingers, distinct knuckles, subtle veins on the back of the hands and forearm, rolled sleeve, natural five-finger anatomy; head and face out of frame'},
  {key:'torso',label:'下巴以下的上半身',cn:'从下巴往下拍上半身：画面上沿在下巴以下，拍到宽肩、胸口、领口和手臂，手里拿着东西或在做这件事；能看出结实的身材和肌肉线条，头和脸不在画面里',en:'upper-body shot cropped just below the chin, broad shoulders, chest and arms filling the frame, open collar or fitted shirt, muscular build visible, hands busy with the scene; head and face out of frame'},
  {key:'back',label:'背影',cn:'背影：他背对镜头站在或走在场景里，拍到肩背和整体身形，衣服贴合身材，姿态放松好看；看不到脸',en:'back view of him standing or walking in the scene, broad shoulders and back, tall well-proportioned figure, clothes fitting his build, relaxed confident posture; face not visible'},
  {key:'side',label:'侧身逆光',cn:'侧身逆光：他侧身站在窗边或灯下，头转向另一边，光从背后或侧面照过来，勾出肩膀、手臂和身体轮廓；脸转开或在暗处，看不清五官',en:'side view with backlight from a window or lamp, head turned away from the camera, rim light outlining shoulders, arms and torso; face turned away or in shadow, features unreadable'}
];
function rolePhotoCandidOn(c){return !!(c&&c.photoStyle==='candid');}
const ROLE_PHOTO_BODY_MAX=300;
function rolePhotoCandidBody(c){return String(c&&c.photoBody||'').replace(/\s+/g,' ').trim().slice(0,ROLE_PHOTO_BODY_MAX);}
function rolePhotoCandidShot(text,pick){text=String(text||'');const by=k=>ROLE_PHOTO_CANDID_SHOTS.find(x=>x.key===k);if(pick&&by(pick))return by(pick);if(/手指|手掌|手腕|双手|你的手|他的手|拍手|手部/.test(text))return by('hands');if(/背影|背面|背对/.test(text))return by('back');if(/侧影|剪影|逆光/.test(text))return by('side');if(/锁骨|腹肌|胸肌|肌肉|腰|胳膊|小臂|肩膀|身材|穿着|穿搭|衣服/.test(text))return by('torso');const pool=['hands','hands','torso','torso','back','side'];return by(pool[Math.floor(Math.random()*pool.length)]);}
/* 描述里的旧说法换掉：自拍改成随手抓拍，露脸要求和手机挡脸一律去掉（不露脸由构图保证） */
function rolePhotoCandidScene(raw){return String(raw||'').replace(/(?:用)?手机(?:完全|整个)?(?:遮住|挡住|遮挡|挡|遮)(?:了)?(?:整张|半张)?(?:脸|面部|五官)?(?:的)?/g,'').replace(/对镜自拍|镜子自拍|镜中自拍|手持自拍|自拍照|自拍/g,'随手抓拍').replace(/(?:露出|展示|看清|拍清)?\s*(?:完整)?\s*(?:正脸|侧脸|脸部特写|面部特写)|露脸|看镜头/g,'').replace(/[，,、]{2,}/g,'，').replace(/\s+/g,' ').trim();}
/* 收尾保险：开了新风格时，任何残留的旧写法（手机挡脸、只许手机全挡的对镜自拍）整句删掉 */
const ROLE_PHOTO_OLD_WORDING_RE=/手机[^。；;！!\n]{0,14}(?:遮|挡)|(?:遮|挡)[^。；;！!\n]{0,10}手机|对镜自拍|镜中自拍|phone (?:fully )?cover|with a phone|phone fully covers|Mirror selfies? (?:are )?allowed/i;
function rolePhotoCandidStrip(text){const parts=String(text||'').split(/([。；;！!\n]|\.\s)/),out=[];for(let i=0;i<parts.length;i+=2){const piece=parts[i]+(parts[i+1]||'');if(!ROLE_PHOTO_OLD_WORDING_RE.test(piece))out.push(piece);}return out.join('').trim();}
function rolePhotoOldWordingPresent(text){return ROLE_PHOTO_OLD_WORDING_RE.test(String(text||''));}
/* ROLE_PHOTO_CANDID_V2（第二版：她说第一版拍得丑——人设长相身材整句带入，只留四种构图，写清好看的画面与要避开的毛病，不再要求拍糊）。人设里写长相、身材的句子整句带进照片说明（以前只截前 80 字，写在后面的「帅、壮、肌肉」常被截掉）；写五官的句子换成一句「长相非常帅气精致」，免得模型去画脸 */
function rolePhotoCandidLook(c){const text=String(c&&c.persona||'').replace(/\s+/g,' ').trim();if(!text)return'';const parts=text.split(/[。！？!?\n；;]/).map(x=>x.trim()).filter(Boolean),looks=[];let handsome=false;for(const part of parts){if(!/(帅|俊|英俊|精致|好看|颜值|身材|身高|米[0-9]|[0-9]{3}\s*cm|肌肉|腹肌|胸肌|壮|结实|健硕|宽肩|肩宽|窄腰|腰|腿|手|指|骨节|青筋|皮肤|肤色|白皙|冷白|小麦色|体型|高大|挺拔|纹身)/.test(part))continue;if(/(眼|眉|鼻|唇|嘴|脸|五官|睫毛|下颌|颧骨|泪痣|酒窝)/.test(part)){handsome=true;continue;}looks.push(part);if(looks.join('，').length>220)break;}return (handsome?'长相非常帅气精致，':'')+looks.join('，').slice(0,240);}
function rolePhotoCandidPrompt(c,desc,opt){opt=opt||{};
  const rawScene=rolePhotoCandidScene((desc||'一张日常生活照').replace(/\s+/g,' ').trim().slice(0,180))||'一张日常生活照';
  const directUserRequest=opt.test?String(desc||''):(rolePhotoContextRequest(c)||rolePhotoLatestUserImageRequest(c)),request=rolePhotoCandidScene(directUserRequest),requestText=(request+' '+rawScene).trim();
  /* 只有她明确只要景物，或拍的是夜景、天空、天气、宠物这类，才不让他入镜；咖啡、饭菜、花这类东西改成他的手拿着，正是最好看的抓拍 */const objectOnly=!opt.shot&&!/(本人|你自己|你的手|他的手|手|背影|侧影|剪影|身材|穿着|穿搭|入镜|看看你|想看你|拍你|肌肉|腹肌)/.test(requestText)&&(rolePhotoSceneOnlyRequest(directUserRequest)||rolePhotoClothesOnlyRequest(directUserRequest)||/(夜景|风景|街景|天空|晚霞|朝霞|日出|日落|月亮|星空|云层|天气|下雨|下雪|窗外的|小猫|猫咪|狗狗|宠物)/.test(requestText)&&!/(你|他)(?:在|正)/.test(requestText));
  const body=rolePhotoCandidBody(c),look=rolePhotoCandidLook(c);
  let p=ROLE_PHOTO_CANDID_MARK+'【用户图片要求·最高优先级】'+(request||rawScene)+'。';
  p+=rolePhotoSceneLogic(c,requestText);
  p+=rolePhotoPeoplePolicy(c,requestText,directUserRequest);
  p+='这次拍到的是：'+rawScene+'。';
  if(objectOnly){p+='画面只拍眼前的东西或景色本身，是他拍给对方看的：主体清楚，质感真实，光线好看。ZERO PEOPLE, NO CHARACTER IN FRAME。';}
  else{const shot=rolePhotoCandidShot(requestText,opt.shot),g=rolePhotoGender(c),female=g.cn==='成年女性';
    p+='【本张构图】'+shot.cn+'。Composition: '+shot.en+'.';
    p+='【人物】当前角色本人，'+(female?'成年女性':'成年男性')+'。'+(look?'人设外貌：'+look+'。':'')+(body?'身体特征：'+body+'。':'');
    p+=female?'Subject: a strikingly beautiful, refined adult woman with an elegant figure and graceful natural pose.':'Subject: a strikingly handsome, refined adult man, tall with broad shoulders and a strong, well-defined muscular build, large beautiful hands with long fingers, distinct knuckles and subtle veins, clean well-fitted clothes, relaxed natural pose.';
    p+='整张照片绝对不出现脸和五官，靠构图做到（头在画面外、背对、头转开、逆光），不靠任何东西挡在脸前。';
  }
  p+='【画面质感】Realistic photo shot on a recent iPhone, true-to-life skin and fabric texture, subject in sharp focus with gentle background blur, tasteful cinematic composition, natural directional light whose tone fits the time and place (cool daylight, warm lamp light or moody contrast, not always golden).';
  p+='【避开】extra, missing, short or stubby fingers, malformed hands, distorted or extra limbs, awkward cropping, plastic or waxy skin, wax-figure look, oversaturated colors, constant yellow tint, heavy grain, motion blur, stiff pose, collage, text, watermark.';
  return p.slice(0,2600);
}
async function rolePhotoCandidTest(id,shotKey){const photoAccount=actId(),c=getC(id),el=$('#rpc_scene');if(!c)return;if(!S.settings.imgGen||!imageGenerationAvailable()){toast('请先在 AI 账户开启并配置图片生成');return;}const scene=(el&&el.value.trim())||'随手拍一张你现在正在做的事';const shot=rolePhotoCandidShot(scene,shotKey),prompt=rolePhotoCandidPrompt(c,scene,{test:true,shot:shot.key});aiLoad('正在按「生活抓拍·不露脸」试拍…');try{const url=await genImage(prompt,{roleId:id,accountId:photoAccount,photoStyle:'candid'}),src=await stableImageSrc(url);if(getC(id)!==c)return;openModal(`<h3>试拍预览</h3><div class="hint">这张没有发进聊天。构图：${esc(shot.label)}</div><img src="${src}" alt="试拍预览" style="display:block;width:100%;max-height:62vh;object-fit:contain;border-radius:12px;margin:12px 0"><div class="btns" style="flex-direction:column;gap:8px"><button class="btn p" onclick="closeModal();rolePhotoCandidTest('${id}')">再试一张</button><button class="btn g" onclick="closeModal()">关闭预览</button></div>`);}catch(e){toast('试拍失败：'+String(e&&e.message||'图片接口没有返回结果').slice(0,100),7000);}finally{aiDone();}}
function rolePhotoCandidToggle(id){const c=getC(id);if(!c)return;if(rolePhotoCandidOn(c))delete c.photoStyle;else c.photoStyle='candid';save();render();if(c.proactive&&c.proactive.serverPush)roleServerPushSyncSoon(id);toast(rolePhotoCandidOn(c)?'已换成生活抓拍·不露脸':'已恢复原来的拍法');}
function rolePhotoBodySave(id){const c=getC(id),el=$('#rpc_body');if(!c||!el)return;const v=String(el.value||'').replace(/\s+/g,' ').trim().slice(0,ROLE_PHOTO_BODY_MAX);if(v)c.photoBody=v;else delete c.photoBody;save();toast('身体特征已保存');}
function charImgPrompt(c,desc){
  if(rolePhotoCandidOn(c))return rolePhotoCandidPrompt(c,desc);
  const per=c&&c.persona?(''+c.persona).replace(/\s+/g,' ').trim().slice(0,80):'';
  const lk=(c&&c.imgLock)||buildImgLock(c||{});
  const rawScene=(desc||'一张日常生活照').replace(/\s+/g,' ').trim().slice(0,180),studio=typeof roleImageStudioForScene==='function'&&roleImageStudioForScene(c,rawScene+' '+rolePhotoContextRequest(c)),scene=studio?rawScene:sanitizeRolePhotoScene(rawScene);
  const directUserRequest=rolePhotoContextRequest(c)||rolePhotoLatestUserImageRequest(c),requestText=(directUserRequest+' '+rawScene).trim(),pairWithUser=rolePhotoPairWithUser(directUserRequest),directSceneOnly=rolePhotoSceneOnlyRequest(directUserRequest);
  const directObjectOnly=rolePhotoClothesOnlyRequest(directUserRequest),outfitHit=!directObjectOnly&&rolePhotoOutfitRequest(requestText),clothesOnly=directObjectOnly||(!outfitHit&&rolePhotoClothesOnlyRequest(rawScene));
  const withObjectSelf=/(你.*(抱|拿|牵|喂|逗).*(小猫|猫|狗|宠物|动物)|和.*(小猫|猫|狗|宠物|动物).*合照|你.*和.*(小猫|猫|狗|宠物|动物))/.test(requestText);
  const objectHit=/(小猫|猫|狗|宠物|动物|物品|东西|礼物|商品|摆件|戒尺|鞋|包|书|文件|杯子|饭|菜|咖啡|风景|夜景|街景|城市灯光|路灯|天空|晚霞|朝霞|日出|日落|月亮|星空|云层|天气|下雨|下雪|窗外|房间|桌面|工具|器具|电脑|键盘|屏幕|花|树|建筑|车|门|床|沙发)/.test(requestText)||clothesOnly;
  const activityOnly=/(你在干嘛|你在干吗|在干嘛|在干吗|干什么|忙什么|做什么|看看你在|发张图看看你|发张图片看看你)/.test(requestText);
  const explicitSelf=/(自拍|本人|你本人|你自己|你的样子|现在的样子|看看你|看你|想看你|想看看你|把你|拍你|你也入镜|你入镜|露脸|正脸|侧脸|背影|半身|全身|身材|肌肉|腹肌|低头|侧影|镜子|镜中|男友视角|给我看看你本人|给我看看你自己)/.test(requestText);
  const wantsSelf=!directSceneOnly&&(explicitSelf||outfitHit||withObjectSelf||pairWithUser)&&!activityOnly&&!clothesOnly;
  const objectOnly=(objectHit&&!wantsSelf)||activityOnly;
  if(studio)return roleImageStudioPrompt(c,{scene,requestText,objectOnly,userRequest:directUserRequest});
  let p='【用户图片要求·最高优先级】'+(directUserRequest||scene)+'。先从这里提取主体、颜色、款式、穿戴方式和构图；“对/是”表示确认上一句，“重新发/再拍”表示沿用原要求重试。若后面的AI画面描述冲突，以这里为准。';
  p+=rolePhotoSceneLogic(c,requestText);
  p+=rolePhotoPeoplePolicy(c,requestText,directUserRequest);
  p+=wantsSelf?roleVisualIdentity(c):'【拍摄者身份】这张照片是当前聊天角色本人拿手机拍给用户看的，用户和接收照片的人默认在镜头外；不是图库素材，也不是陌生人的照片。';
  p+='【最高优先级构图锁】整张图片绝对不能出现任何人的脸或可辨认五官。不能出现眼睛、鼻子、嘴巴、正面、侧面脸部、镜中脸部或脸部轮廓。人物入镜时尽量保留头部轮廓和发型，但必须用手机、手、阴影、头发、帽檐、口罩、物体遮挡或背身角度把整张脸完全遮住；不要默认把整个头部裁到画面外。真实手机随手拍照片，生活流，不像棚拍，不像海报，不夸张修图。';
  p+='这次拍到的是：'+scene+'。';
  if(objectOnly){
    p+='拍摄方式像角色本人拿手机给用户拍眼前的物品或场景；用户和接收照片的人在镜头外。第一人称视角，近距离，轻微手持感，构图自然。';
    if(activityOnly)p+='画面主体是他眼前正在做的事、桌面、工具、书本、电脑或手边环境；可以有手部边缘，但不要出现头、脸、半身、镜中自拍或手机遮脸的人影。';
    else if(clothesOnly)p+='画面主体必须是用户明确要求单独拍摄的服装或饰品本身，比如挂着、叠放、平铺、装在盒中或放在床椅桌面上；不要出现他本人、脸、头发、身体、手、镜中自拍或手机遮脸的人影。';
    else p+='画面主体必须是物品、动物或场景本身；如果是夜景、风景、街景、天空、晚霞或天气，就采用角色眼前第一人称向外拍摄的纯场景构图；如果是猫/狗/宠物，就只拍宠物本身。ZERO PEOPLE, NO CHARACTER IN FRAME。不要出现他本人、脸、头发、身体、手、背影、倒影、影子、镜中自拍、手机遮脸的人影，也不要为了“不露脸”硬塞一个被遮挡的人。';
  }else{
    const rg=rolePhotoGender(c);
    p+='主体是同一个'+(rg.cn==='成年女性'?'有生活感的成年女性':'年轻帅气的成年男子')+'，必须符合上面的角色本人身份锁。';
    if(per)p+='人物气质参考：'+per+'。';
    if(pairWithUser)p+='这是用户亲口要求的两人互动照。优先采用用户的第一人称镜头：当前男性角色的手牵住镜头前用户的中性手部，或只拍两人的手、手臂边缘、影子与背身轮廓；不显示用户完整身体，不推断用户是女性，不增加女性。';
    else p+='拍摄方式像角色本人拿手机随手拍给用户看；“用户/聊天对象/收照片的人”默认在镜头外，不能因此自动增加女性。近距离，轻微手持感，日常感强，构图自然，不要像第三人站远处帮角色拍。';
    if(outfitHit)p+='这次重点是当前角色本人实际穿上或戴上用户要看的东西，完整保留用户说的颜色、款式和拍摄范围。不要只拍衣服、饰品、衣架、床、桌面或空房间；只有用户明确要求摘下、脱下或只拍物品本身时才单拍物品。用户未限定镜头时使用自然、清楚的生活照构图，不固定成某一种。';
    p+='严格沿用同一个人的外形风格，不要每次换脸换体型换气质。';
    p+='人物构图优先选：手机完全遮脸的自拍/对镜自拍、手或物体自然遮住整张脸、帽檐阴影遮脸、头发遮脸、完整背面或侧后方且脸彻底不可见。禁止正脸、侧脸、低头露脸以及任何能看到部分五官的构图；只有在无法自然遮脸时才裁掉头部。';
  }
  p+='背景和地点严格服从描述，不乱换场景；光线自然，允许一点真实手机噪点和轻微虚焦，但整体清晰，无文字水印。【最终检查】画面中零张脸、零个可见五官；如果构图可能露出脸，就用手机、手、阴影或背身角度重新完全遮住，只有无法遮住时才裁掉头部。';
  return p.slice(0,2200);
}
const WX_ACTION_WORDS='低头|抬头|垂眸|抬眼|看着|望着|盯着|皱眉|挑眉|眯眼|闭眼|抿唇|咬唇|勾唇|笑了|轻笑|苦笑|冷笑|叹气|叹了口气|吸气|呼气|沉默|停顿|顿了顿|愣住|靠近|俯身|转身|伸手|握住|攥住|抱住|亲了|吻了|摸了|坐下|站起|走到|靠在|屏幕|手机|指尖|眼神|视线|心里|脑海';
const WX_ACTION_PAT='(?:'+WX_ACTION_WORDS+')';
const WX_ACTION_RE=new RegExp(WX_ACTION_PAT);
function wxEscRe(s){return (''+s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function wxKnownTagLine(t){return new RegExp('^[\\[【]\\s*(?:'+TAGWORDS+'|转账|红包|位置|图片|照片|文件|送礼|骰子)(?:\\s*[\\|｜\\]】]|\\s*[\\]】])').test(t||'');}
function wxNarrationNameRe(cch){
  const names=['他','她','ta','TA','男人','少年','青年','对方','角色','某某'];
  [cch&&cch.name,cch&&cch.remark].forEach(n=>{n=(''+(n||'')).trim();if(n&&n.length<=18&&!names.includes(n))names.push(n);});
  return '(?:'+names.map(wxEscRe).join('|')+')';
}
function wechatNarrationLeakLine(line,cch){let t=stripHiddenThoughtTags(cleanRolePunct(line)).trim();if(!t||wxKnownTagLine(t)||/[？?]\s*$/.test(t))return false;const labeled=/^(?:动作|旁白|神态|心理|镜头|画面|场景)(?:描写)?\s*[:：]?\s*[^。！？!?\n]{0,80}(?:顿了顿|眼神|视线|眸色|眉头|嘴角|呼吸|指尖|手指|喉结|肩膀|抬手|伸手|转身|看向|望向|低头|抬眼|沉默)/.test(t);if(labeled)return true;const direct=/[我你您]/.test(t),nr=wxNarrationNameRe(cch),verbs='发了|接了|挂了|开口|说着|说道|问道|看了|看着|盯着|走到|坐在|站在|靠在|拿起|放下|抬手|伸手|转身|沉默|没有说话|没说话|顿了顿|屏幕|脸上|眼里|眼神|视线|眸色|眉头|嘴角|呼吸|身上';if(!direct&&new RegExp('^\\s*'+nr+'[^。！？!?\\n]{0,80}(?:'+verbs+')').test(t))return true;const scene='办公室|房间|卧室|客厅|走廊|窗外|门外|百叶窗|灯光|夜色|雨声|屏幕';if(!direct&&new RegExp('^\\s*(?:'+scene+')[^。！？!?\\n]{0,120}(?:'+nr+'|脸上|身上|眼里|眼神|视线)').test(t))return true;return !direct&&/(?:他|她)[^。！？!?\n]{0,60}(?:脸上|身上|眼里|眼神|视线|手里)/.test(t);}
function wechatNarrationLeak(text,cch){return splitBubbles(roleVisibleEnvelopeText(text)).some(line=>wechatNarrationLeakLine(line,cch));}
function wechatNarrationFiltered(text,cch){return splitBubbles(roleVisibleEnvelopeText(text)).filter(line=>!wechatNarrationLeakLine(line,cch)).join('\n');}
function wechatHasDirectVisibleLine(text){return splitBubbles(roleVisibleEnvelopeText(text)).some(line=>{const t=stripHiddenThoughtTags(cleanRolePunct(line)).trim();return !!t&&!wxKnownTagLine(t)&&!isOOCLine(t);});}
/* REASONING_TAGS_V2（2026-11-04）：模型把思考写在 <thinking>…</thinking> 里，以前只认 <think>（\b 让 <thinking> 漏过去），
   通话路径更是完全没过滤，视频通话里把英文思考整段当台词念出来。现在统一去掉 think/thinking/analysis/reasoning 块：
   成对的整块删；只有开头没结尾，从开头起都不要；只有结尾没开头，只留结尾后面的。 */
function roleStripReasoningBlocks(value){return wechatStripReasoningEnvelope(value);}
function wechatStripReasoningEnvelope(value){let text=String(value==null?'':value).trim();const T='(?:think(?:ing)?|analysis|reasoning)';text=text.replace(new RegExp('<('+T+')\\b[^>]*>[\\s\\S]*?<\\/\\1\\s*>','gi'),'');const close=new RegExp('<\\/'+T+'\\s*>','gi');let last=-1,m;while((m=close.exec(text)))last=m.index+m[0].length;const open=text.search(new RegExp('<'+T+'\\b[^>]*>','i'));if(last>=0&&(open<0||open>last))text=text.slice(last);const open2=text.search(new RegExp('<'+T+'\\b[^>]*>','i'));if(open2>=0)text=text.slice(0,open2);return text.replace(close,'').trim();}
function wechatReasoningLeak(value){const raw=String(value==null?'':value).trim(),visible=roleVisibleEnvelopeText(raw).trim(),text=visible||raw;if(!text)return false;if(/<\/?(?:think(?:ing)?|analysis|reasoning)\b|[<＜]\s*(?:指令解析|思考过程|推理过程|分析过程)\s*[>＞]|\b(?:I need to carefully analyze|The user's last message|But the instruction says|The key instruction|looking at the chat log|I must stay quiet|system prompt|developer message|chain[ -]of[ -]thought|assistant analysis)\b|(?:本次对话边界|\[对话边界\]|正式随机主动联系必须保持安静|用户(?:最后|最近)一条(?:微信|共同生活|电话)?消息(?:仍在等待正常回复|尚未得到角色回复)|只供内部思考，?绝不能照抄|不要解释(?:本次|上述)?规则)/i.test(text))return true;let score=0;if(/(?:^|\n)\s*(?:用户输入|当前输入|用户当前输入)\s*[:：]/m.test(text))score++;if(/(?:^|\n)\s*(?:结合上下文|上下文分析|对话分析)\s*[:：]?/m.test(text))score++;if(/(?:^|\n)\s*(?:分析|推理|思考|指令解析|任务分析|回复策略)\s*[:：]/m.test(text))score++;if(/(?:系统提示|开发者消息|提示词|指令要求|模型应当|作为(?:AI|助手|角色模型))/i.test(text))score++;const englishSignals=text.match(/(?:^|\n)\s*(?:so the context is|let me think about|actually,? looking at the context|this is funny because|wait,? but i already said|(?:the user|[A-Z][\w-]*) is saying that)\b/gim)||[];if(englishSignals.length>=2)return true;if(englishSignals.length)score++;if(/\b(?:asking me to|I should react in character|I need to respond|should I (?:be|say|reply)|the situation is ironic|the lock seems to have taken effect)\b/i.test(text))score++;return score>=2;}
//@@ web
function wechatInnerThoughtValue(value){const text=normalizeHiddenThoughtFormats(roleVisibleEnvelopeText(value));let found='';for(const m of text.matchAll(/[\[【]\s*(?:内心|心情)\s*[|｜:：]\s*([^\]】]*)[\]】]/g)){const v=naturalInnerThoughtText(m[1]);if(v)found=v;}return found;}
function wechatInnerThoughtOnlyValue(value){const text=String(value||'').trim(),m=text.match(/^[\[【]\s*(?:内心|心情)\s*[|｜:：]\s*([^\n\r\[\]【】［］]{1,160})[\]】]\s*$/);if(!m||wechatReasoningLeak(text))return'';return naturalInnerThoughtText(m[1]);}
//@@ private
function wechatInnerThoughtValue(value){const text=normalizeHiddenThoughtFormats(roleVisibleEnvelopeText(value));let found='';for(const m of text.matchAll(/[\[【]\s*内心\s*[|｜:：]\s*([^\]】]*)[\]】]/g)){const v=naturalInnerThoughtText(m[1]);if(v)found=v;}return found;}
function wechatInnerThoughtOnlyValue(value){const text=normalizeHiddenThoughtFormats(roleVisibleEnvelopeText(value)).trim(),m=text.match(/^[\[【]\s*内心\s*[|｜:：]\s*([^\]】]{1,160})[\]】]\s*$/);if(!m||wechatReasoningLeak(text))return'';return String(m[1]||'').replace(/\s+/g,' ').trim().slice(0,120);}
//@@ end
function cleanWechatVisibleLine(line,cch){
  let t=stripHiddenThoughtTags(cleanRolePunct(line),cch).replace(/[\[【]\s*(?:我的日程|分享我的日程|邀请你参加日程|为你安排日程|回应日程邀请)\s*[|｜][^\]】]*[\]】]/g,'').trim();
//@@ private
  if(typeof privateSmartLockStripTags==='function')t=privateSmartLockStripTags(t);
//@@ end
  if(!t)return '';
  if(wxKnownTagLine(t))return t;
  const nr=wxNarrationNameRe(cch);
  let m=t.match(new RegExp('^\\s*'+nr+'\\s*[：:]\\s*([\\s\\S]+)$'));
  if(m)t=m[1].trim();
  if(wechatNarrationLeakLine(t,cch))return '';
  t=t.replace(new RegExp('[【\\[][^\\]【】]{0,90}'+WX_ACTION_PAT+'[^\\]】]{0,90}[\\]】]','g'),'').trim();
  t=t.replace(new RegExp('[（(][^（）()]{0,90}'+WX_ACTION_PAT+'[^（）()]{0,90}[）)]','g'),'').trim();
  if(!t)return '';
  if(new RegExp('^\\s*'+nr+'[^。！？!?\\n]{0,90}'+WX_ACTION_PAT+'[^。！？!?\\n]*(?:[。！？!?])?\\s*$').test(t))return '';
  if(/^(旁白|动作|神态|心理|镜头|画面|场景)\s*[：:]/.test(t))return '';
  if(WX_ACTION_RE.test(t)&&/^[【（(\[]/.test(t)&&/[】）)\]]$/.test(t))return '';
  return t.trim();
}
function wxLocationMsg(cch,name,address){const loc=roleLiveLoc(cch,(name||'')+' '+(address||''));return {role:'assistant',type:'location',name:(name||loc.name||'位置').trim(),address:(address||loc.address||'').trim(),loc,id:uid()};}
function lineToMsgs(line,cch){if(typeof TaskPrivilege!=='undefined'&&typeof TaskPrivilege.parseLine==='function'){const cards=TaskPrivilege.parseLine(line,cch);if(cards!==null)return cards.flatMap(m=>m.type==='text'?lineToMsgs(m.content,cch):[m]);}
  const cleaned=cleanWechatVisibleLine(line,cch);
  if(!cleaned)return [];
  const locRe=/[\[【]\s*位置\s*[|｜]\s*([^\]|】\]]*)(?:[|｜]\s*([^\]】]*))?[\]】]/g;
  if(!locRe.test(cleaned)){const one=lineToMsg(cleaned,cch);return one?[one]:[];}
  locRe.lastIndex=0;let out=[],last=0,m;
  const pushText=s=>{s=(s||'').replace(/^[\s，,。；;：:]+|[\s，,。；;：:]+$/g,'').trim();if(!s)return;const t=cleanWechatVisibleLine(s,cch);if(t&&!/^[\[【]\s*位置/.test(t))out.push({role:'assistant',type:'text',content:t});};
  while((m=locRe.exec(cleaned))){pushText(cleaned.slice(last,m.index));out.push(wxLocationMsg(cch,m[1]||'',m[2]||''));last=locRe.lastIndex;}
  pushText(cleaned.slice(last));
  return out;
}
function lineToMsg(line,cch){
  line=cleanWechatVisibleLine(line,cch);
  if(!line)return null;
  const vr=line.match(/^[\[【]\s*要求(报备|定位|照片)\s*(?:[|｜]\s*([^\]】]*))?[\]】]$/);if(vr)return suspicionRequestMessage(cch,{报备:'report',定位:'location',照片:'photo'}[vr[1]],vr[2]||'');
  const dm=line.match(/^\[骰子(?:\|([1-6]))?\]$/);
  if(dm)return {role:'assistant',type:'dice',value:dm[1]?+dm[1]:1+Math.floor(Math.random()*6),id:uid()};
  const gm=line.match(/^\[送礼\|([^|\]]*)(?:\|([^|\]]*))?(?:\|([^\]]*))?\]$/);
  if(gm){const id=uid(),name=gm[1]||'礼物',time=Date.now();return {role:'assistant',type:'gift',name,price:+gm[2]||0,shop:'',from:'ta',received:false,giftRecipe:giftEffectRecipe(name,null,id,time,gm[3]||''),id,time};}
  const tm=line.match(/^\[心声彩蛋\|([^|\]]*)\|([^|\]]*)\|([^\]]*)\]$/);if(tm)return thoughtEggMessage(cch,tm[1],tm[2],tm[3],thoughtEggRequested(cch));
  const pay=parsePayCardLine(line);if(pay)return {role:'assistant',type:pay.type,amount:pay.amount,note:pay.note,received:false,id:uid()};
  const m=line.match(CARD_RE);if(!m)return {role:'assistant',type:'text',content:line};
  const f=m[2].split('|');
  if(m[1]==='转账')return {role:'assistant',type:'transfer',amount:+f[0]||0,note:f[1],received:false,id:uid()};
  if(m[1]==='红包')return {role:'assistant',type:'redpacket',amount:+f[0]||0,note:f[1],received:false,id:uid()};
  if(m[1]==='位置')return wxLocationMsg(cch,f[0]||'',f[1]||'');
  if(m[1]==='文件')return {role:'assistant',type:'file',name:f[0]||'文件',size:f[1]||''};
  // 图片：已配置并开启「AI 真图」就生成真实图片，否则发送可理解的图文照片卡
  const desc=f[0]||'',albumSaved=false;
  if(S.settings.imgGen&&imageGenerationAvailable()){
    const prompt=charImgPrompt(cch,desc);
    const msg={role:'assistant',type:'image',src:'',pending:true,desc,genPrompt:prompt,genOptions:rolePhotoCandidOn(cch)?{roleId:cch.id,accountId:actId(),photoStyle:'candid'}:roleImageStudioForScene(cch,desc+' '+rolePhotoContextRequest(cch))?{roleId:cch.id,accountId:actId()}:null,id:uid(),_coupleAlbumSaved:albumSaved};
    setTimeout(()=>fillGenImage(msg,prompt),50);
    return msg;
  }
  return {role:'assistant',type:'image',src:'',textCard:true,desc:desc||'一张没有补充描述的照片',visionState:'success',id:uid(),_coupleAlbumSaved:false};}

//@@ web
// WECHAT_THOUGHT_RECOVERY_V1 仅补本轮缺失的展示文字，不让第二次请求参与聊天、工具执行或主副模型重试。
async function wechatRecoverThought(c,account,token,previousIds,input,md){
  const id=c.id,owner=S,epoch=token==null?replyEpoch(id,account):token,missing=c.innerThoughtMissingAt;
  const rows=msgsForAccount(id,account),tail=rows[rows.length-1];
  const live=()=>S===owner&&actId()===account&&getC(id)===c&&!c.deleted&&!c.blocked&&!replyStale(id,epoch,account)
    &&S.settings.showMoodTag!==false&&missing&&c.innerThoughtMissingAt===missing
    &&msgsForAccount(id,account).slice(-1)[0]===tail&&!tail.recalled;
  if(!tail||!live()||tail.role!=='assistant'||previousIds.has(tail.id))return;
  const text=[];
  for(let i=rows.length-1;i>=0;i--){
    const m=rows[i];if(!m||previousIds.has(m.id)||m.role==='user')break;
    if(m.role==='assistant'&&!m.recalled&&(m.type==='text'||m.type==='voice')&&m.content)text.unshift(m.content);
  }
  if(!text.length)return;
  const messages=[{role:'system',content:String(c.persona||c.name||'')+'\n只写一句符合人设的此刻心声，格式为[内心|简短想法]。不重复对白，不写动作或指令。'},
    {role:'user',content:(input?'对方：'+String(input).slice(-400)+'\n':'')+'你刚回复：'+text.join('\n').slice(-600)}];
  const raw=await chatAPI(messages,{allowWechatThought:true,independentRoleModel:true,routeIndex:md.routeIndex,aux:!!md.aux,
    diagnosticFeatureKey:'wechat_thought',diagnosticChannel:'wechat_thought',diagnosticRoleId:id,complete:false});
  if(!live())return;
  const value=wechatInnerThoughtOnlyValue(raw);
  if(value&&setNaturalInnerThought(c,value)){save();refreshChatMood(id);}
}
//@@ private
//@@ end
function wechatAuxConfigured(routeIndex){const route=chatRequestRoute(routeIndex),a=route?route.aux:S.settings&&S.settings.aux;return !!(a&&a.model);}
function wechatRouteAttemptMeta(md,aux){md=md||{};const route=chatRequestRoute(md.routeIndex),slot=aux?'副模型':'主模型',cfg=aux?(route&&route.aux||S.settings&&S.settings.aux||{}):(route||S.settings&&S.settings.chat||{}),index=Math.max(0,parseInt(md.routeIndex,10)||0),names=typeof CHAT_ROUTE_NAMES!=='undefined'?CHAT_ROUTE_NAMES:[];return{routeIndex:index,routeName:names[index]||('路线'+(index+1)),slot,model:String(md.model||cfg.model||'未填写')};}
function wechatRequestStats(messages){let chars=0;try{chars=JSON.stringify(messages||[]).length;}catch(_){chars=String(messages||'').length;}return{messageCount:Array.isArray(messages)?messages.length:0,requestChars:Math.max(0,chars||0)};}
function wechatDiagnosticReason(e){const raw=apiRawErrorDetail(e&&e.raw||e&&e.message||e||'');return raw||'模型没有返回可见内容';}
function wechatDiagnosticCauseText(d){if(!d)return'';const reason=String(d.reason||''),slot=d.slot||'当前模型';if(/insufficient[_ -]?(?:quota|credit)|no[_ -]?balance|余额不足|点数不足|额度不足|credit balance|quota exceeded/i.test(reason))return'判断：这是上游“'+slot+'”模型通道返回的余额/额度拒绝，不是小手机计算出的本地余额；同一站点的另一模型通道成功，也不能证明这个通道可用。';if(+d.status===401||+d.status===403)return'判断：上游拒绝了“'+slot+'”这次请求；需按请求 ID 在接口平台核对该模型通道的 Key、权限、计费组或地区限制。';return'';}
function wechatDiagnosticSizeText(d){const chars=Math.max(0,+(d&&d.requestChars)||0);return chars>=60000?'提示：本轮请求超过 6 万字符，单次消耗会明显增大；它是否触发上游限制，仍要用请求 ID 对照平台账单或日志，不能仅凭长度下结论。':'';}
function wechatDiagnosticSet(c,row,persist){if(!c)return;c._chatRouteDiagnostic=Object.assign({at:Date.now()},row||{});if(persist){try{if(typeof save==='function')save();}catch(_){}}}
function wechatDiagnosticLabel(c){const d=c&&c._chatRouteDiagnostic||chatRequestDiagnostic('route',c);if(!d)return typeof NorthRequestDiagnostics!=='undefined'&&NorthRequestDiagnostics.list(c&&c.id).length?'有请求诊断':'暂无记录';if(d.outcome==='pending')return'请求待完成';if(d.outcome==='fallback')return'主失败，副模型成功';if(d.outcome==='failed')return(d.slot||'模型')+'失败';return(d.actualSlot||d.slot||'模型')+'成功';}
function roleChatDiagnosticOpen(id){
  const c=getC(id);if(!c)return;
  const d=c._chatRouteDiagnostic||chatRequestDiagnostic('route',c),rs=chatRoutesInit(),own=roleChatRouteOwnIndex(c),routeIndex=roleChatRouteIndex(c),configured=wechatRouteAttemptMeta({routeIndex},c.model==='aux'),sourceLabel=roleChatRouteSource(c),when=d&&d.at?fmtDT(d.at):'尚无请求记录',status=d&&d.status?('HTTP '+d.status):'',reason=d&&d.reason?d.reason:'',failedSlot=d&&(d.actualSlot||d.slot)||'当前模型',lastRoute=d&&(d.actualRoute||d.routeName)||'',sameRoute=!!(d&&lastRoute===configured.routeName),result=d&&d.outcome==='pending'?'请求尚未完成；如已退出过页面，请查看故障诊断中的最后阶段。':!d?'当前路线还没有请求记录；请让角色回复一次后再查看。':!sameRoute?'下方实际结果属于切换前的'+lastRoute+'；当前'+configured.routeName+'尚未发起新请求，不能用旧记录判断新路线是否生效。':d.outcome==='fallback'?'主模型请求失败，程序按现有规则改用同一路线副模型，并成功取得回复。':d.outcome==='failed'?(failedSlot+'没有成功取得回复。'):'本轮由'+(d.actualSlot||d.slot||'当前模型')+'直接取得回复。',routeOptions=`<option value="default" ${own==null?'selected':''}>跟随默认路线（当前 ${CHAT_ROUTE_NAMES[Math.max(0,parseInt(S.settings.chatRouteActive,10)||0)]}）</option>`+rs.map((r,i)=>`<option value="${i}" ${own===i?'selected':''} ${r&&r.base&&r.key&&r.model?'':'disabled'}>${CHAT_ROUTE_NAMES[i]}${r&&r.base&&r.key&&r.model?'':'（未配置）'}</option>`).join('');
  const cause=wechatDiagnosticCauseText(d),sizeTip=wechatDiagnosticSizeText(d);openModal(`<h3>模型与路线诊断</h3>${typeof NorthRequestDiagnostics!=='undefined'?NorthRequestDiagnostics.button(id):''}<div class="hint">“角色独立路线”优先于设置页的默认路线。切换后要等下一次真实回复，才会产生新路线的实际记录；旧记录不会再冒充当前结果。</div><div class="section" style="margin-top:12px"><div class="it"><span>当前路线来源</span><span class="v">${esc(sourceLabel)}</span></div><div class="it"><span>当前角色路线</span><span class="v"><select onchange="roleChatRouteSet('${id}',this.value)" style="max-width:190px;background:#25262b;border:1px solid #3a3b42;color:#eee;border-radius:7px;padding:6px 8px">${routeOptions}</select></span></div><div class="it"><span>角色当前配置</span><span class="v">${esc(configured.routeName+' · '+configured.slot)}</span></div><div class="it"><span>当前配置模型</span><span class="v">${esc(configured.model)}</span></div><div class="it"><span>最近请求时间</span><span class="v">${esc(when)}</span></div>${d?`<div class="it"><span>${sameRoute?'最近实际结果':'切换前实际结果'}</span><span class="v">${esc(lastRoute+' · '+(d.actualSlot||d.slot||''))}</span></div><div class="it"><span>实际模型</span><span class="v">${esc(d.actualModel||d.model||'未记录')}</span></div><div class="it"><span>本轮请求规模</span><span class="v">${esc((d.messageCount||0)+' 条 · '+(d.requestChars||0)+' 字符')}</span></div>${requestSizeDetailsHtml(d)}`:''}</div><div style="padding:12px 14px;border-radius:12px;background:#202126;color:#ddd;font-size:13px;line-height:1.7">${esc(result)}${status?`<br><b style="color:#ff8b8b">${esc(status)}</b>`:''}${reason?`<br>上游原始原因：${esc(reason)}`:''}${cause?`<br>${esc(cause)}`:''}${sizeTip?`<br>${esc(sizeTip)}`:''}</div><div class="hint" style="line-height:1.7">设置页的“测试主模型”和“测试副模型”各自只测对应槽位。角色已经选择副模型时只请求这一份副模型，不存在第二个副模型，也不会再自动回退。</div><button class="btn g" style="margin-top:12px" onclick="closeModal()">关闭</button>`);
}
const _wechatActualModelRoute=new Map();
function wechatModelRouteNotice(c,aux,silent){const id=String(c&&c.id||'');if(!id)return;const next=aux?'aux':'main',previous=_wechatActualModelRoute.get(id);_wechatActualModelRoute.set(id,next);if(!silent&&previous&&previous!==next)toast(next==='aux'?'已切换副模型':'已切换主模型',3000);}
async function wechatPrimaryReply(messages,md,state,c){const configuredAux=wechatAuxConfigured(md.routeIndex),actualAux=!!md.aux&&configuredAux,id=String(c&&c.id||''),firstMeta=wechatRouteAttemptMeta(md,actualAux),requestStats=wechatRequestStats(messages);if(id&&!_wechatActualModelRoute.has(id))_wechatActualModelRoute.set(id,actualAux?'aux':'main');let firstError=null;try{const r=await chatAPI(messages,md);if(md.mcpContext&&md.mcpContext.executed&&state)state.fallback=true;if(String(r||'').trim()||md.aux||!configuredAux){wechatModelRouteNotice(c,actualAux);wechatDiagnosticSet(c,Object.assign({outcome:String(r||'').trim()?'success':'failed',routeName:firstMeta.routeName,slot:firstMeta.slot,model:firstMeta.model,actualRoute:firstMeta.routeName,actualSlot:firstMeta.slot,actualModel:firstMeta.model,reason:String(r||'').trim()?'':'模型返回空内容'},requestStats),!String(r||'').trim());return r;}}catch(e){firstError=e;if(md.mcpContext&&md.mcpContext.executed)e.mcpNoRetry=true;if(e&&e.mcpNoRetry)throw e;if(md.aux||!configuredAux){wechatDiagnosticSet(c,Object.assign({outcome:'failed',routeName:firstMeta.routeName,slot:firstMeta.slot,model:firstMeta.model,actualRoute:firstMeta.routeName,actualSlot:firstMeta.slot,actualModel:firstMeta.model,status:+e.status||0,reason:wechatDiagnosticReason(e)},requestStats),true);throw e;}}if(state&&state.fallback){if(firstError)throw firstError;return'';}if(state)state.fallback=true;const fallbackMd=Object.assign({},md,{aux:true}),fallbackMeta=wechatRouteAttemptMeta(fallbackMd,true),firstReason=firstError?wechatDiagnosticReason(firstError):'主模型返回空内容';try{const r=await chatAPI(messages,fallbackMd);wechatModelRouteNotice(c,true,true);wechatDiagnosticSet(c,Object.assign({outcome:String(r||'').trim()?'fallback':'failed',routeName:firstMeta.routeName,slot:firstMeta.slot,model:firstMeta.model,actualRoute:fallbackMeta.routeName,actualSlot:fallbackMeta.slot,actualModel:fallbackMeta.model,status:+(firstError&&firstError.status)||0,reason:String(r||'').trim()?firstReason:'主模型：'+firstReason+'；副模型：模型返回空内容'},requestStats),true);if(String(r||'').trim())toast(firstMeta.routeName+'主模型「'+firstMeta.model+'」失败，已由副模型「'+fallbackMeta.model+'」成功回复；可在角色设置查看原因',8000);return r;}catch(e){wechatDiagnosticSet(c,Object.assign({outcome:'failed',routeName:firstMeta.routeName,slot:firstMeta.slot,model:firstMeta.model,actualRoute:fallbackMeta.routeName,actualSlot:fallbackMeta.slot,actualModel:fallbackMeta.model,status:+e.status||+(firstError&&firstError.status)||0,reason:'主模型：'+firstReason+'；副模型：'+wechatDiagnosticReason(e)},requestStats),true);throw e;}}
async function wechatRoleRepair(messages,md,state,c){if(state&&state.fallback)return null;if(state)state.fallback=true;wechatModelRouteNotice(c,!!md.aux&&wechatAuxConfigured(md.routeIndex));return chatAPI(messages,md);}
function wechatServiceGreeting(t){return /(?:有什么(?:我)?可以帮(?:助)?你|我能为你做什么|需要我(?:为你)?做什么|how can i (?:help|assist)(?: you)?|what can i (?:help|assist) you with)/i.test(String(t||''));}
function altFriendFirstContact(c,aid){if(!c||!aid||aid==='main')return false;const arr=msgsForAccount(c.id,aid);return !arr.some(m=>m&&m.role==='assistant'&&m.type!=='sys')&&arr.some(m=>m&&m.role==='user'&&m.type==='sys'&&/通过微信号添加了/.test(String(m.content||'')));}
function altFriendOpeningFallback(c){return '刚加上就来找我，是有什么事吗？';}
function wechatRoleDrift(t){t=roleVisibleEnvelopeText(t);return !t||wechatReasoningLeak(t)||isRefusal(t)||wechatServiceGreeting(t)||splitBubbles(t).some(isOOCLine);}
//@@ private
/* SKY_SYNC_NO_BLOCK_V1（2026-10-30 她手机诊断）：回复先生之前要先等光遇同步（两三次云端请求）。网络一断就抛「Load failed」，整轮回复被放弃、一次模型都没请求，诊断显示「未到模型请求阶段或已被其他流程接管」。现在同步失败不影响回复，最多等 4 秒，超时后它在后台继续，迟到的失败也接住。 */
async function skyPrepareBeforeReply(c,ms){if(typeof NorthSkyRoleSync==='undefined'||!NorthSkyRoleSync||typeof NorthSkyRoleSync.preparePhone!=='function')return 'none';let timer;const work=Promise.resolve().then(()=>NorthSkyRoleSync.preparePhone(c)).then(()=>'ok',()=>'failed');try{return await Promise.race([work,new Promise(res=>{timer=setTimeout(()=>res('timeout'),Math.max(0,ms==null?4000:+ms));})]);}finally{clearTimeout(timer);}}
//@@ end
async function aiReply(id,note,replyToken,replyAccount,replyIntent,replyOptions){replyAccount=replyAccount||actId();replyIntent=offlineReplyIntent(id,note,replyIntent);if(offlineReplyBlocked(replyIntent,id))return;if((typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.noteValid(note)||typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)||typeof photoAlbumEventNoteValid==='function'&&!photoAlbumEventNoteValid(note,id,replyAccount)||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)))return false;if(replyToken==null&&!note)replyToken=replyEpoch(id,replyAccount);if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id))))return;if(actId()!==replyAccount){deferAccountReply(id,note,replyToken,replyAccount);return;}const _rawOutput=typeof modelOutputUnfiltered==='function'&&modelOutputUnfiltered();const c=getC(id);if(!c||c.blocked||c.deleted)return;const _wxLoginCompletion=wxLoginCompletionFeature(note),_wxLoginVisibleBefore=_wxLoginCompletion?replyVisibleAssistantCount(id,replyAccount):0;/* 已删除的角色(找回箱里)绝不后台发消息 */
//@@ web
  // GOMOKU_CHAT_RECEIPT_V1 朋友圈不算赛后私聊，沿用功能事件的单次补发。
  const _gameEndChat=String(note||'').includes('[功能事件即时反应｜五子棋结束]');
  const _gameEndBefore=_gameEndChat?replyVisibleAssistantCount(id,replyAccount):0;
//@@ private
//@@ end
  const _reasoningCapture={rows:[]};
  replyNoVisibleReasonSet(id,replyAccount,replyToken,'');
  /* 伴生真实读取不能占住普通微信回复；只有发起读取的那条消息由下方精确 pending 键接管。 */
  if(cinemaRoleOccupied(id)&&!pendingCallInvitation(id,replyAccount,note))return;/* 普通交流留在放映室 */
  if(wxLoginBlockReply(id,note))return;/* 角色登录用户微信期间不能同时给用户发消息；退出后合并承接 */
  if(initiativeNoteActive(note)&&!initiativeReplyFresh(c,note))return false;/* 主动任务排队后若用户又说话或争吵状态改变，旧任务立即作废 */
  if(hasPendingVision(id)){const ready=await awaitPendingVision(id,150000);if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id))))return;if(replyAccountChanged(id,note,replyToken,replyAccount))return;if(!ready){toast('图片还在识别，等识别结束后再让ta回复');return;}}
  if(!note||/^\[/.test(String(note)))roleMarkRead(id);
  // typing
//@@ web
  const _replyAudit=roleInterceptDiagnosticTurn(c,'online',replyAccount,'线上微信'),_replyActionOutcome={matched:0,handled:0,failed:0};let typingEl,_modelWaitTimer,delivered=false,_replyAuditFinal='',_replyAuditPartial=false,_replyAuditHandled=false,_replyDeferredIncoming=[];if(cur().p==='chat'&&cur().id===id){const cb=$('#chatbg');if(cb){
//@@ private
  let typingEl,_modelWaitTimer,delivered=false,_replyDeferredIncoming=[];if(cur().p==='chat'&&cur().id===id){const cb=$('#chatbg');if(cb){
//@@ end
    typingEl=appendChatHTML(cb,`<div class="msg them" id="typing">${av(c.avatar,bubbleAvatarClass(c,false))}<div class="col"><div class="bubble typing"><span></span><span></span><span></span></div></div></div>`,{smooth:true});}}
//@@ web
  const _handoffTurn=replyHandoffBegin(id,note,replyToken,replyAccount,replyIntent,!!(replyOptions&&replyOptions.reopenCompleted));if(_handoffTurn&&replyHandoffCompleted(_handoffTurn)){if(typingEl&&typingEl.isConnected)typingEl.remove();replyNoVisibleReasonSet(id,replyAccount,replyToken,'这条消息已完成回复，本次没有请求模型');roleInterceptDiagnosticTurnFinish(_replyAudit,'',{delivered:false});return false;}
//@@ private
  const _handoffTurn=replyHandoffBegin(id,note,replyToken,replyAccount,replyIntent,!!(replyOptions&&replyOptions.reopenCompleted));if(_handoffTurn&&replyHandoffCompleted(_handoffTurn)){if(typingEl&&typingEl.isConnected)typingEl.remove();replyNoVisibleReasonSet(id,replyAccount,replyToken,'这条消息已完成回复，本次没有请求模型');return false;}
//@@ end
  try{
//@@ web
    let _lu=null;{const _ms=msgs(id);for(let i=_ms.length-1;i>=0;i--){if(_ms[i].role==='user'&&_ms[i].type!=='sys'){_lu=_ms[i];break;}}}
//@@ private
    if(!note&&typeof NorthSkyRoleSync!=='undefined'){await skyPrepareBeforeReply(c);if(replyStale(id,replyToken,replyAccount)||actId()!==replyAccount)return false;}
    let _lu=null;{const _ms=msgs(id);for(let i=_ms.length-1;i>=0;i--){if(_ms[i].role==='user'&&_ms[i].type!=='sys'&&_ms[i]._skySource!=='sky'){_lu=_ms[i];break;}}}
//@@ end
    const share=replyOptions&&replyOptions.memoryShare;
    if(share){
      const live=()=>!replyStale(id,replyToken,replyAccount)&&actId()===replyAccount&&getC(id)===c&&msgs(id).includes(share);
      if(!live()||!await jointMemoryProcess(c,share,live)||!live()){if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}
    }
    const _transferPendingAtStart=transferPendingUserItems(id);
    const _pendingCallUserTurn=!note&&replyIntent==='user'&&_lu&&['text','voice'].includes(_lu.type)?replyPendingUserText(id,replyAccount):'';
    const _callRequestText=_pendingCallUserTurn?String(_lu.content||''):'';
    const _explicitCallTurn=explicitIncomingCallRequest(_callRequestText);
    const _requestedCallKind=/视频/.test(_callRequestText)?'video':'voice';
    let _callFailure='';
    // CALL_REQUEST_RESULT_V1: a model action is handled only once the incoming call is presented.
    const _queueReplyIncoming=kind=>{
      if(_replyDeferredIncoming.length)return _replyDeferredIncoming[0];
      const pending=new Promise(resolve=>setTimeout(()=>{
        if(replyStale(id,replyToken,replyAccount)||actId()!==replyAccount){resolve(false);return;}
        const previous=_call&&_call.session;
        let ok=false;
        try{
          ok=incomingCall(c.id,kind,{requestedByUser:_explicitCallTurn,source:'current-model-turn',onFailure:reason=>{_callFailure=reason;}});
        }catch(_){
          ok=!!(_call&&_call.id===id&&_call.accountId===replyAccount&&_call.session!==previous&&_call.presented);
          if(!ok)_callFailure='来电界面未能打开';
        }
        resolve(ok);
      },600));
      _replyDeferredIncoming.push(pending);
      return pending;
    };
    const _userText=_lu&&_lu.memoryShare?'':(_lu&&msgToText(_lu))||'',_naturalOn=wechatNaturalOn(),_autonomyNote=wechatNaturalAutonomyNoteActive(note),_manualUnlockNote=manualUnlockReplyActive(note),_altFirstContact=altFriendFirstContact(c,replyAccount),_altReportInfo=replyAccount==='main'?altAccountReportInfo(c,note):null,_foodReceiptInfo=replyAccount==='main'?foodReceiptEventInfo(note):null,_offEndInfo=replyAccount==='main'?offEndReplyEventInfo(note):null,_hlPlan=null;
    let _initiativeNoImage=initiativeBlocksImage(note),_initiativeNoLocation=initiativeBlocksLocation(note);
    const _nativeUserInspectionQueued=!note&&(nativeInspectionPending(_lu,id)||companionChargingConfirmationSchedule(c,_lu)||maybeSpyIntent('',c,id,_lu,{nativeOnly:true,immediate:true,suppressInitial:true}));if(_nativeUserInspectionQueued){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}
//@@ web
    const _neteaseListenTurn=!note&&['text','voice'].includes(_lu&&_lu.type)&&typeof window!=='undefined'&&
      !!window.WebNeteaseListen&&window.WebNeteaseListen.explicitRequest(String(_lu.content||''),id);
    const _roleSongPlan=!note&&!_neteaseListenTurn?roleSongRequestPlan(c,_userText):null;
//@@ private
    const _roleSongPlan=!note?roleSongRequestPlan(c,_userText):null;
//@@ end
    const _memQuery=[note||_userText,...msgs(id).slice(-4).map(msgToText).filter(Boolean)].join('\n'),_memLimits=onlineMemoryRecallLimits(),_memCtx=selectRelevantMemory(c,_memQuery,_memLimits.total,_memLimits);
    const _appFoodRequest=replyAccount==='main'&&(!note||replyOptions&&replyOptions.reopenCompleted)&&typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.orderRequest==='function'?NorthMarketBusiness.orderRequest(c,_userText):null;let _appShopLookup=null;const _webAutoQuery='',_webAutoResult='';
    if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
    if(_webAutoQuery){S._lastWebSearch={q:_webAutoQuery,time:Date.now(),ok:!webSearchFailed(_webAutoResult),source:(S.settings.search||{}).mode||'jina'};save();toast(webSearchFailed(_webAutoResult)?'🌐 联网查询失败，将如实说明':'🌐 已查到实时资料');}
    const _webPrompt=_webAutoQuery?'\n\n# 本轮程序已主动联网（必须使用）\n搜索词：'+_webAutoQuery+'\n搜索结果：\n'+_webAutoResult+'\n先依据这些资料直接回答当前问题；资料失败或没有明确答案就如实说没查到，绝不能凭印象编造实时天气、温度、新闻、价格或赛况。不要输出[联网]标记。':'';let _webShare=_webAutoQuery?webShareCardMsg(_webAutoQuery,_webAutoResult):null;
//@@ web
    const _voiceRequired=!note&&explicitVoiceReplyRequest(_userText)&&!roleSongRequestAvailable(c,_userText),_voiceTurnPrompt=_voiceRequired?'\n\n# 本轮必须发语音\n'+S.me.name+'这一轮明确要求你发语音。回复正文必须合并成一条 [语音|要说的话]，不能只发普通文字，也不要在语音标签外重复一遍。严格满足ta提出的长度和内容要求，但语音最多'+VOICE_MAX_CHARS+'字。若角色语音语言不是中文，必须用 [语音|对应外语原文|中文翻译]。这条明确请求优先于“平时不主动发语音”的频率设置。':'';
//@@ private
    const _robotFaceTurn=typeof robotFacePrepareTurn==='function'?await robotFacePrepareTurn(c,replyAccount,replyToken):null;
    const _voiceRequired=!note&&explicitVoiceReplyRequest(_userText)&&!roleSongRequestAvailable(c,_userText),_voiceTurnPrompt=(_robotFaceTurn?robotFacePrompt(_robotFaceTurn):'')+(_voiceRequired?'\n\n# 本轮必须发语音\n'+S.me.name+'这一轮明确要求你发语音。回复正文必须合并成一条 [语音|要说的话]，不能只发普通文字，也不要在语音标签外重复一遍。严格满足ta提出的长度和内容要求，但语音最多'+VOICE_MAX_CHARS+'字。若角色语音语言不是中文，必须用 [语音|对应外语原文|中文翻译]。这条明确请求优先于“平时不主动发语音”的频率设置。':'');
//@@ end
    const _recentVision=[...lastRounds(msgs(id),Math.max(3,+S.settings.hist||12))].reverse().find(m=>m&&m.role==='user'&&m.type==='image'&&m.desc),_visionGuard=!note&&_recentVision&&(_lu&&_lu.type==='image'||/(?:这张|那张|上一张|上面|前面|之前发的|刚才发的).{0,8}(?:图|照片|截图)|(?:图|照片|截图).{0,8}(?:里|中|上|写了什么|说了什么)/.test(_userText))?'\n\n# 本轮图片事实（必须遵守）\n'+(_recentVision.textCard?'对方发来一张图文照片卡，这在聊天里是一张图片。对方亲自填写的照片描述是：'+_recentVision.desc+'\n只能把这段描述当作画面事实来理解并自然回应，不能添加描述里不存在的视觉细节。':'对方发来的图片已经成功显示，你确实看到了。识图得到的真实画面是：'+_recentVision.desc+'\n直接针对画面自然回应；禁止说图片没收到、没显示、看不到或识图失败，禁止让对方重发。'):'';
    if(typeof NorthMarketBusiness!=='undefined')await NorthMarketBusiness.refresh();
//@@ web
    if(typeof window!=='undefined'&&window.WebNeteaseListen){await window.WebNeteaseListen.beforeChat(c);if(replyStale(id,replyToken,replyAccount))return;}
    const _giftIntent='',_giftTurnPrompt='',_thoughtIntent=!note&&thoughtEggRequestIntent(_userText),_thoughtTurnPrompt=_thoughtIntent?thoughtEggRequestPrompt(_userText):'',_relIntent=null,_baseOpt=_memCtx?{selectiveMemory:true,memoryItems:_memCtx.items,commercePayment:true}:{commercePayment:true},_usageTruth=replyAccount==='main'?rolePhoneAuthoritativeUsageContext(c):'',_tail=(!note&&_lu&&_lu.type==='text'&&/五子棋|五子连珠/.test(_userText)?'\n想一起下五子棋时单发一行[五子棋]邀请，等对方接受。':'')+wechatCallTruthPrompt(id,replyAccount)+(_explicitCallTurn?'\n本轮对方明确提出打'+(_requestedCallKind==='video'?'视频':'语音')+'电话。如果你现在要打，用 '+(_requestedCallKind==='video'?'[来电|视频]':'[来电|语音]')+' 发起；暂时不方便就正常回复。不要用“正在拨通”代替发起来电，也不要提前说已接通。':'')+codeTaskPrompt(c)+roleDrawingPrompt(c)+lifeNoteModelPrompt(c,typeof promptCompact==='function'&&promptCompact('notebook'))+(_appFoodRequest&&_appFoodRequest.followup?'\n\n# 本轮App点餐上下文\n'+JSON.stringify(_appFoodRequest)+'\n本轮店名补充和催促接住这笔请求，不能另开无关订单；已完成时不要再下单。是否查询、是否立即点仍由你决定，查App目录用[查店铺|具体词]，不要查现实网页来否认App店。':'')+(_memCtx?memoryRetrievalPrompt(c,_memCtx):'')+_webPrompt+_visionGuard+_voiceTurnPrompt+_thoughtTurnPrompt+_usageTruth+wxGroupMutePrompt(c)+roleSongPrompt(c,note?'':_userText,'wechat',_roleSongPlan),_sys=buildSystem(c,Object.assign({},_baseOpt,{natural:_naturalOn,query:_memQuery,promptChannel:'wx'}))+_tail,_stableSys=_naturalOn?buildSystem(c,Object.assign({},_baseOpt,{natural:true,allModules:true,query:_memQuery,promptChannel:'wx'}))+_tail:_sys;
//@@ private
    const _giftIntent='',_giftTurnPrompt='',_thoughtIntent=!note&&thoughtEggRequestIntent(_userText),_thoughtTurnPrompt=_thoughtIntent?thoughtEggRequestPrompt(_userText):'',_relIntent=null,_baseOpt=_memCtx?{selectiveMemory:true,memoryItems:_memCtx.items,commercePayment:true}:{commercePayment:true},_usageTruth=replyAccount==='main'?rolePhoneAuthoritativeUsageContext(c):'',_tail=wechatCallTruthPrompt(id,replyAccount)+(_explicitCallTurn?'\n本轮对方明确提出打'+(_requestedCallKind==='video'?'视频':'语音')+'电话。如果你现在要打，用 '+(_requestedCallKind==='video'?'[来电|视频]':'[来电|语音]')+' 发起；暂时不方便就正常回复。不要用“正在拨通”代替发起来电，也不要提前说已接通。':'')+codeTaskPrompt(c)+roleDrawingPrompt(c)+lifeNoteModelPrompt(c)+(_appFoodRequest&&_appFoodRequest.followup?'\n\n# 本轮App点餐上下文\n'+JSON.stringify(_appFoodRequest)+'\n本轮店名补充和催促接住这笔请求，不能另开无关订单；已完成时不要再下单。是否查询、是否立即点仍由你决定，查App目录用[查店铺|具体词]，不要查现实网页来否认App店。':'')+(_memCtx?memoryRetrievalPrompt(c,_memCtx):'')+_webPrompt+_visionGuard+_voiceTurnPrompt+_thoughtTurnPrompt+_usageTruth+wxGroupMutePrompt(c)+roleSongPrompt(c,note?'':_userText,'wechat',_roleSongPlan),_sys=buildSystem(c,Object.assign({},_baseOpt,{natural:_naturalOn,query:_memQuery}))+_tail,_stableSys=_naturalOn?buildSystem(c,Object.assign({},_baseOpt,{natural:true,allModules:true,query:_memQuery}))+_tail:_sys;
//@@ end
    const _historySource=roleReplyOnlineHistorySource(c,lastRounds(msgs(id).filter(message=>!message._jointMemoryPlanNotice),S.settings.hist||12),Date.now()),hist=chatHistoryWithDateBoundaries(_historySource,m=>{
      if(m._call){const cn=callToCN(m.content!=null?m.content:msgToText(m));return cn?{role:_naturalOn&&m.type==='sys'?'system':m.role,content:cn}:null;}
//@@ web
      return {role:(_naturalOn&&m.type==='sys')||m._transferReceipt?'system':m.role,content:typeof window!=='undefined'&&window.WebNeteaseListen?window.WebNeteaseListen.historyContent(m,msgToText(m)):msgToText(m)};}).filter(x=>x&&x.content!=null);
//@@ private
      return {role:(_naturalOn&&m.type==='sys')||m._transferReceipt?'system':m.role,content:typeof NorthSkyRoleSync!=='undefined'?NorthSkyRoleSync.historyContent(m,msgToText(m)):msgToText(m)};}).filter(x=>x&&x.content!=null);
//@@ end
    if(note)hist.push({role:friendAcceptedAutoNote(note)||initiativeNoteActive(note)||wechatNaturalCallEventActive(note)||featureEventNoteActive(note)?'user':(_naturalOn?'system':'user'),content:note});
    if(share&&!_historySource.includes(share))hist.push({role:'user',content:jointMemoryCardText(share)});
    const _pin=roleReplyRequestPin(c,Date.now()),_modelReplyStartedAt=Date.now();
    // JOINT_MEMORY_REPLY_WAIT_V1: keep internal wait stages and the remaining request budget; the title stays typing.
    if(typingEl)_modelWaitTimer=setTimeout(()=>{
      if(typingEl&&typingEl.isConnected&&!typingEl.dataset.replyWait)typingEl.dataset.replyWait='slow';
    },20000);
//@@ web
    const _routeIndex=roleChatRouteIndex(c),_md={allowWechatThought:true,roleReplyLanguageGuard:true,routeIndex:_routeIndex,aux:c.model==='aux',complete:true,unfilteredOutput:_rawOutput,roleInterceptAudit:_replyAudit,roleInterceptStage:'微信回复候选',roleVoiceFormatRepair:true,roleVoiceRequested:_voiceRequired},_repairMd=Object.assign({},_md,{aux:c.model==='aux'||wechatAuxConfigured(_routeIndex),roleInterceptStage:'微信纠正候选'}),_routeState={fallback:false};// 正常回复走当前角色自己的路线；主模型失败/跳出角色时才用同一路线的副模型重试一次
    _md.wechatThoughtOff=_repairMd.wechatThoughtOff=S.settings.showMoodTag===false;
//@@ private
    const _routeIndex=roleChatRouteIndex(c),_md={allowWechatThought:true,roleReplyLanguageGuard:true,routeIndex:_routeIndex,aux:c.model==='aux',complete:true,unfilteredOutput:_rawOutput,roleVoiceFormatRepair:true,roleVoiceRequested:_voiceRequired},_repairMd=Object.assign({},_md,{aux:c.model==='aux'||wechatAuxConfigured(_routeIndex)}),_routeState={fallback:false};// 正常回复走当前角色自己的路线；主模型失败/跳出角色时才用同一路线的副模型重试一次
    _md.deviceSyncManual=typeof window!=='undefined'&&window.NorthPrivateDeviceSyncClient?NorthPrivateDeviceSyncClient.replyPermit(id,replyAccount,replyToken,!note||!!(replyOptions&&replyOptions.reopenCompleted)):'';_repairMd.deviceSyncManual=_md.deviceSyncManual;
//@@ end
    _md.diagnosticFeatureKey='wechat';_repairMd.diagnosticFeatureKey='wechat';_md.reasoningCapture=_reasoningCapture;_repairMd.reasoningCapture=_reasoningCapture;
//@@ web
    const _wxChat=!note&&!_neteaseListenTurn&&!_roleSongPlan&&window.WxRoleConnection&&window.WxRoleConnection.pairedHere(id)&&_lu&&_lu.type==='text'&&!_lu.quote&&!_lu._call;
    const _wxScope=_wxChat?WxRoleConnection.scope():null;
    if(_wxChat&&!(window.wxLoginSignal&&window.wxLoginSignal.bill(_lu.content)))_pin.content+=(window.wxLoginSignal&&window.wxLoginSignal.prompt(c,false))||'';
    const _wxDeliver=async(_wx,claimed=false)=>{
         try{
           if((!claimed&&!await replyHandoffClaimLocal(_handoffTurn))||!_wx.current())return false;
           const _wxLocalTurn=_wx.t,_ledgerHandled=_wx.choice===1;
           const content=_ledgerHandled?await WxLedger.answer(_wxLocalTurn):await WxDay.run(_wxLocalTurn,hist,_md);
           const _current=()=>_wx.current()&&cur()&&cur().p==='chat'&&cur().id===id&&!S.me.locked;
           if(!_current()||!content)return false;
           const _parts=_ledgerHandled?WxReturn.parts(content):window.WxDay.parts(content,_wxLocalTurn),_rows=[];
           for(const _part of _parts){
             if(_rows.length)await sleep(roleMessageGap(_part,id));
             if(!_current())break;
             const _row={role:'assistant',type:'text',content:_part,time:Date.now(),id:uid()};
             if(!_rows.length&&!_ledgerHandled)WxReturn.annotate(_wxLocalTurn,_row);
             replyHandoffPush(_handoffTurn,msgs(id),_row);
             _rows.push(_row);
             wechatTailJournalWrite(id,replyAccount);
             save();notifyIncoming(c,_row);
             appendChatMessageHTML(id,c,_row,{replaceTyping:true});typingEl=null;
             await new Promise(resolve=>document.hidden?resolve():requestAnimationFrame(()=>resolve()));
             const _chat=document.getElementById('chatbg');
             if(_current()&&_chat)_chat.scrollTop=_chat.scrollHeight;
           }
           if(!_rows.length)return false;
           delivered=true;replyHandoffMarkLocal(_handoffTurn);
           let _relaySaved=false;
           try{_relaySaved=await persistWechatMessagesNow()}catch(_){saveNow()}
           await new Promise(resolve=>document.hidden?resolve():requestAnimationFrame(()=>resolve()));
           const _box=document.getElementById('chatbg');
           const _bubbles=_box?[..._box.querySelectorAll('.msg.them[data-message-id]')]:[];
           const _shown=_relaySaved===true&&_current()&&_rows.length===_parts.length&&_rows.every(row=>{
             const matches=_bubbles.filter(n=>n.dataset.messageId===String(row.id)&&n.getClientRects().length);
             return matches.length===1&&!!matches[0].innerText.trim();
           });
           if(_ledgerHandled)window.WxReturn.finish(_wxLocalTurn,_relaySaved===true);else await window.WxDay.rendered(_wxLocalTurn,_rows,_shown);
           return true;
         }finally{
           if(typingEl&&typingEl.isConnected)typingEl.remove();
         }
    };
    const _wx=!note&&!_neteaseListenTurn&&!_roleSongPlan&&window.WxRoleConnection&&window.WxRoleConnection.pairedHere(id)?await window.wxPairedTurn(c,_lu,replyToken):null;
    if(_wx)return await _wxDeliver(_wx);
//@@ end
    if(!note)_md.mcpContext=MCPTools.chatContext(id,()=>!replyStale(id,replyToken,replyAccount)&&actId()===replyAccount,_lu);
//@@ web
    let content;try{content=await wechatPrimaryReply([{role:'system',content:_sys},...hist,_pin],_md,_routeState,c);}catch(e){if(e&&e.mcpNoRetry)throw e;if(_roleSongPlan){content=roleSongAttachPlan('',id,_roleSongPlan);toast('开场回复暂不可用，先发送已完成演唱');}else{if(!_naturalOn||_routeState.fallback)throw e;_routeState.fallback=true;wechatModelRouteNotice(c,_repairMd.aux);content=await chatAPI([{role:'system',content:_stableSys},...hist,_pin],_repairMd);}}const _rawPrimaryCandidate=String(content==null?'':content);content=_rawOutput?modelUnfilteredText(content):roleVisibleEnvelopeText(content);if(!await replyHandoffClaimLocal(_handoffTurn)){if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount)return false;
    if(_wxChat&&(window.wxLoginSignal&&window.wxLoginSignal.tag(content))){
      content=wxLoginSignal.strip(content);
      if(wxLoginSignal.bill(_lu.content))return false;
      if(_wxScope!==WxRoleConnection.scope()||!WxRoleConnection.pairedHere(id))return false;
      const direct=await wxLoginSignal.chat(c,_lu,replyToken);
      if(direct)return await _wxDeliver(direct,true);
    }
//@@ private
    let content;try{content=await wechatPrimaryReply([{role:'system',content:_sys},...hist,_pin],_md,_routeState,c);}catch(e){if(e&&e.mcpNoRetry)throw e;if(_roleSongPlan){content=roleSongAttachPlan('',id,_roleSongPlan);toast('开场回复暂不可用，先发送已完成演唱');}else{if(!_naturalOn||_routeState.fallback)throw e;_routeState.fallback=true;wechatModelRouteNotice(c,_repairMd.aux);content=await chatAPI([{role:'system',content:_stableSys},...hist,_pin],_repairMd);}}content=_rawOutput?modelUnfilteredText(content):roleVisibleEnvelopeText(content);if(!await replyHandoffClaimLocal(_handoffTurn)){if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount)return false;
//@@ end
    clearTimeout(_modelWaitTimer);
    if(typingEl&&typingEl.dataset.replyWait==='slow')delete typingEl.dataset.replyWait;
    if(nativeInspectionPending(_lu,id)){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}/* 只允许当前这条用户消息自己的读取任务接管；其他伴生读取不得吞掉普通回复。 */
    if(offlineReplyBlocked(replyIntent,id)){if(typingEl&&typingEl.isConnected)typingEl.remove();return;}
    if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))){if(typingEl&&typingEl.isConnected)typingEl.remove();return;}
    if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
    if(initiativeNoteActive(note)&&!initiativeReplyFresh(c,note)){if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}
    const _reasoningOriginal=String(content||''),_reasoningVisible=wechatStripReasoningEnvelope(_reasoningOriginal);if(_reasoningVisible&&_reasoningVisible!==_reasoningOriginal.trim()&&!wechatReasoningLeak(_reasoningVisible))content=_reasoningVisible;
    if(wechatReasoningLeak(content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[微信输出纠正：上一版泄露了内部分析、指令解析或推理过程。重新生成同一轮真实回复，只输出角色直接发给对方的微信正文和允许的功能标签；禁止分析步骤、用户输入复述、规则解释、第三人称旁白及任何思维链。不要新增事实。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;fix=wechatStripReasoningEnvelope(fix);content=fix&&!wechatReasoningLeak(fix)&&!wechatRoleDrift(fix)?fix:'';}
    content=roleActionEnvelopeContent(content);
    const _shopAction=content.match(/\[查店铺\|([^\]]+)\]/);if(_shopAction&&typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.queryShops==='function'){toast('正在查询App内店铺…');_appShopLookup=await NorthMarketBusiness.queryShops(c,_shopAction[1]);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;var _shopNote=northShopQueryRecord(c,_shopAction[1],_appShopLookup,_lu&&_lu.id,_appFoodRequest);try{content=await northShopPostQueryReply([{role:'system',content:_sys},...hist,{role:'assistant',content:String(content).trim()},{role:'system',content:_appShopLookup.prompt+'\n本轮用户请求：'+String(_appFoodRequest&&_appFoodRequest.text||_userText)+'\n查询已完成，现在必须接住本轮请求：由你决定立即点餐、询问必要选择或明确不点；不能只停在查到了或保持安静。决定现在点餐时输出[点外卖|商品名|参考价格|店名|规格|温度|数量]，同店多个商品可以各输出一个标签，付款由后台核验。只是查询时，用自己语气说明查到了哪些相关商品或没有匹配；不得编造付款。\n现在按你自己的意愿自然回复。想立即给对方点餐才输出点外卖动作；没有查询到不编造，不能改用外网判断这个App目录。此轮已经查询过一次，不重复输出查店铺标记。请输出可见回复或有效点餐动作，不只输出内心。'},_pin],_md,_routeState,c);}catch(_shopReplyError){if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;const _shopReason=_shopReplyError.code==='north-shop-empty-reply'?'查询后的角色模型返回了空回复':/timeout|超时|abort/i.test(String(_shopReplyError.message))?'查询后的角色模型请求超时':_shopReplyError.status?'查询后的角色模型请求失败（'+_shopReplyError.status+'）':'查询后的角色模型请求失败';pushMsg(id,{id:uid(),time:Date.now(),role:'system',type:'sys',_northShopReplyFailure:true,_northShopUserMessageId:_lu&&_lu.id||'',content:_shopReason+'，订单尚未提交，本次没有付款。可以手动再试一次。'});save();refreshChatMessages(id);return false;}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=String(content||'').replace(/\[查店铺\|[^\]]*\]/g,'').trim();}
    // 联网：这是执行角色的决定，不是输出过滤，原文模式下也必须真的去搜。
    const wq=content.match(/\[联网\|([^\]]*)\]/),_localPersonalQuery=wq&&localPersonalStateQuery(_userText+' '+wq[1]);
    if(wq&&_localPersonalQuery){const fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统纠正：对方问的是你自己微信、手机、好友或消息里真实发生的事，不是互联网问题。绝对不要联网，也不要输出[联网]。请只依据当前聊天记录、刚发生的小号联系与报备上下文，用你本人语气直接回答；有记录就承认并说清态度，没有记录才诚实说没有。]'},_pin],_repairMd);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!/\[联网\|/.test(fix))content=fix;else content=String(content||'').replace(/\[联网\|[^\]]*\]/g,'').trim();}
    else if(wq&&S.settings.web&&S.settings.web.enabled){const r=_webAutoResult||await webSearch(wq[1]);_webShare=(_webAutoResult?_webShare:webShareCardMsg(wq[1],r))||_webShare;
      content=await chatAPI([{role:'system',content:_sys},...hist,{role:'system',content:'联网搜索"'+wq[1]+'"的结果：\n'+r+'\n请用中文据此自然回答，不要再输出[联网]标记。'},_pin],_md);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;}
    if(!_rawOutput){
    if(_recentVision&&roleImageFailureText(content)){const fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content},{role:'user',content:'[系统纠正：图片已经成功显示，你也拿到了上面明确的画面描述。刚才说“没收到/没显示/识图失败”是错误的。请只按真实画面重新自然回应，不要提接口、识图、上传或让对方重发。]'},_pin],_md);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!roleImageFailureText(fix))content=fix;}
    if(memoryResetReplyNeedsRepair(c,_userText,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：你的旧记忆已经彻底清除。刚才声称记得清除前的具体事情属于编造。只能使用上面当前聊天里清除后真实出现过的内容；如果那里没有答案，就以角色本人的口吻诚实说以前具体的事想不起来了，请对方重新告诉你。不能猜原话、动作、承诺或事件，也不要提系统和清除功能。请重写这一轮。]'},_pin],_repairMd);}catch(_){}if(fix&&!memoryResetReplyNeedsRepair(c,_userText,fix))content=fix;else content='以前具体发生过什么，我现在想不起来了。你愿意的话，可以重新告诉我。';}
    if(replyAccount==='main'&&altReportRecallNeedsRepair(c,_userText,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：你刚才否认或忘记了自己真实经历的小号联系。请严格依据系统提示中“其他独立微信号联系记录”重新回答，承认发生过的联系并说明最近内容和你的态度；不能联网，不能说不记得，也不能猜测小号就是当前联系人。]'},_pin],_repairMd);}catch(_){}if(fix&&!altReportRecallNeedsRepair(c,_userText,fix))content=fix;else content=altReportRecallFallback(c)||content;}
    if(replyAccount==='main'&&friendReaddReplyNeedsRepair(c,_userText,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：你刚才忘记或说反了拉黑与重新申请的因果。请依据“拉黑、重新申请与通过后的持续记忆”直接回答你为什么主动申请加回来，并记得被拒次数；不能说只是因为对方加你，也不能装作不知道。用角色口吻自然回答，不要解释系统。]'},_pin],_repairMd);}catch(_){}if(fix&&!friendReaddReplyNeedsRepair(c,_userText,fix))content=fix;else content=friendReaddFallback(c);}
    // 伪造消息他这轮已经看到并会反应 → 标记已知，避免以后每条消息都反复戳穿
    try{const _fk=msgs(id).filter(m=>m._forged&&!m._forgedSeen);if(_fk.length){_fk.forEach(m=>{m._forgedSeen=true;});save();}}catch(_){}
//@@ web
    if(wechatRoleDrift(content)){if(!_routeState.fallback){const fix=await wechatRoleRepair([{role:'system',content:_stableSys},...hist,{role:'assistant',content:content},{role:'user',content:'[系统：你刚才跳出角色、像AI那样回应/拒绝了。请重来：你就是「'+c.name+'」本人，用ta的身份口吻自然地接着回'+S.me.name+'。'+(replyAccount==='main'?(typeof promptCompact==='function'&&promptCompact('repairFocus')?'只修正跳出角色的表达，保留原意、立场、事实和有效指令。尊重年龄、关系、同意和拒绝，不添加亲密设定。':'沿用双方既有身份、明确关系和最新约定。保持原意与有效操作，尊重年龄、意愿和拒绝，不新增关系事实。'):'当前联系人是独立身份，只按ta的身份设定与当前聊天记录把握关系，绝不能套用你和其他联系人的亲密关系或共同回忆。')+'如果某个细节不适合直白展开，或ta明确表达真实停止，就用角色本人的语气放慢、确认、转场、留白或安抚。绝不许提"AI/助手/语言模型/安全准则/政策"，不许说教或发拒绝声明。]'},_pin],_repairMd,_routeState,c);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!wechatRoleDrift(fix))content=fix;}}
//@@ private
    if(wechatRoleDrift(content)&&!_routeState.fallback){const fix=await wechatRoleRepair([{role:'system',content:_stableSys},...hist,{role:'assistant',content:content},{role:'user',content:'[系统：你刚才跳出角色、像AI那样回应/拒绝了。请重来：你就是「'+c.name+'」本人，用ta的身份口吻自然地接着回'+S.me.name+'。'+(replyAccount==='main'?'你和ta是已确认成年、自愿的亲密关系；亲密、暧昧、占有欲、管束感和私密氛围都按你们关系自然表达。':'当前联系人是独立身份，只按ta的身份设定与当前聊天记录把握关系，绝不能套用你和其他联系人的亲密关系或共同回忆。')+'如果某个细节不适合直白展开，或ta明确表达真实停止，就用角色本人的语气放慢、确认、转场、留白或安抚。绝不许提"AI/助手/语言模型/安全准则/政策"，不许说教或发拒绝声明。]'},_pin],_repairMd,_routeState,c);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!wechatRoleDrift(fix))content=fix;}
//@@ end
    if(wxLoginCompletionFeature(note)&&!wxLoginCompletionReplyValid(content)){const original=String(content||'');let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:original},{role:'user',content:wxLoginCompletionRepairPrompt()},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!wechatRoleDrift(fix)&&wxLoginCompletionReplyValid(fix))content=fix;else content=initiativeVisibleText(original)?original:'';}
    if(featureEventReplyNeedsRepair(note,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:featureEventRepairPrompt(note)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!wechatRoleDrift(fix)&&!featureEventReplyNeedsRepair(note,fix))content=fix;else if(/你发出的转账被(?:收款|退还)/.test(String(note||'')))content='';}
    if((_altFirstContact&&wechatRoleDrift(content))||(replyAccount!=='main'&&wechatServiceGreeting(content)))content=altFriendOpeningFallback(c);
    if(_altReportInfo&&!altReportReplyMatches(_altReportInfo,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},{role:'system',content:note},{role:'user',content:'[最终纠正：你刚才延续了大号的旧话题，没有完成当前报备。现在只用你本人的口吻简短说明：谁用另一个微信号联系了你、最近大概聊了什么、你的态度。不要回答旧话题，不要否认，不要联网，不要提系统。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&altReportReplyMatches(_altReportInfo,fix))content=fix;else content=altReportReplyFallback(_altReportInfo);}
    if(_offEndInfo&&!offEndReplyMatches(_offEndInfo,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},{role:'system',content:note},{role:'assistant',content},{role:'user',content:'[最终纠正：你刚才忽略了刚结束的线下见面，错误地延续旧微信话题或指责对方没回。请严格依据“刚结束的线下约会末段”重写一至两句普通微信：明确承接刚见完、刚分开或关心接下来的行程；绝不能说对方一整天没回、一直没理你，也不要提系统、记录或总结。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&offEndReplyMatches(_offEndInfo,fix))content=fix;else content='';}
    if(_foodReceiptInfo&&!foodReceiptReplyMatches(_foodReceiptInfo,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},{role:'system',content:note},{role:'assistant',content},{role:'user',content:'[最终纠正：你刚才只延续了此前的旧话题，漏掉了当前刚发生的签收事件。请用你本人的自然口吻重写一至两句：第一句话必须明确确认外卖已经送到或提醒对方趁热吃，并自然提到餐品或吃饭；做完这件事后才可以简短承接旧话题。不要提系统或规则。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&foodReceiptReplyMatches(_foodReceiptInfo,fix))content=fix;else content=foodReceiptReplyFallback(_foodReceiptInfo);}
    if(_giftIntent&&!/\[送礼\|/.test(content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：'+S.me.name+'刚才已经明确表示想收礼物，你却只追问、口头答应或没有真正送出。现在保持你刚才的情绪和人设重写，并且必须单独输出且只输出一个 [送礼|礼物名|0|你想对ta说的话] 标签；不要提系统和规则。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&/\[送礼\|/.test(fix))content=fix;else content=String(content||'').trim()+'\n'+giftRequestFallback(_giftIntent);}
    if(_thoughtIntent&&!/\[心声彩蛋\|/.test(content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：对方刚才明确索取了隐藏心声卡，属于必触发入口。请保持你本人的口吻和真实记忆，重写本轮；必须单独输出 [心声彩蛋|一句简短开场白|16至18个不同短句，用中文分号隔开|一句结束语]，不能只发普通文字，不能复用旧内容，也不要提系统或规则。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&/\[心声彩蛋\|/.test(fix))content=fix;}
//@@ private
    // 文字聊天突然飙英文/出戏 → 自动用纯中文重说一次（只查文字，[语音|外语|中文]的外语在标签内不算，不影响外语语音）
//@@ end
    // Voice formatting is finalized once below, in both output modes.
    if(contentHasForbiddenAddress(content,c)){const _ft=forbiddenAddressTerms(c);let fix='';try{fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:content},{role:'user',content:'[系统最终纠正：上一版用了世界书/人设/记忆明确禁止的称呼：'+_ft.map(x=>'「'+x+'」').join('、')+'。这些词绝对不能出现在任何可见文字、语音原文、语音翻译、动作旁白或图片描述里。请保持同一情绪和人设，把这一轮完整重写；不要解释规则，不要提系统。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!contentHasForbiddenAddress(fix,c))content=fix;else content=applyForbiddenAddressFallback(content,c);}
//@@ web
    content=roleVisibleEnvelopeText(content);const _smartHomeDraft=content,_smartHomeFinal=await smartHomeRoleFinalize(content,c,_userText,prompt=>chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:_smartHomeDraft},{role:'user',content:prompt},_pin],Object.assign({},_repairMd,{roleInterceptAudit:null})));if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(_smartHomeFinal.matched){roleInterceptDiagnosticAction(_replyActionOutcome,_smartHomeFinal.verified);content=_smartHomeFinal.content;}const _beforeOOCLineFilter=content,_afterOOCLineFilter=content.split(/\n/).filter(l=>!isOOCLine(l)).join('\n');content=cleanRolePunct(_afterOOCLineFilter);/* 兜底剔掉混进来的AI客服腔行；轮次审计会保留过滤前候选 */
//@@ private
    content=roleVisibleEnvelopeText(content);const _smartHomeDraft=content,_smartHomeFinal=await smartHomeRoleFinalize(content,c,_userText,prompt=>chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:_smartHomeDraft},{role:'user',content:prompt},_pin],Object.assign({},_repairMd,{roleInterceptAudit:null})));if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=_smartHomeFinal.content;content=cleanRolePunct(content.split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));/* 兜底剔掉混进来的AI客服腔行 */
//@@ end
    if(wechatNarrationLeak(content,c)){const kept=wechatNarrationFiltered(content,c);if(wechatHasDirectVisibleLine(kept))content=kept;else{let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[微信可见格式纠正：上一版混入了第三人称小说旁白、动作或环境描写。只把原本真正想对对方说的话改写成角色本人会直接发送的1到3条微信；可用“我”表达自己的状态，但严禁“他/她/角色姓名”叙述自己，严禁动作、镜头、房间环境和心理旁白。不要新增事实，不要解释纠正。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));}content=fix&&!wechatReasoningLeak(fix)&&!wechatNarrationLeak(fix,c)?fix:kept;}}
    if(contentHasForbiddenAddress(content,c))content=applyForbiddenAddressFallback(content,c);
//@@ web
    if(manualUnlockReplyActive(note)){const checked=manualUnlockReplyGuard(id,replyAccount,note,content,c);if(checked.consumed){roleInterceptDiagnosticTurnSelect(_replyAudit,content);_replyAuditHandled=true;_replyAuditFinal=content;if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}content=checked.content;}
//@@ private
    if(manualUnlockReplyActive(note)){const checked=manualUnlockReplyGuard(id,replyAccount,note,content,c);if(checked.consumed){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}content=checked.content;}
//@@ end
    const _staleRecentRef=roleStaleRecentReferenceIssue(id,replyAccount,content,_userText);if(_staleRecentRef){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:roleStaleRecentReferencePrompt(_staleRecentRef,_userText)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));}content=fix&&!roleStaleRecentReferenceIssue(id,replyAccount,fix,_userText)?fix:String(content||'').replace(_staleRecentRef.claim,_staleRecentRef.claim.replace(/刚才|刚刚|方才/g,'以前'));}
    const _staleLockClaim=roleStaleLockClaimIssue(c,content);if(_staleLockClaim){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:roleStaleLockClaimPrompt(_staleLockClaim,_userText)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));}content=fix&&!roleStaleLockClaimIssue(c,fix)?fix:String(content||'').replace(/还没解(?:开|锁)?|没有解(?:开|锁)?|仍然锁着|依旧锁着|还锁着/g,'现在可以用');}
    const _momentRepeat=roleMomentCommandRepeatInfo(c,content);if(_momentRepeat){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:roleMomentRepeatPrompt(c,_momentRepeat)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));const nextText=roleMomentCommandText(fix),next=roleMomentCommandRepeatInfo(c,fix);if(nextText&&fix&&!wechatRoleDrift(fix)&&!contentHasForbiddenAddress(fix,c)&&(!next||next.score<_momentRepeat.score))content=fix;}}
    const _ordinaryRepeat=ordinaryReplyRepeatInfo(id,replyAccount,content);if(_ordinaryRepeat&&!_manualUnlockNote){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:ordinaryReplyRepeatPrompt(_ordinaryRepeat,c,_userText)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));if(fix&&!wechatRoleDrift(fix)&&!contentHasForbiddenAddress(fix,c)&&!featureEventReplyNeedsRepair(note,fix)&&!ordinaryReplyRepeatInfo(id,replyAccount,fix))content=fix;}}
    const _clauseRepeat=ordinaryReplyClauseRepeatInfo(id,replyAccount,content,c,_userText);if(_clauseRepeat&&!_manualUnlockNote){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:ordinaryReplyClauseRepeatPrompt(_clauseRepeat,_userText)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));if(fix&&!wechatRoleDrift(fix)&&!contentHasForbiddenAddress(fix,c)&&!featureEventReplyNeedsRepair(note,fix)&&!ordinaryReplyClauseRepeatInfo(id,replyAccount,fix,c,_userText))content=fix;}}
    }
    const _wantBg=!note&&wechatBgRequest(_userText)&&!!wechatBgSourceMsg(id);let _bgApplied=false;
    const diceCompare=!!(_lu&&_lu.type==='dice');// 她刚掷过 → 这轮他只能比大小、不能再掷
    if(!_rawOutput){
    if(moodProbeText(_lu&&msgToText(_lu))&&badMoodInContent(c,content)&&badMoodDodge(content)){
//@@ web
      const fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:content},{role:'user',content:'[系统纠正：你现在的心情/心情条已经是不开心、闷、冷淡或吃醋，'+S.me.name+'正在认真追问你。可以嘴硬，可以不一次说完，但不要只说“没事/没有/没有不开心”。请重写这一轮。'+(_md.wechatThoughtOff?'':'首行写[内心|简短想法]。')+'用你的性格慢慢露出一点真实原因、在意点，或明确说“我现在不想说/怕说了你难受/不是你的错但我有点闷”。1到4条短微信，别一大段。]'},_pin],_md);
//@@ private
      const fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:content},{role:'user',content:'[系统纠正：你现在的心情/心情条已经是不开心、闷、冷淡或吃醋，'+S.me.name+'正在认真追问你。可以嘴硬，可以不一次说完，但不要只说“没事/没有/没有不开心”。请重写这一轮：保留一行[心情|...]，用你的性格慢慢露出一点真实原因、在意点，或明确说“我现在不想说/怕说了你难受/不是你的错但我有点闷”。1到4条短微信，别一大段。]'},_pin],_md);
//@@ end
      if(fix&&!isRefusal(fix))content=cleanRolePunct(fix.split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));
    }
    if(_hlPlan){const _hv=hlValidate(content,_hlPlan,c,_userText);let _rewritten=false,_candidate=content,_check=_hv,_best=content,_bestN=(_hv.fails||[]).length;const _pl=_hlPlan.powerPlan,_kp=_hlPlan.knowledgePlan,_strong=(_pl&&Math.max(...Object.values(_pl.levels||{}).map(Number))>=81)||(_kp&&(_kp.level==='advanced'||_kp.level==='expert')),_tries=_strong?2:1;for(let _rw=0;_rw<_tries&&!_check.ok;_rw++){const fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:_candidate},{role:'user',content:hlRewriteNote(_check,_hlPlan)},_pin],_md);if(!fix||isRefusal(fix))break;const cleaned=cleanRolePunct(fix.split(/\n/).filter(l=>!isOOCLine(l)).join('\n')),next=hlValidate(cleaned,_hlPlan,c,_userText);if((next.fails||[]).length<_bestN){_best=cleaned;_bestN=next.fails.length;}_candidate=cleaned;_check=next;if(next.ok){content=cleaned;_rewritten=true;break;}}if(!_rewritten&&_best!==content)content=_best;hlMetricRecord(c,_hv,_rewritten);}
    if(_relIntent&&_relIntent.kind!=='baseline'){let _rc=relationshipCheck(c,_relIntent,content);if(!_rc.ok){let fix='';try{fix=await chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content},{role:'user',content:relationshipRewriteNote(_relIntent,_rc)},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){const cleaned=cleanRolePunct(fix.split(/\n/).filter(l=>!isOOCLine(l)).join('\n')),next=relationshipCheck(c,_relIntent,cleaned);if(next.ok)content=cleaned;else content=relationshipFallback(c,_relIntent);}else content=relationshipFallback(c,_relIntent);}}
    // Explicit and spontaneous voice requests share the final format check.
    }
    if(offlineReplyBlocked(replyIntent,id)){if(typingEl&&typingEl.isConnected)typingEl.remove();return;}
    if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
    if(initiativeNoteActive(note)&&!initiativeReplyFresh(c,note)){if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}
//@@ web
    if(_autonomyNote){if(wechatNaturalSilentDecision(content,note)){featureEventQueueAck(id,replyAccount,note,true);roleInterceptDiagnosticTurnSelect(_replyAudit,content);_replyAuditPartial=true;_replyAuditFinal=content;if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}content=String(content||'').replace(/[\[【]\s*(?:保持安静|不说话)\s*[\]】]/g,'').trim();if(!content){roleInterceptDiagnosticTurnSelect(_replyAudit,content);_replyAuditFinal=content;if(typingEl&&typingEl.isConnected)typingEl.remove();return initiativeNoteActive(note);}}
//@@ private
    if(_autonomyNote){if(wechatNaturalSilentDecision(content,note)){featureEventQueueAck(id,replyAccount,note,true);if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}content=String(content||'').replace(/[\[【]\s*(?:保持安静|不说话)\s*[\]】]/g,'').trim();if(!content){if(typingEl&&typingEl.isConnected)typingEl.remove();return initiativeNoteActive(note);}}
//@@ end
    if(!_rawOutput&&initiativeNoteActive(note)&&initiativeUnsupportedUserFact(c,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[系统最终纠正：上一版把最近聊天和记忆里没有发生过的用户自拍、衣着、位置、动作、身体状态或其他具体事件说成了事实。请删掉所有没有真实上下文依据的用户事实，只使用上面明确出现的聊天与记忆；可以改为按你的人设表达想念、担心、询问，或分享你自己的普通日常。消息条数仍在角色设置范围内自由决定，每条单独一行，不要使用破折号，也不要解释纠正过程。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix&&!initiativeUnsupportedUserFact(c,fix))content=fix;else{if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}}
    if(!_rawOutput&&(initiativeNoteActive(note)||companionAutomationNoteActive(note))&&initiativeRecentlyRepeated(id,content)&&!_manualUnlockNote){if(companionAutomationNoteActive(note))c._companionRepeatDropAt=Date.now();if(typingEl&&typingEl.isConnected)typingEl.remove();return false;}
//@@ web
    if(!_rawOutput&&replyAccount==='main'&&rolePhoneUsageConflict(c,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[轻量事实纠正：你刚才把聊天记录里的旧使用时长当成了当前值。请只依据系统里“最近亲自读取的真实 iPhone 当日使用事实”重写这一轮；保持你本人的语气、情绪和原本要表达的重点，不要提系统、规则、纠正、快照或数据来源，也不要机械汇报无关项目。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));}content=fix&&!rolePhoneUsageConflict(c,fix)?fix:rolePhoneUsageStripConflicts(c,content);}roleInterceptDiagnosticTurnSelect(_replyAudit,content);
    content=await finalizeVoiceReply(content,_voiceRequired?_userText:'',c,(prompt,original)=>chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:original},{role:'user',content:prompt},_pin],Object.assign({},_repairMd,{roleVoiceFormatRepair:false})),_replyAudit);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
//@@ private
    if(!_rawOutput&&replyAccount==='main'&&rolePhoneUsageConflict(c,content)){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:'[轻量事实纠正：你刚才把聊天记录里的旧使用时长当成了当前值。请只依据系统里“最近亲自读取的真实 iPhone 当日使用事实”重写这一轮；保持你本人的语气、情绪和原本要表达的重点，不要提系统、规则、纠正、快照或数据来源，也不要机械汇报无关项目。]'},_pin],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(fix){fix=roleVisibleEnvelopeText(fix);fix=cleanRolePunct(String(fix||'').split(/\n/).filter(l=>!isOOCLine(l)).join('\n'));}content=fix&&!rolePhoneUsageConflict(c,fix)?fix:rolePhoneUsageStripConflicts(c,content);}
    content=await finalizeVoiceReply(content,_voiceRequired?_userText:'',c,(prompt,original)=>chatAPI([{role:'system',content:_sys},...hist,{role:'assistant',content:original},{role:'user',content:prompt},_pin],Object.assign({},_repairMd,{roleVoiceFormatRepair:false})),{c,channel:'online',account:replyAccount});if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
//@@ end
//@@ web
    const _lifeNoteDraft=lifeNoteReplyDraft(content,c,_userText,'wechat');content=lifeNoteStripModelTags(content);content=normalizeHiddenThoughtFormats(content);
    const _missingThought=_naturalOn&&!_md.wechatThoughtOff&&S.settings.showMoodTag!==false&&String(content||'').trim()&&!wechatInnerThoughtValue(content);
    if(_missingThought){c.innerThoughtMissingAt=Date.now();save();refreshChatMood(id);}
//@@ private
    const _lifeNoteDraft=lifeNoteReplyDraft(content,c,_userText,'wechat');content=lifeNoteStripModelTags(content);if(!_rawOutput)content=normalizeHiddenThoughtFormats(content);if(_naturalOn&&S.settings.showMoodTag!==false&&String(content||'').trim()&&!wechatInnerThoughtValue(content)){c.innerThoughtMissingAt=Date.now();save();refreshChatMood(id);}
//@@ end
//@@ web
    if(/[\[【]\s*拍一拍\s*[\]】]/.test(String(content||'')))_replyAuditPartial=true;content=String(content||'').replace(/[\[【]\s*拍一拍\s*[\]】]/g,'');dialogueEmotionOnReply(c,content,_userText);
    if(_wxLoginCompletion){const before=content;content=wxLoginCompletionVisibleContent(content);if(roleInterceptDiagnosticComparable(before,false)!==roleInterceptDiagnosticComparable(content,false))_replyAuditPartial=true;}else content=routePhoneInspectionTags(content,c,_userText);
    if(_rawOutput){const decision=await smartHomeRoleFinalize(content,c,_userText,async()=>content);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(decision.matched){roleInterceptDiagnosticAction(_replyActionOutcome,decision.verified);content=smartHomeRoleStripTags(content);}}
//@@ private
    content=String(content||'').replace(/[\[【]\s*拍一拍\s*[\]】]/g,'');dialogueEmotionOnReply(c,content,_userText);
    content=_wxLoginCompletion?wxLoginCompletionVisibleContent(content):routePhoneInspectionTags(content,c,_userText);
    if(_rawOutput){const decision=await smartHomeRoleFinalize(content,c,_userText,async()=>content);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(decision.matched){if(typeof _replyActionOutcome!=='undefined')roleInterceptDiagnosticAction(_replyActionOutcome,decision.verified);content=smartHomeRoleStripTags(content);}}
//@@ end
    const _statedPwd=(content.match(/(?:密码|password|密碼)\D{0,8}(\d{4})/i)||[])[1]||null;
    const _appControlTags=[];content=roleJailTakeTags(content,_appControlTags);content=roleActionEnvelopeContent(content).replace(/[\[【]\s*(?:锁定|上锁|解锁)\s*[|｜:：]\s*[^\]】]*[\]】]/g,t=>{_appControlTags.push(t);return '';});const _appControlMessageIds=new Set(msgs(id).map(m=>m.id));
//@@ web
    content=applyControlTags(content,c,id,_statedPwd,_userText,_replyActionOutcome);content=applyGroupUnmuteTag(content,c);if(typeof relConsumeTags==='function')content=relConsumeTags(content,c);
    content=applyGrudgeTags(content,c,_replyActionOutcome);content=applyStarTags(content,_replyActionOutcome);content=cohabConsumeOnlineState(content,c,id,{userText:_userText,audit:_replyActionOutcome});
    bubbleNaturalRequest(_userText,c);content=applyBubbleTags(content,c,_replyActionOutcome);if(!_rawOutput)content=await ensureRequestedPhotoCaptionMoment(content,c,_userText);if(!_rawOutput)content=await ensureRequestedDouyin(content,c,_userText);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=_gameEndChat&&note.includes('本次仅重试一次')?gomokuRetryText(content):content=consumeMomentCommands(content,c,{toast:true,userText:_userText,preserveText:_rawOutput},_replyActionOutcome);content=consumeDouyinCommands(content,c,{toast:true,userText:_userText,preserveText:_rawOutput},_replyActionOutcome);content=consumeDouyinUngag(content,c,_replyActionOutcome);content=await coupleAlbumConsumeSaveTag(content,c,_replyActionOutcome,note?'':_userText);if(!_rawOutput)content=forceRequestedVoiceReply(content,_voiceRequired?_userText:'',c);if(_replyActionOutcome.handled)_replyAuditHandled=true;if(_replyActionOutcome.failed)_replyAuditPartial=true;
//@@ private
    content=applyControlTags(content,c,id,_statedPwd,_userText);content=applyGroupUnmuteTag(content,c);if(typeof relConsumeTags==='function')content=relConsumeTags(content,c);
    content=applyGrudgeTags(content,c);content=applyStarTags(content);content=cohabConsumeOnlineState(content,c,id,{userText:_userText});
    bubbleNaturalRequest(_userText,c);content=applyBubbleTags(content,c);if(!_rawOutput)content=await ensureRequestedPhotoCaptionMoment(content,c,_userText);if(!_rawOutput)content=await ensureRequestedDouyin(content,c,_userText);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=consumeMomentCommands(content,c,{toast:true,userText:_userText,preserveText:_rawOutput});content=consumeDouyinCommands(content,c,{toast:true,userText:_userText,preserveText:_rawOutput});content=consumeDouyinUngag(content,c,null);content=await coupleAlbumConsumeSaveTag(content,c,null,note?'':_userText);if(!_rawOutput)content=forceRequestedVoiceReply(content,_voiceRequired?_userText:'',c);
//@@ end
    if(/拉黑|加回|删了你|删除你|拉进黑名单|原谅你/.test(content)&&!/报备|别的微信号|加了你|加你、|有人加|有别人加/.test(note||''))applyBlockIntent(content,c,id);

//@@ web
    if(!_rawOutput&&!_wxLoginCompletion){const _nativeInspectionQueued=maybeSpyIntent(content,c,id,_lu,{nativeOnly:true,immediate:true,suppressInitial:true});if(_nativeInspectionQueued){roleInterceptDiagnosticTurnSelect(_replyAudit,content);_replyAuditPartial=!!roleInterceptDiagnosticComparable(content,true);_replyAuditHandled=true;_replyAuditFinal=content;if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}else{const _phoneGuard=guardUnverifiedRolePhoneReply(content,note);content=_phoneGuard.content;if(_phoneGuard.focus){if(queueNativeInspection(id,_lu,_phoneGuard.focus,{bySheTold:true,suppressInitial:true,immediate:true,forceResult:true})){roleInterceptDiagnosticTurnSelect(_replyAudit,content);_replyAuditPartial=!!roleInterceptDiagnosticComparable(content,true);_replyAuditHandled=true;_replyAuditFinal=content;if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}}else maybeSpyIntent(content,c,id,_lu);}}
//@@ private
    if(!_rawOutput&&!_wxLoginCompletion){const _nativeInspectionQueued=maybeSpyIntent(content,c,id,_lu,{nativeOnly:true,immediate:true,suppressInitial:true});if(_nativeInspectionQueued){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}else{const _phoneGuard=guardUnverifiedRolePhoneReply(content,note);content=_phoneGuard.content;if(_phoneGuard.focus){if(queueNativeInspection(id,_lu,_phoneGuard.focus,{bySheTold:true,suppressInitial:true,immediate:true,forceResult:true})){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}}else maybeSpyIntent(content,c,id,_lu);}}
//@@ end
    maybeAffectionShift(id,c,_lu,content);
    maybeCollarIntent(content,c);maybeGrudgeResolve(content,c,id);
    // [来电|语音/视频] 容错：哪怕模型把它写在句子中间(不是单独一行)，也照样触发来电、并从文字里抹掉，别漏成文字
    content=content.replace(/[\[【]\s*来电\s*[\|｜]\s*(语音|视频)\s*[\]】]/g,(m,k)=>{_queueReplyIncoming(k==='视频'?'video':'voice');return '';});
//@@ web
    content=content.replace(/[\[【]\s*五子棋\s*[\]】]/g,'\n[五子棋]\n');
//@@ private
//@@ end
    // [同意游戏]/[拒绝游戏]：哪怕写在句中也照样落地，并从文字里抹掉
//@@ web
    content=content.replace(/[\[【]\s*(同意游戏|拒绝游戏)\s*[\]】]/g,(m,act)=>{const ok=act==='同意游戏'?(roleGameAcceptOrReinvite(id,'')===true):(gameInviteDecide(id,false)===true);if(ok)_replyAuditHandled=true;else _replyAuditPartial=true;return '';});
    content=content.replace(/[\[【]\s*(?:接受|同意)(?:了)?(?:你的)?游戏邀请\s*(?:[|｜:：]\s*([^\]】]+))?\s*[\]】]/g,(m,label)=>{if(roleGameAcceptOrReinvite(id,label||''))_replyAuditHandled=true;else _replyAuditPartial=true;return '';});
    content=content.replace(/[\[【]\s*(?:已)?(?:发送|发出)(?:了)?游戏邀请\s*(?:[|｜:：]\s*([^\]】]+))\s*[\]】]/g,(m,label)=>{const kind=gameKindFromLabel(label);if(kind&&roleGameInvite(id,kind))_replyAuditHandled=true;else _replyAuditPartial=true;return '';});
//@@ private
    content=content.replace(/[\[【]\s*(同意游戏|拒绝游戏)\s*[\]】]/g,(m,act)=>{if(act==='同意游戏')roleGameAcceptOrReinvite(id,'');else gameInviteDecide(id,false);return '';});
    content=content.replace(/[\[【]\s*(?:接受|同意)(?:了)?(?:你的)?游戏邀请\s*(?:[|｜:：]\s*([^\]】]+))?\s*[\]】]/g,(m,label)=>{roleGameAcceptOrReinvite(id,label||'');return '';});
    content=content.replace(/[\[【]\s*(?:已)?(?:发送|发出)(?:了)?游戏邀请\s*(?:[|｜:：]\s*([^\]】]+))\s*[\]】]/g,(m,label)=>{const kind=gameKindFromLabel(label);if(kind)roleGameInvite(id,kind);return '';});
//@@ end
    // 他凭心情改【自己在你通讯录里的备注名】增加趣味（改不改看他心情）
//@@ web
    content=content.replace(/[\[【]\s*改备注\s*[\|｜:：]\s*([^\]】]{1,16})[\]】]/g,(m,nn)=>{const nv=(nn||'').trim(),ok=Date.now()-(c._remarkAt||0)>2.5*86400000&&roleRemarkApply(c,nv);if(ok){_replyAuditHandled=true;save();toast('ta把自己的备注改成了「'+nv+'」');if(cur().p==='wechat'||cur().p==='chat')setTimeout(render,60);}else _replyAuditPartial=true;return '';});
//@@ private
    content=content.replace(/[\[【]\s*改备注\s*[\|｜:：]\s*([^\]】]{1,16})[\]】]/g,(m,nn)=>{const nv=(nn||'').trim();if(Date.now()-(c._remarkAt||0)>2.5*86400000&&roleRemarkApply(c,nv)){save();toast('ta把自己的备注改成了「'+nv+'」');if(cur().p==='wechat'||cur().p==='chat')setTimeout(render,60);}return '';});
//@@ end
    // 他把头像换成你刚发的那张图（你发图后让他换头像）
//@@ web
    content=content.replace(/[\[【]\s*换头像\s*[\]】]/g,()=>{const im=[...msgs(id)].reverse().find(x=>x.role==='user'&&x.type==='image'&&x.src);if(im){_replyAuditHandled=true;c.avatar=im.src;save();if(c.proactive&&c.proactive.serverPush)roleServerPushSync(c,true);toast('ta把头像换成了你发的图');if(cur().p==='chat'||cur().p==='wechat')setTimeout(render,60);}else _replyAuditPartial=true;return '';});
//@@ private
    content=content.replace(/[\[【]\s*换头像\s*[\]】]/g,()=>{const im=[...msgs(id)].reverse().find(x=>x.role==='user'&&x.type==='image'&&x.src);if(im){c.avatar=im.src;save();if(c.proactive&&c.proactive.serverPush)roleServerPushSync(c,true);toast('ta把头像换成了你发的图');if(cur().p==='chat'||cur().p==='wechat')setTimeout(render,60);}return '';});
//@@ end
    // 他删掉自己微信里的某个好友（你点名让他删/他自己想删）：查他手机、登他微信里都不再有这个人
//@@ web
    content=content.replace(/[\[【]\s*删我好友\s*[\|｜:：]\s*([^\]】]{1,20})[\]】]/g,(m,nn)=>{if(charDelOwnFriend(c,(nn||'').trim()))_replyAuditHandled=true;else _replyAuditPartial=true;return '';});
//@@ private
    content=content.replace(/[\[【]\s*删我好友\s*[\|｜:：]\s*([^\]】]{1,20})[\]】]/g,(m,nn)=>{charDelOwnFriend(c,(nn||'').trim());return '';});
//@@ end
    // 他主动订机票来见你（惊喜）：生成一张登机牌卡片通知你
    let _flightBookingFailed=false,_flightFailureInfo='';const _bookingBeforeIds=new Set(msgs(id).map(m=>m.id));
    if(typeof NorthConcertBooking!=='undefined')content=NorthConcertBooking.consume(content,c,ok=>{if(ok)_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;}});
    if(typeof NorthTravelTaxi!=='undefined'){const taxiDraft=content;content=await NorthTravelTaxi.prepare(content,c,prompt=>chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:taxiDraft},{role:'user',content:prompt},_pin],_repairMd));if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl)||(replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id))))return;}
    if(typeof NorthTravelTaxi!=='undefined')content=NorthTravelTaxi.consume(content,c,ok=>{if(ok)_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;}});
    if(typeof NorthTrainBooking!=='undefined')content=NorthTrainBooking.consume(content,c,ok=>{if(ok)_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;}});
    if(typeof NorthFlightBooking!=='undefined')content=NorthFlightBooking.consume(content,c,ok=>{if(ok)_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;_flightFailureInfo=typeof NorthFlightBooking.failureReason==='function'?NorthFlightBooking.failureReason():'';}});
    content=content.replace(/[\[【]\s*订票\s*[\|｜:：]\s*([^\|｜\]】]{1,12})\s*[\|｜:：]\s*([^\]】]{1,20})[\]】]/g,(m,city,date)=>{if(tvCharBook(c,(city||'').trim(),(date||'').trim()))_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;}return '';});
    // 他送你一趟独自旅行（不是见面）：生成登机牌卡片通知你
    content=content.replace(/[\[【]\s*送票\s*[\|｜:：]\s*([^\|｜\]】]{1,12})\s*[\|｜:：]\s*([^\]】]{1,20})[\]】]/g,(m,city,date)=>{if(tvCharGift(c,(city||'').trim(),(date||'').trim()))_replyAuditHandled=true;else {_replyAuditPartial=true;_flightBookingFailed=true;}return '';});
//@@ web
    if(_flightBookingFailed){const receipts=msgs(id).filter(m=>!_bookingBeforeIds.has(m.id)&&m.role==='assistant'&&(m.trip||m.hotel||m.type==='ticket')).map(m=>msgToText(m)).join('\n'),failure=_flightFailureInfo;let explanation='';try{explanation=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:String(content||'')},{role:'system',content:'这轮至少一项行程预订未成功，不能把口头承诺说成已经付款或出票。失败详情：'+(failure||'预订未通过校验，没有生成该项订单')+'。本轮已经生成的真实回执：'+(receipts||'没有新回执')+'。只用你本人的性格和口吻简短说明未成功的那项，必要时询问日期或核对角色自己的余额。已有成功回执不能否认或重新下单。不得输出任何执行、购买、查询标签；'+(_md.wechatThoughtOff?'禁止输出内心标签。':'首行必须单独写一条内心标签。')+'不要解释系统规则。'},_pin],Object.assign({},_repairMd,{max:600,timeout:60000}));}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=roleActionEnvelopeContent(explanation).replace(/[\[【]\s*(?!(?:内心|心情)\s*[|｜:：])[^\]】\n]+[\]】]/g,'').trim();const _bookingClaim=content.replace(/[\[【]\s*(?:内心|心情)\s*[|｜:：][^\]】]*[\]】]/g,'').split(/[。！？!?\n]/).some(cl=>/(?:订好|订成|出票成功|成功出票|已经.{0,4}(?:出票|付款)|买好)/.test(cl)&&!/(?:没|未|无法|不能|不成功|失败)/.test(cl));if(!receipts&&_bookingClaim)content='';if(!content.replace(/[\[【]\s*(?:内心|心情)\s*[|｜:：][^\]】]*[\]】]/g,'').trim()){pushMsg(id,{id:uid(),role:'system',type:'sys',content:'行程预订未成功：'+(failure||'请检查城市、日期和角色余额')+'。已生成的订单以回执卡为准，本次未成功的项目没有新订单。',time:Date.now()});_replyAuditHandled=true;}}
//@@ private
    if(_flightBookingFailed){const receipts=msgs(id).filter(m=>!_bookingBeforeIds.has(m.id)&&m.role==='assistant'&&(m.trip||m.hotel||m.type==='ticket')).map(m=>msgToText(m)).join('\n'),failure=_flightFailureInfo;let explanation='';try{explanation=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:String(content||'')},{role:'system',content:'这轮至少一项行程预订未成功，不能把口头承诺说成已经付款或出票。失败详情：'+(failure||'预订未通过校验，没有生成该项订单')+'。本轮已经生成的真实回执：'+(receipts||'没有新回执')+'。只用你本人的性格和口吻简短说明未成功的那项，必要时询问日期或核对角色自己的余额。已有成功回执不能否认或重新下单。不得输出任何执行、购买、查询标签；最多附一条内心标签。不要解释系统规则。'},_pin],Object.assign({},_repairMd,{max:600,timeout:60000}));}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=roleActionEnvelopeContent(explanation).replace(/[\[【]\s*(?!(?:内心|心情)\s*[|｜:：])[^\]】\n]+[\]】]/g,'').trim();const _bookingClaim=content.replace(/[\[【]\s*(?:内心|心情)\s*[|｜:：][^\]】]*[\]】]/g,'').split(/[。！？!?\n]/).some(cl=>/(?:订好|订成|出票成功|成功出票|已经.{0,4}(?:出票|付款)|买好)/.test(cl)&&!/(?:没|未|无法|不能|不成功|失败)/.test(cl));if(!receipts&&_bookingClaim)content='';if(!content.replace(/[\[【]\s*(?:内心|心情)\s*[|｜:：][^\]】]*[\]】]/g,'').trim()){pushMsg(id,{id:uid(),role:'system',type:'sys',content:'行程预订未成功：'+(failure||'请检查城市、日期和角色余额')+'。已生成的订单以回执卡为准，本次未成功的项目没有新订单。',time:Date.now()});_replyAuditHandled=true;}}
//@@ end
    // 他主动订酒店：生成紧凑确认卡，完整内容在卡片详情里查看
    if(typeof NorthTravelOrders!=='undefined')content=NorthTravelOrders.consume(content,c,ok=>{if(ok)_replyAuditHandled=true;else _replyAuditPartial=true;});
    content=tvHotelConsumeBookingTags(content,c,ok=>{if(ok)_replyAuditHandled=true;else _replyAuditPartial=true;});
    if(!_naturalOn)syncVisibleMood(c);
    const askedN=explicitReplyCount(_lu&&msgToText(_lu));
    const comfortN=userNeedsComfortText(_lu&&msgToText(_lu));
    let cap=Math.max(1,+c.msgMax||4);
    if(askedN)cap=Math.min(10,Math.max(cap,askedN));
    else if(comfortN)cap=Math.max(cap,Math.min(6,Math.max(3,+c.msgMax||4)));
    if(!_initiativeNoImage&&note&&/【本轮允许主动照片】/.test(note)&&!initiativePhotoCaptionOk(note,content))_initiativeNoImage=true;
    if(!_rawOutput){const _timeNow=Date.now(),_timeIssue=roleTimeClaimIssue(content,c,_timeNow);if(_timeIssue){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:roleTimeRepairPrompt(c,_timeIssue,_timeNow)},{role:'system',content:personaPin(c)+roleReplyClockPin(_timeNow)}],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=fix&&!roleTimeClaimIssue(fix,c,_timeNow)?fix:'';}}
    if(!_rawOutput){const _timeNow=Date.now(),_mealIssue=recentMealProgressIssue(c,content,_timeNow);if(_mealIssue){let fix='';try{fix=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:recentMealProgressRepairPrompt(c,_mealIssue,_timeNow)},{role:'system',content:personaPin(c)+recentMealProgressPrompt(c,_timeNow)}],_repairMd);}catch(_){}if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=fix&&!recentMealProgressIssue(c,fix,_timeNow)?fix:'';}}
//@@ web
    if(wechatReasoningLeak(content)||(!_rawOutput&&wechatRoleDrift(content))){_replyAuditPartial=!!String(content||'').trim();content='';}roleInterceptDiagnosticTurnSelect(_replyAudit,content);if(!_rawOutput)content=refreshDirectClockReply(content,_userText,Date.now());
//@@ private
    if(wechatReasoningLeak(content))content='';if(!_rawOutput)content=refreshDirectClockReply(content,_userText,Date.now());
    const _robotFaceResult=typeof robotFaceExtract==='function'?robotFaceExtract(content):{text:content,emotion:null};content=_robotFaceResult.text;
//@@ end
    if(nativeInspectionPending(_lu,id)){if(typingEl&&typingEl.isConnected)typingEl.remove();return true;}/* 同一条消息若刚发起真实读取，等待读取结果；否则普通回复照常落地。 */
    const _deliveryPendingUserText=deliveryPendingUserTurnText(id,replyAccount,_userText),_deliveryCurrentUserTurn=!!(_lu&&_lu.id&&_deliveryPendingUserText&&replyPendingUserText(id,replyAccount)),_deliveryActionMeta={structuredModelAction:true,allowNewTask:_deliveryCurrentUserTurn,accountId:String(replyAccount||''),sessionId:String(accountMessageKey(id,replyAccount)||''),turnId:String(_lu&&_lu.id||replyToken||''),messageId:String(_lu&&_lu.id||''),modelReplyId:String(replyToken||''),channel:'chat',userText:_deliveryPendingUserText};
    if(typeof deliveryConsumeMemoryTags==='function')content=deliveryConsumeMemoryTags(content,c,_deliveryActionMeta);else content=String(content||'').replace(/[\[【]\s*外卖记忆\s*[|｜:：][^\]】]*[\]】]/g,'');
    if(typeof deliveryCaptureClarificationCandidates==='function')deliveryCaptureClarificationCandidates(id,content,_deliveryActionMeta);
    content=deliveryIsolateStructuredActions(content);
    let _deliveryActionFallbackHandled=false;if(_deliveryCurrentUserTurn&&!/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(content)&&typeof deliveryTryClarificationFallback==='function'&&typeof deliveryRolePreludeAllowed==='function'&&String(content||'').split(/\r?\n/).some(x=>deliveryRolePreludeAllowed(x))){const _fallbackRun=deliveryTryClarificationFallback(id,_deliveryPendingUserText,_deliveryActionMeta);_deliveryActionFallbackHandled=!!_fallbackRun;if(_fallbackRun&&typeof _fallbackRun.catch==='function')_fallbackRun.catch(()=>{});}
    if(!_rawOutput&&_deliveryCurrentUserTurn&&!_deliveryActionFallbackHandled&&!/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(content)&&typeof deliveryTryExplicitApprovalFallback==='function'){const _directRun=deliveryTryExplicitApprovalFallback(id,_deliveryPendingUserText,content,_deliveryActionMeta);_deliveryActionFallbackHandled=!!_directRun;if(_directRun&&typeof _directRun.catch==='function')_directRun.catch(()=>{});}
//@@ web
    if(!_rawOutput&&_deliveryCurrentUserTurn&&!_deliveryActionFallbackHandled&&!/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(content)&&typeof deliveryMissingActionRepairPrompt==='function'){
//@@ private
    if((!_rawOutput||typeof deliveryCurrentKfcChoiceCommitted==='function'&&deliveryCurrentKfcChoiceCommitted(c,_deliveryPendingUserText,content))&&_deliveryCurrentUserTurn&&!_deliveryActionFallbackHandled&&!/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(content)&&typeof deliveryMissingActionRepairPrompt==='function'){
//@@ end
      const _deliveryRepairPrompt=deliveryMissingActionRepairPrompt(id,_deliveryPendingUserText,content,_deliveryActionMeta);
      if(_deliveryRepairPrompt){
        let _deliveryRepair='';
        try{_deliveryRepair=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:String(content||'')},{role:'user',content:_deliveryRepairPrompt},_pin],Object.assign({},_md,{roleInterceptAudit:null,roleInterceptPurpose:'delivery-action'}));}catch(_){}
        if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
        let _deliveryRepairActions=deliveryStructuredActionTags(_deliveryRepair).filter(x=>x.kind==='真实外卖');
        let _deliveryRetryPrompt='';
        if(_deliveryRepairActions.length!==1&&typeof deliveryMissingActionRetryPrompt==='function')_deliveryRetryPrompt=deliveryMissingActionRetryPrompt(id,_deliveryPendingUserText,content,_deliveryRepair,_deliveryActionMeta);
        if(_deliveryRepairActions.length!==1&&_deliveryRetryPrompt){
          let _deliveryStrictRepair='';
          try{_deliveryStrictRepair=await chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content:String(content||'')},{role:'assistant',content:String(_deliveryRepair||'[没有生成有效外卖动作]')},{role:'user',content:_deliveryRetryPrompt},_pin],Object.assign({},_md,{roleInterceptAudit:null,roleInterceptPurpose:'delivery-action-retry'}));}catch(_){}
          if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
          const _deliveryStrictRepairActions=deliveryStructuredActionTags(_deliveryStrictRepair).filter(x=>x.kind==='真实外卖');
          if(_deliveryStrictRepairActions.length===1)_deliveryRepairActions=_deliveryStrictRepairActions;
        }
        if(_deliveryRepairActions.length===1){const _deliveryRepairBody=_deliveryRepairActions[0].body;if(_deliveryRepairBody){content=String(content||'').trim()+'\n[真实外卖|'+_deliveryRepairBody.trim()+']';_deliveryActionFallbackHandled=true;}}
        else if(_deliveryRetryPrompt&&typeof deliveryReportActionRepairFailure==='function')deliveryReportActionRepairFailure(id,_deliveryPendingUserText,content,_deliveryActionMeta);
      }
    }
    if(_webShare&&String(content||'').trim()){replyHandoffPush(_handoffTurn,msgs(id),_webShare);notifyIncoming(c,_webShare);save();refreshChatMessages(id);_webShare=null;}
    content=typeof deskPetConsume==='function'?deskPetConsume(content,c):content;content=typeof familyRoleConsume==='function'?await familyRoleConsume(content,c):content;
    _deliveryActionMeta.northCurrentRequest=_deliveryCurrentUserTurn||!note||!!(replyOptions&&replyOptions.reopenCompleted);if(_appFoodRequest){_deliveryActionMeta.northRequestKey=_appFoodRequest.anchorId;_deliveryActionMeta.northUserRequest=_appFoodRequest.text;if(typeof _appFoodRequest.actualText==='string')_deliveryActionMeta.northActualUserText=_appFoodRequest.actualText;}if(_appShopLookup){_deliveryActionMeta.northShopFacts=_appShopLookup.prompt;if(_appShopLookup.shops&&_appShopLookup.shops.length)_deliveryActionMeta.northCatalogOnly=true;}
    if(typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.ensureAction==='function')content=await NorthMarketBusiness.ensureAction(c,content,_userText,_deliveryActionMeta);
    if(typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.filterClaims==='function')content=NorthMarketBusiness.filterClaims(c,content);
    if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
    const _playerCalendarResult=await calPlayerConsume(content,c,replyToken);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=_playerCalendarResult.text;if(_playerCalendarResult.changed)_replyAuditHandled=true;const _roleCalendarResult=await roleCalConsume(content,c,replyToken);if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;content=_roleCalendarResult.text.replace(/\[日程受邀提醒作用域\|[^\]]*\]/g,'');if(_roleCalendarResult.changed)_replyAuditHandled=true;
    content=roleSongAttachPlan(content,id,_roleSongPlan);
    const _drawPlan=roleDrawingExtract(content);content=_drawPlan.text;
    const _codePlan=codeTaskExtract(content);content=_codePlan.text;
    const _dialParts=wechatDialClaimParts(content);
    let _unverifiedDialClaim=false;
    if(_dialParts.some(part=>part.dialing)){
      if(!_replyDeferredIncoming.length&&_explicitCallTurn&&!/(?:一会儿?|等下|待会儿?)(?:再|给我|打|拨|来)/.test(_callRequestText)&&replyPendingUserText(id,replyAccount)===_pendingCallUserTurn){
        _queueReplyIncoming(_requestedCallKind);
      }
      const started=_replyDeferredIncoming.length&&await _replyDeferredIncoming[0];
      if(replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;
      const ringing=_call&&_call.id===id&&_call.accountId===replyAccount&&_call.state==='incoming'&&_call.presented;
      if(!started&&(!ringing||_explicitCallTurn&&_call.kind!==_requestedCallKind)){
        content=_dialParts.filter(part=>!part.dialing).map(part=>part.text).join('').trim();
        _unverifiedDialClaim=true;
      }
    }
//@@ web
    const _replyCandidate=String(content||'').trim(),_realDeliveryCommandTurn=typeof deliveryRealEnabled==='function'&&deliveryRealEnabled()&&/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(_replyCandidate),_roleFiles=roleFileExtract(content),lines=(content=normalizeStickerTags(_roleFiles.text).replace(/(\[表情\|[^\]]*\])/g,'\n$1\n'),_rawOutput&&typeof roleVoiceEnvelope==='function'&&(content=roleVoiceEnvelope(content,'chat')),(typeof mergePhotoIntroLines==='function'?mergePhotoIntroLines:(x=>x))(_rawOutput?modelUnfilteredLines(content):splitChatBubbles(content,30)));_replyAuditFinal=_replyCandidate;if(splitChatBubbles(content,60).length>lines.length)_replyAuditPartial=true;let got=false;let txtN=0;let diceUsed=false;let pendQuote=null;let photoTail=0;let _realDeliveryCommandSeen=false;let _realDeliveryPreludeShown=false;
//@@ private
    const _replyCandidate=String(content||'').trim(),_realDeliveryCommandTurn=typeof deliveryRealEnabled==='function'&&deliveryRealEnabled()&&/[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(_replyCandidate),_roleFiles=roleFileExtract(content),lines=(content=normalizeStickerTags(_roleFiles.text).replace(/(\[表情\|[^\]]*\])/g,'\n$1\n'),(typeof mergePhotoIntroLines==='function'?mergePhotoIntroLines:(x=>x))(_rawOutput?modelUnfilteredLines(content):splitChatBubbles(content,30)));let got=false;let txtN=0;let diceUsed=false;let pendQuote=null;let photoTail=0;let _realDeliveryCommandSeen=false;let _realDeliveryPreludeShown=false;
//@@ end
    let _roleSongSent=false;
    for(let i=0;i<lines.length;i++){
//@@ web
      let line=_rawOutput?(typeof rawPhotoLine==='function'?rawPhotoLine(lines[i]):lines[i]):cleanRolePunct(normalizeImageLine(normTag(lines[i]))),hiddenThoughtTags=[...String(line||'').matchAll(/[\[【]\s*(内心|心情(?!值))\s*(?:[|｜:：]\s*)?([^\]】]*)\s*[\]】]/g)],hadHiddenThought=hiddenThoughtTags.length>0,hiddenThoughtFailed=hiddenThoughtTags.some(match=>(!_naturalOn&&match[1]!=='心情')||!String(match[2]||'').trim());line=_rawOutput?modelUnfilteredThoughtTags(line,c):stripHiddenThoughtTags(line,c);if(hadHiddenThought){save();if(hiddenThoughtFailed)_replyAuditPartial=true;else _replyAuditHandled=true;}if(!line)continue;if(_rawOutput){const _tagOnly=String(line).trim();if(!_tagOnly)continue;/* 原文模式也要执行控制指令：只把整行就是一个方括号标签的行去空格并规整，普通文字保持原样。 */if(/^\[[^\[\]\r\n]*\]$/.test(_tagOnly))line=normTag(_tagOnly);}
//@@ private
      let line=_rawOutput?(typeof rawPhotoLine==='function'?rawPhotoLine(lines[i]):lines[i]):cleanRolePunct(normalizeImageLine(normTag(lines[i]))),hiddenThoughtTags=[...String(line||'').matchAll(/[\[【]\s*(内心|心情(?!值))\s*(?:[|｜:：]\s*)?([^\]】]*)\s*[\]】]/g)],hadHiddenThought=hiddenThoughtTags.length>0,hiddenThoughtFailed=hiddenThoughtTags.some(match=>match[1]!==(_naturalOn?'内心':'心情')||!String(match[2]||'').trim());line=_rawOutput?modelUnfilteredThoughtTags(line,c):stripHiddenThoughtTags(line,c);if(hadHiddenThought){save();if(hiddenThoughtFailed)_replyAuditPartial=true;else _replyAuditHandled=true;}if(!line)continue;if(_rawOutput){const _tagOnly=String(line).trim();if(!_tagOnly)continue;/* 原文模式也要执行控制指令：只把整行就是一个方括号标签的行去空格并规整，普通文字保持原样。 */if(/^\[[^\[\]\r\n]*\]$/.test(_tagOnly))line=normTag(_tagOnly);}
//@@ end
      if(!_rawOutput&&_initiativeNoImage&&/^[\[【]\s*(?:图片|照片|自拍)(?:\s*[|｜:：]|\s*[\]】])/.test(line)){photoTail=3;_replyAuditPartial=true;continue;}
      if(!_rawOutput&&_initiativeNoLocation&&/^[\[【]\s*位置(?:\s*[|｜:：]|\s*[\]】])/.test(line)){_replyAuditPartial=true;continue;}
      if(!_rawOutput&&photoTail>0&&isPhotoPromptFragment(line)){photoTail--;_replyAuditPartial=true;continue;}
      if(/^\[联网\|/.test(line)){_replyAuditPartial=true;continue;}/* 联网已在上方执行并以结果卡片发出，标签本身永远不显示。 */
      const mt0=parseMomentCommandLine(line);if(mt0!=null){if(!mt0||!postRoleMoment(c,mt0,{toast:true,userText:_userText,preserveText:_rawOutput}))_replyAuditPartial=true;continue;}
      if(!_rawOutput&&/^\[\s*(锁定|上锁|解锁|禁言|解禁|限时|加时|记仇|消气|重点|取消重点|扣款|扣光|没收零花|清空零花|冻结亲属卡|解冻亲属卡|关小黑屋|禁闭|放出|放出来|放行|原谅|突脸|选择|改日记密码|改密码|改备注|登录微信|删好友|删我好友|群昵称|叫车查询|叫车|订演唱会查询|订演唱会|订火车票查询|订火车票|订机票查询|订机票|订票|送票|订酒店|换头像|发朋友圈|发推|发抖音|对Ta说|挂项圈|换项圈|改项圈|戴项圈|套项圈|摘项圈|取项圈|解项圈|去项圈|卸项圈|替发朋友圈|批准|驳回|同意游戏|拒绝游戏|换气泡|外卖记忆)\s*[|｜:：\]]/.test(line)){_replyAuditPartial=true;continue;}/* 走到这里说明标签没有被前面的真实执行器消费。 */
      if(!_rawOutput&&(/^\s*[🔒🔓🔇🔊🔕]/.test(line)||/^\s*(?:ta|TA|他|她)(把你|锁了你|禁言了你|解除了你|解禁了你|解锁了你)/.test(line))){_replyAuditPartial=true;continue;}
      if(!_rawOutput&&isRefusal(line)){_replyAuditPartial=true;continue;}
      let mm=line.match(/^\[内心\|([^\]]*)\]$/);if(mm){if(_naturalOn&&setNaturalInnerThought(c,mm[1])){_replyAuditHandled=true;save();}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[心情\|([^\]]*)\]$/);if(mm){if(!_naturalOn&&String(mm[1]||'').trim()){c.mood=moodInnerMonologue(c,honestMoodText(c,mm[1]));_replyAuditHandled=true;save();}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[心情值\|([+\-]?\d{1,3})\]$/);if(mm){if(adjMood(id,parseInt(mm[1],10)||0))_replyAuditHandled=true;else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[记住\|([^\]]*)\]$/);if(mm){const mv=roleMemoryPerspectiveText(c,mm[1]),mr=rememberFromConversation(c,mm[1],_userText,content,{rolePerspective:true});if(mr!=='none'&&mr!=='quota'){_replyAuditHandled=true;save();if(mr==='added'||mr==='replaced')toast((mr==='replaced'?'已更新记忆：':'已记住：')+mv.slice(0,12));else if(mr==='conflict')toast('发现新旧信息不同，下轮会先向你确认');}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[闹钟\|([0-9]{1,2}:[0-9]{2})\|?([^\]]*)\]$/);if(mm){if(addAlarm(c.id,mm[1],mm[2]||'起床'))_replyAuditHandled=true;else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[婚礼日程\|(\d{4}-\d{2}-\d{2})(?:\|((?:[01]\d|2[0-3]):[0-5]\d))?\]$/);if(mm){_replyAuditPartial=true;continue;}
      mm=line.match(/^\[发朋友圈\|([^\]]*)\]$/);if(mm){if(postRoleMoment(c,mm[1],{toast:true,userText:_userText,preserveText:_rawOutput}))_replyAuditHandled=true;else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[发推\|([^\]]*)\]$/);if(mm){if(publishRoleTweet(c,mm[1],{toast:true}))_replyAuditHandled=true;else _replyAuditPartial=true;continue;}
      if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.noteValid(note)||typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note))){_replyAuditPartial=true;break;}
//@@ web
      await sleep(got?roleMessageGap(line):0);
      if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.noteValid(note)||typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note))){_replyAuditPartial=true;break;}
      if(offlineReplyBlocked(replyIntent,id)){_replyAuditPartial=true;break;}
      if(wxLoginBlockReply(id,note)){_replyAuditPartial=true;break;}/* 回复生成到一半时若角色开始登录，也立刻停止继续发 */
//@@ private
      await sleep(got?roleMessageGap(line,id):0);
      if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)))break;
      if(offlineReplyBlocked(replyIntent,id))break;
      if(wxLoginBlockReply(id,note))break;/* 回复生成到一半时若角色开始登录，也立刻停止继续发 */
//@@ end
      const _songTag=line.match(/^\[唱歌\|([^\]\n]+)\]$/);if(_songTag){if(_roleSongSent){_replyAuditPartial=true;continue;}const songLive=()=>!replyStale(id,replyToken,replyAccount)&&actId()===replyAccount&&(!_roleSongPlan||roleSongRequestPlanValid(id,_roleSongPlan))&&(!note||typeof rolePreciseTimeNoteValid!=='function'||rolePreciseTimeNoteValid(note,id));try{const vm=await roleSongVoiceMessage(id,_songTag[1],songLive);if(!vm||!songLive())continue;replyHandoffPush(_handoffTurn,msgs(id),vm);lifeNoteCommitReply(_lifeNoteDraft,vm.content);wechatTailJournalWrite(id,replyAccount);notifyIncoming(c,vm);save();_roleSongSent=true;_replyAuditHandled=true;got++;if(cur().p==='chat'&&cur().id===id){appendChatMessageHTML(id,c,vm,{replaceTyping:true});typingEl=null;}}catch(e){_replyAuditPartial=true;toast(e.message||'演唱音频暂时不可用');}continue;}
      const _realDeliveryTag=/^[\[【]\s*(?:真实外卖|点外卖)\s*[|｜:：]/.test(line);
//@@ web
      if(!_rawOutput&&_realDeliveryCommandTurn&&!_realDeliveryTag){const _safeDeliveryPrelude=!_realDeliveryCommandSeen&&!_realDeliveryPreludeShown&&typeof deliveryRolePreludeAllowed==='function'&&deliveryRolePreludeAllowed(line);if(!_safeDeliveryPrelude){_replyAuditPartial=true;continue;}_realDeliveryPreludeShown=true;}/* 只保留当前真实模型在动作前生成的一句角色开场白；其余中途文字仍隐藏。 */
//@@ private
      if(!_rawOutput&&_realDeliveryCommandTurn&&!_realDeliveryTag){const _safeDeliveryPrelude=!_realDeliveryCommandSeen&&!_realDeliveryPreludeShown&&typeof deliveryRolePreludeAllowed==='function'&&deliveryRolePreludeAllowed(line);if(!_safeDeliveryPrelude)continue;_realDeliveryPreludeShown=true;}/* 只保留当前真实模型在动作前生成的一句角色开场白；其余中途文字仍隐藏。 */
//@@ end
      got=true;
//@@ web
      mm=line.match(/^\[真实外卖\|([^\]]*)\]$/);if(mm){_realDeliveryCommandSeen=true;if(typeof deliveryHandleRoleRequest==='function')deliveryHandleRoleRequest(id,(mm[1]||'').trim(),_deliveryActionMeta);else _replyAuditPartial=true;continue;}/* 合法点外卖标签在下面消费，剩余非法外卖标签仍静默拦截。 */
      mm=line.match(/^\[点外卖\|([^|\]]*)\|?([^\]]*)\]$/);if(mm&&roleOrderCoolingDown(id,_userText)){_replyAuditPartial=true;continue;}if(mm){if(typeof deliveryRealEnabled==='function'&&deliveryRealEnabled()){_realDeliveryCommandSeen=true;if(typeof deliveryHandleRoleRequest==='function')deliveryHandleRoleRequest(id,(mm[1]||'').trim(),_deliveryActionMeta);else _replyAuditPartial=true;continue;}const nowF=Date.now();const orderRequestKey=String(_deliveryActionMeta.northRequestKey||_deliveryActionMeta.messageId||_deliveryActionMeta.turnId||_deliveryActionMeta.modelReplyId||'');if(orderRequestKey&&msgs(id).some(x=>(x.type==='food'||x.type==='marketfood')&&x.from==='ta'&&x._northRequestKey===orderRequestKey)){_replyAuditPartial=true;continue;}/* 同一用户消息去重，旧订单不阻止新的点餐请求。 */const fc=typeof NorthCommerceFood!=='undefined'?(typeof NorthMarketBusiness!=='undefined'?await NorthMarketBusiness.preferredFood(c,mm[1],mm[2],_deliveryActionMeta.accountId,_deliveryActionMeta):NorthCommerceFood.createRoleCard(c,mm[1],mm[2],_deliveryActionMeta.accountId)):{role:'assistant',type:'food',name:mm[1]||'外卖',price:+mm[2]||0,shop:'',from:'ta',received:false,declined:false,deliverAt:nowF+900000,arrived:false,id:uid(),time:nowF};if(!fc){_replyAuditPartial=true;continue;}if(fc._northOrderFailure)fc._northOrderFailureUserId=String(_deliveryActionMeta.messageId||'');if(fc.type==='food'||fc.type==='marketfood')fc._northRequestKey=orderRequestKey;replyHandoffPush(_handoffTurn,msgs(id),fc);notifyIncoming(c,fc);save();refreshChatMessages(id);if(typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.receiptShown==='function')NorthMarketBusiness.receiptShown(c,fc);continue;}if(_realDeliveryTag){_replyAuditPartial=true;continue;}/* 任何未完整消费的外卖控制标签都必须静默拦截，绝不能变成角色聊天气泡。 */
      mm=line.match(/^\[送礼\|([^|\]]*)(?:\|([^|\]]*))?(?:\|([^\]]*))?\]$/);if(mm){if(!giftSend(id,(mm[1]||'礼物').trim(),+mm[2]||0,mm[3]||''))_replyAuditPartial=true;continue;}
//@@ private
      mm=line.match(/^\[真实外卖\|([^\]]*)\]$/);if(mm){_realDeliveryCommandSeen=true;if(typeof deliveryHandleRoleRequest==='function')deliveryHandleRoleRequest(id,(mm[1]||'').trim(),_deliveryActionMeta);continue;}/* 合法点外卖标签在下面消费，剩余非法外卖标签仍静默拦截。 */
      mm=line.match(/^\[点外卖\|([^|\]]*)\|?([^\]]*)\]$/);if(mm&&roleOrderCoolingDown(id,_userText)){_replyAuditPartial=true;continue;}if(mm){if(typeof deliveryRealEnabled==='function'&&deliveryRealEnabled()){_realDeliveryCommandSeen=true;if(typeof deliveryHandleRoleRequest==='function')deliveryHandleRoleRequest(id,(mm[1]||'').trim(),_deliveryActionMeta);continue;}const nowF=Date.now();const orderRequestKey=String(_deliveryActionMeta.northRequestKey||_deliveryActionMeta.messageId||_deliveryActionMeta.turnId||_deliveryActionMeta.modelReplyId||'');if(orderRequestKey&&msgs(id).some(x=>(x.type==='food'||x.type==='marketfood')&&x.from==='ta'&&x._northRequestKey===orderRequestKey)){_replyAuditPartial=true;continue;}/* 同一用户消息去重，旧订单不阻止新的点餐请求。 */const fc=typeof NorthCommerceFood!=='undefined'?(typeof NorthMarketBusiness!=='undefined'?await NorthMarketBusiness.preferredFood(c,mm[1],mm[2],_deliveryActionMeta.accountId,_deliveryActionMeta):NorthCommerceFood.createRoleCard(c,mm[1],mm[2],_deliveryActionMeta.accountId)):{role:'assistant',type:'food',name:mm[1]||'外卖',price:+mm[2]||0,shop:'',from:'ta',received:false,declined:false,deliverAt:nowF+900000,arrived:false,id:uid(),time:nowF};if(!fc){_replyAuditPartial=true;continue;}if(fc._northOrderFailure)fc._northOrderFailureUserId=String(_deliveryActionMeta.messageId||'');if(fc.type==='food'||fc.type==='marketfood')fc._northRequestKey=orderRequestKey;replyHandoffPush(_handoffTurn,msgs(id),fc);notifyIncoming(c,fc);save();refreshChatMessages(id);if(typeof NorthMarketBusiness!=='undefined'&&typeof NorthMarketBusiness.receiptShown==='function')NorthMarketBusiness.receiptShown(c,fc);continue;}if(_realDeliveryTag){_replyAuditPartial=true;continue;}/* 任何未完整消费的外卖控制标签都必须静默拦截，绝不能变成角色聊天气泡。 */
      mm=line.match(/^\[送礼\|([^|\]]*)(?:\|([^|\]]*))?(?:\|([^\]]*))?\]$/);if(mm){giftSend(id,(mm[1]||'礼物').trim(),+mm[2]||0,mm[3]||'');continue;}
//@@ end
      mm=line.match(/^\[一起听\|([^\]]*)\]$/);if(mm){const ti=(mm[1]||'').trim();const mc={role:'assistant',type:'musicinvite',title:ti||'一首歌',artist:'',from:'ta',time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),mc);notifyIncoming(c,mc);save();refreshChatMessages(id);continue;}
//@@ web
      mm=line.match(/^\[放映邀请\|([^\]]*)\]$/);if(mm){if(!cinemaRoleInvite(id,(mm[1]||'').trim())){_replyAuditPartial=true;toast('角色想邀请的作品不在视频盒或书架里');}continue;}
      if(/^\[同意放映\]$/.test(line)){if(!cinemaRoleAnswerInvite(id,true))_replyAuditPartial=true;continue;}
      if(/^\[拒绝放映\]$/.test(line)){if(!cinemaRoleAnswerInvite(id,false))_replyAuditPartial=true;continue;}
      const voiceTag=parseVoiceTagLine(line);if(voiceTag){const vf0=(S.settings.voiceFreq==null?1:S.settings.voiceFreq),vt=_rawOutput?String(voiceTag.text||''):cleanRolePunct(voiceTag.text||''),tr=_rawOutput?String(voiceTag.trans||''):cleanRolePunct(voiceTag.trans||''),tooLong=[...vt].length>VOICE_MAX_CHARS,_vlang=ttsContentLang(c),badLang=(_vlang&&_vlang!=='zh'&&(!hasForeign(vt,_vlang)||!tr)),_cue=voiceTag.cue||ttsRequestedCue(_userText)||ttsAutoCue(vt,c)||'',_vx=typeof NorthVoiceExpressive!=='undefined'?NorthVoiceExpressive.split(vt):null,_vtShow=_vx?_vx.text:vt;const vm=voiceReplyBlocked(vf0,tooLong,badLang,_voiceRequired)?{role:'assistant',type:'text',content:tr||_vtShow,time:Date.now(),id:uid()}:Object.assign({role:'assistant',type:'voice',content:_vtShow,trans:tr,showText:!!tr,voiceCue:_cue,time:Date.now(),id:uid()},_vx?{voicePerf:_vx.perf,voiceSpatial:_vx.spatial}:{},typeof NorthVoiceExpressive!=='undefined'&&NorthVoiceExpressive.on()&&_userText?{voiceAsk:String(_userText).slice(0,80)}:{});if(_altReportInfo)vm._altReportEventTime=+_altReportInfo.time;replyHandoffPush(_handoffTurn,msgs(id),vm);lifeNoteCommitReply(_lifeNoteDraft,vm.text||vm.content||'');wechatTailJournalWrite(id,replyAccount);notifyIncoming(c,vm);save();if(vm.type==='voice'&&ttsApiOn(c))vm._ttsLoading=true;if(cur().p==='chat'&&cur().id===id){appendChatMessageHTML(id,c,vm,{replaceTyping:true});typingEl=null;}if(vm.type==='voice')scheduleVoiceWarm(vm,c,voiceProgressiveOn());continue;}
//@@ private
      mm=line.match(/^\[放映邀请\|([^\]]*)\]$/);if(mm){if(!cinemaRoleInvite(id,(mm[1]||'').trim()))toast('角色想邀请的作品不在视频盒或书架里');continue;}
      if(/^\[同意放映\]$/.test(line)){cinemaRoleAnswerInvite(id,true);continue;}
      if(/^\[拒绝放映\]$/.test(line)){cinemaRoleAnswerInvite(id,false);continue;}
      const voiceTag=parseVoiceTagLine(line);if(voiceTag){const vf0=(S.settings.voiceFreq==null?1:S.settings.voiceFreq),vt=_rawOutput?String(voiceTag.text||''):cleanRolePunct(voiceTag.text||''),tr=_rawOutput?String(voiceTag.trans||''):cleanRolePunct(voiceTag.trans||''),tooLong=[...vt].length>VOICE_MAX_CHARS,_vlang=ttsContentLang(c),badLang=(_vlang&&_vlang!=='zh'&&(!hasForeign(vt,_vlang)||!tr)),_cue=voiceTag.cue||ttsRequestedCue(_userText)||ttsAutoCue(vt,c)||'',_vx=typeof NorthVoiceExpressive!=='undefined'?NorthVoiceExpressive.split(vt):null,_vtShow=_vx?_vx.text:vt;let vm=voiceReplyBlocked(vf0,tooLong,badLang,_voiceRequired)?{role:'assistant',type:'text',content:tr||_vtShow,time:Date.now(),id:uid()}:Object.assign({role:'assistant',type:'voice',content:_vtShow,trans:tr,showText:!!tr,voiceCue:_cue,time:Date.now(),id:uid()},_vx?{voicePerf:_vx.perf,voiceSpatial:_vx.spatial}:{},typeof NorthVoiceExpressive!=='undefined'&&NorthVoiceExpressive.on()&&_userText?{voiceAsk:String(_userText).slice(0,80)}:{});if(typeof RobotVoice!=='undefined')vm=await RobotVoice.prepareMessage(vm,id);if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)))break;if(_altReportInfo)vm._altReportEventTime=+_altReportInfo.time;replyHandoffPush(_handoffTurn,msgs(id),vm);lifeNoteCommitReply(_lifeNoteDraft,vm.text||vm.content||'');wechatTailJournalWrite(id,replyAccount);notifyIncoming(c,vm);save();if(typeof robotFaceFirstVisible==='function')robotFaceFirstVisible(_robotFaceTurn,_robotFaceResult.emotion,replyAccount);if(vm.type==='voice'&&ttsApiOn(c))vm._ttsLoading=true;if(cur().p==='chat'&&cur().id===id){appendChatMessageHTML(id,c,vm,{replaceTyping:true});typingEl=null;}if(vm.type==='voice')scheduleVoiceWarm(vm,c,voiceProgressiveOn());continue;}
//@@ end
      mm=line.match(/^\[外卖代付\|([A-Za-z0-9_-]{1,80})\|(同意|拒绝)\]$/);if(mm){if(typeof NorthCommercePayment==='undefined'||!await NorthCommercePayment.roleDecision(c,mm[1],mm[2]==='拒绝'))_replyAuditPartial=true;refreshChatMessages(id);continue;}
//@@ web
      mm=line.match(/^\[代付成功\|?([0-9.]*)\|?([^\]]*)\]$/);if(mm){if(typeof NorthTravelPayment!=='undefined'&&NorthTravelPayment.currentRequest(id)){if(!NorthTravelPayment.accept(c))_replyAuditPartial=true;refreshChatMessages(id);continue;}const pend=markPay(id,'pay');if(!pend){_replyAuditPartial=true;continue;}const pnm=pend.name||mm[2]||'商品';const ppr=pend.price||+mm[1]||0;const pc={role:'assistant',type:'paid',price:ppr,name:pnm,id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),pc);notifyIncoming(c,pc);
//@@ private
      mm=line.match(/^\[代付成功\|?([0-9.]*)\|?([^\]]*)\]$/);if(mm){if(typeof NorthTravelPayment!=='undefined'&&NorthTravelPayment.currentRequest(id)){if(!NorthTravelPayment.accept(c))_replyAuditPartial=true;refreshChatMessages(id);continue;}const pend=markPay(id,'pay');if(!pend)continue;const pnm=pend.name||mm[2]||'商品';const ppr=pend.price||+mm[1]||0;const pc={role:'assistant',type:'paid',price:ppr,name:pnm,id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),pc);notifyIncoming(c,pc);
//@@ end
        const _isFood=pend.kind==='food'||/^外卖/.test(pend.shop||'');
        if(_isFood){S.giftbox=S.giftbox||[];S.giftbox.push({id:uid(),cid:id,name:pnm,price:ppr,kind:'food',buyTs:Date.now(),arriveTs:Date.now()+900000,delivered:false,notified:false});replyHandoffPush(_handoffTurn,msgs(id),{role:'user',type:'sys',content:'🛵 '+(c.remark||c.name)+'帮你付了外卖「'+pnm+'」，配送中（约15分钟送达）',time:Date.now(),id:uid()});}
        else parcelDeliver(id,pnm,ppr,'pay');
        save();refreshChatMessages(id);continue;}
//@@ web
      mm=line.match(/^\[拒绝代付\|?([0-9.]*)\|?([^\]]*)\]$/);if(mm){if(typeof NorthTravelPayment!=='undefined'&&NorthTravelPayment.currentRequest(id)){NorthTravelPayment.accept(c,true);refreshChatMessages(id);continue;}const pend=markPay(id,'reject');if(!pend){_replyAuditPartial=true;continue;}const pc={role:'assistant',type:'payreject',price:pend.price||+mm[1]||0,name:pend.name||mm[2]||'',id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),pc);notifyIncoming(c,pc);save();refreshChatMessages(id);continue;}
      if(/^\[\s*收外卖\s*\]$/.test(line)){const pf=markFood(id,'accept');if(pf.length){const nm=pf.map(x=>'「'+x.name+'」').join('、');replyHandoffPush(_handoffTurn,msgs(id),{role:'user',type:'sys',content:'🛵 '+(c.remark||c.name)+'收下了外卖'+nm+(pf.length>1?'（共'+pf.length+'份）':'')+'，配送中（约15分钟送达）',time:Date.now(),id:uid()});adjMood(id,5);save();refreshChatMessages(id);}else _replyAuditPartial=true;continue;}
      if(/^\[\s*拒外卖\s*\]$/.test(line)){const pf=markFood(id,'reject');if(pf.length){const tot=pf.reduce((s,x)=>s+(+x.price||0),0);addBill('in',tot,'外卖退款：'+pf.map(x=>x.name).join('、'));const nm=pf.map(x=>'「'+x.name+'」').join('、');replyHandoffPush(_handoffTurn,msgs(id),{role:'user',type:'sys',content:'❌ '+(c.remark||c.name)+'拒收了外卖'+nm+'，¥'+tot.toFixed(2)+' 已原路退回钱包',time:Date.now(),id:uid()});adjMood(id,-6);save();refreshChatMessages(id);}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[收款\|?([0-9.]*)\]$/);if(mm){const t=markTransfer(id,'collect',{userText:_userText,proactive:!!note});if(t){save();refreshChatMessages(id);}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[拒收\|?([0-9.]*)\]$/);if(mm){const t=markTransfer(id,'reject',{userText:_userText,proactive:!!note});if(t){const amt=+t.amount;if(!t._walletRefunded){t._walletRefunded=true;addBill('in',amt,(c.remark||c.name)+'退回的'+(t.type==='redpacket'?'红包':'转账'));}save();refreshChatMessages(id);}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[收礼\]$/);if(mm){const g=lastGift(id);if(g){g.received=true;const mg={role:'assistant',type:'sys',content:'对方收下了你的礼物：'+g.name,time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),mg);}else _replyAuditPartial=true;save();refreshChatMessages(id);continue;}
      mm=line.match(/^\[拒礼\]$/);if(mm){const g=lastGift(id);if(g){g.declined=true;addBill('in',+g.price,(c.remark||c.name)+'退回的礼物');const mg={role:'assistant',type:'sys',content:'对方拒收了礼物，'+(+g.price).toFixed(2)+'元已退回',time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),mg);}else _replyAuditPartial=true;save();refreshChatMessages(id);continue;}
//@@ private
      mm=line.match(/^\[拒绝代付\|?([0-9.]*)\|?([^\]]*)\]$/);if(mm){if(typeof NorthTravelPayment!=='undefined'&&NorthTravelPayment.currentRequest(id)){NorthTravelPayment.accept(c,true);refreshChatMessages(id);continue;}const pend=markPay(id,'reject');if(!pend)continue;const pc={role:'assistant',type:'payreject',price:pend.price||+mm[1]||0,name:pend.name||mm[2]||'',id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),pc);notifyIncoming(c,pc);save();refreshChatMessages(id);continue;}
      if(/^\[\s*收外卖\s*\]$/.test(line)){const pf=markFood(id,'accept');if(pf.length){const nm=pf.map(x=>'「'+x.name+'」').join('、');replyHandoffPush(_handoffTurn,msgs(id),{role:'user',type:'sys',content:'🛵 '+(c.remark||c.name)+'收下了外卖'+nm+(pf.length>1?'（共'+pf.length+'份）':'')+'，配送中（约15分钟送达）',time:Date.now(),id:uid()});adjMood(id,5);save();refreshChatMessages(id);}continue;}
      if(/^\[\s*拒外卖\s*\]$/.test(line)){const pf=markFood(id,'reject');if(pf.length){const tot=pf.reduce((s,x)=>s+(+x.price||0),0);addBill('in',tot,'外卖退款：'+pf.map(x=>x.name).join('、'));const nm=pf.map(x=>'「'+x.name+'」').join('、');replyHandoffPush(_handoffTurn,msgs(id),{role:'user',type:'sys',content:'❌ '+(c.remark||c.name)+'拒收了外卖'+nm+'，¥'+tot.toFixed(2)+' 已原路退回钱包',time:Date.now(),id:uid()});adjMood(id,-6);save();refreshChatMessages(id);}continue;}
      mm=line.match(/^\[收款\|?([0-9.]*)\]$/);if(mm){const t=markTransfer(id,'collect',{userText:_userText,proactive:!!note});if(t){save();refreshChatMessages(id);}continue;}
      mm=line.match(/^\[拒收\|?([0-9.]*)\]$/);if(mm){const t=markTransfer(id,'reject',{userText:_userText,proactive:!!note});if(t){const amt=+t.amount;if(!t._walletRefunded){t._walletRefunded=true;addBill('in',amt,(c.remark||c.name)+'退回的'+(t.type==='redpacket'?'红包':'转账'));}save();refreshChatMessages(id);}continue;}
      mm=line.match(/^\[收礼\]$/);if(mm){const g=lastGift(id);if(g){g.received=true;const mg={role:'assistant',type:'sys',content:'对方收下了你的礼物：'+g.name,time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),mg);}save();refreshChatMessages(id);continue;}
      mm=line.match(/^\[拒礼\]$/);if(mm){const g=lastGift(id);if(g){g.declined=true;addBill('in',+g.price,(c.remark||c.name)+'退回的礼物');const mg={role:'assistant',type:'sys',content:'对方拒收了礼物，'+(+g.price).toFixed(2)+'元已退回',time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),mg);}save();refreshChatMessages(id);continue;}
//@@ end
      mm=line.match(/^\[来电\|(语音|视频)\]$/);if(mm){_queueReplyIncoming(mm[1]==='视频'?'video':'voice');continue;}
      mm=line.match(/^\[约会\|([^|\]]*)\|?([^\]]*)\]$/);if(mm){const dc={role:'assistant',type:'dateinvite',loc:(mm[1]||'老地方').trim(),when:(mm[2]||'').trim(),id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),dc);notifyIncoming(c,dc);save();refreshChatMessages(id);continue;}
      mm=line.match(/^\[角色扮演\|?([^\]]*)\]$/);if(mm){await rpCreateInviteFromAI(id,(mm[1]||'').trim()||'你自由发挥');got=true;continue;}
//@@ web
      if(/^\[你画我猜\]$/.test(line)){if(!roleGameInvite(id))_replyAuditPartial=true;got=true;continue;}
      if(/^\[心动审判\]$/.test(line)){if(!roleGameInvite(id,'heartquiz'))_replyAuditPartial=true;got=true;continue;}
      if(/^\[五子棋\]$/.test(line)){if(!roleGameInvite(id,'gomoku'))_replyAuditPartial=true;got=true;continue;}
      if(/^\[像素拼拼乐\]$/.test(line)){if(!roleGameInvite(id,'beads'))_replyAuditPartial=true;got=true;continue;}
//@@ private
      if(/^\[你画我猜\]$/.test(line)){roleGameInvite(id);got=true;continue;}
      if(/^\[心动审判\]$/.test(line)){roleGameInvite(id,'heartquiz');got=true;continue;}
      if(/^\[像素拼拼乐\]$/.test(line)){roleGameInvite(id,'beads');got=true;continue;}
//@@ end
      mm=line.match(/^\[亲属卡\|?([0-9]*)\]$/);if(mm){const q=+mm[1]||500;const fc={role:'assistant',type:'familycard',quota:q,bound:false,id:uid(),time:Date.now()};replyHandoffPush(_handoffTurn,msgs(id),fc);notifyIncoming(c,fc);save();refreshChatMessages(id);continue;}
      mm=line.match(/^\[推荐好友\|([^|\]]*)\|?([^\]]*)\]$/);if(mm){const nc={role:'assistant',type:'namecard',dir:'his',cname:(mm[1]||'朋友').trim(),persona:(mm[2]||'').trim(),wxid:genWxid(),added:false,id:uid(),time:Date.now()};{const rv=typeof relFindByName==='function'&&relFindByName(c,nc.cname),rp=rv&&relPerson(rv.other);if(rp&&!relRecommendable(rp)&&!rp.cid){_replyAuditPartial=true;continue;}/* 已故、失联、没有微信的人推荐不了 */if(rp&&!rp.cid){nc.personId=rp.id;nc.cname=rp.name;nc.avatar=rp.avatar||'';if(!nc.persona)nc.persona=rp.identity||String(rp.persona||'').slice(0,40);}}/* 推荐的是他关系网里的人：加了以后两边都知道是谁 */replyHandoffPush(_handoffTurn,msgs(id),nc);c._pushedToMe=c._pushedToMe||[];c._pushedToMe.push(nc.cname);notifyIncoming(c,nc);save();refreshChatMessages(id);continue;}
      mm=line.match(/^\[已加\|?([^\]]*)\]$/);if(mm){const nm=(mm[1]||'').trim();const card=[...msgs(id)].reverse().find(x=>x.role==='user'&&x.type==='namecard'&&x.dir==='mine'&&!x._accepted&&(!nm||x.cname===nm||nm.includes(x.cname)));if(card){card._accepted=true;save();refreshChatMessages(id);if(card.refId&&getC(card.refId))relAutoLink(id,card.refId,S.me.name+'推荐名片认识的');}else _replyAuditPartial=true;continue;}
//@@ web
       mm=line.match(/^\[拉黑\]$/);if(mm){if(replyAccount!=='main'&&!c.blocked){setBlk(c,true);friendMetaSet(c,'blockedAt',Date.now());const bm={role:'assistant',type:'sys',content:'你被'+(c.remark||c.name)+'拉黑了',time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),bm);save();if((cur().p==='chat'&&cur().id===id)||cur().p==='wechat')render();}else _replyAuditPartial=true;continue;}
      mm=line.match(/^\[表情\|?([^\]]*)\]$/);if(mm){let _stickerSent=false;if(!c.noSticker){const stk=aiPickSticker(mm[1],c);if(stk){const sm={role:'assistant',type:'sticker',img:stk.img,meaning:stk.meaning,time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),sm);notifyIncoming(c,sm);save();refreshChatMessages(id);_stickerSent=true;}}if(!_stickerSent)_replyAuditPartial=true;continue;}
//@@ private
       mm=line.match(/^\[拉黑\]$/);if(mm){if(replyAccount!=='main'&&!c.blocked){setBlk(c,true);friendMetaSet(c,'blockedAt',Date.now());const bm={role:'assistant',type:'sys',content:'你被'+(c.remark||c.name)+'拉黑了',time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),bm);save();if((cur().p==='chat'&&cur().id===id)||cur().p==='wechat')render();}continue;}
      mm=line.match(/^\[表情\|?([^\]]*)\]$/);if(mm){if(!c.noSticker){const stk=aiPickSticker(mm[1],c);if(stk){const sm={role:'assistant',type:'sticker',img:stk.img,meaning:stk.meaning,time:Date.now(),id:uid()};replyHandoffPush(_handoffTurn,msgs(id),sm);notifyIncoming(c,sm);save();refreshChatMessages(id);}}continue;}
//@@ end
      /* 桌面宠物：[桌宠|动作] 只让屏幕里的小机器人照做，不发成消息 */
      if(/^[\[【]\s*桌宠\s*[|｜:：][^\]】]*[\]】]$/.test(line)){if(typeof deskPetConsume==='function')deskPetConsume(line,c);continue;}
      if(/^[\[【]\s*换背景\s*(?:[|｜:：][^\]】]*)?[\]】]$/.test(line)){
        /* 只有她这一轮明确说了要换背景才换；只是发了张照片、角色自己理解成换背景的，不换 */
        if(!_wantBg)continue;
        if(wechatApplyBgRequest(c,id))_bgApplied=true;else _replyAuditPartial=true;continue;}
//@@ web
      if(/^\[收藏表情\]$/.test(line)){let _stickerSaved=false;const last=[...msgs(id)].reverse().find(m=>m.role==='user'&&m.type==='sticker'&&m.img);if(last){S.aiStickers=S.aiStickers||[];if(!S.aiStickers.some(s=>s.img===last.img)){const fav=Array.isArray(c.stickerGroups)&&c.stickerGroups.length===1?c.stickerGroups[0]:'';S.aiStickers.push({img:last.img,meaning:last.meaning||'',groupId:fav||undefined});save();toast('ta收藏了你的表情');_stickerSaved=true;}}if(!_stickerSaved)_replyAuditPartial=true;continue;}
//@@ private
      if(/^\[收藏表情\]$/.test(line)){const last=[...msgs(id)].reverse().find(m=>m.role==='user'&&m.type==='sticker'&&m.img);if(last){S.aiStickers=S.aiStickers||[];if(!S.aiStickers.some(s=>s.img===last.img)){const fav=Array.isArray(c.stickerGroups)&&c.stickerGroups.length===1?c.stickerGroups[0]:'';S.aiStickers.push({img:last.img,meaning:last.meaning||'',groupId:fav||undefined});save();toast('ta收藏了你的表情');}}continue;}
//@@ end
      mm=line.match(/^[\[【]\s*绘画@(\d+)\s*[\]】]$/);if(mm){if(+mm[1]===0&&!replyStale(id,replyToken,replyAccount)&&actId()===replyAccount){const art=roleDrawingStart(id,_drawPlan.jobs[0],_handoffTurn&&_handoffTurn.messageId?_handoffTurn.messageId+':drawing':'',_handoffTurn);if(!art){_replyAuditPartial=true;break;}if(art){got=true;_replyAuditHandled=true;if(art._drawingTask)await art._drawingTask;if(replyStale(id,replyToken,replyAccount)||replyAccountChanged(id,note,replyToken,replyAccount,typingEl))return;if(art.drawing.status!=='complete'){_replyAuditPartial=true;break;}}}continue;}
      mm=line.match(/^[\[【]\s*代码任务@(\d+)\s*[\]】]$/);if(mm){if(+mm[1]===0&&!(replyStale(id,replyToken,replyAccount))&&actId()===replyAccount){const job=await codeTaskStart(id,_codePlan.jobs[0],_handoffTurn&&_handoffTurn.messageId||'');if(job){got=true;_replyAuditHandled=true;}}continue;}
      mm=line.match(/^[\[【]\s*文件@(\d+)\s*[\]】]$/);if(mm){const fm=roleFileMessage(_roleFiles.files[+mm[1]]);if(fm){replyHandoffPush(_handoffTurn,msgs(id),fm);notifyIncoming(c,fm);save();refreshChatMessages(id);got=true;}else _replyAuditPartial=true;continue;}
//@@ web
      mm=line.match(/^\[引用\|(.+)\]$/);if(mm){if(S.settings.quoteOn!==false)pendQuote=_matchMyLine(id,(mm[1]||'').trim());if(!pendQuote)_replyAuditPartial=true;continue;}
      const visibleLine=_rawOutput?line:cleanWechatVisibleLine(line,c);if(roleInterceptDiagnosticComparable(line,false)!==roleInterceptDiagnosticComparable(visibleLine,false))_replyAuditPartial=true;const bases=_rawOutput?modelUnfilteredMessages(visibleLine,c):lineToMsgs(visibleLine,c);if(!bases.length)_replyAuditPartial=true;
//@@ private
      mm=line.match(/^\[引用\|(.+)\]$/);if(mm){if(S.settings.quoteOn!==false)pendQuote=_matchMyLine(id,(mm[1]||'').trim());continue;}
      const bases=_rawOutput?modelUnfilteredMessages(line,c):lineToMsgs(line,c);
//@@ end
      for(const base of bases){
//@@ web
        if(!base){_replyAuditPartial=true;continue;}
        if((base.type==='transfer'||base.type==='redpacket')&&msgs(id).some(x=>x.role==='assistant'&&x.type===base.type&&Math.abs((+x.amount||0)-(+base.amount||0))<0.01&&Date.now()-(x.time||0)<180000)){_replyAuditPartial=true;continue;}/* 3分钟内同额转账/红包不重复 */
        if(base.type==='dice'){if(diceUsed||diceCompare){_replyAuditPartial=true;continue;}diceUsed=true;}
        if(!_rawOutput&&base.type==='text'&&LEAKRE.test(line)){_replyAuditPartial=true;continue;}
        if(base.type==='text'){if(!_rawOutput)base.content=deCallFmt(base.content);if(!String(base.content||'').trim()){_replyAuditPartial=true;continue;}}
        if(!_rawOutput&&base.type==='text'&&txtN>=cap){_replyAuditPartial=true;continue;}/* 上限按完整语义气泡计数，不能在一句话/动作中间截掉后半段 */
//@@ private
        if(!base)continue;
        if((base.type==='transfer'||base.type==='redpacket')&&msgs(id).some(x=>x.role==='assistant'&&x.type===base.type&&Math.abs((+x.amount||0)-(+base.amount||0))<0.01&&Date.now()-(x.time||0)<180000))continue;/* 3分钟内同额转账/红包不重复 */
        if(base.type==='dice'){if(diceUsed||diceCompare)continue;diceUsed=true;}
        if(!_rawOutput&&base.type==='text'&&LEAKRE.test(line))continue;
        if(base.type==='text')if(!_rawOutput)base.content=deCallFmt(base.content);
        if(!_rawOutput&&base.type==='text'&&txtN>=cap)continue;/* 上限按完整语义气泡计数，不能在一句话/动作中间截掉后半段 */
//@@ end
        if(base.type==='text')txtN++;
        const parts=base.type==='text'&&!_rawOutput?splitActions(base.content):[null];
        for(let pi=0;pi<parts.length;pi++){
//@@ web
          if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.noteValid(note)||typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note))){_replyAuditPartial=true;break;}
          await sleep(pi>0?roleMessageGap(parts[pi]):0);
          if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthTravelOrders!=='undefined'&&!NorthTravelOrders.noteValid(note)||typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note))){_replyAuditPartial=true;break;}
          const msg=parts[pi]==null?base:{role:'assistant',type:'text',content:parts[pi]};
//@@ private
          if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)))break;
          await sleep(pi>0?roleMessageGap(parts[pi],id):0);
          if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)))break;
          let msg=parts[pi]==null?base:{role:'assistant',type:'text',content:parts[pi]};
          if(typeof RobotVoice!=='undefined')msg=await RobotVoice.prepareMessage(msg,id);
          if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount||String(note||'').includes('[日程受邀提醒作用域|')&&!calInviteNoteValid(note,id,replyAccount)||(typeof NorthConcertBooking!=='undefined'&&!NorthConcertBooking.noteValid(note)||typeof NorthTravelTaxi!=='undefined'&&!NorthTravelTaxi.noteValid(note)))break;
//@@ end
          if(pendQuote&&(msg.type==='text'||msg.type==='voice')){msg.quote={who:'me',text:pendQuote};pendQuote=null;}
          msg.time=Date.now();msg.id=msg.id||uid();if(_altReportInfo)msg._altReportEventTime=+_altReportInfo.time;if(typeof NorthTravelOrders!=='undefined')NorthTravelOrders.delivered(note,msg,id);if(typeof NorthConcertBooking!=='undefined')NorthConcertBooking.delivered(note,msg,id);if(typeof NorthTravelTaxi!=='undefined')NorthTravelTaxi.delivered(note,msg,id);replyHandoffPush(_handoffTurn,msgs(id),msg);lifeNoteCommitReply(_lifeNoteDraft,msg.content||msg.text||'');wechatTailJournalWrite(id,replyAccount);save();
          if(msg.type==='image')photoTail=3;
//@@ private
          if((msg.type==='text'||msg.type==='voice')&&typeof robotFaceFirstVisible==='function')robotFaceFirstVisible(_robotFaceTurn,_robotFaceResult.emotion,replyAccount);
//@@ end
          notifyIncoming(c,msg);
          if(cur().p==='chat'&&cur().id===id){appendChatMessageHTML(id,c,msg,{replaceTyping:true});typingEl=null;}
          else if(cur().p==='wechat')render();}}
      }
//@@ web
    if(pendQuote)_replyAuditPartial=true;
    if(_replyDeferredIncoming.length){const callResults=await Promise.all(_replyDeferredIncoming);if(callResults.some(Boolean))_replyAuditHandled=true;if(callResults.some(ok=>!ok))_replyAuditPartial=true;}
    if(_callFailure)roleInterceptDiagnosticTurnRememberFailure(_replyAudit,'模型来电动作没有实际执行',_callFailure);
    if(_replyAuditHandled)got=true;
//@@ private
    if(_replyDeferredIncoming.length){const callResults=await Promise.all(_replyDeferredIncoming);if(callResults.some(Boolean))got=true;}
//@@ end
    if(got&&typeof roleBusyCaptureReply==='function')roleBusyCaptureReply(c,_replyCandidate,replyAccount);
    if(got)transferMarkRoleSeen(_transferPendingAtStart);
    if(typingEl&&typingEl.isConnected)typingEl.remove();
    if(_wantBg&&!_bgApplied)wechatApplyBgRequest(c,id);
    if(_hlPlan&&got){hlRecord(c,_hlPlan,content);save();}
    if(got)relationshipCommit(c,_relIntent,content);
    if(got&&manualUnlockReplyActive(note))manualUnlockReplyRemember(c,content,note);
    if(got)suspicionOnAssistantReply(c);
//@@ web
    if(_gameEndChat)got=replyVisibleAssistantCount(id,replyAccount)>_gameEndBefore;
//@@ private
//@@ end
    if(_wxLoginCompletion)got=replyVisibleAssistantCount(id,replyAccount)>_wxLoginVisibleBefore;
    if(got)offWechatHandoffConsume(c);if(got)gameWechatHandoffConsume(c);delivered=got;
//@@ web
    if(_naturalOn&&actId()===replyAccount&&getC(id)===c){
      refreshChatMood(id);
      if(delivered&&_missingThought&&!_md.kMain&&!_wxLoginCompletion){
        wechatRecoverThought(c,replyAccount,replyToken,_appControlMessageIds,note?'':_userText,_routeState.fallback?_repairMd:_md).catch(()=>{});
      }
    }
//@@ private
//@@ end
    // CALL_EVENT_CONSUME_ONCE_V1: visible delivery consumes the precise event before a later save/sync interruption can replay it.
    if(delivered)featureEventQueueAck(id,replyAccount,note,true);
//@@ web
    if(delivered){/* 先把回复真正落盘，再取消服务器接力；角色回复本身也是一次真实互动，久未回复计时必须从这里重新开始。 */roleThinkingCommit(c,_reasoningCapture,_replyCandidate,replyAccount,replyToken);replyHandoffMarkLocal(_handoffTurn);wechatTailJournalWrite(id,replyAccount);let _handoffSaved=false;try{_handoffSaved=!!(await persistWechatMessagesNow());}catch(_){saveNow();}if(_handoffSaved){roleServerPushTouchActivity(id,Date.now(),true);if(_handoffSaved&&!(replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))&&actId()===replyAccount&&!c.deleted&&!c.blocked){const _postedDecision=msgs(id).filter(m=>!_appControlMessageIds.has(m.id)&&m.role==='assistant'&&(m.type==='text'||m.type==='voice')).map(m=>String(m.content||'')).join('\n');if(typeof roleGrudgeJailForgotTag==='function')roleGrudgeJailForgotTag(c,_appControlTags,_postedDecision);if(_appControlTags.length){applyControlTags(_appControlTags.join('\n'),c,id,_statedPwd,_userText,_replyActionOutcome,_postedDecision,true);save();}else{if(S.couple&&S.couple.cid===id&&!_ctFired&&!_appControlTags.length&&/锁|封(了|你|起|住)|禁言|没收|解锁|解开|解除|解禁|解封|放开|放你用|这个你先用|你先用|给你(解|开)|都给你解|不许.{0,4}(玩|刷|聊)|不准.{0,4}(玩|刷|聊)|每天.{0,6}(小时|分钟|个钟)|只能玩|限制.{0,4}时间|玩.{0,4}(一会儿|一会|多久|多长)|再(玩|给你).{0,6}(分钟|小时|会儿)|加.{0,3}(时间|分钟)|扣.{0,4}(零花|钱|块|元)|没收.{0,4}(零花|钱|卡)|罚款|罚.{0,3}(钱|块|元)|零花钱|冻结|解冻|亲属卡|原谅|消气/.test(content)){await controlClaimConfirm(_postedDecision,c,id,{statedPwd:_statedPwd,userText:_userText,announcementSaved:true,isCurrent:()=>!(replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))&&actId()===replyAccount,ask:p=>chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:p}],Object.assign({},_repairMd,{roleInterceptAudit:null,roleInterceptStage:'程序内部确认'}))});/* CONTROL_CONFIRM_NO_AUDIT_V1：程序私下问「是不是真要锁/解锁」的回答（如 [不执行]）不是回复，不进「上一轮拦截内容」 */}}}if(_handoffTurn)replyHandoffCancelRemote(_handoffTurn);else roleBackgroundCancel(id,['reply_handoff']);}}
//@@ private
    if(delivered){/* 先把回复真正落盘，再取消服务器接力；角色回复本身也是一次真实互动，久未回复计时必须从这里重新开始。 */roleThinkingCommit(c,_reasoningCapture,_replyCandidate,replyAccount,replyToken);replyHandoffMarkLocal(_handoffTurn);wechatTailJournalWrite(id,replyAccount);let _handoffSaved=false;try{_handoffSaved=!!(await persistWechatMessagesNow());}catch(_){saveNow();}if(_handoffSaved){roleServerPushTouchActivity(id,Date.now(),true);if(_handoffSaved&&!(replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))&&actId()===replyAccount&&!c.deleted&&!c.blocked){const _postedDecision=msgs(id).filter(m=>!_appControlMessageIds.has(m.id)&&m.role==='assistant'&&(m.type==='text'||m.type==='voice')).map(m=>String(m.content||'')).join('\n');if(typeof roleGrudgeJailForgotTag==='function')roleGrudgeJailForgotTag(c,_appControlTags,_postedDecision);if(_appControlTags.length){applyControlTags(_appControlTags.join('\n'),c,id,_statedPwd,_userText,_postedDecision,true);save();}else{if(S.couple&&S.couple.cid===id&&!_ctFired&&!_appControlTags.length&&/锁|封(了|你|起|住)|禁言|没收|解锁|解开|解除|解禁|解封|放开|放你用|这个你先用|你先用|给你(解|开)|都给你解|不许.{0,4}(玩|刷|聊)|不准.{0,4}(玩|刷|聊)|每天.{0,6}(小时|分钟|个钟)|只能玩|限制.{0,4}时间|玩.{0,4}(一会儿|一会|多久|多长)|再(玩|给你).{0,6}(分钟|小时|会儿)|加.{0,3}(时间|分钟)|扣.{0,4}(零花|钱|块|元)|没收.{0,4}(零花|钱|卡)|罚款|罚.{0,3}(钱|块|元)|零花钱|冻结|解冻|亲属卡|原谅|消气/.test(content)){await controlClaimConfirm(_postedDecision,c,id,{statedPwd:_statedPwd,userText:_userText,announcementSaved:true,isCurrent:()=>!(replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))&&actId()===replyAccount,ask:p=>chatAPI([{role:'system',content:_stableSys},...hist,{role:'assistant',content},{role:'user',content:p}],Object.assign({},_repairMd,{roleInterceptAudit:null,roleInterceptStage:'程序内部确认'}))});/* CONTROL_CONFIRM_NO_AUDIT_V1：程序私下问「是不是真要锁/解锁」的回答（如 [不执行]）不是回复，不进「上一轮拦截内容」 */}}}if(_robotFaceTurn&&typeof robotFacePublish==='function')void robotFacePublish(_robotFaceTurn,_robotFaceResult.emotion,replyAccount);if(_handoffTurn)replyHandoffCancelRemote(_handoffTurn);else roleBackgroundCancel(id,['reply_handoff']);}}
//@@ end
    const _callFailureText=_callFailure?'来电未能发起：'+_callFailure:'';
    if(_callFailureText&&_pendingCallUserTurn&&!replyStale(id,replyToken,replyAccount)&&actId()===replyAccount&&cur().p==='chat'&&cur().id===id)toast(_callFailureText,7000);
    replyNoVisibleReasonSet(id,replyAccount,replyToken,_callFailureText||(got?'':_unverifiedDialClaim?'来电未实际发起':replyNoVisibleReasonFromContent(_replyCandidate)));
  }catch(e){if(typingEl)typingEl.remove();if((replyStale(id,replyToken,replyAccount)||(typeof rolePreciseTimeNoteValid==='function'&&!rolePreciseTimeNoteValid(note,id)))||actId()!==replyAccount)return;
    if(e&&e.mcpStatus){replyNoVisibleReasonSet(id,replyAccount,replyToken,'工具操作未完成，详情见 MCP 回执');if(cur().p==='chat'&&cur().id===id)toast('工具操作未完成，请在 MCP 回执查看详情');return false;}
//@@ web
    const em=String(e&&e.message||'请求失败').slice(0,90);replyNoVisibleReasonSet(id,replyAccount,replyToken,em);chatRequestDiagnostic('turnError',id,replyAccount,em);if(e&&e.code==='reasoning-only'&&cur().p==='chat'&&cur().id===id)toast(em,10000);else if(cur().p==='chat'&&cur().id===id&&!friendAcceptedAutoNote(note))toast('模型未回复：'+em,10000);}finally{clearTimeout(_modelWaitTimer);if(replyHandoffMarkLocal(_handoffTurn))save();replyHandoffRelease(_handoffTurn);roleInterceptDiagnosticTurnOutcome(_replyAudit,{handled:_replyAuditHandled?1:0,failed:_replyAuditPartial?1:0});roleInterceptDiagnosticTurnFinish(_replyAudit,_replyAuditFinal,{delivered:delivered||_replyAuditHandled,partial:_replyAuditPartial});}
//@@ private
    const em=String(e&&e.message||'请求失败').slice(0,90);replyNoVisibleReasonSet(id,replyAccount,replyToken,em);chatRequestDiagnostic('turnError',id,replyAccount,em);if(cur().p==='chat'&&cur().id===id&&!friendAcceptedAutoNote(note))toast((e&&(e.code==='robot-chinese-conversion'||e.code==='reasoning-only')?'':'模型未回复：')+em,10000);}finally{clearTimeout(_modelWaitTimer);if(replyHandoffMarkLocal(_handoffTurn))save();replyHandoffRelease(_handoffTurn);}
//@@ end
  if(actId()===replyAccount)maybeSummarize(id,replyAccount);return delivered;
}
