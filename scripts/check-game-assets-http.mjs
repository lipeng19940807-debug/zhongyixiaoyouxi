import {readdir,readFile} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
const origin=process.argv[2]??'http://127.0.0.1:5186/';
const root=resolve('public/assets/game');
async function files(dir){const entries=await readdir(dir,{withFileTypes:true});return (await Promise.all(entries.map(e=>e.isDirectory()?files(resolve(dir,e.name)):/\.(png|jpg|webp|m4a|mp3|mp4|ogg)$/i.test(e.name)?[resolve(dir,e.name)]:[]))).flat();}
const queue=await files(root),total=queue.length,errors=[];
await Promise.all(Array.from({length:6},async()=>{while(queue.length){const path=queue.shift();const file=relative(root,path).split('\\').join('/');try{const r=await fetch(new URL('assets/game/'+file,origin));if(!r.ok)throw Error('HTTP '+r.status);const remote=Buffer.from(await r.arrayBuffer()),local=await readFile(path);if(remote.length!==local.length||!remote.subarray(0,64).equals(local.subarray(0,64)))throw Error('响应与本地素材不同，可能回退成HTML');}catch(e){errors.push(file+' '+e.message);}}}));
console.log(JSON.stringify({origin,checked:total,failed:errors.length,errors},null,2));if(errors.length)process.exitCode=1;
