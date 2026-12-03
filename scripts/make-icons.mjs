// Fabrique les images sources des icônes à partir de icon.svg :
// - assets/  : pour @capacitor/assets (icônes et écran de démarrage Android)
// - build/icon.png : pour l'icône du .exe (electron-builder)
// À relancer seulement si icon.svg change, puis : npx capacitor-assets generate --android
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BG = '#0b1116';
const svg = await fs.readFile(path.join(ROOT, 'icon.svg'), 'utf8');
// l'avion seul, sans le fond ni le cadre (pour les icônes adaptatives Android)
const planeOnly = svg.replace(/<rect[^>]*\/>/g, '');

const render = (src, size) => sharp(Buffer.from(src), { density: (72 * size) / 64 }).resize(size, size).png().toBuffer();
const onCanvas = async (src, inner, size, background) => sharp({ create: { width: size, height: size, channels: 4, background } })
  .composite([{ input: await render(src, inner), gravity: 'center' }]).png();

await fs.mkdir(path.join(ROOT, 'assets'), { recursive: true });
await fs.mkdir(path.join(ROOT, 'build'), { recursive: true });

// icône complète, coins remplis avec le fond (Android découpe lui-même la forme)
await (await onCanvas(svg, 1024, 1024, BG)).toFile(path.join(ROOT, 'assets/icon-only.png'));
// icône adaptative : l'avion tient dans la zone sûre (~60 % du carré)
await (await onCanvas(planeOnly, 620, 1024, { r: 0, g: 0, b: 0, alpha: 0 })).toFile(path.join(ROOT, 'assets/icon-foreground.png'));
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: BG } }).png().toFile(path.join(ROOT, 'assets/icon-background.png'));
// écran de démarrage : fond cockpit, avion au centre
for (const f of ['splash.png', 'splash-dark.png']) await (await onCanvas(planeOnly, 700, 2732, BG)).toFile(path.join(ROOT, 'assets', f));
// .exe Windows
await sharp(Buffer.from(svg), { density: 72 * 8 }).resize(512, 512).png().toFile(path.join(ROOT, 'build/icon.png'));

console.log('icônes prêtes dans assets/ et build/icon.png');
