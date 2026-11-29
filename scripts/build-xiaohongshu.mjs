import { build } from 'vite';
import react from '@vitejs/plugin-react';
import { transform } from 'esbuild';
import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const output = resolve(root, 'dist/xiaohongshu');
const channel = resolve(root, 'src/xiaohongshu');
const rasterAssets = new Map((await readdir(resolve(root, 'public/assets/game'), { recursive: true }))
 .filter(name => name.endsWith('.png'))
 .map(name => [name, name.replace(/\.png$/, '.webp')]));
const splitValues = value => value.match(/(?:[^\s(]+\([^()]*\)|[^\s]+)/g);

// Retain modern declarations and supply physical positioning and older viewport units first.
const compatibilityCss = {
 postcssPlugin: 'xiaohongshu-chrome-61',
 Once(root) {
  root.walkDecls(declaration => {
   const { prop, value } = declaration;
   if (prop === 'inset') {
    const tokens = splitValues(value);
    if (tokens?.length && tokens.length <= 4) {
     const [top, right = top, bottom = top, left = right] = tokens;
     for (const [edge, distance] of Object.entries({ top, right, bottom, left })) {
      declaration.cloneBefore({ prop: edge, value: distance });
     }
    }
   }
   const logical = /^(padding|margin|border)-(inline|block)(?:-(start|end))?$/.exec(prop);
   if (logical) {
    const [, base, axis, side] = logical;
    const [start, end] = axis === 'inline' ? ['left', 'right'] : ['top', 'bottom'];
    if (side !== 'end') declaration.cloneBefore({ prop: `${base}-${start}` });
    if (side !== 'start') declaration.cloneBefore({ prop: `${base}-${end}` });
   }
   const frame = { '--frame-left': '--ui-safe-left', '--frame-right': '--ui-safe-right' }[prop];
   if (frame && declaration.parent.parent?.name !== 'supports') {
    // An unsupported function hidden in a custom property invalidates the consuming declaration.
    declaration.cloneBefore({ value: `var(${frame})` });
    const enhancement = declaration.parent.clone({ nodes: [] });
    enhancement.append(declaration.clone());
    declaration.root().append({ name: 'supports', params: '(width: max(0px, 1px))', nodes: [enhancement] });
    declaration.remove();
    return;
   }
   const baseline = value.replace(/\b(\d*\.?\d+)[dls]v([hw])\b/g, '$1v$2')
    .replace(/\benv\(safe-area-inset-(top|right|bottom|left)\s*,\s*0px\)/g, '0px');
   if (baseline !== value && !prop.startsWith('--')) declaration.cloneBefore({ value: baseline });
   if (baseline !== value && prop.startsWith('--') && /\b[\d.]+[dls]v[hw]\b/.test(value)) declaration.value = baseline;
   const bounded = /^(width|height)$/.test(prop) && /^min\(([^(),]+),\s*(\d+px)\)$/.exec(baseline);
   if (bounded) {
    declaration.cloneBefore({ value: bounded[1].trim() });
    declaration.cloneBefore({ prop: `max-${prop}`, value: bounded[2] });
   }
   const clamped = /^clamp\(\s*(\d+px),[^,]+,\s*\d+px\)$/.exec(baseline);
   if (clamped && !prop.startsWith('--')) declaration.cloneBefore({ value: clamped[1] });
  });
 },
};

await build({
 root,
 configFile: false,
 mode: 'xiaohongshu',
 base: './',
 define: { 'process.env.NODE_ENV': JSON.stringify('production') },
 plugins: [react(), {
  name: 'xiaohongshu-channel',
  enforce: 'pre',
  transform(code, id) {
   if (!id.startsWith(`${root}src/`) || !/\.(tsx?|css|json)$/.test(id)) return;
   let updated = code;
   for (const [original, converted] of rasterAssets) updated = updated.replaceAll(original, converted);
   if (id.endsWith('.tsx') && !id.startsWith(`${channel}/`) && /<img(?=[\s/>])/.test(updated)) {
    const component = JSON.stringify(resolve(channel, 'PackedImage.tsx'));
    updated = `import TcmPackedImage from ${component};\n${updated.replace(/<img(?=[\s/>])/g, '<TcmPackedImage').replace(/<\/img>/g, '</TcmPackedImage>')}`;
   }
   return code === updated ? undefined : updated;
  },
  async resolveId(source, importer, options) {
   if (source.endsWith('.jpg?url')) return this.resolve(`${source}&no-inline`, importer, { ...options, skipSelf: true });
   if (source === './browser-save-adapter.js') return resolve(channel, 'browser-save-adapter.ts');
   if (source === './game-audio' || source === './game/game-audio') return resolve(channel, 'game-audio.ts');
  },
 }],
 css: { postcss: { plugins: [compatibilityCss] } },
 build: {
  outDir: output,
  emptyOutDir: true,
  copyPublicDir: false,
  target: 'esnext',
  minify: false,
  cssMinify: true,
  cssTarget: 'chrome61',
  modulePreload: false,
  sourcemap: false,
  lib: { entry: resolve(channel, 'main.tsx'), name: 'TcmTrainee', formats: ['iife'], fileName: () => 'app.js', cssFileName: 'app' },
  // Keep imported fallback images as files for the channel's compression pass.
  assetsInlineLimit: 0,
 },
 experimental: {
  renderBuiltUrl(_filename, { hostType, type }) {
   if (hostType === 'css' && type === 'public') return { relative: true };
  },
 },
});
// Lower the complete classic bundle after Vite bundles the dependencies to preserve dependency spread semantics.
const scriptFile = resolve(output, 'app.js');
const es2017 = await transform(await readFile(scriptFile, 'utf8'), {
 loader: 'js', target: ['es2017', 'chrome61'], minify: true, legalComments: 'inline',
});
await writeFile(scriptFile, es2017.code);
await copyFile(resolve(channel, 'index.html'), resolve(output, 'index.html'));
const cssFile = resolve(output, 'app.css');
const stylesheet = await readFile(cssFile, 'utf8');
await writeFile(cssFile, stylesheet.replace(/url\((["']?)(?:\.\.\/|\/)assets\//g, 'url($1./assets/'));
const result = spawnSync('python3', [resolve(root, 'scripts/package-xiaohongshu.py'), output], { cwd: root, stdio: 'inherit' });
if (result.status !== 0) process.exitCode = result.status ?? 1;
