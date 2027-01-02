import { REL } from './_helpers.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
test('独立导入不依赖损坏的原档，重启、存档和切回均隔离',async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined});
 try{
 const p=await browser.newPage({viewport:{width:375,height:812},serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36'});
 const origin='http://127.0.0.1:8778',root=process.cwd(),url=origin+'/recovery/index.html';
 p.setDefaultTimeout(15000);
 p.on('pageerror',e=>console.log(e.message.slice(0,120)));
 await p.route('**/*',r=>{
  const u=new URL(r.request().url()),file=path.resolve(root,decodeURIComponent(u.pathname.slice(1)));
  if(u.origin!==origin||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return r.abort();
  return r.fulfill({path:file});
 });
 await p.goto(url);
 await p.evaluate(async()=>{
  localStorage.setItem('yibei_phone_v2',JSON.stringify({settings:{},__coreIdb:{ver:1,savedAt:10}}));
  localStorage.setItem('yibei_wechat_tail_v1','original');
  await new Promise(resolve=>{const q=indexedDB.open('yibeiImg',2);q.onupgradeneeded=()=>q.result.createObjectStore('img');q.onsuccess=()=>{
   const tx=q.result.transaction('img','readwrite');tx.objectStore('img').put({json:'broken'},'__core_state');tx.oncomplete=()=>{q.result.close();resolve()};
  }});
 });
 const data={settings:{},me:{name:'模拟'},contacts:Array.from({length:6},(_,i)=>({id:'c'+i,name:'测试'+i,proactive:{enabled:false}})),messages:{c0:Array.from({length:4302},(_,i)=>({id:'m'+i,content:'模拟消息'+i,type:'text',role:i%2?'user':'assistant',time:1700000000000+i}))}};
 const select=str=>p.setInputFiles('#file',{name:'测试.json',mimeType:'application/json',buffer:Buffer.from(str)});
 await select('{"settings":');await p.getByText('文件未通过检查',{exact:false}).waitFor();
 await select(JSON.stringify(data));
 const restore=p.getByRole('button',{name:'恢复到独立副本'});
 await restore.waitFor();assert.match(await p.locator('#progress').innerText(),/6 位角色/);
 p.once('dialog',d=>d.dismiss());await restore.click();
 assert.equal(await p.evaluate(()=>localStorage.getItem('north_recovery_active_v1')),null);
 p.on('dialog',d=>d.accept());
 await restore.click();
 await p.waitForURL('**/*north_update='+REL.web);
 const ready=async()=>{
  await p.waitForFunction(()=>window.__northBootReady||document.querySelector('.bootbtn.emergency'));
  assert.equal(await p.evaluate(()=>window.__northBootReady),true,await p.locator('#app').innerText().then(x=>x.slice(0,160)));
  assert.deepEqual(await p.evaluate(()=>[S.contacts.length,S.messages.c0.length,S.messages.c0.at(-1).content]),[6,4302,'模拟消息4301']);
 };
 await ready();
 assert.equal(await p.evaluate(async()=>{S.me.name='重开验证';return await saveNowAsync()}),true);
 await p.reload();await ready();assert.equal(await p.evaluate(()=>S.me.name),'重开验证');
 await p.goto(url);
 assert.deepEqual(await p.evaluate(async()=>{const db=await openExisting();const rec=await read(db,'__core_state');db.close();return [rec.json,localStorage.getItem('yibei_wechat_tail_v1'),JSON.parse(localStorage.getItem('yibei_phone_v2')).__coreIdb.savedAt]}),['broken','original',10]);
 await p.getByRole('button',{name:'切换到 原存档'}).click();
 await p.waitForURL('**/*north_update='+REL.web);
 await p.waitForSelector('.bootbtn.emergency');
 assert.equal(await p.evaluate(()=>localStorage.getItem('north_recovery_active_v1')),null);
 }finally{await browser.close()}
});
test('空间不足时保持原选择，不登记失败的副本',async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN||undefined});
 try{
  const p=await browser.newPage();
  await p.route('**/*',r=>r.fulfill({path:'recovery/index.html'}));
  await p.goto('https://preview.invalid/recovery/index.html');
  await p.evaluate(()=>{
   localStorage.setItem('yibei_phone_v2','original');
   IDBObjectStore.prototype.add=function(){throw new DOMException('full','QuotaExceededError')};
  });
  p.on('dialog',d=>d.accept());
  await p.setInputFiles('#file',{name:'抢救.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({settings:{},contacts:[{id:'a'}],messages:{}}))});
  await p.getByRole('button',{name:'恢复到独立副本'}).click();
  await p.getByText('空间不足',{exact:false}).waitFor({timeout:5000});
  assert.deepEqual(await p.evaluate(()=>Object.entries(localStorage)),[['yibei_phone_v2','original']]);
 }finally{await browser.close()}
});
