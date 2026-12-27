import routes from '../src/data/routes.json' with { type: 'json' };
import {gzipSync} from 'node:zlib';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const dist=fileURLToPath(new URL('../dist/',import.meta.url));
const manifest=JSON.parse(readFileSync(join(dist,'.vite/manifest.json'),'utf8'));
const entry=manifest['index.html']??manifest['src/main.tsx'];
const campaign=manifest['src/components/seasonal/ChristmasLanding.tsx'];
if(!entry?.css?.length||!campaign?.css?.length)throw new Error('Missing core or seasonal CSS manifest entries');
const walk=dir=>readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(join(dir,e.name)):[join(dir,e.name)]);
const all=walk(dist).filter(path=>/\.(js|css)$/.test(path));
const compressed=path=>gzipSync(readFileSync(path)).length;
const sum=paths=>paths.reduce((total,path)=>total+compressed(path),0);
// The poster editor is an independent HTML document. Keep all shared chunks,
// even those used by both pages, within the original React application limits.
const studio = manifest['silencio/index.html'];
if (!studio?.isEntry || studio.css?.length !== 1) throw new Error('Missing poster studio entry');
const studioJs = join(dist, studio.file);
const studioCss = join(dist, studio.css[0]);
const app = all.filter(path => path !== studioJs && path !== studioCss);
const js=sum(app.filter(path=>path.endsWith('.js')));
const css=sum(app.filter(path=>path.endsWith('.css')));
const studioFiles = new Set([studioJs,studioCss]);
function collect(key) {
  const part = manifest[key];
  const file = join(dist,part.file);
  if (studioFiles.has(file)) return;
  studioFiles.add(file);
  for (const css of part.css ?? []) studioFiles.add(join(dist,css));
  for (const child of part.imports ?? []) collect(child);
}
for (const part of studio.imports ?? []) collect(part);
for (const [key,part] of Object.entries(manifest)) {
  if (key !== 'silencio/index.html' && ([...(part.imports ?? []), ...(part.dynamicImports ?? [])].includes('silencio/index.html') ||
      part.css?.includes(studio.css[0]))) throw new Error('Poster studio must load only on explicit navigation');
}
const coreCss=sum(entry.css.map(path=>join(dist,path)));
const christmasCss=sum(campaign.css.map(path=>join(dist,path)));
const kb=n=>(n/1024).toFixed(2);
console.log('React app budget (gzipped): all JS '+kb(js)+' kB; base CSS '+kb(coreCss)+' kB; Christmas-only CSS '+kb(christmasCss)+' kB; all CSS '+kb(css)+' kB');
const failures=[];
const studioSize = sum([...studioFiles]);
if(sum(all)>194*1024) failures.push('Combined distribution exceeds 194 KiB gzip');
console.log('Poster studio only, including imports: '+kb(studioSize)+' KiB gzip. Combined JS and CSS on disk: '+kb(sum(all))+' KiB gzip.');
if(studioSize>16*1024 || compressed(studioJs)>11*1024 || compressed(studioCss)>3*1024) failures.push('Poster studio exceeds its independent budget');
if(js>135*1024) failures.push('All JS exceeds 135 kB gzip');
// The public startup budget remains separate from LAB, a lazy on-demand experiment chunk.
if(coreCss>15.5*1024)failures.push('Base stylesheet exceeds 15.5 kB gzip');
// Christmas includes the original interactive tree; its CSS is never in the base transfer.
if(christmasCss>10.5*1024)failures.push('Lazy Christmas stylesheet exceeds 10.5 kB gzip');
// Route splitting repeats compression dictionaries but removes unrelated CSS from each visit.
// Guard both the smaller entry and the complete distribution, including deferred routes.
// Combined route-lazy CSS includes SHUSH LAB and Home-only worldbuilding scenes; startup remains independently capped.
// Separate roster, Christmas and seasonal scenes are deferred; they are not simultaneous startup CSS.
if(css>45*1024)failures.push('Combined CSS exceeds 45 kB gzip');
for (const {page: name} of Object.values(routes)) {
  const route = manifest['src/pages/'+name+'.tsx'];
  if (!route?.css?.length) throw new Error('Missing page or stylesheet: '+name);
  const size = sum(route.css.map(path => join(dist,path)));
  console.log(name+' CSS: '+kb(size)+' KiB gzip');
  const limit=name==='RosterPage'?5.5:3;
  if(size>limit*1024)failures.push(name+' CSS exceeds '+limit+' kB gzip');
}
if(failures.length){console.error(failures.join('\n'));process.exit(1)}
console.log('PASS: initial and on-demand seasonal styles meet separate budgets.');
