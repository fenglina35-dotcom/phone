async function roleTextTranslationFlush(){const jobs=_roleTextTranslationPending;_roleTextTranslationPending=[];const groups=new Map();jobs.forEach(j=>{if(!groups.has(j.cid))groups.set(j.cid,[]);groups.get(j.cid).push(j);});for(const list of groups.values()){const chunks=[];let batch=[],chars=0;for(const j of list){if(batch.length&&(batch.length>=ROLE_TEXT_TRANSLATION_BATCH_MAX||chars+j.source.length>ROLE_TEXT_TRANSLATION_BATCH_CHARS)){chunks.push(batch);batch=[];chars=0;}batch.push(j);chars+=j.source.length;}if(batch.length)chunks.push(batch);for(const part of chunks){try{await roleTextTranslationRun(part);}catch(_){part.forEach(j=>_roleTextTranslationBusy.delete(j.key));}part.forEach(j=>j.resolve());}}}
function roleTextTranslationSchedule(delay){clearTimeout(_roleTextTranslationTimer);_roleTextTranslationTimer=setTimeout(()=>{_roleTextTranslationTimer=0;if(!_roleTextTranslationPending.length)return;const now=Date.now(),oldest=Math.min(..._roleTextTranslationPending.map(j=>j.at));if(now-oldest<ROLE_TEXT_TRANSLATION_BATCH_WAIT&&typeof replyGenerationBusy==='function'&&_roleTextTranslationPending.some(j=>replyGenerationBusy(j.cid))){roleTextTranslationSchedule(500);return;}const run=()=>roleTextTranslationFlush();_roleTextTranslationQueue=_roleTextTranslationQueue.then(run,run).catch(()=>{});},delay==null?260:delay);}
async function translateRoleTextMessage(cid,mid,force){const c=getC(cid),m=msgs(cid).find(x=>x.id===mid);if(!c||!m||m.role!=='assistant'||m.type!=='text')return;const source=String(m.content||'').trim(),key=cid+'|'+mid;if(!source||(!force&&!roleTextNeedsTranslation(source))||_roleTextTranslationBusy.has(key))return;if(!force&&m.textTrans&&m.textTransSource===source)return;_roleTextTranslationBusy.add(key);m._textTransState='pending';m.textTransSource=source;delete m._textTransLabel;(typeof roleTextTranslationPatch==='function'?roleTextTranslationPatch(cid,[m]):cur().p==='chat'&&cur().id===cid&&refreshChatMessages(cid));return new Promise(resolve=>{_roleTextTranslationPending.push({cid,mid,source,key,at:Date.now(),resolve});roleTextTranslationSchedule();});}
/* 点任意一条「点此重试」：把这个聊天里所有翻译失败的气泡一起重试，仍然只发一次请求。 */
function retryRoleTextTranslation(cid,mid){const failed=msgs(cid).filter(x=>x&&x.role==='assistant'&&x.type==='text'&&(x.id===mid||x._textTransState==='failed'&&!x.textTrans));if(!failed.length)return;failed.forEach(m=>{delete m.textTrans;delete m._textTransError;delete m._textTransLabel;m._textTransState='';});failed.forEach(m=>translateRoleTextMessage(cid,m.id,true));}
/* Repainting the whole chat when one translation arrives restarted every bubble and made new
   translated replies stutter. Only that bubble's translation line is replaced; the full refresh
   stays as the fallback when the line is not on screen. */
function roleTextTranslationPatch(cid,list){if(cur().p!=='chat'||cur().id!==cid)return;const c=getC(cid),box=$('#chatbg');if(!c||!box){refreshChatMessages(cid);return;}const stick=nearBottom(box);let missed=false;for(const m of list||[]){if(!m)continue;const key=String(m.id||''),row=[...box.querySelectorAll('[data-message-id]')].find(el=>el.getAttribute('data-message-id')===key),slot=row&&row.querySelector('.role-text-trans');if(!slot){missed=true;continue;}const html=roleTextTranslationHTML(c,m,false);if(html)slot.outerHTML=html;else slot.remove();}if(missed)refreshChatMessages(cid);else if(stick)chatPinBottom(box);}
function roleTextTranslationHTML(c,m,me){if(me||m.type!=='text')return'';const source=String(m.content||'').trim();if(!roleTextNeedsTranslation(source))return'';if(m.textTransSource!==source){delete m.textTrans;delete m._textTransError;delete m._textTransLabel;m.textTransSource=source;m._textTransState='';}if(!m.textTrans&&m._textTransState!=='pending'&&m._textTransState!=='failed'){m._textTransState='pending';setTimeout(()=>translateRoleTextMessage(c.id,m.id),30);}const body=m.textTrans?`<span class="role-text-trans-label">译</span><span>${esc(m.textTrans)}</span>`:m._textTransState==='failed'?`<span class="role-text-trans-retry" onclick="event.stopPropagation();retryRoleTextTranslation('${c.id}','${m.id}')">${esc(m._textTransLabel||'翻译暂时失败')} · 点此重试</span>`:'<span class="role-text-trans-pending">正在翻译…</span>';return `<div class="role-text-trans" onclick="event.stopPropagation()">${body}</div>`;}
function buildPart(c,m,me){
  if(['rolefamilycard','rolefamilypurchase'].includes(m.type)&&typeof familyRoleBubble==='function')return familyRoleBubble(m,c);
  const _bl=bubbleLook(c,me),_bi=bubbleIconFor(c,me);
  if(m.type==='weddinginvite'&&typeof window.weddingInviteCardHTML==='function')return window.weddingInviteCardHTML(c,m,me);
  if(m.type==='verifyreq'){const kind={report:'报备',location:'发送定位',photo:'拍张照片'}[m.requestKind]||'确认情况',status={pending:'等待你的选择',later:'已设为稍后',waiting:'等待你发送',fulfilled:'已完成',refused:'已拒绝'}[m.status]||'等待你的选择',open=['pending','later','waiting'].includes(m.status);return `<div style="width:238px;border-radius:15px;overflow:hidden;background:linear-gradient(145deg,#2c1d2a,#1d1820);border:1px solid rgba(255,143,171,.28)"><div style="padding:13px 14px"><div style="font-size:11px;color:#ff9fbd;letter-spacing:1px">确认请求 · ${esc(kind)}</div><div style="font-size:14px;color:#f4eaf0;line-height:1.55;margin-top:6px">${esc(m.reason||'想确认一下你现在的情况')}</div></div><div style="padding:8px 14px;background:rgba(255,255,255,.04);color:${m.status==='fulfilled'?'#74d99f':m.status==='refused'?'#c98a96':'#aa91a3'};font-size:11px">${esc(status)}</div></div>${open?`<div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="minibtn" style="background:#07c160;color:#fff" onclick="event.stopPropagation();suspicionRequestAction('${c.id}','${m.id}','send')">${m.requestKind==='report'?'填写报备':m.requestKind==='location'?'发定位':'去拍照'}</button><button class="minibtn" onclick="event.stopPropagation();suspicionRequestAction('${c.id}','${m.id}','later')">稍后</button><button class="minibtn" onclick="event.stopPropagation();suspicionRequestAction('${c.id}','${m.id}','refuse')">拒绝</button></div>`:''}`;}
  if(m.type==='musicinvite')return `<div class="card" style="cursor:pointer;border:1px solid rgba(189,230,242,.2);box-shadow:0 8px 24px rgba(15,55,72,.24)" onclick="event.stopPropagation();joinMusicSession('${c.id}','${(m.title||'').replace(/'/g,'')}')"><div class="cpay" style="background:linear-gradient(135deg,rgba(35,91,113,.96),rgba(82,132,152,.86) 56%,rgba(117,163,180,.78));border:0"><div class="big" style="width:42px;height:42px;flex:0 0 42px;border-radius:14px;display:flex;align-items:center;justify-content:center;background:linear-gradient(145deg,rgba(255,255,255,.18),rgba(255,255,255,.055));border:1px solid rgba(225,248,255,.2);box-shadow:inset 0 1px 0 rgba(255,255,255,.14)">${svgIc('music',32,'#effcff',1.45)}</div><div><div class="t1">一起听歌</div><div class="t2">${esc(m.title||'')}${m.artist?' · '+esc(m.artist):''}</div></div></div><div class="cfoot" style="background:linear-gradient(90deg,rgba(31,71,89,.96),rgba(68,108,126,.92));color:#d8edf5;border-top:1px solid rgba(221,246,255,.1)">${svgIc('note',14,'#b9dce8',1.55)} 点击进入一起听</div></div>`;
  if(m.type==='cinemainvite'){const st=m.status||'pending',accepted=st==='accepted',pending=st==='pending',kind=m.kind==='book'?'共读':'观影',who=me?'我发起':'TA发起';return `<div class="cin-invite-card"><div class="cin-invite-glow"></div><div class="cin-invite-head">${svgIc('video',17,'#e9d8e5')} PRIVATE SCREENING · ${who}</div><div class="cin-invite-title">${esc(m.title||'未命名')}</div><div class="cin-invite-meta"><span>${m.kind==='book'?'READING ROOM':'SCREENING ROOM'}</span><b>${kind}邀请</b></div><div class="cin-invite-status ${st}">${accepted?'邀请已同意 · 可以进入':st==='declined'?'邀请已拒绝':'等待回应'}</div></div>${!me&&pending?`<div class="cin-invite-actions"><button onclick="event.stopPropagation();cinemaRespondInvite('${c.id}','${m.id}',true)">同意并进入</button><button onclick="event.stopPropagation();cinemaRespondInvite('${c.id}','${m.id}',false)">婉拒</button></div>`:accepted?`<button class="cin-invite-enter" onclick="event.stopPropagation();cinemaOpenInviteCard('${c.id}','${m.id}')">进入放映室</button>`:''}`;}
  if(m.type==='albummemory')return photoAlbumMemoryHTML(m);
  /* ROLE_VIDEO_V1：角色拍的「我眼中的你」视频卡片，没有气泡包边 */if(m.type==='jointmemory')return jointMemoryCardHTML(c,m);
  if(m.type==='rolevideo')return typeof RoleVideo!=='undefined'?RoleVideo.cardHTML(c,m):'<div class="tstamp"><span>[视频]</span></div>';
  if(m.type==='image'){
    if(m.drawing)return chatDrawingImageHTML(c,m);
    if(m.textCard)return `<div class="photo-text-card" role="img" aria-label="照片：${esc(m.desc||'未填写描述')}"><div class="photo-text-title">照片</div><div class="photo-text-desc">${esc(m.desc||'未填写描述')}</div></div>`;
    if(m.pending)return `<div class="imgmsg imgpending"><span class="dots"><span></span><span></span><span></span></span>照片生成中…</div>`;
    if(!m.src)return `<div class="imgmsg imgfail"${m.failed&&m.genPrompt?` onclick="event.stopPropagation();retryGeneratedImage('${c.id}','${m.id}')" style="cursor:pointer"`:''}>[${m.mediaCleaned?'图片缓存已清理':'图片'}]${m.desc?'：'+esc(m.desc):''}<br><small style="opacity:.68">${m.failed?esc(generatedImageFailureLabel(m.errText))+(m.genPrompt?' · 点这里重试':''):''}</small></div>`;
    return `${m._albumShare?'<div class="photo-album-chat-image">':''}<div class="imgmsg" onclick="event.stopPropagation();wxImgTap('${c.id}','${m.id}')"><img src="${m.src}">${typeof photoAlbumSourceHTML==='function'?photoAlbumSourceHTML(m):''}</div>${m._albumShare?'</div>':''}`;
  }
  if(m.type==='transfer')return payCard('t',m,me,c.id);
  if(m.type==='redpacket')return payCard('r',m,me);
  if(m.type==='location')return liveLocCardHTML(c,m,me);
  if(m.type==='file'){const readable=!!String(m.text||'').trim()||!!m.codeTask||!!m.christmasTree,tip=m.christmasTree?'点开播放':m.codeTask?codeTaskState(m):m.reading?'正在读…':(readable?'点开看内容':String(m.unreadable||''));
    return `<div class="card cfile${m.christmasTree?' christmas-file':''}${readable?' cfile-open':''}" style="flex-direction:row-reverse${m.christmasTree?';width:fit-content;max-width:min(215px,calc(100vw - 100px));min-width:0;box-sizing:border-box':''}"${readable?` onclick="event.stopPropagation();chatFileOpen('${c.id}','${m.id}')"`:''}><i class="chat-file-yellow" aria-hidden="true" style="display:grid;place-items:center;flex:0 0 39px;height:48px;border-radius:5px 13px 5px 5px;background:#e49b3e;color:#fff;font-style:normal;font-size:11px;font-weight:700">${esc((String(m.name||'').split('.').pop()||'FILE').toUpperCase().slice(0,4))}</i><div><div class="n">${esc(m.name)}</div><div class="s">${esc([m.size||'',tip].filter(Boolean).join(' · '))}</div></div></div>`;}
  if(m.type==='spycard')return `<div class="card spy-access-card"><div class="spy-access-main"><div class="spy-access-top"><span class="spy-access-brand">PHONE ACCESS</span><span class="spy-access-state">${svgIc('check',12,'currentColor')} 已授权</span></div><div class="spy-access-icon">${svgIc('spyphone',26,'currentColor',1.4)}</div><h3 class="spy-access-title">小手机查看权限</h3><div class="spy-access-sub">已授权给 ${esc(c.remark||c.name)}</div><div class="spy-access-scope"><span>聊天</span><span>钱包</span><span>朋友圈</span><span>动态</span></div></div><div class="spy-access-foot">${svgIc('shield',12,'currentColor',1.5)}<span>专属权限 · 仅限当前聊天</span></div></div>`;
  if(m.type==='ticket'&&m.trip)return tvTicketCardHTML(m.trip,getC(m.trip.cid));
  if(m.type==='attractionTicket'&&m.order)return NorthTravelOrders.card(m.order);
  if(m.type==='mailforward')return typeof mailForwardCard==='function'?mailForwardCard(m,c.id):'<div style="padding:8px 10px;line-height:1.5">转发信件：'+esc(String(m.letter&&m.letter.subject||'一封来信'))+'</div>';
  if(m.type==='hotel'&&m.hotel)return tvHotelCardHTML(m.hotel);
  if(m.type==='dice')return `<div style="font-size:46px;line-height:1">${['','⚀','⚁','⚂','⚃','⚄','⚅'][m.value]||'🎲'}<span style="font-size:15px;color:#999;margin-left:6px">${m.value}点</span></div>`;
  if(m.type==='thoughtcard')return `<div class="thought-egg-chat-card" role="button" tabindex="0" aria-label="打开隐藏心声卡片" onclick="event.stopPropagation();thoughtMessageOpen('${m.id}',this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();thoughtMessageOpen('${m.id}',this)}"><div class="thought-egg-chat-kicker">FOR YOUR EYES ONLY</div><div class="thought-egg-chat-title">有些话<br>只想让你看见</div><div class="thought-egg-chat-foot"><span>${m.openedAt?'再次打开':'一份未说完的心事'}</span><i></i></div></div>`;
  if(m.type==='gift'){const effect=m.from==='ta'&&giftEffectKind(m.name),pend=(m.from==='ta'&&!m.received&&!m.declined&&!m.shipping&&!effect);
    const status=m.shipping?'已寄出 · 明日送达信箱':m.declined?(m.from==='ta'?'已拒收':'对方拒收 · 已退回'):m.received?(m.from==='ta'?'已领取':'对方已收下'):(m.from==='ta'?'等待领取':'待对方收下'),price=(+m.price||0)>0?'¥'+(+m.price).toFixed(2):'专属赠礼';
    if(effect){const color=m.giftRecipe&&m.giftRecipe.boxColor||giftBoxColor(m.id);return `<div class="giftcard giftcard-effect giftcard-simple" role="button" tabindex="0" aria-label="打开${esc(m.name)}礼物特效" onclick="event.stopPropagation();giftMessageOpen('${m.id}',this)" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();giftMessageOpen('${m.id}',this)}">${giftBoxCardArt(color)}<div class="gift-simple-copy"><strong>${esc(m.name)}</strong><small>${giftBoxEnglish(effect)}</small></div></div>`;}
    return `<div class="giftcard"><div class="giftmain"><div class="giftline">${svgIc('gift',30,'#d7d7dc',1.35)}</div><div class="giftcopy"><div class="gifteyebrow">PRIVATE GIFT</div><div class="giftname">${esc(m.name)}</div><div class="giftmeta">${price}　·　${status}</div></div></div><div class="giftfoot"><span>${m.shop?esc(m.shop):'私人赠礼'}</span><span>GIFT DELIVERY</span></div></div>${pend?`<div style="display:flex;gap:7px;margin-top:6px"><button class="minibtn" style="background:#e7e7ea;color:#1c1c1f;border:0" onclick="event.stopPropagation();receiveGift('${m.id}')">领取</button><button class="minibtn" style="background:#25262a;color:#aaa;border:1px solid #3b3c41" onclick="event.stopPropagation();rejectGift('${m.id}')">拒收</button></div>`:''}`;}
  if(m.type==='deliveryorder'&&typeof deliveryRealChatCardHTML==='function')return deliveryRealChatCardHTML(c,m,me);
  if(m.type==='calendarcreated')return m.calendarRole===c.id?calCreatedCardHTML(m):'';if(m.type==='calendarinvite')return m.calendarRecipient===c.id?calInviteCardHTML(m):'';if(m.type==='rolecalendarshare')return m.calendarRole===c.id?roleCalShareCard(m):'';if(m.type==='calendarshare')return m.calendarRecipient===c.id?calShareCard(m):'';if(m.type==='shopshare'&&typeof NorthMarketBusiness!=='undefined')return NorthMarketBusiness.shareCard(m.shopShare);if(m.type==='shopquery')return '';
  if(m.type==='marketfood'&&typeof NorthMarketBusiness!=='undefined')return NorthMarketBusiness.roleFoodCard(c,m);
  if(m.marketGiftOrderId&&typeof NorthMarket!=='undefined')return NorthMarket.giftCard(c,m);
  if(m.marketRequestId&&typeof NorthMarket!=='undefined')return NorthMarket.card(c,m);
  if(m.type==='food'&&typeof NorthCommerceFood!=='undefined')return NorthCommerceFood.card(c,m);
  if(m.type==='food'){const pend=(m.from==='ta'&&!m.received&&!m.declined&&(m.arrived||!m.deliverAt));const delivering=(m.from==='me'&&m.received&&m.deliverAt&&!m.delivered)||(m.from==='ta'&&m.deliverAt&&!m.arrived&&!m.received&&!m.declined);
    const t2=m.declined?'已拒收·已退款':delivering?'配送中…约15分钟':m.received?(m.from==='me'?'已送达·ta吃上了':'已签收'):(m.from==='ta'?'已送达·点击签收':'¥'+(+m.price).toFixed(2)+'·等ta收');
    return `<div class="card"><div class="cpay" style="background:${(m.received||m.declined)?'#d9b48a':'#ffb83b'}"><div class="big">${svgIc('food',30,'#fff')}</div><div><div class="t1">${esc(m.name)}</div><div class="t2">${t2}</div></div></div><div class="cfoot">${m.shop?esc(m.shop)+' · ':''}外卖订单</div></div>${pend?`<div style="display:flex;gap:6px;margin-top:4px"><button class="minibtn" style="background:#ffb83b;color:#fff" onclick="event.stopPropagation();foodReceive('${m.id}')">签收</button><button class="minibtn" onclick="event.stopPropagation();foodReject('${m.id}')">拒收</button></div>`:''}`;}
  if(m.type==='payreject'){return `<div class="wx-pay-card" style="width:232px;background:linear-gradient(135deg,#26232a,#2d2932);border-radius:13px;overflow:hidden;border:.5px solid rgba(255,255,255,.1)"><div style="padding:12px 15px 13px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div style="color:#9a9aa8;font-size:11px;letter-spacing:2px;white-space:nowrap">婉 拒 代 付</div><div style="color:#9a9aa8;font-size:16px;white-space:nowrap">¥${(+m.price).toFixed(2)}</div></div><div class="wx-pay-card-name" style="color:#c8c8d2;font-size:14px;margin-top:7px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;word-break:break-word">${esc(m.name||'')}</div></div></div>`;}
  if(m.type==='paycard'){if(m.travelPayment&&typeof NorthTravelPayment!=='undefined')return NorthTravelPayment.card(m);return `<div class="wx-pay-card" style="width:232px;background:linear-gradient(135deg,#2a2320,#342a23);border-radius:13px;overflow:hidden;border:.5px solid rgba(220,180,120,.32)"><div style="padding:13px 15px 12px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div style="color:#e0c48a;font-size:11px;letter-spacing:2px;white-space:nowrap">代 付 请 求</div><div style="color:#e0c48a;font-size:19px;font-weight:700;white-space:nowrap">¥${(+m.price).toFixed(2)}</div></div><div class="wx-pay-card-name" style="color:#f0f0f0;font-size:15px;font-weight:600;margin-top:8px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;word-break:break-word">${esc(m.name)}</div></div><div style="padding:9px 15px;border-top:1px dashed rgba(255,255,255,.13);color:#9a9088;font-size:11px">${esc(m.shop||'商城')} · 想请你帮我付一下</div></div>`;}
  if(m.type==='paid'){if(m.travelPayment&&typeof NorthTravelPayment!=='undefined')return NorthTravelPayment.card(m);return `<div class="wx-pay-card" style="width:232px;background:linear-gradient(135deg,#16281d,#1e3628);border-radius:13px;overflow:hidden;border:.5px solid rgba(120,200,150,.32)"><div style="padding:13px 15px 14px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div style="color:#7fd0a0;font-size:11px;letter-spacing:2px;white-space:nowrap">代 付 成 功</div><div style="color:#7fd0a0;font-size:18px;font-weight:700;white-space:nowrap">¥${(+m.price).toFixed(2)}</div></div><div class="wx-pay-card-name" style="color:#eef2ee;font-size:15px;margin-top:8px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;word-break:break-word">${esc(m.name)}</div></div></div>`;}
  if(m.type==='tweetcard'){return `<div class="card" style="width:240px;background:#16181c;border:1px solid #2f3336"><div style="padding:11px"><div style="color:#71767b;font-size:11px;margin-bottom:4px">𝕏 来自X的推文</div><div style="color:#e7e9ea;font-size:13px;font-weight:700">${esc(m.tname)} <span style="color:#71767b;font-weight:400">${esc(m.thandle||'')}</span></div><div style="color:#d7d9db;font-size:13px;margin-top:4px">${esc(m.ttext)}</div></div></div>`;}
  if(m.type==='dycard'){return `<div class="card" style="width:230px;background:#16181c;border:1px solid #333;overflow:hidden"><div style="height:120px;background:${DY_GRADS[0]};display:flex;align-items:center;justify-content:center;font-size:48px;position:relative">${esc(m.emoji||'🎬')}<span style="position:absolute;left:8px;top:6px;color:#fff;font-size:11px;font-weight:700">🎵 抖音</span><span style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:34px;color:rgba(255,255,255,.7)">▶︎</span></div><div style="padding:9px 11px"><div style="color:#fff;font-size:13px;font-weight:700">@${esc(m.author||'用户')}</div><div style="color:#ccc;font-size:12px;margin-top:3px">${esc(m.desc||'')}</div></div></div>`;}
  if(m._favorite&&typeof wxFavoriteForwardHTML==='function')return wxFavoriteForwardHTML(m);
  if(m.type==='chatlog'){const prev=(m.lines||[]).slice(0,3).map(l=>l.who+'：'+l.text).join('\n');return `<div class="card" style="width:240px;background:#2c2c2e" onclick="event.stopPropagation();openChatlog('${m.id}')"><div style="padding:11px"><div style="color:#9ec5fe;font-size:13px;font-weight:700;margin-bottom:5px">📑 ${esc(m.title)}</div><div style="color:#aaa;font-size:12px;white-space:pre-wrap;line-height:1.5">${esc(prev)}${(m.lines||[]).length>3?'\n…':''}</div></div><div class="cfoot" style="background:rgba(255,255,255,.06);color:#888">共${(m.lines||[]).length}条 · 点击查看</div></div>`;}
  if(m.type==='tcollect'){return `<div class="card"><div class="cpay done"><div class="big">${svgIc('money',30,'#fff')}</div><div><div class="t1">已收款</div><div class="t2">¥${(+m.amount).toFixed(2)} 对方已收下你的转账</div></div></div><div class="cfoot">微信转账</div></div>`;}
  if(m.type==='treject'){return `<div class="card"><div class="cpay" style="background:#8a8a8a"><div class="big">${svgIc('refresh',30,'#fff')}</div><div><div class="t1">已退还</div><div class="t2">¥${(+m.amount).toFixed(2)} 对方拒收了转账</div></div></div><div class="cfoot">微信转账 · 已退回你钱包</div></div>`;}
  if(m.type==='voice'){if(typeof NorthVoiceExpressive!=='undefined')NorthVoiceExpressive.normalize(m);const dur=voiceDisplayDuration(m),wide=Math.min(60+dur*8,200),loading=voiceTtsPending(m);
    return `<div class="bubble voiceb${loading?' loading':''}${m._playWhenReady?' queued':''}${voiceBarActive(m.id)?' playing':''}${_bl.cls}" style="min-width:${wide}px;${_bl.css}" data-vid="${m.id}" aria-busy="${loading?'true':'false'}" onclick="event.stopPropagation();vtoggle('${m.id}')">${_bi}<span class="vwave"><i></i><i></i><i></i><i></i></span><span class="vdur">${dur}″</span></div>${m.showText?`<div class="vtext" style="${voiceTranslationLook(c,me)}">${esc(m.trans||m.content)}</div>`:''}${quoteBar(c,m)}`;}
  if(m.type==='sticker'){const stk=storedImageDisplaySource(m.img);return `<div class="stickermsg">${isImg(stk)?`<img src="${stk}">`:''}${m.meaning?`<div class="stkm">${esc(m.meaning)}</div>`:''}</div>`;}
  if(m.type==='familycard'){if(typeof familyMonthlyCardHTML==='function')return familyMonthlyCardHTML(m,c);const bnd=m.bound;
    return `<div class="card"><div class="cpay" style="background:#e8527f"><div class="big">💳</div><div><div class="t1">亲属卡 · 每月¥${(+m.quota).toFixed(0)}</div><div class="t2">${bnd?'已绑定，用ta的额度消费':(m.declined?'你拒绝了':'邀请你绑定亲属卡')}</div></div></div><div class="cfoot">亲属卡邀请</div></div>${(!bnd&&!m.declined)?`<div style="display:flex;gap:6px;margin-top:4px"><button class="minibtn" style="background:#07c160;color:#fff" onclick="event.stopPropagation();acceptFamily('${m.id}')">接受</button><button class="minibtn" onclick="event.stopPropagation();declineFamily('${m.id}')">拒绝</button></div>`:''}`;}
  if(m.type==='familybuy'){if(m.travelPayment&&typeof NorthTravelPayment!=='undefined')return NorthTravelPayment.card(m);return `<div class="card"><div class="cpay" style="background:#e8527f"><div class="big">🛍️</div><div><div class="t1">亲属卡消费 ¥${(+m.price).toFixed(2)}</div><div class="t2">${esc(m.name)}</div></div></div><div class="cfoot">本月已用 ¥${(+m.used).toFixed(0)}/${(+m.quota).toFixed(0)}</div></div>`;}
  if(m.type==='namecard'){const his=m.dir==='his';/* 跟真实微信一样的简约名片：深色主题深灰、白色主题白色 */
    const foot=his?(m.added?'<span class="wxcard-state ok">已添加到通讯录</span>':(m.declined?'<span class="wxcard-state">你拒绝了这个推荐</span>':'')):(m._accepted?'<span class="wxcard-state ok">对方已添加</span>':'<span class="wxcard-state">等ta添加</span>');
    return `<div class="card wxcard" onclick="event.stopPropagation();go('hiscard',{mid:'${m.id}'})"><div class="wxcard-top">${av(m.avatar||'🙂','sm')}<div class="wxcard-main"><div class="wxcard-name">${esc(m.cname)}</div>${m.persona?`<div class="wxcard-sub">${esc(m.persona)}</div>`:''}</div></div><div class="wxcard-foot"><span>个人名片</span>${foot}</div></div>`;}
  if(m.type==='weblink'&&m.webShare)return webShareCardHTML(m);
  if(m.type==='weblink'){return `<div class="card" style="width:240px;background:#13233a;border:1px solid #2a4a72" onclick="event.stopPropagation();viewWeblink('${m.id}')"><div style="padding:11px"><div style="color:#71767b;font-size:11px;margin-bottom:4px">🌐 网页/搜索结果</div><div style="color:#cfe3ff;font-size:13px;font-weight:700">${esc(m.title)}</div><div style="color:#9fb6d4;font-size:12px;margin-top:4px;line-height:1.5">${esc((m.snippet||'').slice(0,90))}${(m.snippet||'').length>90?'…':''}</div></div><div class="cfoot" style="background:rgba(255,255,255,.05);color:#7db3ff">点击查看全文</div></div>`;}
//@@ web
  if(m.type==='dateinvite'){const done=m.accepted||m.declined;return `<div class="card" style="width:240px;background:#3a1624;border:1px solid #b34a6a"><div style="padding:12px"><div style="color:#ff9ec4;font-size:11px;margin-bottom:4px">${svgIc('heart',12,'#ff9ec4')} 线下约会邀请</div><div style="color:#ffd6e6;font-size:14px;font-weight:600">约你见面</div><div style="color:#e8a8bd;font-size:13px;margin-top:5px">🕐 ${esc(m.when||'看你时间')}<br>📍 ${esc(m.loc||'老地方')}</div></div><div class="cfoot" style="color:#c98">${m.accepted?'你答应啦💗':m.declined?'你拒绝了':'ta在等你答应'}</div></div>${done?'':`<div style="display:flex;gap:6px;margin-top:4px"><button class="minibtn" style="background:#07c160;color:#fff" onclick="event.stopPropagation();acceptDate('${m.id}')">同意，去赴约</button><button class="minibtn" onclick="event.stopPropagation();declineDate('${m.id}')">改天</button></div>`}`;}
//@@ private
  if(m.type==='dateinvite'){const done=m.accepted||m.declined;return `<div class="card" style="width:240px;background:#3a1622;border:1px solid #b34a6a"><div style="padding:12px"><div style="color:#ff9ec4;font-size:11px;margin-bottom:4px">${svgIc('heart',12,'#ff9ec4')} 线下约会邀请</div><div style="color:#ffd6e6;font-size:14px;font-weight:600">约你见面</div><div style="color:#e8a8bd;font-size:13px;margin-top:5px">🕐 ${esc(m.when||'看你时间')}<br>📍 ${esc(m.loc||'老地方')}</div></div><div class="cfoot" style="color:#c98">${m.accepted?'你答应啦💗':m.declined?'你拒绝了':'ta在等你答应'}</div></div>${done?'':`<div style="display:flex;gap:6px;margin-top:4px"><button class="minibtn" style="background:#07c160;color:#fff" onclick="event.stopPropagation();acceptDate('${m.id}')">同意，去赴约</button><button class="minibtn" onclick="event.stopPropagation();declineDate('${m.id}')">改天</button></div>`}`;}
//@@ end
  if(m.type==='outpass'){const st=m.status;return `<div class="card" style="width:240px;background:#23303a;border:1px solid #3a6b8a"><div style="padding:12px"><div style="color:#9ec5fe;font-size:11px;margin-bottom:4px">📍 出门报备申请</div><div style="color:#dbeafe;font-size:14px;font-weight:600">去：${esc(m.where||'')}</div>${m.who?`<div style="color:#a9c7e8;font-size:12px;margin-top:3px">同行：${esc(m.who)}</div>`:''}${m.dur?`<div style="color:#a9c7e8;font-size:12px">时长：${esc(m.dur)}</div>`:''}</div><div class="cfoot" style="color:${st==='approved'?'#19a463':st==='rejected'?'#fa5151':'#c9a86b'}">${st==='approved'?'✅ ta批准了'+(m.reason?'：'+esc(m.reason):''):st==='rejected'?'🚫 ta驳回了'+(m.reason?'：'+esc(m.reason):''):'⏳ 等ta批准'}</div></div>`;}
  if(m.type==='familyreq'){return `<div class="card"><div class="cpay" style="background:#e8527f"><div class="big">💳</div><div><div class="t1">亲属卡申请</div><div class="t2">想绑定你的亲属卡用额度</div></div></div><div class="cfoot">等ta同意并设额度</div></div>`;}
  if(m.type==='roleplayinvite'){const st=m.finished?'本局已结束':(m.active?'剧情进行中':'等待进入'),who=me?'我发起':'TA发起',roles=me?((m.hisRole?('TA扮演：'+esc(m.hisRole)):'')+(m.meRole?('<br>我扮演：'+esc(m.meRole)):'')):((m.meRole?('本局你扮演：'+esc(m.meRole)):'')+(m.hisRole?('<br>TA扮演：'+esc(m.hisRole)):''));
    return `<div class="card" style="width:252px;background:linear-gradient(145deg,#101821,#172233);border:1px solid #435267;box-shadow:0 8px 22px rgba(0,0,0,.22)"><div style="padding:13px 13px 12px"><div style="color:#9db0c6;font-size:11px;margin-bottom:7px;display:flex;align-items:center;gap:6px;letter-spacing:.5px">${svgIc('mask',13,'#9db0c6')} 角色扮演房间 · ${esc(who)}</div><div style="color:#eef3f8;font-size:15px;font-weight:700;line-height:1.35">${esc(m.title||'本次剧情')}</div><div style="color:#9fb0c0;font-size:12px;margin-top:7px;line-height:1.65">${roles}${m.when?('<br>时间：'+esc(m.when)) : ''}</div></div><div class="cfoot" style="color:#8fa0b6;background:rgba(255,255,255,.05)">${esc(st)}</div></div><div style="display:flex;gap:6px;margin-top:5px"><button class="minibtn" style="background:#243447;color:#fff" onclick="event.stopPropagation();openRoleplayFromCard('${m.roomId||c.id}')">${m.finished?'查看存档':'进入剧情'}</button></div>`;}
  if(m.type==='gameinvite'){const st=m.status,playing=st==='accepted',rolePending=!me&&st==='pending';if(m.game==='drawguess')return `<div class="dg-invite"><i>${gameLineIcon('drawguess')}</i><div class="dg-invite-copy"><small>DRAWING ROOM · PRIVATE</small><b>你画我猜</b><span>${me?'我想和你一笔一笔画':'想邀请你进入画室'}</span></div><div class="dg-invite-lines"><i></i><i></i><i></i></div><footer>${st==='accepted'?'邀请已接受':st==='declined'?'这次没有进入画室':me?'等待TA回应':'等待你的选择'}</footer></div>${rolePending?`<div class="dg-invite-actions"><button onclick="event.stopPropagation();roleGameInviteDecide('${c.id}','${m.id}',true)">接受邀请</button><button onclick="event.stopPropagation();roleGameInviteDecide('${c.id}','${m.id}',false)">婉拒</button></div>`:''}${playing?`<div class="dg-invite-actions"><button onclick="event.stopPropagation();enterGameNow('${c.id}','drawguess')">进入画室</button></div>`:''}`;
//@@ web
    if(m.game==='gomoku')return gomokuCard(c,m,me);
//@@ private
//@@ end
    if(m.game==='beads'&&typeof beadInviteCardHTML==='function')return beadInviteCardHTML(c,m,me,rolePending,playing);
    if(m.game==='heartquiz'){const statusText=st==='accepted'?'邀请已接受 · 可以开始':st==='declined'?'这次暂不进入问卷':me?'等待TA回应':'等待你的选择',who=me?'我发出的邀请':esc(c.remark||c.name)+' 邀请你';return `<div class="hq-invite-card ${st||'pending'}"><div class="hq-invite-main"><div class="hq-invite-head"><i>${gameLineIcon('heartquiz')}</i><span>${who}</span></div><h3>心动审判</h3><p>三十次选择，看看彼此会把答案锁在哪一边。</p><div class="hq-invite-meta"><span>白卷</span><i></i><span>黑卷</span><b>30 QUESTIONS</b></div></div><div class="hq-invite-foot"><span>${statusText}</span><em>›</em></div></div>${rolePending?`<div class="hq-invite-actions"><button onclick="event.stopPropagation();roleGameInviteDecide('${c.id}','${m.id}',true)">接受邀请</button><button onclick="event.stopPropagation();roleGameInviteDecide('${c.id}','${m.id}',false)">婉拒</button></div>`:''}${playing?`<div class="hq-invite-actions enter"><button onclick="event.stopPropagation();enterGameNow('${c.id}','heartquiz')">进入心动审判</button></div>`:''}`;}
    return `<div class="card" style="width:240px;background:#1d2342;border:1px solid #4a5bb0"><div style="padding:12px"><div style="color:#9db4ff;font-size:11px;margin-bottom:4px">游戏邀请</div><div style="color:#e3e9ff;font-size:14px;font-weight:600">${esc(m.ge||'')} ${esc(m.gname||'一起玩')}</div><div style="color:#aab6e8;font-size:12px;margin-top:5px">想拉你进游戏空间一起玩</div></div><div class="cfoot" style="color:#8fa0d8">${st==='accepted'?'已经答应':st==='declined'?'这会儿不想玩':'等待回应'}</div></div>${playing?`<div style="display:flex;gap:6px;margin-top:4px"><button class="minibtn" style="background:#5b6bd6;color:#fff" onclick="event.stopPropagation();enterGameNow('${c.id}','${m.game}')">进入游戏</button></div>`:''}`;}
  return `<div class="bubble${_bl.cls}"${_bl.css?` style="${_bl.css}"`:''}>${_bi}${esc(m.content)}</div>${roleTextTranslationHTML(c,m,me)}${quoteBar(c,m)}`;}
function vtoggle(mid){let m,owner;for(const k in S.messages){const x=S.messages[k].find(y=>y.id===mid);if(x){m=x;owner=k;break;}}if(!m)return;
  audioUnlock();   // 在点击手势里同步解锁音频(iOS必须如此),否则等TTS网络回来再唤醒就来不及、没声音
  if(voiceTtsPending(m)){m._playWhenReady=true;refreshVoiceBubble(m);warmVoiceMsg(m,m.role==='user'?S.me:getC(owner));return;}
  voiceBarWant(mid);speakMsg(m,m.role==='user'?S.me:getC(owner));   // 点一下就播放，可重复点重复听
  const el=document.querySelector('[data-vid="'+mid+'"]');
  if(el){
    if(!m.showText&&!m._recordedVoice){m.showText=true;save();const wrap=el.parentNode,c=getC(owner),me=m.role==='user';if(wrap&&!wrap.querySelector('.vtext'))wrap.insertAdjacentHTML('beforeend','<div class="vtext" style="'+voiceTranslationLook(c,me)+'">'+esc(m.content||'')+(m.trans?'<br><span>译：'+esc(m.trans)+'</span>':'')+'</div>');}}}
const EMOJIS=['😀','😄','😅','😂','🥲','😊','😍','🥰','😘','😋','😜','🤪','😎','🥳','😏','😴','🤤','😭','😢','😤','😡','🥺','🙄','😬','😳','🥹','😱','🤔','🫡','🤗','🤭','😶','🙃','👍','👎','👌','🙏','👏','🤝','💪','🫶','❤️','🧡','💛','💚','💙','💜','🖤','🤍','💔','💕','💞','💯','🔥','✨','🎉','🌸','🐱','🍰','☕','🍻','🎀'];
let _stkBusy=false;
function emojiPanel(id){const stk=S.me.stickers||[];
  return `<div style="font-size:12px;color:#888;margin:4px 0 4px;display:flex;justify-content:space-between;gap:6px;align-items:center"><span>自定义表情（带含义，角色直接看懂）</span><span>${_stkSel?`<span class="minibtn" onclick="stkSelDelete()" style="color:#fa5151">删除选中 (${_stkSel.length})</span><span class="minibtn" onclick="stkSelToggle()" style="margin-left:4px">取消</span>`:`<span class="minibtn" onclick="addSticker()">＋ 添加</span><span class="minibtn" onclick="openStickerBatchImport()" style="margin-left:4px">批量</span>${stk.length?'<span class="minibtn" onclick="stkSelToggle()" style="margin-left:4px">多选</span>':''}`}</span></div>
    <div class="estk${_stkSel?' selmode':''}">${stk.map((s,i)=>`<div class="s${_stkSel&&_stkSel.includes(i)?' on':''}" onclick="${_stkSel?`stkSelTap(${i})`:`sendSticker('${id}',${i})`}">${_stkSel?`<span class="x" style="color:${_stkSel.includes(i)?'#07c160':'#888'}">${_stkSel.includes(i)?'☑':'⚪'}</span>`:`<span class="x" onclick="event.stopPropagation();delSticker(${i})">✕</span>`}${stickerImageHTML(s.img)}<small>${esc(s.meaning||'')}</small></div>`).join('')||'<div style="color:#666;font-size:12px;padding:8px">还没有自定义表情，点「＋ 添加」上传</div>'}</div>`;}
function insertEmoji(e){const ta=$('#cinput');if(ta){ta.value+=e;ta.focus();}}
function sendSticker(id,i){const s=(S.me.stickers||[])[i];if(!s)return;const p=$('#panel');if(p)p.classList.remove('show');pushMsg(id,{role:'user',type:'sticker',img:s.img,meaning:s.meaning,id:uid()});scheduleReply(id);}
function addSticker(){pickFile('image/*',async f=>{const img=await compress(f,260,.8);const meaning=prompt('这个表情是什么意思？（比如：伤心、得意、求抱抱）','');
  S.me.stickers=S.me.stickers||[];S.me.stickers.push({img,meaning:(meaning||'').trim()});save();_panelPage='emoji';render();const p=$('#panel');if(p)p.classList.add('show');toast('表情已添加');});}
function _stkName(f){return (f&&f.name?f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim():'');}
let _stickerBatchPending=[],_stickerBatchText='';
function addStickersBatch(){openStickerBatchImport();stickerBatchPickFiles();}
function openStickerBatchImport(){_stickerBatchPending=[];_stickerBatchText='';renderStickerBatchImport();}
function stickerAttr(s){return esc(s).replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function stickerImageHTML(value,extra){const raw=String(value||''),attrs=extra?(' '+extra):'';if(isStoredImgRef(raw)){const key=raw.slice(4),src=_imgCache[key]||IDB_IMAGE_PLACEHOLDER;return `<img src="${stickerAttr(src)}" data-idb-src="${stickerAttr(key)}"${attrs}>`;}return `<img src="${stickerAttr(raw)}"${/^https?:/i.test(raw)?' referrerpolicy="no-referrer"':''}${attrs}>`;}
async function warmStickerImages(rows){const keys=[...new Set((rows||[]).map(x=>String(x&&x.img||'')).filter(isStoredImgRef).map(x=>x.slice(4)).filter(k=>k&&!_imgCache[k]))];if(!keys.length){hydrateStoredImageNodes();return false;}const found=await imgMany(keys);for(const k in found){_imgCache[k]=found[k];_imgRev.set(found[k],k);_imgReady.add(k);_visibleImageMisses.delete(k);}hydrateStoredImageNodes();privateTrimImageMemoryCache(keys);return Object.keys(found).length>0;}
function renderStickerBatchImport(){const cards=_stickerBatchPending.map((s,i)=>`<div style="position:relative;background:#18181a;border:1px solid #353538;border-radius:10px;padding:7px;min-width:0"><button type="button" onclick="stickerBatchRemove(${i})" style="position:absolute;right:3px;top:3px;width:22px;height:22px;border:0;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;z-index:2">×</button><img src="${stickerAttr(s.img)}" style="width:100%;aspect-ratio:1;object-fit:contain;border-radius:7px;background:#0d0d0e"><input value="${stickerAttr(s.meaning||'')}" oninput="stickerBatchSetMeaning(${i},this.value)" placeholder="表情含义" style="box-sizing:border-box;width:100%;margin-top:6px;padding:6px;border:1px solid #3b3b3e;border-radius:7px;background:#262628;color:#eee;font-size:12px"></div>`).join('');
  openModal(`<h3>一键上传表情包</h3><div class="hint">支持 JPG、PNG、GIF。可以多选或拖进来；导入前能预览并修改每张表情下面的含义。</div><div onclick="stickerBatchPickFiles()" ondragover="event.preventDefault();this.style.borderColor='#7aa7ff'" ondragleave="this.style.borderColor='#555'" ondrop="stickerBatchDrop(event)" style="border:1.5px dashed #555;border-radius:12px;padding:20px 10px;text-align:center;cursor:pointer;background:#19191b"><div style="font-size:28px">☁️</div><b>点击或拖拽上传表情包</b><div style="font-size:12px;color:#888;margin-top:5px">可一次选择多张图片</div></div><div class="field" style="margin-top:12px"><label>从图床网址批量添加</label><textarea id="stk_urls" rows="6" oninput="_stickerBatchText=this.value" placeholder="开心：https://example.com/happy.jpg&#10;伤心：https://example.com/sad.gif&#10;https://example.com/求抱抱.png">${esc(_stickerBatchText)}</textarea></div><div style="font-size:11px;color:#777;line-height:1.6;margin-top:-5px">支持“含义：网址”“网址 含义”或每行一个网址；不写含义时自动使用文件名。</div><button class="btn g" style="margin-top:9px" onclick="previewStickerBatchImport()">预览网址表情</button>${cards?`<div style="display:flex;justify-content:space-between;align-items:center;margin:13px 0 7px"><b>导入预览</b><span style="font-size:12px;color:#888">${_stickerBatchPending.length}/100，可直接改含义</span></div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;max-height:32vh;overflow:auto">${cards}</div>`:'<div style="color:#777;font-size:12px;text-align:center;padding:12px 0 2px">选择图片或粘贴网址后，预览会显示在这里</div>'}<div class="btns" style="margin-top:12px"><button class="btn g" onclick="stickerBatchCancel()">取消</button><button class="btn p" onclick="commitStickerBatchImport()">一键导入${_stickerBatchPending.length?' '+_stickerBatchPending.length:''}个</button></div>`);}
function normalizeStickerUrl(url){try{const clean=(''+url).trim().replace(/[，。；;、）)\]}>]+$/g,''),u=new URL(clean);return u.protocol==='http:'||u.protocol==='https:'?u.href:'';}catch(_){return '';}}
function stickerUrlName(url){try{const u=new URL(url),name=decodeURIComponent((u.pathname.split('/').pop()||'').replace(/\.[^.]+$/,''));return name.replace(/[_-]+/g,' ').trim();}catch(_){return '';}}
function parseStickerImportLine(line){line=(''+(line||'')).trim();if(!line)return null;const m=line.match(/https?:\/\/[^\s<>"']+/i);if(!m)return null;const img=normalizeStickerUrl(m[0]);if(!img)return null;let before=line.slice(0,m.index),after=line.slice(m.index+m[0].length);before=before.replace(/^(?:描述|含义|名称)\s*[:：]?\s*/,'').replace(/[\s:：=|｜-]+$/g,'').trim();after=after.replace(/^[\s:：=|｜-]+/g,'').trim();const meaning=(before||after||stickerUrlName(img)||'表情').slice(0,40);return {img,meaning,source:'url'};}
function parseStickerImportText(raw){const seen=new Set(),out=[];(''+(raw||'')).split(/\r?\n/).forEach(line=>{const s=parseStickerImportLine(line);if(s&&!seen.has(s.img)){seen.add(s.img);out.push(s);}});return out.slice(0,100);}
function stickerBatchSyncUrls(){const ta=$('#stk_urls');if(ta)_stickerBatchText=ta.value;const old=new Map(_stickerBatchPending.filter(s=>s.source==='url').map(s=>[s.img,s.meaning]));const files=_stickerBatchPending.filter(s=>s.source==='file'),urls=parseStickerImportText(_stickerBatchText).map(s=>{if(old.has(s.img))s.meaning=old.get(s.img);return s;});const seen=new Set();_stickerBatchPending=files.concat(urls).filter(s=>!seen.has(s.img)&&seen.add(s.img)).slice(0,100);return urls.length;}
function previewStickerBatchImport(){const n=stickerBatchSyncUrls();if(!n&&!_stickerBatchPending.length){toast('没有识别到可用的图片或网址');return;}renderStickerBatchImport();}
function stickerBatchPickFiles(){pickFiles('image/jpeg,image/png,image/gif,image/webp',fs=>stickerBatchAddFiles(fs));}
function stickerBatchDrop(e){e.preventDefault();stickerBatchAddFiles([...(e.dataTransfer&&e.dataTransfer.files||[])]);}
function stickerFileData(f){return new Promise(async(resolve,reject)=>{if(!f)return reject();if((f.type||'').toLowerCase()==='image/gif'){if(f.size>2*1024*1024)return reject(new Error('GIF_TOO_LARGE'));const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(f);return;}try{resolve(await compress(f,260,.82));}catch(e){reject(e);}});}
async function stickerBatchAddFiles(files){const ok=[...(files||[])].filter(f=>/^image\/(?:jpeg|png|gif|webp)$/i.test(f.type||''));if(!ok.length){toast('请选择 JPG、PNG 或 GIF 图片');return;}const room=Math.max(0,100-_stickerBatchPending.length);if(!room){toast('一次最多导入100个');return;}toast('正在读取 '+Math.min(room,ok.length)+' 张图片…');let n=0,large=0;for(const f of ok.slice(0,room)){try{_stickerBatchPending.push({img:await stickerFileData(f),meaning:_stkName(f)||'表情',source:'file'});n++;}catch(e){if(e&&e.message==='GIF_TOO_LARGE')large++;}}renderStickerBatchImport();if(large)toast('已加入 '+n+' 个；超过2MB的GIF请先压缩');}
function stickerBatchSetMeaning(i,value){if(_stickerBatchPending[i])_stickerBatchPending[i].meaning=(''+value).slice(0,40);}
function stickerBatchRemove(i){const ta=$('#stk_urls');if(ta)_stickerBatchText=ta.value;const removed=_stickerBatchPending[i];if(removed&&removed.source==='url')_stickerBatchText=_stickerBatchText.split(/\r?\n/).filter(line=>{const s=parseStickerImportLine(line);return !s||s.img!==removed.img;}).join('\n');_stickerBatchPending.splice(i,1);renderStickerBatchImport();}
function stickerBatchCancel(){_stickerBatchPending=[];_stickerBatchText='';closeModal();}
function commitStickerBatchImport(){stickerBatchSyncUrls();if(!_stickerBatchPending.length){toast('请先选择图片或粘贴网址');return;}S.me.stickers=S.me.stickers||[];const seen=new Set(S.me.stickers.map(s=>s.img));let n=0;_stickerBatchPending.forEach(s=>{if(seen.has(s.img))return;S.me.stickers.push({img:s.img,meaning:(s.meaning||'表情').trim().slice(0,40)});seen.add(s.img);n++;});save();_stickerBatchPending=[];_stickerBatchText='';closeModal();_panelPage='emoji';render();const p=$('#panel');if(p)p.classList.add('show');toast(n?'已一键导入 '+n+' 个表情':'这些表情已经添加过了');stickerLocalizeAll(true);}
/* v1726：用网址导入的表情只存了链接，很多图床/社交平台的图片链接过几天就过期或防盗链，表情就全不显示了。
   导入后（以及每次打开小手机后一次）把还能下载到的链接图存成本机图片；图床不允许跨域下载的就只能保留链接。 */
let _stkLocalizing=false,_stkLocalizeTried=new Set();
async function stickerLocalize(url){try{const ctl=typeof AbortController==='function'?new AbortController():null,t=ctl?setTimeout(()=>ctl.abort(),15000):0;const r=await fetch(url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:ctl?ctl.signal:undefined});clearTimeout(t);if(!r.ok)return '';const b=await r.blob();if(!/^image\//i.test(b.type||''))return '';return await stickerFileData(b);}catch(_){return '';}}
async function stickerLocalizeAll(force){if(_stkLocalizing)return;_stkLocalizing=true;try{const list=(S.me&&S.me.stickers)||[];let changed=0;for(const s of list.slice()){const url=String(s&&s.img||'');if(!/^https?:/i.test(url)||!force&&_stkLocalizeTried.has(url))continue;_stkLocalizeTried.add(url);const data=await stickerLocalize(url);if(!data)continue;const cur=(S.me.stickers||[]).find(x=>x&&x.img===url);if(cur){cur.img=data;cur.srcUrl=url;changed++;}}if(changed){save();if($('#panel'))stkPanelRerender();}}finally{_stkLocalizing=false;}}
if(typeof setTimeout==='function'&&typeof document!=='undefined')setTimeout(()=>{try{stickerLocalizeAll(false);}catch(_){}},20000);
function addStickerLinks(){previewStickerBatchImport();}
/* v1726：删一个表情整页重画，面板就滚回最上面——她说删表情会跳到最上面。重画前后把面板里能滚的地方的位置记下来再放回去。 */
function stkPanelRerender(){const sel=['#panel','#panel .ppage','#panel .estk','.estk'],pos=sel.map(q=>{const el=document.querySelector(q);return el?el.scrollTop:null;});_panelPage='emoji';render();const p=$('#panel');if(p)p.classList.add('show');sel.forEach((q,k)=>{const el=document.querySelector(q);if(el&&pos[k]!=null)el.scrollTop=pos[k];});}
function delSticker(i){S.me.stickers.splice(i,1);save();stkPanelRerender();}
/* v1726：批量删除。点「多选」进入，点表情勾选，「删除选中」一次删掉 */
let _stkSel=null;
function stkSelToggle(){_stkSel=_stkSel?null:[];stkPanelRerender();}
function stkSelTap(i){if(!_stkSel)return;const k=_stkSel.indexOf(i);if(k<0)_stkSel.push(i);else _stkSel.splice(k,1);stkPanelRerender();}
async function stkSelDelete(){if(!_stkSel||!_stkSel.length){toast('先点选要删除的表情');return;}const n=_stkSel.length;if(!await uiConfirm('删除选中的 '+n+' 个表情？'))return;const drop=new Set(_stkSel);S.me.stickers=(S.me.stickers||[]).filter((_,i)=>!drop.has(i));_stkSel=null;save();stkPanelRerender();toast('已删除 '+n+' 个表情');}
/* ===== 角色的表情包库（他能发的） ===== */
function aiStickerGroups(){S.aiStickerGroups=Array.isArray(S.aiStickerGroups)?S.aiStickerGroups.filter(g=>g&&g.id&&g.name):[];return S.aiStickerGroups;}
function aiStickerGroupName(id){const g=aiStickerGroups().find(x=>x.id===id);return g?g.name:'未分组';}
function aiPickSticker(want,c){let pool=S.aiStickers||[];const allow=c&&Array.isArray(c.stickerGroups)?c.stickerGroups.filter(Boolean):[];if(allow.length)pool=pool.filter(s=>allow.includes(s.groupId));if(!pool.length)return null;want=(''+(want||'')).trim();
  if(want){const hit=pool.filter(s=>s.meaning&&(s.meaning.indexOf(want)>=0||want.indexOf(s.meaning)>=0));if(hit.length)return hit[Math.floor(Math.random()*hit.length)];}
  return pool[Math.floor(Math.random()*pool.length)];}
let _aiStkTmp=null,_aiStkGroup='all';
function aiStkGroupValue(){return _aiStkGroup==='all'?'':_aiStkGroup;}
async function aiStkManager(){const all=S.aiStickers||[],groups=aiStickerGroups();if(_aiStkGroup!=='all'&&!groups.some(g=>g.id===_aiStkGroup))_aiStkGroup='all';const pool=all.map((s,i)=>({s,i})).filter(x=>_aiStkGroup==='all'||x.s.groupId===_aiStkGroup);await warmStickerImages(pool.map(x=>x.s));const tabs=[`<button class="minibtn" style="margin:0 6px 7px 0;background:${_aiStkGroup==='all'?'#07c160':'#2c2c2e'};color:#fff" onclick="aiStkGroupSet('all')">全部 ${all.length}</button>`].concat(groups.map(g=>`<button class="minibtn" style="margin:0 6px 7px 0;background:${_aiStkGroup===g.id?'#07c160':'#2c2c2e'};color:#fff" onclick="aiStkGroupSet('${g.id}')">${esc(g.name)} ${all.filter(s=>s.groupId===g.id).length}</button>`));openModal(`<h3>角色表情包（${all.length}）</h3><div class="hint">可按文件夹整理，再在角色资料里指定ta常用哪些分区。没有指定分区的旧角色仍可使用全部表情。</div><div style="margin-top:10px;display:flex;flex-wrap:wrap">${tabs.join('')}</div><div class="estk" style="margin-top:4px">${pool.map(x=>`<div class="s"><span class="x" onclick="aiStkDel(${x.i})">✕</span>${stickerImageHTML(x.s.img)}<small>${esc(x.s.meaning||'')}<br><span style="color:#777">${esc(aiStickerGroupName(x.s.groupId))}</span></small></div>`).join('')||'<div style="color:#666;font-size:12px;padding:8px">这个分区还没有表情</div>'}</div><div class="btns" style="margin-top:10px"><button class="btn p" onclick="aiStkAdd()">＋ 上传图片</button><button class="btn g" onclick="aiStkAddLinks()">🔗 URL添加</button></div><div class="btns" style="margin-top:8px"><button class="btn g" onclick="aiStkAddBatch()">批量上传</button><button class="btn g" onclick="aiStkGroupManage()">管理文件夹</button><button class="btn g" onclick="closeModal()">关闭</button></div>`);}
function aiStkGroupSet(id){_aiStkGroup=id||'all';aiStkManager();}
function aiStkGroupManage(){const groups=aiStickerGroups();openModal(`<h3>表情包文件夹</h3><div class="hint">新建后回到表情包页面，进入该文件夹再上传或粘贴URL，表情会直接放进这个文件夹。</div>${groups.map(g=>`<div class="bill"><div style="flex:1">${esc(g.name)}</div><button class="minibtn" onclick="aiStkGroupRename('${g.id}')">改名</button><button class="minibtn" style="color:#ff7474" onclick="aiStkGroupDelete('${g.id}')">删除</button></div>`).join('')||'<div class="empty">还没有文件夹</div>'}<div class="btns" style="margin-top:10px"><button class="btn g" onclick="aiStkManager()">返回</button><button class="btn p" onclick="aiStkGroupNew()">＋ 新建文件夹</button></div>`);}
function aiStkGroupNew(){const name=(prompt('文件夹名称，例如：撒娇、日常、搞笑','')||'').trim().slice(0,20);if(!name)return;const g={id:'sg'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),name};aiStickerGroups().push(g);_aiStkGroup=g.id;save();aiStkManager();toast('已新建「'+name+'」');}
function aiStkGroupRename(id){const g=aiStickerGroups().find(x=>x.id===id);if(!g)return;const name=(prompt('修改文件夹名称',g.name)||'').trim().slice(0,20);if(!name)return;g.name=name;save();aiStkGroupManage();}
async function aiStkGroupDelete(id){const g=aiStickerGroups().find(x=>x.id===id);if(!g||!await uiConfirm('删除文件夹「'+g.name+'」？\n里面的表情会移到“未分组”，不会被删除。'))return;(S.aiStickers||[]).forEach(s=>{if(s.groupId===id)delete s.groupId;});S.aiStickerGroups=aiStickerGroups().filter(x=>x.id!==id);(S.contacts||[]).forEach(c=>{if(Array.isArray(c.stickerGroups))c.stickerGroups=c.stickerGroups.filter(x=>x!==id);});_aiStkGroup='all';save();aiStkGroupManage();toast('文件夹已删除，表情已移到未分组');}
function aiStkAdd(){pickFile('image/*',async f=>{_aiStkTmp=await compress(f,260,.8);openModal('<h3>这个表情什么意思？</h3><div class="hint">写个心情/含义，他会在对应心情时发它</div><div class="field"><input id="aistk_m" placeholder="开心 / 害羞 / 生气 / 求抱抱 / 委屈…"></div><div class="btns"><button class="btn g" onclick="aiStkManager()">取消</button><button class="btn p" onclick="aiStkSave()">保存</button></div>');});}
function aiStkSave(){if(!_aiStkTmp){aiStkManager();return;}const m=(($('#aistk_m')||{}).value||'').trim();S.aiStickers=S.aiStickers||[];S.aiStickers.push({img:_aiStkTmp,meaning:m,groupId:aiStkGroupValue()||undefined});_aiStkTmp=null;save();aiStkManager();toast('已加进角色表情包');}
function aiStkAddLinks(){openModal(`<h3>用URL添加角色表情</h3><div class="hint">每行一个，支持“开心:URL”“URL 开心”。当前会加入：${esc(_aiStkGroup==='all'?'未分组':aiStickerGroupName(_aiStkGroup))}</div><div class="field"><textarea id="aistk_urls" rows="8" placeholder="开心：https://example.com/happy.jpg&#10;委屈：https://example.com/sad.gif"></textarea></div><div class="btns"><button class="btn g" onclick="aiStkManager()">取消</button><button class="btn p" onclick="aiStkSaveLinks()">识别并添加</button></div>`);}
function aiStkSaveLinks(){const list=parseStickerImportText((($('#aistk_urls')||{}).value)||'');if(!list.length){toast('没有识别到可用的网址');return;}S.aiStickers=S.aiStickers||[];const seen=new Set(S.aiStickers.map(s=>s.img));let n=0;list.forEach(s=>{if(seen.has(s.img))return;S.aiStickers.push({img:s.img,meaning:s.meaning,groupId:aiStkGroupValue()||undefined});seen.add(s.img);n++;});save();aiStkManager();toast(n?'已添加 '+n+' 个URL表情':'这些表情已经添加过了');}
function aiStkAddBatch(){pickFiles('image/*',async fs=>{const common=prompt('批量表情的统一含义（可留空；留空就用文件名当含义）','')||'';
  S.aiStickers=S.aiStickers||[];let n=0;for(const f of fs){try{const img=await compress(f,260,.8);S.aiStickers.push({img,meaning:common.trim()||_stkName(f),groupId:aiStkGroupValue()||undefined});n++;}catch(e){}}
  save();aiStkManager();toast('已批量加进他的表情包 '+n+' 个');});}
function aiStkDel(i){S.aiStickers.splice(i,1);save();aiStkManager();}
/* ===== 拉取模型列表 ===== */
function fetchModels(baseId,keyId,modelId){const base=((($('#'+baseId)||{}).value)||(S.settings.chat&&S.settings.chat.base)||'').trim();const key=((($('#'+keyId)||{}).value)||(S.settings.chat&&S.settings.chat.key)||'').trim();
  if(!base){toast('先填接口地址');return;}toast('拉取模型列表中…');
  fetch(base.replace(/\/+$/,'')+'/models',{headers:key?{'Authorization':'Bearer '+key}:{}}).then(r=>r.json()).then(j=>{let ids=((j&&(j.data||j.models||j))||[]).map(x=>(x&&(x.id||x.name))||x).filter(x=>typeof x==='string');ids=Array.from(new Set(ids)).sort();
    if(!ids.length){toast('没拉到模型(检查地址/Key)');return;}window._mdl={target:modelId,list:ids};
    openModal('<h3>选择模型（'+ids.length+'）</h3><input id="mdl_q" placeholder="搜索…" oninput="mdlFilter()" style="width:100%;border:1px solid #38383a;border-radius:8px;padding:9px;background:#2c2c2e;color:#eee;margin-bottom:8px"><div id="mdl_list" style="max-height:55vh;overflow:auto">'+mdlRows(ids)+'</div><button class="btn g" style="margin-top:8px" onclick="closeModal()">关闭</button>');
  }).catch(e=>toast('拉取失败，检查地址/Key/网络'));}
function mdlRows(ids){return ids.map(id=>'<div class="it" data-m="'+esc(id).replace(/"/g,'&quot;')+'" onclick="pickModel(this)" style="cursor:pointer">'+esc(id)+'</div>').join('')||'<div class="empty">无</div>';}
function mdlFilter(){const q=((($('#mdl_q')||{}).value)||'').toLowerCase();const el=$('#mdl_list');if(el)el.innerHTML=mdlRows(((window._mdl&&window._mdl.list)||[]).filter(x=>x.toLowerCase().indexOf(q)>=0));}
function pickModel(el){const id=el.getAttribute('data-m');const e=document.getElementById(window._mdl&&window._mdl.target);if(e)e.value=id;closeModal();toast('已选 '+id);}
function transferState(m){if(!m)return'pending';if(m.payState==='refunded'||m.refunded||m.declined)return'refunded';if(m.payState==='received'||m.received)return'received';return'pending';}
function transferCardCopy(m,me){const st=transferState(m),receipt=!!(m&&m._transferReceipt);if(st==='received')return receipt?'已收款':'已被接收';if(st==='refunded')return receipt?'已退还':'已被退还';return me?'你发起了一笔转账':'请收款';}
function transferReceiptEnsure(cid,m,role,action,now){if(!m||m.type!=='transfer'||!m.id)return null;const rows=msgs(cid),old=rows.find(x=>x&&x.type==='transfer'&&x._transferReceipt&&x.receiptOf===m.id);if(old)return old;now=+now||Date.now();const receive=action==='receive',receipt={role:role==='assistant'?'assistant':'user',type:'transfer',amount:+m.amount||0,note:m.note||'',time:now,id:uid(),transferAt:+m.transferAt||+m.time||now,_transferReceipt:true,receiptOf:m.id,receiptAction:receive?'receive':'refund',payState:receive?'received':'refunded'};if(receive){receipt.received=true;receipt.receivedAt=now;}else{receipt.declined=true;receipt.refunded=true;receipt.refundedAt=now;}rows.push(receipt);return receipt;}
function transferGlyph(state){const path=state==='received'?'<path d="M16.5 25.5l6.5 6.5 12-14"/>':state==='refunded'?'<g transform="translate(-1.5 -1)"><path d="M28.5 18.5 20 25l8.5 6.5M20 25h12c4.2 0 7 2.8 7 7s-2.8 7-7 7h-8"/></g>':'<g transform="translate(-1 -1)"><path d="M35 18H17m0 0 6-5.5M17 18l6 5.5M15 32h18m0 0-6-5.5M33 32l-6 5.5"/></g>';return `<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21.5"/>${path}</svg>`;}
function transferDetailGlyph(state){if(state!=='pending')return transferGlyph(state);return '<svg viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="21.5"/><path d="M25 13v13l9 7"/></svg>';}
function payCard(kind,m,me,cid){const done=m.received;
  if(kind==='t'){const st=transferState(m),copy=transferCardCopy(m,me),memo=String(m.note||'').trim(),line=st==='pending'?(memo||copy):(memo?copy+' · '+memo:copy),amount=(+m.amount||0).toFixed(2),click=`event.stopPropagation();openTransferDetail('${cid||''}','${m.id}')`;return `<div class="wx-transfer-card ${me?'outgoing':'incoming'} state-${st}" role="button" tabindex="0" aria-label="转账 ¥${amount}，${copy}" onclick="${click}" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();${click}}"><div class="wx-transfer-main"><span class="wx-transfer-glyph">${transferGlyph(st)}</span><span class="wx-transfer-copy"><b>¥${amount}</b><em>${esc(line)}</em></span></div><div class="wx-transfer-foot">转账</div></div>`;}
  const refunded=!!(m.refunded||m.declined),opened=done||refunded,status=refunded?(me?'已被退还':'已退还'):done?(me?'已被领取':'已领取'):'';
  return rpCardHTML({me,opened,note:m.note,status,click:`redpOpen('role','${cid||''}','${m.id}')`});}
function transferMessageFind(cid,mid){
  if(String(cid||'').startsWith('account:')){
    const peer=cid.slice('account:'.length),message=accountFriendResolvePayment(peer,mid,'transfer');
    return message?{cid,m:{...message,role:message.from===actId()?'user':'assistant'}}:null;
  }
  if(String(cid||'').indexOf(PF_CID_PREFIX)===0){const hit=pfTransferFind(String(cid).slice(PF_CID_PREFIX.length),mid);
    const view=hit&&pfTransferView(hit.m);return view?{cid:PF_CID_PREFIX+hit.fid,m:view}:null;}
  const list=cid?msgs(cid):[];let m=list.find(x=>x&&x.id===mid&&x.type==='transfer');if(m)return{cid,m};for(const id in S.messages){const rows=Array.isArray(S.messages[id])?S.messages[id]:[],hit=rows.find(x=>x&&x.id===mid&&x.type==='transfer');if(hit)return{cid:id.split('#')[0],m:hit};}return null;}
function transferDateTime(ts){const p=roleTimeParts(+ts||Date.now());return p.year+'年'+String(p.month).padStart(2,'0')+'月'+String(p.day).padStart(2,'0')+'日 '+String(p.hour).padStart(2,'0')+':'+String(p.minute).padStart(2,'0')+':'+String(p.second).padStart(2,'0');}
function openTransferDetail(cid,mid){const hit=transferMessageFind(cid,mid);if(!hit)return toast('这笔转账记录不存在');const box=$('#chatbg')||$('#pfchatbg')||$('#accountFriendLog');go('transferDetail',{id:hit.cid,mid,chatTop:box?box.scrollTop:null});}
function transferDetailBack(){const page=cur(),top=page&&page.chatTop;back();if(top!=null)requestAnimationFrame(()=>{const box=$('#chatbg')||$('#pfchatbg')||$('#accountFriendLog');if(box)box.scrollTop=top;});}
function transferCounterpartyReaction(cid,m,action){const c=getC(cid);if(!c||c.blocked||c.deleted||!m)return false;const amount=(+m.amount||0).toFixed(2),memo=String(m.note||'').trim(),received=action==='receive',kind=received?'你发出的转账被收款':'你发出的转账被退还',detail=received?S.me.name+'刚在你之前转给ta的 ¥'+amount+' 转账详情页亲手点击了【收款】，这笔钱已经由ta收下。':S.me.name+'刚在你之前转给ta的 ¥'+amount+' 转账详情页亲手点击了【退还】，这笔钱已经原路退回给你；是ta退还你的转账，不是你退还ta的钱。';return scheduleFeatureReply(cid,featureEventNote(kind,detail+(memo?'这笔转账原本的备注是「'+memo.slice(0,80)+'」。':'')+'你现在明确知道这个结果。请结合你发起这笔转账的真实原因、最近聊天、你本人性格和你们当前关系，自然发消息反应；可以在意、追问、解释、开心、失落、调侃或接受，但不要像支付通知，不要复述金额流水，也不要声称不知道。这个动作已经完成，不能再输出 [收款] 或 [拒收] 标签。'),120);}
function transferDetailAction(cid,mid,action){
  if(String(cid||'').startsWith('account:'))return accountFriendSettlePayment(cid.slice('account:'.length),mid,'transfer',action);
  if(String(cid||'').indexOf(PF_CID_PREFIX)===0)return pfTransferDetailAction(String(cid).slice(PF_CID_PREFIX.length),mid,action);
  const hit=transferMessageFind(cid,mid),m=hit&&hit.m;if(!m||m.role==='user'||m._transferReceipt||transferState(m)!=='pending'||(m._hisPaymentId&&!hisPaymentCanReceive(m)))return;const now=Date.now();m.transferAt=+m.transferAt||+m.time||now;if(action==='receive'){m.received=true;m.payState='received';m.receivedAt=now;if(m._hisPaymentId)hisPaymentSettle(hisPaymentFind(m),'received');if(!m._walletSettled){m._walletSettled=true;const c=getC(hit.cid),name=c&&(c.remark||c.name)||'对方';addBill('in',+m.amount||0,'收到 '+name+' 的转账');}transferReceiptEnsure(hit.cid,m,'user','receive',now);msgs(hit.cid).push({role:'user',type:'sys',content:'你收下了这笔转账 ¥'+(+m.amount||0).toFixed(2),_silent:true,time:now,id:uid()});save();render();transferCounterpartyReaction(hit.cid,m,'receive');return;}if(action==='refund'){m.declined=true;m.refunded=true;m.payState='refunded';m.refundedAt=now;if(m._hisPaymentId)hisPaymentSettle(hisPaymentFind(m),'refunded');transferReceiptEnsure(hit.cid,m,'user','refund',now);msgs(hit.cid).push({role:'user',type:'sys',content:'你退还了这笔转账 ¥'+(+m.amount||0).toFixed(2),_silent:true,time:now,id:uid()});save();render();transferCounterpartyReaction(hit.cid,m,'refund');}}
/* TRANSFER_NOTE_DETAIL_V1（2026-10-30 她要求）：角色转账附带的话在气泡里显示不全，详情页也没有；在收款时间下面加一行「附言」，完整显示。 */
function renderTransferDetail(cid,mid){if(cur().hisSender)return renderHisTransferDetail(cid,cur().fid,mid);const hit=transferMessageFind(cid,mid),m=hit&&hit.m;if(!m)return `<div class="nav wx-transfer-detail-nav"><span class="l" onclick="transferDetailBack()">‹</span><span class="t"></span><span class="r"></span></div><main class="wx-transfer-detail"><div class="wx-transfer-detail-empty">这笔转账记录不存在</div></main>`;const me=m.role==='user',outgoingFromMe=m._transferReceipt?m.role==='assistant':me,st=transferState(m),amount=(+m.amount||0).toFixed(2),title=st==='pending'?(me?'待对方收款':'待你收款'):st==='received'?(outgoingFromMe?'对方已收款':'你已收款'):(outgoingFromMe?'已退还给你':'你已退还'),stamp=+m.transferAt||+m.time||Date.now(),doneStamp=st==='received'?(+m.receivedAt||stamp):st==='refunded'?(+m.refundedAt||stamp):0,doneLabel=st==='received'?'收款时间':'退款时间',actions=!me&&!m._transferReceipt&&st==='pending'?`<div class="wx-transfer-actions"><button type="button" onclick="transferDetailAction('${hit.cid}','${m.id}','receive')">收款</button><p>1天内未确认，将退还给对方。<button type="button" onclick="transferDetailAction('${hit.cid}','${m.id}','refund')">退还</button></p></div>`:st==='pending'?'<div class="wx-transfer-actions passive"><p>1天内未确认，将自动退还。</p></div>':'';return `<div class="nav wx-transfer-detail-nav"><span class="l" onclick="transferDetailBack()">‹</span><span class="t"></span><span class="r"></span></div><main class="wx-transfer-detail state-${st}"><section class="wx-transfer-detail-hero"><div class="wx-transfer-detail-icon">${transferDetailGlyph(st)}</div><p>${esc(title)}</p><h1>¥${amount}</h1></section><dl class="wx-transfer-detail-meta"><div><dt>转账时间</dt><dd>${transferDateTime(stamp)}</dd></div>${doneStamp?`<div><dt>${doneLabel}</dt><dd>${transferDateTime(doneStamp)}</dd></div>`:''}${String(m.note||'').trim()?`<div class="wx-transfer-detail-note"><dt>附言</dt><dd>${esc(String(m.note).trim())}</dd></div>`:''}</dl>${actions}</main>`;}
/* ===== 真实红包与转账：发红包页、红包卡片、開红包、领取后的灰卡、转账键盘页 =====
   样子照她给的五张微信深色截图做，颜色是从截图里逐点取的。
   四个场景共用一套：角色微信 role、真人好友 pf（私聊和真人群都在 pf 里）、AI 群 group。
   AI 群原来就没有「我来发」的入口，所以那里只有领；发红包页和转账页只接 role / pf / pfg。 */
const RP_DEFAULT_NOTE='恭喜发财，大吉大利';
let _paySend=null;// 发红包页、转账页里正在填的那一份，只在内存里，不进存档
function rpEnvelopeSVG(opened){
  if(opened)return '<svg viewBox="0 0 40 50" aria-hidden="true"><rect x="1" y="9" width="38" height="40" rx="3.5" fill="#97633b"/><ellipse cx="20" cy="9.5" rx="19" ry="7" fill="#927357"/><ellipse cx="20" cy="9.5" rx="15.5" ry="4.4" fill="#7a5c40"/><circle cx="20" cy="29" r="6" fill="#af8f68"/><text x="20" y="32.3" text-anchor="middle" font-size="8.6" font-weight="700" fill="#86653f" font-family="-apple-system,BlinkMacSystemFont,sans-serif">¥</text></svg>';
  return '<svg viewBox="0 0 40 50" aria-hidden="true"><rect x="1" y="1" width="38" height="48" rx="2.5" fill="#d4524f"/><path d="M1 18.5Q20 26.5 39 18.5V3.5A2.5 2.5 0 0 0 36.5 1h-33A2.5 2.5 0 0 0 1 3.5Z" fill="#e85f58"/><circle cx="20" cy="21.5" r="6.4" fill="#f4c443"/><circle cx="20" cy="21.5" r="5.2" fill="none" stroke="#e0a52c" stroke-width=".7"/><text x="20" y="24.7" text-anchor="middle" font-size="8.2" font-weight="700" fill="#c98725" font-family="-apple-system,BlinkMacSystemFont,sans-serif">¥</text></svg>';}
function rpCardHTML(o){o=o||{};const opened=!!o.opened,me=!!o.me,note=String(o.note||'').trim()||RP_DEFAULT_NOTE,wish=note===RP_DEFAULT_NOTE?'':note,status=String(o.status||''),line=status&&wish?status+' · '+wish:(status||wish);
  return `<div class="wx-rp-card ${me?'outgoing':'incoming'}${opened?' opened':''}" role="button" tabindex="0" aria-label="红包，${esc(note)}${status?'，'+esc(status):''}"${o.click?` onclick="event.stopPropagation();${o.click}"`:''}><div class="wx-rp-main"><span class="wx-rp-env">${rpEnvelopeSVG(opened)}</span><span class="wx-rp-copy"><b>${RP_DEFAULT_NOTE}</b>${line?`<em>${esc(line)}</em>`:''}</span></div><div class="wx-rp-foot">红包</div></div>`;}
function rpSysIs(m){return !!(m&&m.type==='sys'&&(m.rp||/^你领取了.*红包$|领取了你的红包$/.test(String(m.content||''))));}
function rpSysHTML(text){const t=String(text||''),i=t.lastIndexOf('红包'),head=i>=0?t.slice(0,i):t,tail=i>=0?t.slice(i+2):'';
  return `<div class="tstamp wx-rp-sys"><span><i class="wx-rp-sysicon" aria-hidden="true"></i>${esc(head)}${i>=0?'<b>红包</b>':''}${esc(tail)}</span></div>`;}
// 群里的转账也用角色那张真卡片的样子（群转账没有退还，所以点了直接收）
function groupTransferCardHTML(o){o=o||{};const st=o.received?'received':'pending',amount=(+o.amount||0).toFixed(2),memo=String(o.note||'').trim(),to=o.toName?'转账给'+o.toName:'',done=o.received?(o.me||to?(to?to+' · 已收款':'已被接收'):'已收款'):'',copy=done?(memo&&!to?done+' · '+memo:done):(to?(memo?to+' · '+memo:to):(memo||(o.me?'你发起了一笔转账':'请收款')));
  return `<div class="wx-transfer-card ${o.me?'outgoing':'incoming'} state-${st}" role="button" tabindex="0" aria-label="转账 ¥${amount}，${esc(copy)}"${o.click?` onclick="event.stopPropagation();${o.click}"`:''}><div class="wx-transfer-main"><span class="wx-transfer-glyph">${transferGlyph(st)}</span><span class="wx-transfer-copy"><b>¥${amount}</b><em>${esc(copy)}</em></span></div><div class="wx-transfer-foot">转账</div></div>`;}
function rpResolve(scope,key,mid){
  if(scope==='account'){
    const m=accountFriendResolvePayment(key,mid,'redpacket'),profile=accountFriendProfile(key);
    if(!m||!profile)return null;
    const me=m.from===actId(),name=accountFriendName(key,accountFriendChat(key));
    return {scope,key,mid,m,me,amount:m.amount,note:m.note||RP_DEFAULT_NOTE,received:!!m.received,refunded:!!m.refunded,
      senderName:me?S.me.name:name,receiverName:me?name:'你',avatarHTML:av(me?S.me.avatar:profile.avatar,'wx-rp-av'),group:false,at:m.receivedAt||0};
  }
  if(scope==='his'){const [cid,fid]=hisPayParts(key);if(!hisChatAllowed(cid,fid))return null;const m=hisPayMessage(cid,fid,mid),c=getC(cid);if(!m)return null;return {scope,key,mid,m,me:true,amount:+m.amount||0,note:m.note||RP_DEFAULT_NOTE,received:!!m.received,refunded:!!m.refunded,senderName:c.name,avatarHTML:av(c.avatar,'wx-rp-av'),receiverName:fid==='__me'?(S.me.name||'你'):hisWxData(cid).friends.find(f=>f.id===fid).name,group:false};}
  if(scope==='role'){let cid=key,m=cid?(msgs(cid)||[]).find(x=>x&&x.id===mid):null;
    if(!m)for(const id in S.messages){const rows=Array.isArray(S.messages[id])?S.messages[id]:[],hit=rows.find(x=>x&&x.id===mid);if(hit){m=hit;cid=id.split('#')[0];break;}}
    if(!m||m.type!=='redpacket')return null;const c=getC(cid),me=m.role==='user',roleName=c?(c.remark||c.name):'对方';
    return {scope,key:cid,mid,m,me,amount:+m.amount||0,note:String(m.note||'').trim()||RP_DEFAULT_NOTE,received:!!m.received,refunded:!!(m.refunded||m.declined),
      senderName:me?(S.me.name||'我'):roleName,avatarHTML:me?av(S.me.avatar,'wx-rp-av'):av(c&&c.avatar,'wx-rp-av'),receiverName:me?roleName:'你',group:false,at:+m.receivedAt||0};}
  if(scope==='pf'){const p=phoneFriendState();let found=null,box='friend',boxId='';
    Object.keys(p.messages||{}).some(id=>{const m=pfMsgList(p.messages,id).find(x=>x.id===mid);if(m){found=m;boxId=id;return true;}return false;});
    if(!found)Object.keys(p.groupMessages||{}).some(gid=>{const m=pfMsgList(p.groupMessages,gid).find(x=>x.id===mid);if(m){found=m;box='group';boxId=gid;return true;}return false;});
    const pay=found&&pfMsgPayload(found);if(!pay||pay.type!=='redpacket')return null;
    if(box==='group'&&pfRpLucky(pay)){pfRpSettle(mid);const st=pfRpState(found,pay),me=pfMsgIsMine(found),fromId=String(found.from||'').toUpperCase(),senderName=me?(S.me.name||'我'):pfRpName(boxId,fromId);
      return {scope,key:boxId,mid,m:found,me,amount:+pay.amount||0,note:String(pay.note||'').trim()||RP_DEFAULT_NOTE,received:!!st.mine,done:st.done,lucky:true,st,kind:'pf',refunded:false,senderName,
        avatarHTML:me?av(S.me.avatar,'wx-rp-av'):pfAvatarHTML(phoneFriendById(fromId)||{phone_id:fromId,display_name:senderName},'wx-rp-av'),receiverName:'你',group:true,at:0};}
    const me=pfMsgIsMine(found),fromId=String(found.from||'').toUpperCase(),mine=String(p.id||'').toUpperCase(),by=String(found.receivedBy||'').toUpperCase(),senderName=me?(S.me.name||'我'):pfNameById(fromId);
    return {scope,key:boxId,mid,m:found,me,amount:+pay.amount||0,note:String(pay.note||'').trim()||RP_DEFAULT_NOTE,received:!!found.received,refunded:false,senderName,
      avatarHTML:me?av(S.me.avatar,'wx-rp-av'):pfAvatarHTML(phoneFriendById(fromId)||{phone_id:fromId,display_name:senderName},'wx-rp-av'),
      receiverName:by?(by===mine?'你':pfNameById(by)):(box==='friend'?(me?pfNameById(boxId):'你'):'对方'),group:box==='group',at:0};}
  if(scope==='group'){const g=(S.groups||[]).find(x=>x.id===key),m=g&&(g.msgs||[]).find(x=>x&&x.id===mid);if(!m||m.type!=='redpacket')return null;
    const me=m.senderId==='me',c=me?null:getC(m.senderId),senderName=me?(S.me.name||'我'):(c?gnm(g,c.id):'群友'),st=gRpState(m);
    return {scope,key,mid,m,me,amount:+m.amount||0,note:String(m.note||'').trim()||RP_DEFAULT_NOTE,received:!!st.mine,done:st.done,refunded:false,senderName,
      avatarHTML:me?av(S.me.avatar,'wx-rp-av'):av(c&&c.avatar,'wx-rp-av'),receiverName:'你',group:true,at:0};}
  return null;}
function rpOverlayClose(){const el=document.getElementById('wxRpOverlay');if(el)el.remove();}
function rpOverlayHost(){return document.querySelector('.screen')||document.body;}
// 点红包：别人发给我的、还没领 → 弹開红包那一层；自己发的或已经领过的 → 直接看领取详情
/* 红包和角色扮演以前都叫 rpOpen，后面的红包把角色扮演的覆盖了，点角色扮演会提示「这个红包找不到了」 */
function redpOpen(scope,key,mid){const r=rpResolve(scope,key,mid);if(!r){toast('这个红包找不到了');return;}
  if(scope==='group'){const g=(S.groups||[]).find(x=>x.id===key),target=gRpRecipient(g,r.m);if(target&&target!=='me'){toast('这是给'+(target==='__ambiguous__'?'指定成员':gnm(g,target))+'的专属红包');rpDetailOpen(scope,key,mid);return;}}
  const multi=scope==='group'||!!r.lucky;
  if(multi?(r.received||(r.me&&r.done)):(r.me||r.received||r.refunded)){rpDetailOpen(scope,r.key,mid);return;}/* 群红包自己发的也能抢一个，和微信一样 */
  const late=multi&&(r.done||(r.st&&r.st.late));
  rpOverlayClose();const el=document.createElement('div');el.id='wxRpOverlay';el.className='wx-rp-overlay';
  el.innerHTML=`<div class="wx-rp-sheet" role="dialog" aria-label="${esc(r.senderName)}发出的红包"><div class="wx-rp-top"><div class="wx-rp-from">${r.avatarHTML}<span>${esc(r.senderName)}发出的红包</span></div><div class="wx-rp-wish">${esc(late?'手慢了，红包派完了':r.note)}</div></div>${late?'<div class="wx-rp-late"></div>':`<button type="button" class="wx-rp-open" aria-label="開" onclick="rpOpenCommit('${scope}','${r.key}','${mid}',this)">開</button>`}<button type="button" class="wx-rp-more" onclick="rpOverlayClose();rpDetailOpen('${scope}','${r.key}','${mid}')">查看领取详情<i aria-hidden="true">›</i></button></div><button type="button" class="wx-rp-close" aria-label="关闭" onclick="rpOverlayClose()"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  el.addEventListener('click',e=>{if(e.target===el)rpOverlayClose();});rpOverlayHost().appendChild(el);}
function rpReceive(scope,key,mid){const r=rpResolve(scope,key,mid);if(!r||(r.me&&scope!=='group'&&!r.lucky)||r.received||r.refunded)return false;
  if(r.lucky)return pfRpGrab(mid);
  if(scope==='account')return accountFriendSettlePayment(key,mid,'redpacket','receive');
  if(scope==='role'){receivePay(mid,true);return true;}
  if(scope==='pf'){pfReceivePay(mid,true);return true;}
  if(scope==='group'){gGrab(key,mid,true);return true;}
  return false;}
// 開字转一圈再落地，和微信一样
function rpOpenCommit(scope,key,mid,btn){if(btn){if(btn.dataset.busy)return;btn.dataset.busy='1';btn.classList.add('spinning');}
  setTimeout(()=>{rpReceive(scope,key,mid);rpOverlayClose();rpDetailOpen(scope,key,mid);},760);}
function rpDetailOpen(scope,key,mid){rpOverlayClose();go('rpDetail',{scope,key,mid});}
function renderRpDetail(c){const r=rpResolve(c.scope,c.key,c.mid);if(r&&(r.scope==='group'||r.lucky))return renderGroupRpDetail(r);
  const nav=`<div class="nav wx-rpd-nav"><span class="l" onclick="back()">‹</span><span class="t"></span><span class="r"></span></div>`;
  if(!r)return nav+'<main class="wx-rpd"><div class="wx-rpd-head"></div><div class="wx-rpd-state">这个红包找不到了</div></main>';
  const amount=r.amount.toFixed(2);let body='';
  if(!r.me&&r.received&&(r.receiverName==='你'||!r.group))body=`<div class="wx-rpd-amt"><b>${amount}</b><span>元</span></div><div class="wx-rpd-tip">已存入零钱</div>`;
  else if(r.refunded)body=`<div class="wx-rpd-state">红包金额 ${amount} 元，已退还</div>`;
  else if(r.received)body=`<div class="wx-rpd-state">${esc(r.receiverName)}已领取，共 ${amount} 元</div>`;
  else if(r.me)body=`<div class="wx-rpd-state">红包金额 ${amount} 元，等待对方领取</div>`;
  else body=`<div class="wx-rpd-state">还没有领取这个红包</div>`;
  return nav+`<main class="wx-rpd"><div class="wx-rpd-head"></div><div class="wx-rpd-from">${r.avatarHTML}<b>${esc(r.senderName)}发出的红包</b></div><div class="wx-rpd-wish">${esc(r.note)}</div>${body}</main>`;}
/* ---- 发红包页、转账页 ---- */
function paySendOpen(kind,scope,id){const p=$('#panel');if(p)p.classList.remove('show');closeModal();_paySend={kind:kind==='red'?'red':'transfer',scope,id:String(id),amount:'',note:''};go(kind==='red'?'rpSend':'tfSend',{scope,id:String(id)});}
function paySendState(c,kind){if(!_paySend||_paySend.kind!==kind||_paySend.scope!==c.scope||_paySend.id!==String(c.id))_paySend={kind,scope:c.scope,id:String(c.id),amount:'',note:''};return _paySend;}
function payAmountClean(v){v=String(v||'').replace(/[^\d.]/g,'');const i=v.indexOf('.');if(i>=0)v=v.slice(0,i+1)+v.slice(i+1).replace(/\./g,'');const parts=v.split('.');let a=(parts[0]||'').replace(/^0+(?=\d)/,'').slice(0,6);if(parts.length>1)return (a||'0')+'.'+parts[1].slice(0,2);return a;}
function payNameMask(name){const ch=[...String(name||'').trim()];if(!ch.length)return '';return '*'.repeat(Math.max(1,Math.min(2,ch.length-1)))+ch[ch.length-1];}
function payTarget(scope,id){
  if(scope==='account'){
    const chat=accountFriendChat(id),profile=accountFriendProfile(id);
    if(!chat||!profile)return null;
    return {name:accountFriendName(id,chat),mask:payNameMask(profile.name),sub:'微信号：'+profile.wxid,avatarHTML:av(profile.avatar,'wx-tfs-av')};
  }
  if(scope==='his'){const [cid,fid]=hisPayParts(id);if(!hisChatAllowed(cid,fid))return null;const f=fid==='__me'?{name:S.me.name,avatar:S.me.avatar}:hisWxData(cid).friends.find(f=>f.id===fid);return {name:f.name||'我',mask:payNameMask(f.name),sub:'',avatarHTML:fid==='__me'?av(f.avatar,'wx-tfs-av'):hisWxFriendAvatar(f,44)};}
  if(scope==='role'){const c=getC(id);if(!c)return null;const nm=c.remark||c.name||'';return {name:nm,mask:payNameMask(c.name||nm),sub:c.wxid?'微信号：'+c.wxid:'',avatarHTML:av(c.avatar,'wx-tfs-av')};}
  if(scope==='pf'){const f=phoneFriendById(id)||{phone_id:id,display_name:id},nm=pfFriendDisplayName(f)||String(id);return {name:nm,mask:payNameMask(phoneFriendName(f)||nm),sub:'微信号：'+String(id).toUpperCase(),avatarHTML:pfAvatarHTML(f,'wx-tfs-av')};}
  if(scope==='pfg'){const g=pfGroupById(id)||{name:'小手机群聊'};return {name:pfGroupDisplayName(g),mask:'',sub:'群聊',avatarHTML:av(g.avatar||'👥','wx-tfs-av')};}
  if(scope==='gm'){const [gid,cid]=groupPayParts(id),g=S.groups.find(x=>x.id===gid),c=getC(cid);if(!g||!c)return null;const nm=gnm(g,cid);return {name:nm,mask:payNameMask(c.name||nm),sub:c.wxid?'微信号：'+c.wxid:'群聊「'+groupDisplayName(g)+'」',avatarHTML:av(c.avatar,'wx-tfs-av')};}
  if(scope==='pfgm'){const [gid,pid]=groupPayParts(id),g=pfGroupById(gid)||{members:[]},m=pfGroupMemberById(g,pid)||{phone_id:pid},f=phoneFriendById(pid),nm=pfGroupMemberName(g,m)||pid;return {name:nm,mask:payNameMask(f?phoneFriendName(f):nm),sub:'微信号：'+String(pid).toUpperCase(),avatarHTML:pfAvatarHTML(f||m,'wx-tfs-av')};}
  return null;}
function renderRpSend(c){const st=paySendState(c,'red'),val=+st.amount||0,ok=val>0;
  return `<div class="nav wx-pay-nav"><span class="l" onclick="back()">‹</span><span class="t">发红包</span><span class="r"></span></div>
  <main class="wx-rps">
    <label class="wx-rps-row"><span>金额</span><input id="rpsAmt" inputmode="decimal" autocomplete="off" placeholder="¥0.00" value="${esc(st.amount)}" oninput="rpSendInput(this)"></label>
    <label class="wx-rps-row wish"><input id="rpsNote" maxlength="25" autocomplete="off" placeholder="${RP_DEFAULT_NOTE}" value="${esc(st.note)}" oninput="if(_paySend)_paySend.note=this.value"><i class="wx-rps-emoji" aria-hidden="true"><svg viewBox="0 0 28 28"><circle cx="12.5" cy="12.5" r="10.5"/><circle cx="9" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><circle cx="16" cy="10.5" r="1.1" fill="currentColor" stroke="none"/><path d="M8 15.5c1.2 2 2.8 3 4.5 3s3.3-1 4.5-3"/><path d="M22 19v7M18.5 22.5h7"/></svg></i></label>
    <div class="wx-rps-row cover" role="button" tabindex="0" onclick="toast('现在只有默认封面')"><span>红包封面</span><i class="wx-rps-chev" aria-hidden="true">›</i></div>
    <div class="wx-rps-total"><span>¥</span><b id="rpsTotal">${val.toFixed(2)}</b></div>
    <button type="button" id="rpsGo" class="wx-rps-go${ok?'':' off'}" ${ok?'':'disabled'} onclick="paySendSubmit()">塞钱进红包</button>
    <div class="wx-rps-foot">未领取的红包，将于24小时后发起退款</div>
  </main>`;}
function rpSendInput(el){const s=_paySend;if(!s||!el)return;const v=payAmountClean(el.value);if(v!==el.value)el.value=v;s.amount=v;const t=$('#rpsTotal');if(t)t.textContent=(+v||0).toFixed(2);const g=$('#rpsGo');if(g){const ok=(+v||0)>0;g.classList.toggle('off',!ok);g.disabled=!ok;}}
function renderTfSend(c){const st=paySendState(c,'transfer'),t=payTarget(c.scope,c.id)||{name:'',mask:'',sub:'',avatarHTML:''},ok=(+st.amount||0)>0;
  const key=(k,label,cls)=>`<button type="button" class="${cls||''}" onclick="tfKey('${k}')">${label}</button>`;
  return `<div class="nav wx-pay-nav tf"><span class="l" onclick="back()">‹</span><span class="t"></span><span class="r"></span></div>
  <main class="wx-tfs">
    <div class="wx-tfs-to"><div><b>转账给 ${esc(t.name)}${t.mask?` (${esc(t.mask)})`:''}</b>${t.sub?`<small>${esc(t.sub)}</small>`:''}</div>${t.avatarHTML}</div>
    <section class="wx-tfs-panel">
      <div class="wx-tfs-label">转账金额</div>
      <div class="wx-tfs-amt"><span class="yen">¥</span><span id="tfsAmt" class="num">${esc(st.amount)}</span><i class="caret" aria-hidden="true"></i></div>
      <button type="button" class="wx-tfs-note" onclick="tfNoteEdit()">${st.note?'转账说明：'+esc(st.note)+'<u>修改</u>':'添加转账说明'}</button>
    </section>
    <div class="wx-tfs-keys">${key('1','1')}${key('2','2')}${key('3','3')}${key('del','<svg viewBox="0 0 30 22" aria-hidden="true"><path d="M9.5 1.5h17a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2h-17L1.5 11z"/><path d="m14 7 8 8m0-8-8 8"/></svg>','del')}${key('4','4')}${key('5','5')}${key('6','6')}<button type="button" id="tfsGo" class="go${ok?'':' off'}" ${ok?'':'disabled'} onclick="paySendSubmit()">转账</button>${key('7','7')}${key('8','8')}${key('9','9')}${key('0','0','zero')}${key('.','.')}</div>
  </main>`;}
function tfKey(k){const s=_paySend;if(!s)return;let v=String(s.amount||'');if(k==='del')v=v.slice(0,-1);else if(k==='.'){if(v.indexOf('.')<0)v=(v||'0')+'.';}else{if(v==='0')v='';v+=k;}
  s.amount=payAmountClean(v);const n=$('#tfsAmt');if(n)n.textContent=s.amount;const g=$('#tfsGo');if(g){const ok=(+s.amount||0)>0;g.classList.toggle('off',!ok);g.disabled=!ok;}}
function tfNoteEdit(){const s=_paySend;if(!s)return;openModal(`<h3>转账说明</h3><div class="field"><input id="tfsNoteIn" maxlength="20" placeholder="添加转账说明" value="${esc(s.note||'')}"></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="tfNoteSave()">确定</button></div>`);setTimeout(()=>{const i=$('#tfsNoteIn');if(i)i.focus();},60);}
function tfNoteSave(){const s=_paySend,i=$('#tfsNoteIn');if(s&&i)s.note=String(i.value||'').trim().slice(0,20);closeModal();render();}
// 两个页面最后都落到原来那几条发送路径上：记账、推消息、让对方反应，一条都不改
function paySendSubmit(){const s=_paySend;if(!s)return;const amt=Math.round((+s.amount||0)*100)/100;if(!(amt>0)){toast('填金额呀');return;}if(s.scope==='his'){hisPaySendSubmit(s,amt);return;}if(amt>S.me.balance){toast('余额不够啦（去钱包看看）');return;}
  const red=s.kind==='red',note=String(s.note||'').trim(),type=red?'redpacket':'transfer';
  if(s.scope==='role'){const c=getC(s.id);if(!c)return;_paySend=null;addBill('out',amt,(red?'发红包给':'转账给')+(c.remark||c.name));if(!red)adjMood(s.id,6);pushMsg(s.id,{role:'user',type,amount:amt,note,received:false,id:uid()});back();scheduleReply(s.id);return;}
  if(s.scope==='account'){accountFriendSendPayment(s,amt,note);return;}
  if(s.scope==='pf'){const f=phoneFriendById(s.id)||{display_name:s.id},nm=pfFriendDisplayName(f);_paySend=null;back();sendPhoneFriendBody(s.id,pfCardBody(type,amt,note),{bill:{amount:amt,note:(red?'发红包给':'转账给')+nm,refundName:nm}});return;}
  if(s.scope==='pfg'){_paySend=null;back();sendPhoneFriendGroupBody(s.id,pfCardBody(type,amt,note),{bill:{amount:amt,note:'小手机群里'+(red?'发红包':'转账'),refundName:'小手机群转账'}});return;}
  if(s.scope==='gm'){const [gid,cid]=groupPayParts(s.id),g=S.groups.find(x=>x.id===gid);if(!g||!g.members.includes(cid)){toast('ta已经不在群里了');return;}const nm=gnm(g,cid);_paySend=null;addBill('out',amt,'群里转账给'+nm);
    const m={senderId:'me',role:'user',type:'transfer',to:cid,amount:amt,note,time:Date.now(),id:uid(),received:false};g.msgs.push(m);save();back();
    setTimeout(()=>{const g2=S.groups.find(x=>x.id===gid),m2=g2&&g2.msgs.find(x=>x.id===m.id);if(!m2||m2.received||!g2.members.includes(cid))return;m2.received=true;m2.receivedAt=Date.now();save();if(cur().p==='group'&&cur().id===gid)render();
      aiGroupReply(gid,'（'+S.me.name+'在群里转账给了'+nm+'，'+nm+'已经收下了）');},1600+Math.random()*2400);/* 角色收下转账，收完再开口 */
    return;}
  if(s.scope==='pfgm'){const [gid,pid]=groupPayParts(s.id),g=pfGroupById(gid)||{members:[]},nm=pfGroupMemberName(g,pfGroupMemberById(g,pid)||{phone_id:pid})||pid;_paySend=null;back();sendPhoneFriendGroupBody(gid,pfPack({type:'transfer',amount:amt,note,payTo:String(pid).toUpperCase(),payToName:nm}),{bill:{amount:amt,note:'小手机群里转账给'+nm,refundName:'小手机群转账'}});return;}}
// 真人好友：领取之后在那条红包下面补一行「你领取了 X 的红包」。只画不存，不碰云端同步的消息
function pfRpSysLine(m,box,boxId){const pay0=m&&pfMsgPayload(m);if(pfRpLucky(pay0)&&!m.recalled){const st=pfRpState(m,pay0),mine=String(m.from||'').toUpperCase()===String(phoneFriendState().id||'').toUpperCase();
    if(mine)return st.grabs.map(x=>rpSysHTML(st.mine===x?'你领取了自己发的红包':pfRpName(boxId,x.who)+'领取了你的红包')).join('');return st.mine?rpSysHTML('你领取了'+pfRpName(boxId,m.from)+'的红包'):'';}
  const pay=m&&pfMsgPayload(m);if(!pay||pay.type!=='redpacket'||!m.received||m.recalled)return '';
  const p=phoneFriendState(),mine=String(p.id||'').toUpperCase(),by=String(m.receivedBy||'').toUpperCase(),me=pfMsgIsMine(m),sender=me?'你':pfNameById(m.from);
  if(me)return rpSysHTML((by&&by!==mine?pfNameById(by):(box==='friend'?pfNameById(boxId):'对方'))+'领取了你的红包');
  if(by===mine||(!by&&box==='friend'))return rpSysHTML('你领取了'+sender+'的红包');
  return rpSysHTML((by?pfNameById(by):'有人')+'领取了'+sender+'的红包');}
function receivePay(mid,quiet){let found;for(const id in S.messages){const rows=Array.isArray(S.messages[id])?S.messages[id]:[],m=rows.find(x=>x.id===mid);if(m){found={m,id};break;}}
  if(!found||found.m.received||(found.m._hisPaymentId&&!hisPaymentCanReceive(found.m)))return;if(found.m.type==='transfer'){openTransferDetail(found.id.split('#')[0],mid);return;}found.m.received=true;if(found.m._hisPaymentId)hisPaymentSettle(hisPaymentFind(found.m),'received');
  const fromName=(getC(found.id)?(getC(found.id).remark||getC(found.id).name):'对方'),red=found.m.type==='redpacket';found.m.receivedAt=Date.now();
  addBill('in',found.m.amount,'收到 '+fromName+' 的'+(red?'红包':'转账'));
  msgs(found.id).push(red?{role:'user',type:'sys',rp:1,content:'你领取了'+fromName+'的红包',time:Date.now()}:{role:'user',type:'sys',content:'你领取了转账',time:Date.now()});
  save();render();if(!quiet)toast('已收款 +¥'+(+found.m.amount).toFixed(2)+' ❤️');}
function lastTransferAmt(id){const m=[...msgs(id)].reverse().find(x=>x.role==='user'&&x.type==='transfer');return m?+m.amount:0;}
/* 角色只在转账后的第一次回复里决定收或退；那次没处理就标记为已看过，之后不许突然收款，除非用户本轮自己再提起。 */
function transferPendingUserItems(id){return (msgs(id)||[]).filter(x=>x&&x.role==='user'&&!x._transferReceipt&&(x.type==='transfer'||x.type==='redpacket')&&transferState(x)==='pending'&&!x._roleSeenAt);}
function transferMarkRoleSeen(list){const now=Date.now();let changed=false;(list||[]).forEach(m=>{if(m&&transferState(m)==='pending'&&!m._roleSeenAt){m._roleSeenAt=now;changed=true;}});if(changed)save();}
function transferUserReminded(text){return /转账|收款|收下|收钱|红包|钱|退回|退给|退还/.test(String(text||''));}
function markTransfer(id,mode,opt){const m=[...msgs(id)].reverse().find(x=>x.role==='user'&&!x._transferReceipt&&(x.type==='transfer'||x.type==='redpacket')&&transferState(x)==='pending');if(m&&m._roleSeenAt&&opt&&!(!opt.proactive&&transferUserReminded(opt.userText)))return null;if(m){const now=Date.now();m.transferAt=+m.transferAt||+m.time||now;if(mode==='reject'){m.declined=true;m.refunded=true;m.payState='refunded';m.refundedAt=now;if(m.type==='transfer')transferReceiptEnsure(id,m,'assistant','refund',now);}else{m.received=true;m.payState='received';m.receivedAt=now;if(m.type==='transfer')transferReceiptEnsure(id,m,'assistant','receive',now);else if(m.type==='redpacket'){const rc=getC(id);msgs(id).push({role:'assistant',type:'sys',rp:1,content:(rc?(rc.remark||rc.name):'对方')+'领取了你的红包',time:now,id:uid()});}}}return m||null;}
function markPay(id,mode){const m=[...msgs(id)].reverse().find(x=>x.role==='user'&&x.type==='paycard'&&!x.northRequestId&&!x._paid&&!x._rejected);if(m){if(mode==='reject')m._rejected=true;else m._paid=true;}return m||null;}

function chatComposerReflow(ta){if(!ta)return;const min=36,max=84,oldScroll=ta.scrollTop||0;ta.style.height='auto';const full=Math.max(min,ta.scrollHeight||min);ta.style.height=Math.min(full,max)+'px';ta.style.overflowY=full>max?'auto':'hidden';ta.scrollTop=full>max?oldScroll:0;}
function chatComposerStateSync(ta){if(!ta)return;const bar=ta.closest('.chat-inputbar');if(bar)bar.classList.toggle('has-text',!!ta.value.trim());}
function afterChat(id){
  const ta=$('#cinput');if(ta&&!ta._chatBound){ta._chatBound=1;ta._chatId=id;let raf=0;
    ta.addEventListener('compositionstart',function(){if(chatComposerOwnsRoute(this,cur()))this._chatComposing=true;});
    ta.addEventListener('compositionend',function(){this._chatComposing=false;if(!chatComposerOwnsRoute(this,cur()))return;chatComposerReflow(this);chatComposerStateSync(this);});
    ta.addEventListener('input',function(){if(!chatComposerOwnsRoute(this,cur()))return;chatComposerStateSync(this);if(raf)return;raf=requestAnimationFrame(()=>{raf=0;if(chatComposerOwnsRoute(this,cur()))chatComposerReflow(this);});});
    ta.addEventListener('keydown',e=>{if(!chatComposerOwnsRoute(ta,cur())||e.isComposing||ta._chatComposing||e.keyCode===229)return;if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendText(ta._chatId);}});}
  if(ta){ta._chatId=id;ta._chatAccount=actId();ta._chatOwner=S;chatComposerStateSync(ta);}
  maybeProactive(id);maybeSpyIdle(id);}

//@@ web
function pushMsg(id,m){m.time=Date.now();if(m.role==='user'){if(!m.id)m.id=uid();if(m.type!=='sys')replyTouch(id);suspicionOnUserMsg(id,m);coupleGoalOnUserMsg(id,m);}msgs(id).push(m);if(m.role==='user'&&m.type!=='sys')wechatTailJournalWrite(id,actId());save();if(m.role==='user'&&m.type!=='sys'){roleBackgroundCancel(id,['one_minute_test','app_watch_test']);roleServerPushTouchSoon(id,m.time,900);if(!m._voiceAwaitingText)roleBackgroundPrepare(id,'reply_handoff',{userText:String(msgToText(m)||'').slice(0,2000),messageId:String(m.id||''),accountId:String(actId()),sessionId:String(accountMessageKey(id,actId())||'')});}
//@@ private
function pushMsg(id,m){m.time=Date.now();if(m.role==='user'){if(!m.id)m.id=uid();if(m.type!=='sys')replyTouch(id);suspicionOnUserMsg(id,m);coupleGoalOnUserMsg(id,m);}msgs(id).push(m);save();if(m.role==='user'&&m.type!=='sys'){roleBackgroundCancel(id,['one_minute_test','app_watch_test']);roleServerPushTouchSoon(id,m.time,900);if(!m._voiceAwaitingText)roleBackgroundPrepare(id,'reply_handoff',{userText:String(msgToText(m)||'').slice(0,2000),messageId:String(m.id||''),accountId:String(actId()),sessionId:String(accountMessageKey(id,actId())||'')});}
//@@ end
  if(m.role==='user'){behaviorOnUserMsg(id,m);lifeNoteOnUserMsg(id,m);emotionOnUserMsg(id,m);}
  if(cur().p==='chat'&&cur().id===id){const cb=$('#chatbg');if(cb){const stick=nearBottom(cb),c=getC(id),prev=chatPrevVisibleBefore(id,m);cb.insertAdjacentHTML('beforeend',chatBoundaryHTML(prev,m)+bubbleRow(c,m));if(stick)chatPinBottom(cb);}}}

let _voiceMode=false;let _panelPage='fn';let _chatFnPage=0;
function chatPanelKeyboardDismiss(){const ta=$('#cinput');if(ta&&document.activeElement===ta)ta.blur();}
function chatPanelSetPage(page){_panelPage=page==='emoji'?'emoji':'fn';const p=$('#panel');if(!p)return;p.dataset.page=_panelPage;p.querySelectorAll('.chat-panel-pane').forEach(x=>x.classList.remove('on'));const pane=p.querySelector(_panelPage==='emoji'?'.chat-emoji-pane':'.chat-function-pane');if(pane)pane.classList.add('on');if(_panelPage==='emoji')warmStickerImages(S.me.stickers||[]).catch(()=>{});else{const v=p.querySelector('.chat-function-viewport');if(v&&Math.round(v.scrollLeft/Math.max(1,v.clientWidth))!==_chatFnPage)v.scrollLeft=_chatFnPage*v.clientWidth;}}
function chatPanelOpen(page){chatPanelKeyboardDismiss();chatPanelSetPage(page);const p=$('#panel');if(p)p.classList.add('show');}
function chatPanelToggle(page){const p=$('#panel');if(!p)return;const next=page==='emoji'?'emoji':'fn';if(p.classList.contains('show')&&p.dataset.page===next){p.classList.remove('show');return;}chatPanelOpen(next);}
function chatFunctionPanelScroll(el){if(!el||el._pageRaf)return;el._pageRaf=requestAnimationFrame(()=>{el._pageRaf=0;_chatFnPage=Math.max(0,Math.min(1,Math.round(el.scrollLeft/Math.max(1,el.clientWidth))));const p=el.closest('.chat-tools-panel');if(p)p.querySelectorAll('.chat-panel-dot').forEach((x,i)=>x.classList.toggle('on',i===_chatFnPage));});}
/* WECHAT_HOLD_VOICE_V1：真实录音复用现有语音条、识别设置和发送路径；取消不上传。 */
let _chatVoiceSession=null;
const _chatVoiceTextTasks=new WeakMap();
let _chatVoicePreviewDemo=true;
function chatVoicePreviewActive(){return typeof NORTH_PREVIEW!=='undefined'&&NORTH_PREVIEW&&NORTH_PREVIEW_PARAMS==='voice-hold';}
let _chatVoicePreviewStatus='',_chatVoicePreviewPreparing=false;
function chatVoicePreviewLabel(){return _chatVoicePreviewDemo?'模拟练习：示例音频和文字，不使用麦克风':(_chatVoicePreviewStatus||'真实试录：录音交给已配置的识别接口；不连接真实角色');}
function chatVoicePreviewControlsHTML(){if(!chatVoicePreviewActive())return '';return '<div class="chat-voice-preview-controls"><p id="chatVoicePreviewStatus" role="status">'+esc(chatVoicePreviewLabel())+'</p><div><button type="button" aria-pressed="'+_chatVoicePreviewDemo+'" onclick="chatVoicePreviewSet(true)">模拟练习</button><button type="button" aria-pressed="'+!_chatVoicePreviewDemo+'" onclick="chatVoicePreviewSet(false)">用麦克风试录</button><button type="button" onclick="chatVoicePreviewConfigure()">识别设置</button></div></div>';}
function chatVoicePreviewUpdate(text){if(!chatVoicePreviewActive())return;_chatVoicePreviewStatus=text;const status=document.getElementById('chatVoicePreviewStatus');if(status)status.textContent=chatVoicePreviewLabel();}
async function chatVoicePreviewSet(demo){
 if(!chatVoicePreviewActive())return;chatVoiceDiscard();_chatVoicePreviewDemo=!!demo;render();if(demo)return;
 if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){chatVoicePreviewUpdate('当前预览容器不能打开麦克风，请用 Safari 或 Chrome 打开同一预览地址');return;}
 if(_chatVoicePreviewPreparing)return;_chatVoicePreviewPreparing=true;chatVoicePreviewUpdate('正在启用麦克风，请允许系统权限…');
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(t=>t.stop());if(!_chatVoicePreviewDemo)chatVoicePreviewUpdate(sttConfigured()?(S.settings.chat&&S.settings.chat.key?'麦克风已就绪 · 真实识别与测试角色已连接，请按住说话':'麦克风已就绪 · 真实识别接口已配置，请按住说话'):'麦克风已就绪 · 将使用系统听写，也可在识别设置中配置接口');}
 catch(_){if(!_chatVoicePreviewDemo)chatVoicePreviewUpdate('麦克风未能开启，请在系统或浏览器设置中允许麦克风后重试');}finally{_chatVoicePreviewPreparing=false;}
}
function chatVoicePreviewConfigure(){if(!chatVoicePreviewActive())return;chatVoiceDiscard();const a=sttCfg();openModal('<header style="display:flex;align-items:center;justify-content:space-between;gap:16px"><h3>真实语音联调</h3><button class="chat-voice-close" aria-label="关闭" onclick="closeModal()">×</button></header><p class="hint">只用于本次预览，刷新后清除；录音会发送至你填写的识别服务。</p><div class="field"><label for="voicePreviewBase">识别接口地址</label><input id="voicePreviewBase" value="'+esc(a.base||'')+'" autocomplete="off"></div><div class="field"><label for="voicePreviewKey">识别 API Key</label><input id="voicePreviewKey" type="password" autocomplete="off" value="'+esc(a.key||'')+'"></div><div class="field"><label for="voicePreviewModel">识别模型</label><input id="voicePreviewModel" value="'+esc(a.model||'')+'" autocomplete="off"></div><div class="field"><label for="voicePreviewChatOn"><input id="voicePreviewChatOn" type="checkbox" '+(S.settings.chat&&S.settings.chat.key?'checked':'')+'> 连接同一接口的临时测试角色</label></div><div class="field"><label for="voicePreviewChatModel">临时聊天模型</label><input id="voicePreviewChatModel" value="'+esc(S.settings.chat&&S.settings.chat.model||'')+'" autocomplete="off" placeholder="填写该接口可用的聊天模型"></div><button class="btn p" onclick="chatVoicePreviewConfigureSave()">应用到本次试录</button>');}
function chatVoicePreviewConfigureSave(){if(!chatVoicePreviewActive())return;const base=String((document.getElementById('voicePreviewBase')||{}).value||'').trim().replace(/\/+$/,''),key=String((document.getElementById('voicePreviewKey')||{}).value||'').trim(),model=String((document.getElementById('voicePreviewModel')||{}).value||'').trim();if(!/^https:\/\//i.test(base)||!key||!model){toast('请填好 HTTPS 地址、密钥和模型');return;}const chatOn=!!(document.getElementById('voicePreviewChatOn')||{}).checked,chatModel=String((document.getElementById('voicePreviewChatModel')||{}).value||'').trim();if(chatOn&&!chatModel){toast('请填写临时聊天模型');return;}S.settings.stt={base,key,model,lang:'zh-CN',relay:false};if(chatOn){S.settings.chat={base,key,model:chatModel,maxTokens:1536,temp:.5};S.settings.chatRoutes=[];S.settings.manualReply=false;S.settings.manualReplyScenes={wechat:false};S.settings.replyDelay=0;const c=getC(cur().id);if(c){c.persona='你是独立的语音体验测试角色，用中文简短自然地回复刚收到的话；这是隔离的测试聊天，不是任何真实私人角色。';c.msgMin=1;c.msgMax=2;c.noSticker=true;c.model='';}}else{S.settings.chat={base:'',key:'',model:''};S.settings.manualReply=true;S.settings.manualReplyScenes={wechat:true};}const field=document.getElementById('voicePreviewKey');if(field)field.value='';closeModal();const sheet=document.getElementById('modalSheet');if(sheet)sheet.innerHTML='';chatVoicePreviewUpdate('真实识别接口已配置；点“用麦克风试录”后按住说话');}
function chatVoicePreviewOpen(){
 if(!chatVoicePreviewActive())return;document.documentElement.classList.add('north-real-preview','north-voice-preview');
 const c=S.contacts.find(x=>!x.deleted);if(!c)return;c.name='语音体验';c.remark='';c.proactive={enabled:false};c.spy={granted:false};S.me.locked=false;S.jail=null;
 S.settings.manualReply=true;S.settings.manualReplyScenes={wechat:true};S.settings.sound=true;S.settings.chat={base:'',key:'',model:''};S.settings.chatRoutes=[];
 S.messages[accountMessageKey(c.id,actId())]=[{id:'voice_preview_intro',role:'assistant',type:'text',content:'按住下面的按钮试试：松手发语音，上滑取消，滑向右侧转文字。',time:Date.now()-10000},{id:'voice_preview_notice',role:'user',type:'sys',content:'这是独立演示，不会发给真实角色或覆盖你的存档',time:Date.now()-5000}];
 stack=[{p:'chat',id:c.id}];_voiceMode=true;render();
}
/* 临时语音角色只验证识别与语义；不带正式角色的大量功能规则，也不改 buildSystem。 */
let _chatVoicePreviewReplyQueue=Promise.resolve();
function chatVoicePreviewReply(id,msg){
 if(!chatVoicePreviewActive()||!(S.settings.chat&&S.settings.chat.key)||!(msg&&msg.content))return false;
 if(msg._previewReplyBusy)return true;msg._previewReplyBusy=true;const scope=chatVoiceContext(id),config=S.settings.chat;
 const chatVoicePreviewReplyRun=async()=>{if(!chatVoiceCurrent(scope,false)||S.settings.chat!==config){delete msg._previewReplyBusy;return;}
  chatVoicePreviewUpdate('真实语音已识别，临时角色正在回复…');
  try{const rows=msgsForAccount(id,scope.account),end=rows.indexOf(msg),recent=rows.slice(0,end+1).filter(m=>['text','voice'].includes(m.type)&&['user','assistant'].includes(m.role)&&String(m.content||'').trim()).slice(-4).map(m=>({role:m.role,content:String(m.content).slice(0,300)}));
   const result=await chatAPI([{role:'system',content:'你是独立的临时语音测试角色。请认真理解最后一句话，用一两句自然的中文回应其中的具体意思。不输出格式标签，不解释测试过程。'},...recent],{max:1536,stream:false,complete:false,timeout:30000,independentRoleModel:true});
   if(!chatVoiceCurrent(scope,false)||S.settings.chat!==config)return;const text=cleanReply(String(result||''));if(!text)throw Error('模型没有返回可显示的文字');
   pushMsg(id,{id:uid(),role:'assistant',type:'text',content:text,time:Date.now()});chatVoicePreviewUpdate('临时角色已回复 · 真实语音识别与回复完成');
  }catch(error){if(chatVoiceCurrent(scope,false))chatVoicePreviewUpdate('临时角色回复失败：'+String(error.message||'请求失败').slice(0,180));}finally{delete msg._previewReplyBusy;}
 };_chatVoicePreviewReplyQueue=_chatVoicePreviewReplyQueue.then(chatVoicePreviewReplyRun,chatVoicePreviewReplyRun);return true;
}
function chatVoicePreviewStream(job){
 const Audio=window.AudioContext||window.webkitAudioContext,ctx=new Audio(),dest=ctx.createMediaStreamDestination(),osc=ctx.createOscillator(),gain=ctx.createGain(),mod=ctx.createOscillator(),modGain=ctx.createGain();
 gain.gain.value=.3;osc.frequency.value=360;mod.frequency.value=4;modGain.gain.value=.24;mod.connect(modGain);modGain.connect(gain.gain);osc.connect(gain);gain.connect(dest);osc.start();mod.start();ctx.resume().catch(()=>{});job.previewAudioContext=ctx;return dest.stream;
}

function chatVoiceKeyboardIcon(){return '<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6 9h1m4 0h1m4 0h1M6 12h1m4 0h1m4 0h1M7 15h10" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';}
function chatVoiceToggle(){
 if(_chatVoiceSession)chatVoiceDiscard();_voiceMode=!_voiceMode;
 const ta=$('#cinput'),bar=ta&&ta.closest('.chat-inputbar'),toggle=bar&&bar.querySelector('.chat-voice-toggle');
 if(bar)bar.classList.toggle('voice-on',_voiceMode);
 if(toggle){toggle.innerHTML=_voiceMode?chatVoiceKeyboardIcon():chatVoiceButtonIcon();toggle.setAttribute('aria-label',_voiceMode?'切换键盘输入':'切换语音输入');}
 if(ta){ta.placeholder='发消息…';chatComposerStateSync(ta);if(_voiceMode)ta.blur();else ta.focus();}
}
function chatVoiceHoldHTML(id,disabled){return `<button type="button" class="chat-voice-hold" aria-label="按住说话" ${disabled?'disabled':''} onpointerdown="chatVoiceBegin(event,'${id}')" ontouchstart="if(!window.PointerEvent)chatVoiceBegin(event,'${id}')" onkeydown="if((event.key===' '||event.key==='Enter')&&!event.repeat)chatVoiceBegin(event,'${id}')" onkeyup="if(event.key===' '||event.key==='Enter')chatVoiceFinish()" oncontextmenu="event.preventDefault()">按住 说话</button>`;}
function chatVoicePendingFor(id){const rows=msgsForAccount(id,actId())||[];for(let i=rows.length-1;i>=0;i--){const m=rows[i];if(m&&m.role==='user'&&m.type!=='sys')return m._recordedVoice&&!String(m.content||'').trim()?(_chatVoiceTextTasks.has(m)?'pending':'failed'):false;}return false;}
function chatVoiceContext(id){const c=getC(id);return {id:String(id),character:c,state:S,account:String(actId()),memoryResetAt:c&&c._memoryResetAt,stt:Object.assign({},sttCfg())};}
function chatVoiceCurrent(job,route){
 const c=job&&getC(job.id);return !!(job&&c&&!job.discarded&&S===job.state&&String(actId())===job.account&&c===job.character&&!c.deleted&&!c.blocked&&c._memoryResetAt===job.memoryResetAt&&
  (!route||cur().p==='chat'&&String(cur().id)===job.id&&!wxLoginActive()&&!S.me.locked&&!_call));
}
function chatVoiceSheet(job,phase){
 let sheet=document.getElementById('chatVoiceSheet');if(!sheet){sheet=document.createElement('div');sheet.id='chatVoiceSheet';sheet.className='chat-voice-sheet';document.body.appendChild(sheet);}
 sheet.dataset.phase=phase;sheet.dataset.mode=job.mode||'voice';
 if(phase==='recording')sheet.innerHTML='<div class="chat-voice-card" role="status" aria-live="polite"><div class="chat-voice-wave" aria-hidden="true">'+Array.from({length:25},()=>'<i></i>').join('')+'</div><span class="chat-voice-clock">00:00</span></div><p class="chat-voice-hint">正在准备麦克风…</p><div class="chat-voice-targets"><span data-target="cancel">取消</span><span data-target="text">滑到这里 转文字</span></div>';
 else sheet.innerHTML='<div class="chat-voice-review" role="dialog" aria-modal="true" aria-labelledby="chatVoiceTitle"><header><h3 id="chatVoiceTitle">语音转文字</h3><button class="chat-voice-close" aria-label="关闭" onclick="chatVoiceDiscard()">×</button></header><p class="chat-voice-review-status" role="status">正在识别…</p><textarea id="chatVoiceTranscript" aria-label="识别文字，可修改" placeholder="识别后可修改再发送" oninput="chatVoiceReviewInput(this)" disabled></textarea><footer><button class="btn g" onclick="chatVoiceReviewRetry()">重新识别</button><button class="btn p" onclick="chatVoiceSendReview()" disabled>发送文字</button></footer></div>';
}
function chatVoiceClearMedia(job){
 if(job.frame)cancelAnimationFrame(job.frame);clearTimeout(job.limit);clearTimeout(job.stopTimeout);
 try{job.speech&&job.speech.stop();}catch(_){}
 try{job.source&&job.source.disconnect();}catch(_){}
 try{job.analyser&&job.analyser.disconnect();}catch(_){}
 if(job.previewAudioContext)try{const p=job.previewAudioContext.close();if(p&&p.catch)p.catch(()=>{});}catch(_){}
 if(job.audioContext)try{const p=job.audioContext.close();if(p&&p.catch)p.catch(()=>{});}catch(_){}
 if(job.stream)job.stream.getTracks().forEach(track=>track.stop());
}
function chatVoiceClose(job){
 chatVoiceClearMedia(job);if(_chatVoiceSession===job){_chatVoiceSession=null;{const sheet=document.getElementById('chatVoiceSheet');if(sheet)sheet.remove();}}
 if(job.button)job.button.classList.remove('recording');try{if(job.button&&job.pointerId!=null&&job.button.hasPointerCapture(job.pointerId))job.button.releasePointerCapture(job.pointerId);}catch(_){}
}
function chatVoiceDiscard(){const job=_chatVoiceSession;if(!job)return;job.discarded=true;try{if(job.recognitionAbort)job.recognitionAbort.abort();}catch(_){}
 try{if(job.recorder&&job.recorder.state!=='inactive')job.recorder.stop();}catch(_){}
 chatVoiceClose(job);
}
function chatVoiceSeconds(job){return job&&job.started?Math.min(60,Math.max(1,Math.ceil(((job.finishedAt||Date.now())-job.started)/1000))):0;}
function chatVoiceMove(event){const job=_chatVoiceSession;if(!job||job.finishing||job.discarded||job.pointerId!=null&&event.pointerId!=null&&job.pointerId!==event.pointerId)return;
 const point=event.touches&&event.touches[0]||event,sheet=document.getElementById('chatVoiceSheet');job.mode='voice';
 if(sheet)for(const target of sheet.querySelectorAll('[data-target]')){const r=target.getBoundingClientRect();if(point.clientX>=r.left&&point.clientX<=r.right&&point.clientY>=r.top&&point.clientY<=r.bottom){job.mode=target.dataset.target;break;}}
 if(sheet){sheet.dataset.mode=job.mode;const hint=sheet.querySelector('.chat-voice-hint');if(hint)hint.textContent=job.mode==='cancel'?'松手 取消发送':job.mode==='text'?'松手 转文字':'松手 发语音';}
 if(event.cancelable)event.preventDefault();
}
function chatVoiceFrame(job){
 if(_chatVoiceSession!==job||job.finishing)return;if(!chatVoiceCurrent(job,true)){chatVoiceDiscard();return;}
 const sheet=document.getElementById('chatVoiceSheet');
 if(sheet&&job.started){const sec=chatVoiceSeconds(job);const clock=sheet.querySelector('.chat-voice-clock');if(clock)clock.textContent='00:'+String(sec).padStart(2,'0');
  if(job.analyser){job.analyser.getByteFrequencyData(job.levels);const bars=sheet.querySelectorAll('.chat-voice-wave i');bars.forEach((bar,i)=>{const v=job.levels[Math.min(job.levels.length-1,Math.floor(i*job.levels.length/bars.length))]/255;bar.style.height=(5+v*36)+'px';});}}
 job.frame=requestAnimationFrame(()=>chatVoiceFrame(job));
}
async function chatVoiceBegin(event,id){
 if(event&&event.button!=null&&event.button!==0||_chatVoiceSession)return;
 if(chatVoicePreviewActive()&&_chatVoicePreviewPreparing){toast('请先完成麦克风授权，再按住说话');return;}
 const ta=$('#cinput');if(!ta||!chatComposerOwnsRoute(ta,cur())||String(ta._chatId)!==String(id)||!_voiceMode)return;
 const job=Object.assign(chatVoiceContext(id),{button:event.currentTarget,pointerId:event.pointerId,x:event.clientX||innerWidth/2,y:event.clientY||innerHeight-55,mode:'voice',chunks:[],seed:'',pending:true,demo:chatVoicePreviewActive()&&_chatVoicePreviewDemo});
 if(!chatVoiceCurrent(job,true))return;if(_rec){toast('麦克风正在使用中');return;}
 if(!job.demo&&!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)||typeof MediaRecorder==='undefined'){toast('当前环境不能录音，请用支持麦克风的浏览器或私人 App');return;}
 if(event.cancelable)event.preventDefault();{const selection=window.getSelection();if(selection)selection.removeAllRanges();}ta.blur();chatPanelKeyboardDismiss();{const panel=document.getElementById('panel');if(panel)panel.classList.remove('show');}audioUnlock();
 _chatVoiceSession=job;chatVoiceSheet(job,'recording');job.button.classList.add('recording');
 try{if(job.pointerId!=null)job.button.setPointerCapture(job.pointerId);}catch(_){}
 if(!chatVoiceBegin.bound){chatVoiceBegin.bound=true;
  document.addEventListener('pointermove',chatVoiceMove,{passive:false});
  document.addEventListener('pointerup',e=>{const j=_chatVoiceSession;if(j&&!j.finishing&&(j.pointerId==null||e.pointerId===j.pointerId)){if(e.cancelable)e.preventDefault();chatVoiceMove(e);chatVoiceFinish();}});
  document.addEventListener('pointercancel',()=>chatVoiceDiscard());
  document.addEventListener('selectstart',e=>{if(_chatVoiceSession&&!_chatVoiceSession.finishing)e.preventDefault();});
  document.addEventListener('contextmenu',e=>{if(_chatVoiceSession&&!_chatVoiceSession.finishing)e.preventDefault();});
  if(!window.PointerEvent){document.addEventListener('touchmove',chatVoiceMove,{passive:false});document.addEventListener('touchend',e=>{if(e.changedTouches&&e.changedTouches[0])chatVoiceMove(e.changedTouches[0]);chatVoiceFinish();});document.addEventListener('touchcancel',()=>chatVoiceDiscard());}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)chatVoiceDiscard();});window.addEventListener('pagehide',()=>chatVoiceDiscard());window.addEventListener('blur',()=>{if(_chatVoiceSession&&!_chatVoiceSession.finishing)chatVoiceDiscard();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')chatVoiceDiscard();});
 }
 job.frame=requestAnimationFrame(()=>chatVoiceFrame(job));
 try{
  const stream=job.demo?chatVoicePreviewStream(job):await navigator.mediaDevices.getUserMedia({audio:true});job.stream=stream;
  if(_chatVoiceSession!==job||!chatVoiceCurrent(job,true)||job.discarded||job.finishing){chatVoiceClearMedia(job);return;}
  _audioMicGranted=true;job.pending=false;
  const types=['audio/mp4','audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'],mime=types.find(x=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(x));
  const recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);job.recorder=recorder;
  recorder.ondataavailable=e=>{if(e.data&&e.data.size)job.chunks.push(e.data);};
  recorder.onerror=()=>{job.discarded=true;chatVoiceClose(job);toast('录音中断，请重新按住说话');};
  recorder.onstop=()=>chatVoiceStopped(job);
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){job.audioContext=new Audio();job.source=job.audioContext.createMediaStreamSource(stream);job.analyser=job.audioContext.createAnalyser();job.analyser.fftSize=128;job.levels=new Uint8Array(job.analyser.frequencyBinCount);job.source.connect(job.analyser);job.audioContext.resume().catch(()=>{});}}catch(_){}
  const speech=job.demo||sttConfigured()?null:makeSR();if(speech){job.speech=speech;job.speechDone=new Promise(resolve=>job.speechResolve=resolve);speech.onresult=e=>{let t='';for(let i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;job.seed=t;};speech.onend=()=>job.speechResolve&&job.speechResolve();speech.onerror=()=>job.speechResolve&&job.speechResolve();try{speech.start();}catch(_){job.speechResolve();}}
  recorder.start(120);job.started=Date.now();const hint=document.querySelector('#chatVoiceSheet .chat-voice-hint');if(hint)hint.textContent='松手 发语音';
  job.limit=setTimeout(()=>{if(_chatVoiceSession===job&&!job.finishing)chatVoiceFinish();},60000);
 }catch(_){if(_chatVoiceSession===job){job.discarded=true;chatVoiceClose(job);toast('未能开启麦克风，请允许录音权限后再按住说话');}else chatVoiceClearMedia(job);}
}
function chatVoiceFinish(){
 const job=_chatVoiceSession;if(!job||job.finishing)return;if(!chatVoiceCurrent(job,true)){chatVoiceDiscard();return;}
 if(job.pending||!job.started||Date.now()-job.started<600||job.mode==='cancel'){const short=!job.pending&&job.mode!=='cancel';chatVoiceDiscard();if(short)toast('说话时间太短');return;}
 job.finishedAt=Date.now();job.finishing=true;job.duration=chatVoiceSeconds(job);clearTimeout(job.limit);if(job.frame)cancelAnimationFrame(job.frame);job.button.classList.remove('recording');
 try{job.speech&&job.speech.stop();}catch(_){}
 if(job.mode==='text')chatVoiceSheet(job,'review');else {const sheet=document.getElementById('chatVoiceSheet');if(sheet)sheet.remove();}
 try{job.recorder.stop();job.stopTimeout=setTimeout(()=>{if(!job.stopped){job.discarded=true;chatVoiceClose(job);toast('录音未能完成，请重新录制');}},2500);}catch(_){job.discarded=true;chatVoiceClose(job);}
}
async function chatVoiceRecognize(blob,seed,duration,demo,job){
 if(job&&!chatVoiceCurrent(job,false))throw Error('录音所属账号或角色已改变');
 if(demo&&chatVoicePreviewActive()){await new Promise(resolve=>setTimeout(resolve,450));return '这是一条模拟语音，用来体验发送效果。';}
 if(String(seed||'').trim())return String(seed).trim();
 if(!(job?job.stt&&job.stt.base&&job.stt.key:sttConfigured()))throw Error('未识别到文字，请在设置里的“语音转文字”配置现有识别接口');
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);if(job)job.recognitionAbort=controller;const ownerWatch=job?setInterval(()=>{if(!chatVoiceCurrent(job,false))controller.abort();},200):null;let value;
 try{value=await sttRequest(blob,{purpose:'wechat_voice',durationSeconds:duration,signal:controller.signal,config:job&&job.stt});}finally{clearTimeout(timer);if(ownerWatch)clearInterval(ownerWatch);if(job&&job.recognitionAbort===controller)job.recognitionAbort=null;}
 const text=String(value&&value.text||'').trim();if(!text)throw Error('没有识别出文字，可重新识别或重新录制');return text;
}
async function chatVoiceStopped(job){
 if(job.stopped)return;job.stopped=true;chatVoiceClearMedia(job);
 if(job.discarded||!chatVoiceCurrent(job,false))return;
 const blob=new Blob(job.chunks,{type:job.recorder.mimeType||'audio/webm'});job.blob=blob;
 if(!blob.size){chatVoiceClose(job);toast('没有录到声音，请重新录制');return;}
 if(job.mode==='text'){if(!chatVoiceCurrent(job,true)||_chatVoiceSession!==job){chatVoiceClose(job);return;}await chatVoiceReviewRecognize(job);return;}
 chatVoiceClose(job);const audio=await blobB64(blob);if(!chatVoiceCurrent(job,false))return;
 const msg={role:'user',type:'voice',audio,content:'',dur:job.duration,id:uid(),showText:false,_recordedVoice:true,_voiceAwaitingText:true};
 pushMsg(job.id,msg);if(S.settings.sound)playMessageDing();if(chatVoicePreviewActive()&&!job.demo)chatVoicePreviewUpdate('真实录音已发送，正在识别…');
 const task=chatVoiceResolveMessage(job,msg,blob);_chatVoiceTextTasks.set(msg,task);try{await task;}finally{_chatVoiceTextTasks.delete(msg);}
}
async function chatVoiceResolveMessage(job,msg,blob){
 try{
  if(job.speechDone)await Promise.race([job.speechDone,new Promise(resolve=>setTimeout(resolve,350))]);
  const text=await chatVoiceRecognize(blob,job.seed,job.duration,job.demo,job);
  if(!chatVoiceCurrent(job,false)||!msgsForAccount(job.id,job.account).includes(msg))return;
  msg.content=text;delete msg._voiceAwaitingText;delete msg._voiceTextError;if(chatVoicePreviewActive()&&!job.demo){chatVoicePreviewUpdate('真实语音已识别；长按语音条可查看文字');}save();if(cur().p==='chat'&&String(cur().id)===job.id)refreshChatMessages(job.id);
  if(chatVoicePreviewActive()&&job.demo)return;
  if(!msg._voiceReplyStarted){msg._voiceReplyStarted=true;sendText(job.id,{existingMessage:msg});}
 }catch(error){if(!chatVoiceCurrent(job,false)||!msgsForAccount(job.id,job.account).includes(msg))return;delete msg._voiceAwaitingText;msg._voiceTextError=true;save();if(chatVoicePreviewActive()&&!job.demo)chatVoicePreviewUpdate('识别失败：'+String(error.message||'请检查接口后重试').slice(0,180));toast('原语音已发送，文字未识别成功；可长按语音条转文字');}
}
async function chatVoiceReviewRecognize(job){
 if(job.recognizing)return;job.recognizing=true;
 const field=document.getElementById('chatVoiceTranscript'),status=document.querySelector('#chatVoiceSheet .chat-voice-review-status');if(status)status.textContent=job.demo?'正在生成模拟文字…':'正在识别真实录音…';
 try{if(job.speechDone)await Promise.race([job.speechDone,new Promise(resolve=>setTimeout(resolve,350))]);const text=await chatVoiceRecognize(job.blob,job.seed,job.duration,job.demo,job);
  if(!chatVoiceCurrent(job,true)||_chatVoiceSession!==job)return;if(field){field.value=text;field.disabled=false;}if(status)status.textContent='可修改后发送，不会同时发送录音';const send=document.querySelector('#chatVoiceSheet footer .p');if(send)send.disabled=false;
 }catch(error){if(_chatVoiceSession===job){if(status)status.textContent=String(error.message||'识别失败，请重试');if(field)field.disabled=false;}}
 finally{job.recognizing=false;}
}
function chatVoiceReviewInput(field){const send=document.querySelector('#chatVoiceSheet footer .p');if(send)send.disabled=!String(field.value||'').trim();}
function chatVoiceReviewRetry(){const job=_chatVoiceSession;if(job&&job.blob&&chatVoiceCurrent(job,true))void chatVoiceReviewRecognize(job);}
function chatVoiceSendReview(){const job=_chatVoiceSession,field=document.getElementById('chatVoiceTranscript'),text=String(field&&field.value||'').trim();
 if(!job||!text||!chatVoiceCurrent(job,true))return;const msg={role:'user',type:'text',content:text,id:uid()};chatVoiceClose(job);pushMsg(job.id,msg);if(S.settings.sound)playMessageDing();sendText(job.id,{existingMessage:msg});
}
async function chatVoiceMessageText(id,mid){
 closeModal();const msg=msgs(id).find(m=>m.id===mid);if(!msg||msg.type!=='voice')return;
 if(msg.content){msg.showText=!msg.showText;save();if(cur().p==='chat'&&cur().id===id)refreshChatMessages(id);return;}
 if(!msg.audio){toast('这条语音没有可识别的原始录音');return;}
 if(_chatVoiceTextTasks.has(msg)){await _chatVoiceTextTasks.get(msg);if(msg.content){msg.showText=true;save();if(cur().p==='chat'&&cur().id===id)refreshChatMessages(id);}return;}
 const job=chatVoiceContext(id),task=(async()=>{try{toast('正在转文字…');const blob=await (await fetch(msg.audio)).blob(),text=await chatVoiceRecognize(blob,'',msg.dur,false,job);
  if(!chatVoiceCurrent(job,false)||!msgsForAccount(id,job.account).includes(msg))return;msg.content=text;msg.showText=true;delete msg._voiceAwaitingText;delete msg._voiceTextError;save();if(cur().p==='chat'&&cur().id===id)refreshChatMessages(id);
 }catch(error){if(chatVoiceCurrent(job,false))toast(String(error.message||'语音转文字失败，请重试'));}finally{_chatVoiceTextTasks.delete(msg);}})();
 _chatVoiceTextTasks.set(msg,task);return task;
}

function sendText(id,opt){if(wxLoginActive()){toast('微信被ta登录中，你暂时不能操作');return;}const c=getC(id);if(!c)return;if(c.blocked){toast('已拉黑，先解除吧');return;}
  const existing=opt&&opt.existingMessage;if(existing&&(!msgsForAccount(id,actId()).includes(existing)||existing.role!=='user'||!['text','voice'].includes(existing.type)))return;
  const ta=$('#cinput');if(!existing&&(!chatComposerOwnsRoute(ta,cur())||ta._chatId!==id))return;
  if(c._cbTries)c._cbTries=0;// 她主动发消息=重新搭理ta，回拨追逐结束、计数清零
  const t=String(existing?existing.content:ta.value).trim();if(!t)return;if(!existing){ta.value='';ta.style.height='auto';chatComposerStateSync(ta);
  const q=(S.settings.quoteOn!==false&&_quoting&&_quoting.id===id)?{text:_quoting.text,who:_quoting.who}:null;_quoting=null;quoteComposerRefresh(id);
  if(_voiceMode)pushMsg(id,{role:'user',type:'voice',content:t,dur:Math.max(1,Math.round(t.length/3)),id:uid(),quote:q});
  else pushMsg(id,{role:'user',type:'text',content:t,quote:q});}
  if(chatVoicePreviewActive()&&chatVoicePreviewReply(id,existing||msgs(id).filter(m=>m.role==='user').slice(-1)[0]))return;
  if(existing)roleBackgroundPrepare(id,'reply_handoff',{userText:t.slice(0,2000),messageId:String(existing.id||''),accountId:String(actId()),sessionId:String(accountMessageKey(id,actId())||'')});
//@@ private
  if(window.NorthPrivateDeviceSyncClient)NorthPrivateDeviceSyncClient.authorizeReply(id,actId(),replyEpoch(id,actId()));
  wechatContinueUserText(id,t);}
function wechatContinueUserText(id,t,opt){const c=getC(id);
//@@ end
  if(typeof christmasReplaySchedule==='function'&&christmasReplaySchedule(id,actId()))return;
  if(typeof window.weddingHandleInviteRequest==='function'&&window.weddingHandleInviteRequest(c,t))return;
  /* ROLE_VIDEO_V1：她说「拍一个我在你眼中的样子」这类话 → 开始做视频，同时照常回她一句（提示他已经在做了） */
  /* 共同记忆只由角色在本轮正常回复后主动调用，不能拦截输入关键词。 */
  if(typeof RoleVideo!=='undefined'&&RoleVideo.maybeStart(c,t)){scheduleReply(id,RoleVideo.replyNote());return;}
  /* MARKET_PIN_ROLE_V1：她问情侣角色支付密码时，这一轮把她让他记着的密码带给他 */
  {const _pinNote=typeof window.northMarketPinRoleNote==='function'?window.northMarketPinRoleNote(c,t):'';if(_pinNote){scheduleReply(id,_pinNote);return;}}
  maybeFollowup(id,t);// 检测ta提到的将来要做的事，之后主动来关心
//@@ web
  const remarkDiscovery=hisRemarkDiscoveryNote(c);if(remarkDiscovery)scheduleReply(id,remarkDiscovery);else if(!companionGoodMorningSchedule(c,t)&&!companionEmotionCareSchedule(c,t))scheduleReply(id);}
//@@ private
  const remarkDiscovery=hisRemarkDiscoveryNote(c);if(remarkDiscovery)scheduleReply(id,remarkDiscovery);else if(!companionGoodMorningSchedule(c,t)&&!companionEmotionCareSchedule(c,t)){if(opt&&opt.robotVoice&&manualReplySceneOn('wechat'))manualReply(id);else scheduleReply(id);}}
//@@ end
/* ===== 聊天引用 ===== */
let _quoting=null,_lpT=null,_lpFired=false;
function quoteTextOf(m){return (m&&(m.type==='text'||m.type==='voice'))?(m.content||'').trim():'';}
function quoteComposerHTML(cid,c){c=c||getC(cid);if(!c||S.settings.quoteOn===false||!_quoting||_quoting.id!==cid)return'';const quoteName=_quoting.who==='me'?(S.me.name||'我'):(c.remark||c.name||'TA');return `<div class="chat-quote-pending" id="chatQuotePending" role="status"><span class="chat-quote-pending-text"><b>${esc(quoteName)}：</b>${esc(_quoting.text||'')}</span><button type="button" class="chat-quote-cancel" aria-label="取消引用" onpointerdown="event.stopPropagation()" onclick="quoteClear(event)"><span aria-hidden="true">×</span></button></div>`;}
function quoteComposerRefresh(cid){if(cur().p!=='chat'||cur().id!==cid)return;const old=$('#chatQuotePending'),bar=document.querySelector('#app>.page>.chat-inputbar')||$('.chat-inputbar'),html=quoteComposerHTML(cid);if(old){if(html)old.outerHTML=html;else old.remove();}else if(html&&bar)bar.insertAdjacentHTML('beforebegin',html);}
function quoteSet(cid,mid){if(S.settings.quoteOn===false)return;const m=msgs(cid).find(x=>x.id===mid);const txt=quoteTextOf(m);if(!txt){toast('这条没法引用');return;}_quoting={id:cid,text:txt,who:m.role==='user'?'me':'ta'};if(typeof closeModal==='function')closeModal();quoteComposerRefresh(cid);}
function quoteClear(ev){if(ev){if(ev.preventDefault)ev.preventDefault();if(ev.stopPropagation)ev.stopPropagation();}const cid=_quoting&&_quoting.id;_quoting=null;if(cid)quoteComposerRefresh(cid);}
//@@ web
function _matchMyLine(id,frag){if(!frag)return null;const f=_gnorm(frag);if(!f)return null;const ms=msgs(id).filter(m=>m.role==='user'&&(m.type==='text'||m.type==='voice')&&m.content).slice(-12);
//@@ private
function _matchMyLine(id,frag){if(!frag)return frag;const f=_gnorm(frag);if(!f)return frag;const ms=msgs(id).filter(m=>m.role==='user'&&(m.type==='text'||m.type==='voice')&&m.content).slice(-12);
//@@ end
  let best=null,bestScore=0;
  ms.forEach(m=>{const b=_gnorm(m.content);if(!b)return;let sc;if(b===f)sc=100;else if(b.indexOf(f)>=0||f.indexOf(b)>=0)sc=80;else{const sa=new Set(f.split('')),sb=new Set(b.split(''));let inter=0;sa.forEach(ch=>{if(sb.has(ch))inter++;});const mn=Math.min(sa.size,sb.size)||1;sc=inter/mn*60;}if(sc>bestScore){bestScore=sc;best=m.content;}});
//@@ web
  return (best&&bestScore>=30)?best.trim():null;}
//@@ private
  return (best&&bestScore>=30)?best.trim():frag;}
//@@ end
function qPressStart(cid,mid){_lpFired=false;clearTimeout(_lpT);_lpT=setTimeout(()=>{_lpFired=false;msgMenu(cid,mid);_lpFired=true;},480);}
function qPressEnd(){clearTimeout(_lpT);}
function quoteBar(c,m){if(!m||!m.quote||!m.quote.text)return '';const who=m.quote.who==='me'?(S.me.name||'我'):(c.remark||c.name||'TA'),t=m.quote.text||'';
  return `<div class="chat-quote-sent"><b>${esc(who)}：</b><span>${esc(t)}</span></div>`;}

/* 功能面板发送 */
function readAsDataURL(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});}
async function visionPhotoSource(f,max,q){let src='';try{src=await compress(f,max,q);}catch(_){}if(!/^data:image\/(?:jpeg|png|webp);base64,/i.test(src||''))throw new Error('这张图片的格式暂不兼容识图，请先保存成 JPG 或 PNG');return src;}
const _visionTasks=new Map();
function pendingVisionMessages(id){return lastRounds(msgs(id),Math.max(3,+S.settings.hist||12)).filter(m=>m&&m.role==='user'&&m.type==='image'&&m.visionState==='pending');}
function hasPendingVision(id){return pendingVisionMessages(id).length>0;}
async function awaitPendingVision(id,timeout){const pending=pendingVisionMessages(id),jobs=pending.map(m=>_visionTasks.get(m.id)).filter(Boolean);if(!pending.length)return true;if(!jobs.length)return false;
  let timed=false;await Promise.race([Promise.allSettled(jobs),new Promise(r=>setTimeout(()=>{timed=true;r();},timeout||150000))]);return !timed&&!hasPendingVision(id);}
function visionStatusRefresh(id){if(cur().p==='chat'&&cur().id===id)render();}
function runVisionForMessage(id,m,sourceFactory,prompt,scopeValid){m.visionState='pending';m.visionError='';delete m.visionModel;delete m.visionProtocol;save();visionStatusRefresh(id);
  const task=(async()=>{try{const source=await sourceFactory();if(scopeValid&&!scopeValid())return false;const d=await visionAPI(source,prompt,scopeValid?{scopeValid}:undefined);if(scopeValid&&!scopeValid())return false;m.desc=d;m.visionState='success';m.visionModel=(_visionLast&&_visionLast.model)||'';m.visionProtocol=(_visionLast&&_visionLast.protocol)||'';m.visionFallback=!!(_visionLast&&_visionLast.fallback);return true;}
    catch(e){if(scopeValid&&!scopeValid())return false;m.visionState='failed';m.visionError=visionPlainError(e);return false;}
    finally{if(!scopeValid||scopeValid()){save(0);visionStatusRefresh(id);}}})();
  _visionTasks.set(m.id,task);task.finally(()=>{if(_visionTasks.get(m.id)===task)_visionTasks.delete(m.id);});return task;}
function visionDataURLSource(src,max,q){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>{try{let w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;if(Math.max(w,h)>max){const z=max/Math.max(w,h);w=Math.max(1,Math.round(w*z));h=Math.max(1,Math.round(h*z));}const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(im,0,0,w,h);res(c.toDataURL('image/jpeg',q));}catch(e){rej(e);}};im.onerror=()=>rej(new Error('图片读取失败'));im.src=src;});}
async function retryVisionMessage(id,mid){const m=msgs(id).find(x=>x.id===mid&&x.type==='image');if(!m||!m.src||m.visionState==='pending')return;const ok=await runVisionForMessage(id,m,()=>visionDataURLSource(m.src,1200,.74),'请仔细、客观地用中文描述这张图片。读出关键文字并说明主体、动作、场景和最明显的细节，用2到3句自然白话说清楚。');if(m._deleted)return;if(ok){suspicionFulfillRequest(getC(id),m);toast('图片已经看清了');scheduleReply(id);}else toast('识图仍失败：'+(m.visionError||'检查识图线路'));}
function cPhoto(id){$('#panel').classList.remove('show');pickFile('image/*',async f=>{
  let src;try{src=await compress(f,1400,.78);}catch(e){src=null;}
  if(!src){try{src=await readAsDataURL(f);}catch(e){toast('图片读取失败，再试一次');return;}}
  const m={role:'user',type:'image',src,desc:'',visionState:'pending',id:uid()};pushMsg(id,m);
  const _vp='请仔细、客观地用中文描述这张图片。有人物时说清人数、年龄段、表情、发型穿着、动作和场景；是聊天截图、表情包或梗图时，读出关键文字并说明表达的意思；是物品、风景、动物或食物时，说清主体、颜色、细节和氛围。用2到3句自然白话描述，让没看过图的人也能理解，不要评价或攻击人物。';
  const okv=await runVisionForMessage(id,m,async()=>{let v=await visionPhotoSource(f,1280,.76);if(v.length>1400000)v=await visionPhotoSource(f,1000,.7);return v;},_vp);
  if(m._deleted)return;
  if(okv){suspicionFulfillRequest(getC(id),m);if(m.visionFallback)toast('聊天模型没能看图，已按顺序由备用 '+m.visionModel+' 接管；没有并发重复识别');scheduleReply(id);}
  else toast('图片理解失败：'+(m.visionError||'请检查图片理解线路').slice(0,90)+'（检查设置后可重新发送）');});}
function cPhotoText(id){
  $('#panel').classList.remove('show');
  openModal(`<h3>发送图文照片</h3><div class="hint">用文字描述这张照片里能看到的画面。发送后会显示为白色照片卡片，角色会把它当作图片理解，但不会补造描述之外的细节。</div><div class="field"><label>照片描述</label><textarea id="photo_text_desc" maxlength="500" rows="5" placeholder="例如：窗边的木桌上放着一杯热咖啡，旁边有一本翻开的书，午后的阳光照进来。"></textarea></div><div class="btns"><button class="btn g" onclick="closeModal()">取消</button><button class="btn p" onclick="sendPhotoTextCard('${id}')">发送照片</button></div>`);
  setTimeout(()=>{const el=$('#photo_text_desc');if(el)el.focus();},80);
}
function sendPhotoTextCard(id){
  const el=$('#photo_text_desc'),desc=String(el&&el.value||'').replace(/\s+/g,' ').trim().slice(0,500);
  if(!desc){toast('先写下照片里能看到的画面');return;}
  closeModal();
  const m={role:'user',type:'image',src:'',textCard:true,desc,visionState:'success',id:uid(),time:Date.now()};
  pushMsg(id,m);suspicionFulfillRequest(getC(id),m);scheduleReply(id);
}
/* ===== 聊天文件：她发的角色真的读得到，角色写的她真的点得开 =====
   以前发文件只记了个文件名和大小，内容当场丢掉，角色只看得到「她发了 xx.txt」。
   现在把正文读出来存进这条消息：给角色的上下文里带正文，她点卡片能看全文。 */
const CHAT_FILE_TEXT_EXT=['txt','md','markdown','text','json','csv','tsv','log','srt','vtt','ass','xml','html','htm','rtf','yml','yaml','ini','conf','cfg','toml','js','mjs','cjs','ts','tsx','jsx','py','java','c','cpp','cc','h','hpp','cs','go','rs','rb','php','swift','kt','sql','sh','bat','lrc','tex','env'];
const CHAT_FILE_MAX=50000;/* 存进消息的上限：点开文件能看到这么多（2026-11-03 从 2 万提到 5 万） */
const CHAT_FILE_CTX=4000;/* 以前发过的文件，之后每轮只带这么多，再长就截断并说明 */
const CHAT_FILE_FRESH_CTX=20000;/* CHAT_FILE_FRESH_V1：她刚发、角色还没回过的文件，这一轮给他看前 2 万字 */
/* 文件消息后面还没有角色回复 = 刚发的。只在文件超过 4000 字时才查，不新建聊天记录。 */
function chatFileFresh(m){if(!m||m.role!=='user')return false;for(const list of Object.values(S.messages||{})){const i=Array.isArray(list)?list.indexOf(m):-1;if(i<0)continue;for(let j=i+1;j<list.length;j++){const x=list[j];if(x&&x.role==='assistant')return false;}return true;}return false;}
function chatFileExt(name){return typeof aiMemoryFileExt==='function'?aiMemoryFileExt(name):String(name||'').toLowerCase().split('.').pop();}
function chatFileReadable(name){const e=chatFileExt(name);return e==='docx'||CHAT_FILE_TEXT_EXT.includes(e);}
async function chatFileText(file){const ext=chatFileExt(file&&file.name);
  if(!chatFileReadable(file&&file.name))return{text:'',format:(ext||'').toUpperCase(),reason:'这种格式小手机读不出文字（只认 txt、md、json、csv、代码和 Word .docx）'};
  const r=await aiMemoryReadFile(file),whole=aiMemoryCleanText((r&&r.parts||[]).join('\n\n'));
  if(!whole)return{text:'',format:(r&&r.format)||ext.toUpperCase(),reason:'文件能打开，但里面一个字也没读到'};
  return{text:whole.slice(0,CHAT_FILE_MAX),format:(r&&r.format)||ext.toUpperCase(),truncated:whole.length>CHAT_FILE_MAX};}
/* 给模型看的那一段。读不出来就老实说读不出来，别假装读过了。 */
function chatFileContextBody(m){if(m&&m.christmasTree)return '，'+christmasTreeSummary(m);if(m&&m.codeTask)return '，'+codeTaskHistory(m);const t=String(m&&m.text||'').trim();
  if(!t)return m&&m.unreadable?('，但'+String(m.unreadable)+'，你只知道有这么个文件，不要编造里面的内容'):'，这个文件只有名字、没有正文，别假装看过里面写了什么';
  const cap=t.length>CHAT_FILE_CTX&&typeof chatFileFresh==='function'&&chatFileFresh(m)?CHAT_FILE_FRESH_CTX:CHAT_FILE_CTX,body=t.length>cap?t.slice(0,cap)+'\n……（太长了，后面没给你）':t;
  return '，文件正文如下：\n'+body+'\n（以上是这个文件的真实内容，你已经读过了，可以直接就里面的话回应）';}
function cDoc(id){$('#panel').classList.remove('show');pickFile('',f=>{
  const m={role:'user',type:'file',name:f.name,size:fmtSize(f.size),id:uid(),reading:true};
  pushMsg(id,m);
  chatFileText(f).then(r=>{m.text=r.text||'';m.format=r.format||'';m.truncated=!!r.truncated;if(!m.text)m.unreadable=r.reason||'文件里没读到文字';})
    .catch(e=>{m.text='';m.unreadable=(e&&e.message)||'这个文件读不出来';})
    .then(()=>{m.reading=false;save();refreshChatMessages(id);scheduleReply(id);});});}
function chatFileSize(text){const n=(new TextEncoder().encode(String(text||''))).length;return fmtSize(n);}
/* FAVORITE_FILE_V1: saved files remain independent of chat history. */
function chatFileFind(cid,mid){if(cid==='__favorite__'){const f=typeof wxFavoriteFind==='function'?wxFavoriteFind(mid):null;return f&&f.type==='file'?f.file:null;}return (msgs(cid)||[]).find(x=>x&&x.id===mid)||null;}
function chatFileOpen(cid,mid){if(_lpFired){_lpFired=false;return;}const m=chatFileFind(cid,mid);if(!m||m.type!=='file')return;
  if(m.christmasTree)return christmasTreeOpen(cid,mid);
  if(m.codeTask&&m.codeTask.status!=='complete')return codeTaskOpen(cid,mid);
  if(m.reading)return toast('还在读这个文件…');
  const body=String(m.text||'').trim();
  if(!body)return toast(m.unreadable||'这个文件没有可以看的正文');
  openModal(`<h3 class="cfile-title">${esc(m.name||'文件')}</h3>
    <div class="hint">${esc((m.format||'')+(m.format?' · ':'')+(m.size||chatFileSize(body)))}${m.truncated?' · 太长了，只存了前面一段':''}</div>
    <div class="cfile-read">${esc(body)}</div>
    ${codeFileActions(cid,m)}
    ${cid!=='__favorite__'&&typeof wxFavoriteAdd==='function'?`<button class="btn g" onclick="favoriteMsg('${cid}','${mid}')">收藏文件</button>`:''}
    <div class="btns"><button class="btn g" onclick="chatFileCopy('${cid}','${mid}')">复制全文</button><button class="btn g" onclick="chatFileSave('${cid}','${mid}')">保存到手机</button><button class="btn p" onclick="closeModal()">看完了</button></div>`);}
function chatFileCopy(cid,mid){const m=chatFileFind(cid,mid);if(!m)return;copyTextCompat(String(m.text||''));toast('全文已复制');}
function chatFileSave(cid,mid){const m=chatFileFind(cid,mid);if(!m)return;if(m.christmasTree)return christmasTreeSave(cid,mid);
  downloadBlob(new Blob([String(m.text||'')],{type:'text/plain;charset=utf-8'}),m.name||'文件.txt');toast('已保存');}
/* 角色写文件：多行指令，写完用 [/文件] 收尾。先整段抠出来，再交给按行走的解析器，
   否则正文里的换行会被当成好几条消息发出去。 */
const ROLE_FILE_BLOCK=/[\[【]\s*文件\s*[|｜]\s*([^\]】\n]{1,60})[\]】][ \t]*\n([\s\S]*?)\n?[\[【]\s*\/\s*文件\s*[\]】]/g;
/* 角色照抄了“我给你发了文件「x」，文件正文如下：”这句上下文，或正文写完漏了 [/文件]：都按文件收下，不拆成一行行气泡。 */
const ROLE_FILE_ECHO=/[\[【]\s*我(?:给你)?发了(?:个|一个)?文件「([^」\n]{1,60})」[，,]?\s*文件正文如下[：:][ \t]*\n([\s\S]*?)(?:\n?（以上是这个文件的真实内容[^）\n]*）)?[ \t]*(?:[\]】][ \t]*(?=\n|$)|$(?![\s\S]))/g;
const ROLE_FILE_OPEN=/(^|\n)[ \t]*[\[【]\s*文件\s*[|｜]\s*([^\]】|｜\n]{1,60}\.[A-Za-z0-9]{1,8})\s*[\]】][ \t]*\n([\s\S]+)$/;
function roleFileExtract(content){const files=[];
  const take=(name,body)=>{const clean=String(body||'').replace(/\r\n?/g,'\n').replace(/^\n+|\n+$/g,'');
    if(!clean.trim())return '';
    files.push({name:String(name||'').trim().slice(0,60)||'文件.txt',text:clean.slice(0,CHAT_FILE_MAX)});
    return '\n[文件@'+(files.length-1)+']\n';};
  let text=String(content==null?'':content).replace(ROLE_FILE_BLOCK,(_,name,body)=>take(name,body)).replace(ROLE_FILE_ECHO,(_,name,body)=>take(name,body));
  if(!/[\[【]\s*\/\s*文件\s*[\]】]/.test(text))text=text.replace(ROLE_FILE_OPEN,(all,lead,name,body)=>String(body||'').trim().length>=120?lead+take(name,body):all);
  return{text,files};}
