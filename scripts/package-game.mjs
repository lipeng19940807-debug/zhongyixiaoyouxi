import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const script=String.raw`
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import shutil, json, hashlib
r=Path.cwd();version=json.loads((r/'package.json').read_text())['version']
meta=json.loads((r/'qa/delivery-meta.json').read_text());assert meta['version']==version
required=['package.json','dist/client/index.html','dist/server/index.js','src/game/PulseGame.tsx','src/game/model.ts','src/game/content.ts','tests/care.test.mjs','tests/pharmacy.test.mjs',meta['noteSource'],*meta['files'],*meta['screenshots']]
for f in required:assert (r/f).is_file(),f
out=r.parent/'releases';out.mkdir(exist_ok=True)
name='中医馆-H5-v'+version+'-源码与构建.zip';archive=out/name;prefix='中医馆-H5-v'+version+'/'
excluded={'node_modules','.git','.DS_Store','.npmrc','invalid-captures','test-build'}
files=[p for p in r.rglob('*') if p.is_file() and not any(x in excluded for x in p.relative_to(r).parts) and not p.name.startswith('.env')]
with ZipFile(archive,'w',ZIP_DEFLATED,compresslevel=6) as z:
 for p in files:z.write(p,prefix+str(p.relative_to(r)))
with ZipFile(archive) as z:
 assert z.testzip() is None
 members=set(z.namelist())
 for f in required:assert prefix+f in members,f
 assert len([x for x in members if '/public/assets/game/pulse/' in x and x.endswith('.webp')])==6
 assert len([x for x in members if '/art-originals/' in x and x.endswith('.png')])==24
vault=Path('/Users/lipeng1/Library/Mobile Documents/iCloud~md~obsidian/Documents/lipeng笔记')
project=vault/'01-项目-短期可交付/游戏项目/中医馆';att=vault/'attachments';dest=project/('开发/H5-v'+version)
dest.mkdir(parents=True,exist_ok=True);att.mkdir(exist_ok=True)
shutil.copy2(archive,att/name)
for f in meta['files']:
 target=dest/f;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(r/f,target)
for src,label in meta['screenshots'].items():shutil.copy2(r/src,att/label)
entry=project/meta['obsidianEntry'];entry.write_text((r/meta['noteSource']).read_text())
overview=project/'00-中医馆-项目总览.md';s=overview.read_text();line=meta['overviewLine']+'\n'
if line not in s:s=s.replace('## 项目资料\n\n','## 项目资料\n\n'+line,1)
overview.write_text(s)
assert entry.read_text()==(r/meta['noteSource']).read_text()
for label in meta['screenshots'].values():assert ('![[%s]]'%label) in entry.read_text()
result=dict(version=version,url='http://127.0.0.1:5185/',archive=str(archive),archiveBytes=archive.stat().st_size,sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),files=len(files),obsidianEntry=str(entry),zipIntegrity=True)
(out/('delivery-v'+version+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n');print(json.dumps(result,ensure_ascii=False))
`;
const result=spawnSync('python3',['-c',script],{cwd:root,encoding:'utf8',maxBuffer:2_000_000});
if(result.stdout)process.stdout.write(result.stdout);
if(result.stderr)process.stderr.write(result.stderr);
process.exitCode=result.status??1;
