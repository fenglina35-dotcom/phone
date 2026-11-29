import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import test from 'node:test';
import {ROOT, read} from './_helpers.mjs';

const require = createRequire(import.meta.url);
const rpcPath = '/rest/v1/rpc/phone_stardew_owner';

test('public North sends only the selected role memories and imports game records once', {timeout: 45_000}, async () => {
  const {chromium} = require('playwright');
  const server = createServer((req, res) => {
    try {
      const relative = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1);
      const file = path.resolve(ROOT, relative);
      if (!file.startsWith(ROOT + path.sep)) throw new Error('Non-local fixture path');
      const types = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg'};
      res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
      res.end(readFileSync(file));
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  let browser;
  try {
    browser = await chromium.launch({headless:true,args:['--mute-audio']});
    const page = await browser.newPage({viewport:{width:430,height:900}});
    const packets = [];
    const pageErrors = [];
    page.on('pageerror',error=>pageErrors.push(error.message));
    const events = [
      {event:{id:'fixture-game-dialogue-01',kind:'assistant',text:'GAME_REPLY',gameDate:'Spring 4',time:1795840000000}},
      {event:{id:'fixture-game-diary-00001',kind:'diary',text:'GAME_DIARY',gameDate:'Spring 4',time:1795840000001}},
    ];
    await page.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.pathname === rpcPath && route.request().method() === 'POST') {
        const request = route.request().postDataJSON();
        packets.push(request);
        return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{
          linked:true, cursor:2, events:request.p_after === 0 ? events : [],
          leaseUntil:'2090-01-01T00:00:00Z',status:{activity:'AT_HOME',place:'FARM'}
        }});
      }
      if (url.origin === origin) return route.continue();
      if (route.request().method() === 'OPTIONS') return route.fulfill({
        headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'apikey, content-type'}
      });
      return route.fulfill({status:204});
    });
    await page.goto(origin + '/\u5c0f\u624b\u673a.html?northPreview=black-home');
    await page.waitForFunction(() => window.__northBootReady, null, {timeout: 8000}).catch(async error=>{
      throw new Error(JSON.stringify({message:error.message,pageErrors,body:(await page.locator('body').innerText()).slice(0,400)}));
    });
    await page.evaluate(() => {
      const role = S.contacts[0];
      S.couple = {cid:role.id};
      role.memory = ['KEEP_WECHAT_MEMORY'];
      role.summaries = [{text:'EXCLUDE_WECHAT_SUMMARY'}];
      role.persona = 'EXCLUDE_PERSONA';
      cohabData(role.id).summaries = [{text:'KEEP_COHAB_SUMMARY'}];
      cohabData(role.id).msgs = [{id:'old',cohabSeq:1,who:'me',text:'EXCLUDE_COHAB_CHAT',time:Date.now()}];
      S.me.locked = false;
      localStorage.setItem('yibei_unlocked',String(SHARE_EPOCH));
      document.getElementById('gate')?.remove();
      APPRUN.stardewhome();
    });
    await page.getByRole('heading',{name:'\u6e29\u99a8\u5c0f\u5bb6',exact:true}).waitFor();
    if (process.env.NORTH_STARDEW_SCREENSHOT)
      await page.screenshot({ path:process.env.NORTH_STARDEW_SCREENSHOT, animations:'disabled' });
    const pull = page.getByRole('button',{name:'\u7acb\u5373\u8865\u4f20',exact:true});
    const response = page.waitForResponse(r => new URL(r.url()).pathname === rpcPath && r.request().method() === 'POST');
    await pull.click();
    await response;
    await page.getByText('AT_HOME \u00b7 FARM',{exact:true}).waitFor();
    assert.deepEqual(packets[0].p_packet,{
      wechatMemories:['KEEP_WECHAT_MEMORY'],cohabSummaries:['KEEP_COHAB_SUMMARY']
    });
    await pull.click();
    await page.waitForFunction(() => cohabData(S.couple.cid).stardewCursor === 2);
    const after = await page.evaluate(() => {
      const id = S.couple.cid, home = cohabData(id);
      return {
        imports:home.msgs.filter(row=>row.id.startsWith('stardew:')).map(row=>[row.who,row.text]),
        summaries:home.summaries.map(row=>row.text),
        pending:home.stardewSummaryPending, muted:roleOnlineProactiveBlocked(id)
      };
    });
    assert.deepEqual(after.imports,[['ta','GAME_REPLY'],['\u65c1\u767d','Spring 4\nGAME_DIARY']]);
    assert.deepEqual(after.summaries,['KEEP_COHAB_SUMMARY']);
    assert.equal(after.pending,true);
    assert.equal(after.muted,true);
    await page.getByRole('button',{name:'3D \u5c0f\u5bb6',exact:true}).click();
    assert.match(await page.getByRole('link',{name:'\u6253\u5f00 3D \u6e29\u99a8\u5c0f\u5bb6'}).getAttribute('href'),/^https:/);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});

test('Stardew runtime is loaded by the public shell only', () => {
  const publicShell = read('\u5c0f\u624b\u673a.html');
  const privateShell = read('native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/\u5c0f\u624b\u673a.html');
  assert.match(publicShell,/north-stardew\.js/);
  assert.doesNotMatch(privateShell,/north-stardew\.js/);
});
