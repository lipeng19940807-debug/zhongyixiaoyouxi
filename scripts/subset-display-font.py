"""Build the web-only display-font subset; source remains in the local font cache."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
import hashlib,json,sys
ROOT=Path(__file__).resolve().parent.parent
source=Path(sys.argv[1]) if len(sys.argv)>1 else Path.home()/'.cache/tcm-trainee-fonts/LXGWWenKai-Medium.ttf'
chars=set(chr(i) for i in range(32,127))
for path in (ROOT/'src').rglob('*'):
    if path.suffix in ('.tsx','.ts','.css','.json'):
        chars.update(path.read_text())
font=TTFont(source)
options=subset.Options();options.layout_features=['*'];options.name_IDs=['*'];options.name_legacy=True;options.name_languages=['*']
subsetter=subset.Subsetter(options=options);subsetter.populate(text=''.join(sorted(chars)));subsetter.subset(font)
for record in font['name'].names:
    if record.nameID in (1,3,4,6,16):
        value='TraineeKai-Medium' if record.nameID==6 else 'Trainee Kai Web Subset'
        record.string=value.encode(record.getEncoding(),errors='replace')
font.flavor='woff2'
output=ROOT/'public/assets/fonts/trainee-kai-subset.woff2';font.save(output)
meta={'family':'Trainee Kai Web Subset','source':'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Medium.ttf','sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'license':'SIL OFL 1.1','licenseFile':'LXGWWenKai-OFL.txt','usage':'Web-only character subset for this game, original font unchanged in local cache.','requestedCharacters':len(chars),'bytes':output.stat().st_size}
(output.parent/'font-source.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print(json.dumps(meta,ensure_ascii=False))
