"""Keep generated originals out of the H5 payload and prepare versioned web derivatives."""
from pathlib import Path
from PIL import Image
import hashlib,json,shutil
ROOT=Path(__file__).resolve().parent.parent
runtime=ROOT/'public/assets/game/light3d';source=ROOT/'art-source/light3d';source.mkdir(parents=True,exist_ok=True)
for file in list(runtime.glob('*.png'))+list(runtime.glob('*.prompt.txt')):
    target=source/file.name
    if target.exists():
        if hashlib.sha256(target.read_bytes()).digest()!=hashlib.sha256(file.read_bytes()).digest():
            raise RuntimeError('Do not overwrite original artwork: '+file.name)
        file.unlink() # An identical, retained original already exists.
    else:shutil.move(str(file),str(target))
records=[]
for file in sorted(source.glob('*.png')):
    target=runtime/(file.stem+'.webp')
    if not target.exists() or target.stat().st_mtime<file.stat().st_mtime:
        with Image.open(file) as image:image.save(target,'WEBP',quality=88,method=6)
    with Image.open(file) as image:
        size=image.size;alpha=image.getextrema()[-1] if image.mode=='RGBA' else None
    prompt=file.with_suffix('.prompt.txt')
    records.append({'original':str(file.relative_to(ROOT)),'runtime':str(target.relative_to(ROOT)),'prompt':str(prompt.relative_to(ROOT)) if prompt.exists() else None,'generation':'Built-in image_gen','width':size[0],'height':size[1],'alphaRange':alpha,'sourceBytes':file.stat().st_size,'webBytes':target.stat().st_size,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()})
(source/'manifest.json').write_text(json.dumps({'description':'Independent generated game assets. Unmodified originals retained; web derivatives compressed to quality 88.','assets':records},ensure_ascii=False,indent=2))
print(json.dumps({'assets':len(records),'originalBytes':sum(r['sourceBytes'] for r in records),'runtimeBytes':sum(r['webBytes'] for r in records)},ensure_ascii=False))
