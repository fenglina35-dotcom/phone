import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const html=readFileSync(join(root,'小手机.html'),'utf8');

function functionSource(source,name){
  const start=source.indexOf(`function ${name}`);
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

test('Android boot guard ignores anonymous injected errors and exposes native recovery links',()=>{
  const marker='/* 安卓启动保护：资源或旧缓存出错时显示自救页，不让用户只看到黑屏。 */';
  const start=html.indexOf(marker);
  const end=html.indexOf('</script>',start);
  assert.ok(start>=0&&end>start);
  const source=html.slice(start,end);
  const listeners={};
  const app={innerHTML:''};
  const document={getElementById:id=>id==='app'?app:null};
  const location={pathname:'/phone/小手机.html',hash:'#home',replace:()=>{}};
  const window={
    __NORTH_SHELL_BUILD__:'708',
    addEventListener:(name,fn)=>{listeners[name]=fn;},
  };
  window.window=window;
  const context=vm.createContext({window,document,location,navigator:{},Promise,setTimeout:()=>0,Date});
  vm.runInContext(source,context);

  listeners.error({message:'Script error.',filename:'',target:window});
  assert.equal(app.innerHTML,'');
  listeners.error({message:'图片加载失败',filename:'',target:{tagName:'IMG',src:'/icon.png'}});
  assert.equal(app.innerHTML,'');

  listeners.error({message:'Unexpected token',filename:'https://example.test/phone/app.js?v=754',target:window});
  assert.match(app.innerHTML,/<a class="bootbtn" href="\/phone\/小手机\.html\?reload=/);
  assert.match(app.innerHTML,/<a class="bootbtn secondary" href="\/phone\/repair\.html\?from=boot&v=708&t=/);
  assert.doesNotMatch(app.innerHTML,/onclick=/);
});

test('boot recovery controls remain tappable in Android webviews',()=>{
  assert.match(html,/\.bootbtn\{[^}]*display:block[^}]*touch-action:manipulation/);
  assert.match(html,/function ownBootError\(e\)/);
  const version=html.match(/__NORTH_SHELL_BUILD__='(\d+)'/)?.[1];
  assert.ok(version);
  assert.match(html,new RegExp(`^<script src="app\\.js\\?v=${version}(?:&[^"]*)?"`,'m'));
});

// 真 MediaRecorder + 浏览器测试话筒；只替换外部 ASR/聊天网络，不替换聊天提示词与历史构建。
test('WeChat hold-to-talk sends playable audio, cancels safely and reviews converted text on both bundles',{timeout:120000},async()=>{
 const {createServer}=await import('node:http'),{createRequire}=await import('node:module'),{ROOT,PRIV_DIR,read}=await import('./_helpers.mjs'),{chromium}=createRequire(import.meta.url)('playwright');
 const path=await import('node:path'),fs=await import('node:fs');
 const server=createServer((req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1),file=path.resolve(ROOT,name);if(!file.startsWith(ROOT+path.sep))throw Error('bad fixture path');res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg'})[path.extname(name)]||'application/octet-stream');res.end(process.env.FIX_TEST_OLD&&/\.(html|js|css)$/.test(name)?read(name):fs.readFileSync(file));}catch{res.writeHead(404).end();}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,args:['--mute-audio','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
  for(const entry of ['小手机.html',PRIV_DIR+'index.html']){
   const page=await browser.newPage({viewport:{width:430,height:900},hasTouch:true,isMobile:true,serviceWorkers:'block'}),errors=[],asr=[],model=[];let failAsr=false;
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',async route=>{const url=new URL(route.request().url());if(url.origin===origin)return route.continue();
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
    if(url.hostname==='voice-asr-fixture.invalid'&&!url.pathname.endsWith('/chat/completions')){asr.push(route.request().postDataBuffer());return route.fulfill({status:failAsr?503:200,headers,json:failAsr?{error:{message:'fixture unavailable'}}:{text:'这是本机录音测试。'}});}
    if(url.hostname==='voice-model-fixture.invalid'||url.hostname==='voice-asr-fixture.invalid'&&url.pathname.endsWith('/chat/completions')){model.push(route.request().postDataJSON());return route.fulfill({headers,json:{choices:[{message:{content:entry==='小手机.html'?'[内心|听清了]\n我听清楚这条语音了。':'我听清楚这条语音了。'},finish_reason:'stop'}]}});}
    return route.fulfill({status:204});
   });
   await page.goto(origin+'/'+entry+'?northPreview=black-home');await page.waitForFunction(()=>window.__northBootReady);
   await page.evaluate(()=>{
    window.voiceTestId=S.contacts[0].id;const c=getC(voiceTestId);c.proactive={enabled:false};c.spy={granted:false};S.me.locked=false;S.jail=null;S.settings.sound=true;S.settings.manualReply=true;S.settings.manualReplyScenes={wechat:true};S.settings.replyDelay=0;
    S.settings.chat={base:'https://voice-model-fixture.invalid/v1',key:'fixture',model:'fixture',maxTokens:9000,temp:.7};S.settings.chatRoutes=[];
    S.settings.stt={base:'https://voice-asr-fixture.invalid/v1',key:'fixture',model:'whisper-1',lang:'zh-CN',relay:false};
    window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;window.SmallPhoneNativeSpeech=undefined;
    document.getElementById('gate')?.remove();window.voiceDings=0;const originalDing=playMessageDing;playMessageDing=function(...args){voiceDings++;return originalDing.apply(this,args);};
    window.voiceTracks=[];const gum=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);window.voiceGum=gum;navigator.mediaDevices.getUserMedia=async options=>{const stream=await gum(options);voiceTracks.push(...stream.getTracks());return stream;};
    openChat(voiceTestId);
   });
   await page.locator('#cinput').fill('保留这段草稿');await page.getByRole('button',{name:'切换语音输入',exact:true}).click();
   const hold=page.getByRole('button',{name:'按住说话',exact:true});assert.equal(await hold.count(),1,'recording control replaces typed-text voice mode');
   assert.equal(await page.locator('#cinput').isVisible(),false);assert.equal(await page.locator('#cinput').inputValue(),'保留这段草稿');
   const count=()=>page.evaluate(()=>msgs(voiceTestId).filter(m=>m._recordedVoice).length);
   async function gesture(mode='voice',wait=850){const box=await hold.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForFunction(()=>_chatVoiceSession&&_chatVoiceSession.started);await page.waitForTimeout(wait);if(mode!=='voice'){const target=await page.locator('[data-target="'+mode+'"]').boundingBox();await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:5});}await page.mouse.up();}
   const initialBox=await hold.boundingBox();await page.mouse.move(initialBox.x+initialBox.width/2,initialBox.y+initialBox.height/2);await page.mouse.down();await page.waitForFunction(()=>_chatVoiceSession?.started);
   for(const mode of ['cancel','text','cancel']){const target=await page.locator('[data-target="'+mode+'"]').boundingBox();assert(target.height<=70,'gesture targets remain compact');await page.mouse.move(target.x+target.width/2,target.y+target.height/2,{steps:5});assert.equal(await page.locator('#chatVoiceSheet').getAttribute('data-mode'),mode);}
   await page.mouse.move(initialBox.x+initialBox.width/2,initialBox.y+initialBox.height/2);assert.equal(await page.locator('#chatVoiceSheet').getAttribute('data-mode'),'voice','returning finger to hold sends audio');
   assert(await page.evaluate(()=>{const s=document.querySelector('#chatVoiceSheet'),target=s.querySelector('[data-target]');return getComputedStyle(target).userSelect==='none'&&!target.dispatchEvent(new Event('selectstart',{bubbles:true,cancelable:true}))&&!target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));}),'long press suppresses selection and copy menus');
   await page.waitForFunction(()=>_chatVoiceSession&&Date.now()-_chatVoiceSession.started>=1250);const shownSeconds=await page.locator('.chat-voice-clock').textContent();await page.mouse.up();await page.waitForFunction(()=>msgs(voiceTestId).some(m=>m._recordedVoice&&m.content==='这是本机录音测试。'));
   assert.equal(await page.evaluate(()=>msgs(voiceTestId).find(m=>m._recordedVoice).dur),Number(shownSeconds.split(':')[1]),'sent duration uses the same seconds as recording');
   const sent=await page.evaluate(async()=>{const m=msgs(voiceTestId).find(m=>m._recordedVoice);return {audio:m.audio,dur:m.dur,size:(await (await fetch(m.audio)).arrayBuffer()).byteLength,dings:voiceDings,tracksStopped:voiceTracks.every(t=>t.readyState==='ended'),count:msgs(voiceTestId).filter(m=>m._recordedVoice).length};});
   assert(sent.audio.startsWith('data:audio/'));assert(sent.size>500);assert(sent.dur>=1&&sent.dur<=60);assert.equal(sent.dings,1);assert.equal(sent.count,1);assert(sent.tracksStopped);assert.equal(asr.length,1);assert(asr[0].length>sent.size);
   await page.evaluate(()=>manualReply(voiceTestId));await page.waitForFunction(()=>msgs(voiceTestId).some(m=>m.role==='assistant'&&m.content==='我听清楚这条语音了。'));
   assert.equal(model.length,1);assert(JSON.stringify(model[0]).includes('这是本机录音测试。'),'the real chat prompt hears the recognized recording');
   await gesture('voice',50);await page.waitForTimeout(100);assert.equal(await count(),1);assert.equal(asr.length,1);
   await gesture('cancel');await page.waitForTimeout(100);assert.equal(await count(),1);assert.equal(asr.length,1);
   await gesture('text');await page.waitForFunction(()=>document.getElementById('chatVoiceTranscript')?.value==='这是本机录音测试。');assert.equal(await count(),1);
   await page.locator('#chatVoiceTranscript').fill('改成文字再发送');await page.getByRole('button',{name:'发送文字',exact:true}).click();
   assert(await page.evaluate(()=>msgs(voiceTestId).some(m=>m.role==='user'&&m.type==='text'&&m.content==='改成文字再发送')));assert.equal(await count(),1);assert.equal(await page.locator('#cinput').inputValue(),'保留这段草稿');
   failAsr=true;await gesture();await page.waitForFunction(()=>msgs(voiceTestId).some(m=>m._recordedVoice&&m._voiceTextError));assert.equal(await count(),2);assert.equal(model.length,1,'failed ASR never generates a blind model reply');
   const failedId=await page.evaluate(()=>msgs(voiceTestId).find(m=>m._recordedVoice&&m._voiceTextError).id);failAsr=false;
   await page.evaluate(mid=>msgMenu(voiceTestId,mid),failedId);await page.getByRole('button',{name:'转文字',exact:true}).click();await page.waitForFunction(mid=>msgs(voiceTestId).find(m=>m.id===mid)?.showText,failedId);
   assert.equal(await count(),2);assert.equal(model.length,1,'manual transcript display does not replay an old request');
   const box=await hold.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForFunction(()=>_chatVoiceSession?.started);await page.evaluate(()=>home());await page.waitForTimeout(150);await page.mouse.up();
   assert.equal(await page.locator('#chatVoiceSheet').count(),0);assert(await page.evaluate(()=>voiceTracks.every(t=>t.readyState==='ended')),'leaving chat releases all microphone tracks');
   await page.evaluate(()=>openChat(voiceTestId));await page.setViewportSize({width:320,height:740});
   const narrow=await hold.boundingBox();await page.mouse.move(narrow.x+narrow.width/2,narrow.y+narrow.height/2);await page.mouse.down();await page.waitForFunction(()=>_chatVoiceSession?.started);
   const fits=await page.locator('.chat-voice-targets span').evaluateAll(rows=>rows.every(row=>{const r=row.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height<=70&&parseFloat(getComputedStyle(row).borderRadius)>=32;}));assert(fits,'320px targets are round and fit inside the screen');
   const cancel=await page.locator('[data-target="cancel"]').boundingBox();await page.mouse.move(cancel.x+cancel.width/2,cancel.y+cancel.height/2);await page.mouse.up();assert.equal(await page.locator('#chatVoiceSheet').count(),0);
   // A late microphone permission grant must not start recording after the finger was released.
   await page.evaluate(()=>{window.releaseVoicePermission=null;window.voiceOriginalGetUserMedia=navigator.mediaDevices.getUserMedia;navigator.mediaDevices.getUserMedia=async options=>{const stream=await voiceOriginalGetUserMedia(options);return new Promise(resolve=>releaseVoicePermission=()=>resolve(stream));};});
   const permissionCount=await count(),permissionBox=await hold.boundingBox();await page.mouse.move(permissionBox.x+permissionBox.width/2,permissionBox.y+permissionBox.height/2);await page.mouse.down();await page.waitForFunction(()=>!!releaseVoicePermission);await page.mouse.up();await page.evaluate(()=>{releaseVoicePermission();navigator.mediaDevices.getUserMedia=voiceOriginalGetUserMedia;});await page.waitForFunction(()=>voiceTracks.every(t=>t.readyState==='ended'));assert.equal(await count(),permissionCount);assert.equal(await page.locator('#chatVoiceSheet').count(),0);
   // Reloaded/abandoned ASR cannot leave manual reply waiting forever, nor trigger a blind reply.
   await page.evaluate(()=>{window.pendingVoiceCase={role:'user',type:'voice',id:'voice_pending_reloaded',audio:'',content:'',_recordedVoice:true,_voiceAwaitingText:true};msgs(voiceTestId).push(pendingVoiceCase);});
   assert.equal(await page.evaluate(()=>chatVoicePendingFor(voiceTestId)),'failed');assert.equal(await page.evaluate(()=>manualReply(voiceTestId)),false);await page.evaluate(()=>{const rows=msgs(voiceTestId);rows.splice(rows.indexOf(pendingVoiceCase),1);});
   // Real-microphone preview uses the same ASR path, keeps controls after message refresh,
   // and never exposes transcripts under an ordinary recording by default.
   await page.goto(origin+'/'+entry+'?northPreview=voice-hold');await page.waitForFunction(()=>window.__northBootReady);
   await page.evaluate(()=>{window.voiceTestId=S.contacts[0].id;window.SpeechRecognition=undefined;window.webkitSpeechRecognition=undefined;});
   await page.getByRole('button',{name:'识别设置',exact:true}).click();
   await page.getByLabel('识别接口地址',{exact:true}).fill('https://voice-asr-fixture.invalid/v1');await page.getByLabel('识别 API Key',{exact:true}).fill('fixture');await page.getByLabel('识别模型',{exact:true}).fill('whisper-fixture');
   await page.getByRole('button',{name:'应用到本次试录',exact:true}).click();assert.equal(await page.locator('#voicePreviewKey').count(),0,'hidden modal does not retain the secret');
   await page.getByRole('button',{name:'用麦克风试录',exact:true}).click();await page.getByText('麦克风已就绪 · 真实识别接口已配置，请按住说话',{exact:true}).waitFor();
   await gesture();await page.getByText('真实语音已识别；长按语音条可查看文字',{exact:true}).waitFor();
   assert.equal(await page.getByRole('button',{name:'用麦克风试录',exact:true}).count(),1,'mode controls survive chat refresh');
   assert(await page.evaluate(()=>msgs(voiceTestId).some(m=>m._recordedVoice&&m.content==='这是本机录音测试。'&&!m.showText)),'real transcript is retained for model understanding without displaying it');
   assert.equal(await page.locator('#chatbg .vtext').count(),0,'ordinary voice has no automatic transcript');
   const beforeTextPreview=await count();await gesture('text');await page.waitForFunction(()=>document.getElementById('chatVoiceTranscript')?.value==='这是本机录音测试。');await page.locator('#chatVoiceTranscript').fill('确认后的文字');await page.getByRole('button',{name:'发送文字',exact:true}).click();
   assert(await page.evaluate(()=>msgs(voiceTestId).some(m=>m.type==='text'&&m.content==='确认后的文字')));assert.equal(await count(),beforeTextPreview);
   const beforePreviewModel=model.length;await page.getByRole('button',{name:'识别设置',exact:true}).click();await page.getByLabel('连接同一接口的临时测试角色',{exact:true}).check();await page.getByLabel('临时聊天模型',{exact:true}).fill('fixture');await page.getByRole('button',{name:'应用到本次试录',exact:true}).click();
   await gesture();await page.getByText('临时角色已回复 · 真实语音识别与回复完成',{exact:true}).waitFor();assert.equal(model.length,beforePreviewModel+1);assert(JSON.stringify(model.at(-1).messages).includes('这是本机录音测试。'));assert(JSON.stringify(model.at(-1).messages).length<2000,'preview uses bounded temporary context without changing formal role prompts');
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});
