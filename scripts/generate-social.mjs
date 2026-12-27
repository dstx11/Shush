// Optional editorial tool. Run with Node 22.16+ --experimental-strip-types
// and @napi-rs/canvas available locally. Commit JPEG outputs; CI does not need Canvas.
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { players } from '../src/data/players.ts';
const { createCanvas, loadImage } = createRequire(import.meta.url)('@napi-rs/canvas');
const file = path => new URL('../public' + path, import.meta.url);
await mkdir(file('/social'), { recursive: true });
const logo = await loadImage(await readFile(file('/assets/brand/shush-logo-small.webp')));
const photos = {};
for (const player of players) {
  const panel = createCanvas(768,768);
  const c = panel.getContext('2d');
  c.drawImage(await loadImage(await readFile(file(player.avatar))),0,0,768,768);
  c.globalCompositeOperation = 'destination-in';
  c.drawImage(await loadImage(await readFile(file('/assets/campaign/'+player.id+'-mask.svg'))),0,0,768,768);
  photos[player.id] = panel;
}
async function card(id, headline, subtitle, glyph, lineup = []) {
  const canvas = createCanvas(1200,630);
  const c = canvas.getContext('2d');
  const g = c.createRadialGradient(885,200,30,885,200,880);
  g.addColorStop(0,'#805196'); g.addColorStop(.6,'#321f45'); g.addColorStop(1,'#130d1c');
  c.fillStyle=g; c.fillRect(0,0,1200,630);
  c.fillStyle='#be92d675'; c.font='italic 485px Georgia, serif';
  c.textAlign='center'; c.fillText(glyph,874,457,645); c.textAlign='left';
  for (const [member,x,size] of lineup) c.drawImage(photos[member],x-size/2,630-size,size,size);
  c.drawImage(logo,58,50,113,63);
  c.font='bold 23px monospace'; c.fillStyle='#f0dff7';
  c.fillText('SHUSH    /    VALORANT',196,90);
  c.fillStyle='#fffbfa'; c.font='bold 125px Arial, sans-serif'; c.fillText(headline,59,337,540);
  c.font='italic 39px Georgia, serif'; c.fillStyle='#ebccfc'; c.fillText(subtitle,64,405,520);
  c.font='22px monospace'; c.fillStyle='#d5bedf'; c.fillText('SHUSH.PT      /      PORTUGAL',66,564);
  await writeFile(file('/social/'+id+'.jpg'),canvas.toBuffer('image/jpeg',89));
}
for(const p of players) await card('player-'+p.id,p.displayName,p.roles.join(' / '),p.number,[[p.id,877,605]]);
await card('content','Creators','More e Th0maz','02',[['more',991,505],['th0maz7',735,435]]);
await card('roster','Plantel','Sete jogadores. Uma equipa.','07',[['lyel',888,565],['catty',1066,423],['dstx',725,394]]);
await card('premier','Premier','Partidas e resultados','VS',[['levi',900,540]]);
await card('about','A origem','A história da SHUSH','22');
