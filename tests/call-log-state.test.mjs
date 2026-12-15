import test from 'node:test';
import vm from 'node:vm';
import { BUNDLES, read } from './_helpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const bundled = fs.readFileSync(path.join(root, 'native/private-small-phone/XcodeProject/PhoneCompanionTest/PhoneWeb.bundle/app.js'), 'utf8');

function functionSource(name, source = app) {
  const start = source.indexOf(`function ${name}(`);
  assert.notEqual(start, -1, `${name} must exist`);
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let i = brace; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  throw new Error(`${name} is not closed`);
}

test('call log participates in render scroll restoration', () => {
  assert.match(functionSource('renderScrollTarget'), /calllog:\['cllog',0\]/);
});

test('call log groups persist their expanded state across deletes and rerenders', () => {
  const render = functionSource('renderCallLog');
  assert.match(app, /let _clTab='all',_clOpen=\{\};/);
  assert.match(render, /data-cl-key="\$\{esc\(groupKey\)\}"/);
  assert.match(render, /_clOpen\[groupKey\]\?'open':''/);
  assert.match(render, /ontoggle="clToggle\(this\)"/);
  assert.match(functionSource('clToggle'), /_clOpen\[key\]=!!el\.open/);
});

test('call log mutations restore the old viewport after layout settles', () => {
  const keep = functionSource('clKeep');
  assert.match(keep, /details\[data-cl-key\]/);
  assert.match(keep, /requestAnimationFrame/);
  assert.match(keep, /bottom<80/);
  assert.match(keep, /scrollHeight-el\.clientHeight-bottom/);
});

test('private bundle retains shared call log state while its native-only output sanitizer stays isolated', () => {
  for (const name of ['renderScrollTarget', 'clToggle', 'clKeep']) {
    assert.equal(functionSource(name, bundled).replace(/\r\n/g, '\n'), functionSource(name).replace(/\r\n/g, '\n'), `${name} must match the private bundle`);
  }
  assert.match(functionSource('renderCallLog', bundled), /m\._call&&!m\._callTranslationOf/);
  assert.doesNotMatch(functionSource('renderCallLog'), /callStoredLineParts/);
});

for (const [bundle, file] of BUNDLES) {
  test(bundle + ' reports the right call across reload, isolates accounts and omits sensitive payloads', () => {
    const appSource = read(file);
    const start = appSource.indexOf('/* CALL_LATENCY_DIAGNOSTICS_V1:');
    const end = appSource.indexOf('/* ===== 通话记录（可删改）===== */', start);
    assert.ok(start >= 0 && end > start);
    const source = appSource.slice(start, end);
    let stored = '', account = 'first', persist, now = 1000;
    const request = {
      kind: 'request', operationId: 'turn-a', attempt: 1, routeIndex: 3, slot: '主模型',
      model: 'requested-model', responseModel: 'returned-model', status: 200, duration: 400,
      state: 'returned', content: 'private transcript', rawError: 'Bearer secret'
    };
    const context = () => vm.createContext({
      Date: class extends Date { static now() { return now; } },
      actId: () => account,
      northLocaleDate: value => String(value),
      localStorage: { getItem: () => stored, setItem: (_, value) => { stored = value; } },
      setTimeout: callback => { persist = callback; return 1; },
      NorthRequestDiagnostics: { listAll: () => [request] }
    });
    const first = context();
    vm.runInContext(source, first);
    const turn = first.callDiagBegin({ id: 'role', session: 'call-a', kind: 'voice' });
    turn.inputAt = 950;
    turn.modelAt = 1100;
    turn.modelDoneAt = 1500;
    turn.models.push({ operation: 'turn-a' });
    now = 1550;
    const speech = first.callDiagAudio(turn);
    Object.assign(speech, { provider: 'openai', model: 'tts-1', startedAt: 1550, readyAt: 2300 });
    const fish = first.callDiagAudio(turn);
    fish.provider='fishmcp';
    fish.attempts.push({at:1550,fish:{sent:1560,headers:1610,status:200,firstByte:1620,received:1650,stream:true,download:1660,url:'private transcript'}});
    turn.playRequestedAt = 2400;
    turn.playAt = 2450;
    const report = first.callDiagReport(first.callDiagVisibleSessions('role')[0]);
    const timing=report.各轮[0].语音合成[1].尝试[0].Fish分段;
    assert.deepEqual({...timing},{HTTP:200,流式读取:true,发起合成毫秒:10,等响应头毫秒:50,收到首块毫秒:60,读完结果毫秒:90,开始下载毫秒:110});
    fish.attempts[0].fish.limit=20000;
    fish.recovery='重试成功';
    const recovered=first.callDiagReport(first.callDiagVisibleSessions('role')[0]).各轮[0].语音合成[1];
    assert.equal(recovered.尝试[0].Fish分段.本次上限毫秒,20000);
    assert.equal(recovered.恢复,'重试成功');
    assert.equal(report.各轮[0].排队毫秒, 50);
    assert.equal(report.各轮[0].模型总耗时毫秒, 400);
    assert.equal(report.各轮[0].首段音频就绪毫秒, 750);
    assert.equal(report.各轮[0].到实际开始播放毫秒, 1500);
    assert.equal(report.各轮[0].模型请求[0].returned, 'returned-model');
    assert.doesNotMatch(JSON.stringify(report), /private transcript|Bearer secret/);
    assert.equal(first.callDiagLabel('Bearer credential'), '');
    turn.models[0].requests = first.callDiagModelRows('turn-a');
    for (let i = 0; i < 204; i++) first.callDiagBegin({ id: 'role', session: 'long' });
    assert.equal(first.callDiagVisibleSessions('role')[0].turns.length, 200);
    persist();
    const reloaded = context();
    vm.runInContext(source, reloaded);
    assert.equal(reloaded.callDiagVisibleSessions('role')[1].turns[0].models[0].requests[0].returned, 'returned-model');
    account = 'second';
    assert.equal(reloaded.callDiagVisibleSessions('role').length, 0);
    for (let i = 0; i < 32; i++) reloaded.callDiagBegin({ id: 'role', session: 'call-' + i });
    assert.equal(reloaded.callDiagVisibleSessions('role').length, 30);
  });
}

for (const [label, file] of BUNDLES) {
  test(label + ' only exposes call diagnostics in the call history', () => {
    const source = read(file);
    assert.match(functionSource('renderCallLog', source), /onclick="callDiagOpen\(this\.dataset\.callRole\)"/);
    assert.doesNotMatch(functionSource('renderCall', source), /callDiagOpen|通话诊断/);
  });
}
