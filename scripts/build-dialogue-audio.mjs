// Local narration assets: assist reading; never used as original patient voice.
import { CASES, careProfile, routineCase } from '../qa/test-build/content.js';
import { writeFileSync,readFileSync,mkdirSync,unlinkSync,existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
const dir='public/assets/game/dialogue/audio';mkdirSync(dir,{recursive:true});const manifest=JSON.parse(readFileSync('src/game/dialogue-audio.json','utf8'));
for(const c of [...CASES,{...routineCase(1),id:'routine'}])for(const [part,text] of [['quote',c.quote],['concern',careProfile(c.id).concern]]){
 const id=c.id+'-'+part, wav=dir+'/'+id+'.wav', file=id+'.m4a';
 // Existing takes are immutable: saved segment timestamps refer to this recording.
 if(manifest[id]&&existsSync('public/assets/game/'+manifest[id].file))continue;
 const result=spawnSync('say',['-v',c.name==='周叔'?'Eddy (中文（中国大陆）)':'Tingting','-r','170','--data-format=LEI16@22050','-o',wav,text],{encoding:'utf8'});if(result.status!==0)throw Error(result.stderr);
 const raw=spawnSync('/usr/local/bin/ffmpeg',['-v','error','-i',wav,'-f','s16le','-ac','1','-ar','22050','pipe:1'],{maxBuffer:10_000_000}).stdout;const samples=raw.length/2;const peaks=[];
 for(let i=0;i<100;i++){let p=0;for(let j=Math.floor(i*samples/100);j<Math.floor((i+1)*samples/100);j++)p=Math.max(p,Math.abs(raw.readInt16LE(j*2))/32768);peaks.push(Number(p.toFixed(4)));}
 const encoded=spawnSync('/usr/local/bin/ffmpeg',['-v','error','-y','-i',wav,'-c:a','aac','-b:a','80k',dir+'/'+file]);if(encoded.status!==0)throw Error('Audio encoding failed');unlinkSync(wav);
 manifest[id]={file:'dialogue/audio/'+file,text,duration:samples/22050,peaks,source:'macOS local synthesized narration; not original patient audio'};
}
writeFileSync('src/game/dialogue-audio.json',JSON.stringify(manifest,null,2)+'\n');console.log('Generated',Object.keys(manifest).length,'narration clips with real PCM amplitude envelopes');
