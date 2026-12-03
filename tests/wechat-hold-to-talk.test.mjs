import assert from 'node:assert/strict';
import {read,fnSource,BUNDLES} from './_helpers.mjs';

// The former typed-text-as-voice input was explicitly replaced by real hold-to-talk.
// Real recorder, cancellation, ASR and text review are exercised in voice-android-recovery.
for(const [kind,file] of BUNDLES){
 const app=read(file),toggle=fnSource(app,'chatVoiceToggle');
 assert.match(app,/onclick="chatVoiceToggle\(\)"/);
 assert.match(toggle,/chatVoiceKeyboardIcon\(\)/);
 assert.doesNotMatch(toggle,/render\(\)/,kind+': mode toggle preserves the textarea node and draft');
 assert.match(fnSource(app,'chatVoiceHoldHTML'),/onpointerdown="chatVoiceBegin/);
 assert.match(fnSource(app,'chatVoiceBegin'),/new MediaRecorder/);
 assert.match(fnSource(app,'chatVoiceFinish'),/job\.duration=chatVoiceSeconds\(job\)/);
 assert.match(fnSource(app,'chatVoiceStopped'),/type:'voice',audio,content:'',dur:job\.duration/);
 assert.match(fnSource(app,'chatVoiceClearMedia'),/stream\.getTracks\(\)\.forEach/);
 assert.match(app,/aria-label="按住说话"/);
}
console.log('real WeChat hold-to-talk input checks passed');
