"""Collect only runtime assets, optimize mobile artwork, and verify the upload ZIP."""
import hashlib
import io
import json
import re
import shutil
import sys
from itertools import islice
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'
BUILD = Path(sys.argv[1]).resolve()
VERSION = json.loads((ROOT / 'package.json').read_text())['version']
RELEASE = ROOT.parent / 'releases' / 'xiaohongshu-20261128'
ZIP_PATH = RELEASE / f'tcm-trainee-xiaohongshu-{VERSION}.zip'
ALLOWED = {'.html', '.js', '.css', '.jpg', '.jpeg', '.webp', '.png', '.gif', '.svg', '.woff', '.woff2', '.json'}
RASTER = {'.jpg', '.jpeg', '.webp', '.png'}


def stage_asset(source):
    relative = source.relative_to(PUBLIC)
    target = BUILD / relative
    target.parent.mkdir(parents=True, exist_ok=True)
    if relative.parts[:2] != ('assets', 'game') or source.suffix not in RASTER:
        shutil.copyfile(source, target)
        return
    name = relative.name
    group = relative.parts[2]
    if source.suffix == '.png':
        target = target.with_suffix('.webp')
    if name.startswith(('clinic-exterior.', 'opening-comic.')):
        edge, quality = 900, 67
    elif 'comic12' in group or group == 'li-ke-v1':
        edge, quality = 680, 40
    elif group in ('observation-v2', 'observe', 'story-observation') or 'copper-model' in name:
        edge, quality = 700, 49
    elif group == 'inventory':
        edge, quality = 435, 39
    else:
        edge, quality = 510, 41
    with Image.open(source) as image:
        image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        output = io.BytesIO()
        image.save(output, 'WEBP' if target.suffix == '.webp' else 'JPEG', quality=quality, method=4, optimize=True)
    data = output.getvalue()
    target.write_bytes(data if target.suffix != source.suffix or len(data) < source.stat().st_size else source.read_bytes())


def compile_atlases():
    """Place later illustrations in small local WebP atlases to fit the 200-file limit."""
    art = BUILD / 'assets' / 'game'
    destination = BUILD / 'assets' / 'atlas'
    destination.mkdir(parents=True, exist_ok=True)
    index = {}
    for group in sorted(art.iterdir()):
        if not group.is_dir():
            continue
        comic = group.name.endswith('-comic12')
        if not comic and group.name not in {'inventory', 'observation-v2'}:
            continue
        paths = (p for p in sorted(group.glob('*.webp'))
                 if p.name != 'page-01.webp' and not p.name.startswith('observe-face-qinghe-initial'))
        columns = 2 if comic else 3
        while batch := list(islice(paths, columns * columns)):
            images = []
            for path in batch:
                with Image.open(path) as image:
                    pixels = image.convert('RGBA')
                    edge = 680 if comic else 660 if group.name == 'observation-v2' else 420
                    pixels.thumbnail((edge, edge), Image.Resampling.LANCZOS)
                    images.append(pixels)
            rows = [images[i:i + columns] for i in range(0, len(images), columns)]
            canvas = Image.new('RGBA', (max(sum(image.width for image in row) for row in rows),
                                        sum(max(image.height for image in row) for row in rows)))
            sheet = destination / f'{len(list(destination.glob("*.webp"))):02d}.webp'
            y = 0
            paths_for_sheet = iter(batch)
            for row in rows:
                x = 0
                for image in row:
                    path = next(paths_for_sheet)
                    canvas.paste(image, (x, y))
                    index[path.relative_to(art).as_posix()] = [sheet.relative_to(BUILD).as_posix(),
                                                              x, y, image.width, image.height]
                    x += image.width
                y += max(image.height for image in row)
            canvas.save(sheet, 'WEBP', quality=44 if group.name == 'observation-v2' else 39, method=4)
            for path in batch:
                path.unlink()
    (BUILD / 'atlas-index.js').write_text('window.tcmImageAtlas=' +
                                         json.dumps(index, ensure_ascii=False, separators=(',', ':')) + ';\n')


def check_files(files):
    html = (BUILD / 'index.html').read_text()
    assert re.findall(r'<script\b[^>]*src="(\./[^\"]+)"[^>]*>\s*</script>', html) == ['./atlas-index.js', './app.js']
    assert html.count('<script') == 2 and 'type="module"' not in html
    assert len(files) <= 200, f'Creator platform allows at most 200 files ({len(files)} staged)'
    assert all(path.suffix in ALLOWED for path in files)
    assert [path.name for path in files if path.suffix == '.html'] == ['index.html']
    assert all(not any(part.startswith('.') for part in path.relative_to(BUILD).parts) for path in files)
    for path in (BUILD / 'app.css', BUILD / 'index.html'):
        for value in re.findall(r'(?:url\(\s*[\'\"]?([^\'\"\s\)]+)|(?:src|href)="([^"]+)")', path.read_text()):
            link = next(entry for entry in value if entry)
            if link.startswith('data:'):
                continue
            assert not link.startswith(('/', 'http:', 'https:')), (path, link)
            assert (path.parent / link).is_file(), (path, link)
    js = (BUILD / 'app.js').read_text()
    for prohibited in (r'\bfetch\s*\(', r'\bXMLHttpRequest\b', r'\bindexedDB\b', r'\blocalStorage\b', r'\beval\s*\(', r'\bnew Function\b',
                       r'\bWebAssembly\b', r'\bwindow\.open\s*\(', r'\bwindow\.prompt\s*\('):
        assert not re.search(prohibited, js), prohibited


assets = [path for path in PUBLIC.rglob('*') if path.is_file() and path.suffix in ALLOWED
          and path.relative_to(PUBLIC).parts[:2] in {('assets', 'game'), ('assets', 'fonts')}]
with ThreadPoolExecutor(max_workers=6) as pool:
    list(pool.map(stage_asset, assets))
# Vite emits imported legacy fallback images at the root. They are small inline panels.
for path in BUILD.glob('*.jpg'):
    with Image.open(path) as image:
        image.thumbnail((600, 600), Image.Resampling.LANCZOS)
        output = io.BytesIO()
        image.save(output, 'JPEG', quality=52, optimize=True)
    if len(output.getbuffer()) < path.stat().st_size:
        path.write_bytes(output.getvalue())
compile_atlases()
files = sorted(path for path in BUILD.rglob('*') if path.is_file())
check_files(files)
RELEASE.mkdir(parents=True, exist_ok=True)
staged_zip = ZIP_PATH.with_suffix('.zip.tmp')
try:
    with ZipFile(staged_zip, 'w', ZIP_DEFLATED, compresslevel=9) as archive:
        for path in files:
            archive.write(path, path.relative_to(BUILD).as_posix())
    with ZipFile(staged_zip) as archive:
        assert archive.testzip() is None and 'index.html' in archive.namelist()
    size = staged_zip.stat().st_size
    if size > 10_000_000:
        raise SystemExit(f'ZIP exceeds 10 MB ({size:,} bytes)')
    staged_zip.replace(ZIP_PATH)
finally:
    staged_zip.unlink(missing_ok=True)
print(json.dumps({'zip': str(ZIP_PATH), 'bytes': size, 'files': len(files),
                  'uncompressedBytes': sum(path.stat().st_size for path in files),
                  'sha256': hashlib.sha256(ZIP_PATH.read_bytes()).hexdigest()}, ensure_ascii=False))
