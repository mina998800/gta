import { allLines, VOICES } from './story.js';
import { execFile } from 'child_process';
import fs from 'fs';
import * as cp from 'child_process';
const require_=()=>cp;
fs.mkdirSync('audio', { recursive: true });
const jobs = [];
for (const l of allLines()) for (const lg of ['ar', 'en']) { const v = VOICES[l.s][lg]; jobs.push({ f: `audio/${lg}_${l.id}.mp3`, v, text: l[lg] }); }
let i = 0, fail = 0;
async function worker() { while (i < jobs.length) { const j = jobs[i++]; if (fs.existsSync(j.f) && fs.statSync(j.f).size > 2000) continue; j.f=j.f;
  await new Promise(r => { fs.writeFileSync('/tmp/t_' + i + '.txt', j.text); execFile('python3', ['-m', 'edge_tts', '--voice', j.v[0], '--pitch=' + j.v[1], '--rate=' + j.v[2], '--file', '/tmp/t_' + i + '.txt', '--write-media', j.f], { timeout: 60000 }, (e) => { if (e) { try{ require_('child_process').execFileSync('python3',['-m','edge_tts','--voice',j.v[0],'--file','/tmp/t_'+i+'.txt','--write-media',j.f],{timeout:60000}); r(); return; }catch(e2){} fail++; console.log('FAIL', j.f, e.message.slice(0, 100)); } r(); }); }); } }
await Promise.all([1, 2].map(worker));
console.log('done', jobs.length, 'fail', fail);
