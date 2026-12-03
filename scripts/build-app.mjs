// Prépare le dossier app-dist/ pour l'APK (Capacitor) et le .exe (Electron).
// Le jeu web (index.html à la racine) ne change pas : ici on en fait une copie
// qui marche sans Internet — three.js, Rapier et les polices sont copiés en local
// au lieu d'être chargés depuis un CDN.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'app-dist');
const NM = path.join(ROOT, 'node_modules');

const THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const RAPIER_CDN = 'https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.12.0/rapier.es.js';
const FONTS = { barlow: [400, 500, 600], 'barlow-condensed': [500, 600, 700] };

async function copy(src, dst) {
  await fs.mkdir(path.dirname(dst), { recursive: true });
  await fs.copyFile(src, dst);
}

function mustReplace(text, from, to, what) {
  if (!text.includes(from)) throw new Error(`build-app : « ${what} » introuvable dans index.html`);
  return text.split(from).join(to);
}

// Copie un module three/addons et, en suivant ses imports relatifs, ceux dont il dépend.
async function copyAddon(rel, done = new Set()) {
  if (done.has(rel)) return;
  done.add(rel);
  const src = path.join(NM, 'three', rel);
  await copy(src, path.join(OUT, 'vendor/three', rel));
  const code = await fs.readFile(src, 'utf8');
  for (const m of code.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    await copyAddon(path.posix.join(path.posix.dirname(rel), m[1]), done);
  }
}

async function main() {
  await fs.rm(OUT, { recursive: true, force: true });
  await fs.mkdir(OUT, { recursive: true });

  let html = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');

  // three.js : le module principal et les addons utilisés par la page
  await copy(path.join(NM, 'three/build/three.module.js'), path.join(OUT, 'vendor/three/build/three.module.js'));
  const addons = [...html.matchAll(/from\s+'three\/addons\/([^']+)'/g)].map((m) => m[1]);
  if (!addons.length) throw new Error('build-app : aucun import three/addons trouvé');
  for (const a of addons) await copyAddon(`examples/jsm/${a}`);
  html = mustReplace(html, THREE_CDN, './vendor/three/', 'three.js sur le CDN');

  // Rapier : un seul fichier, le WebAssembly est intégré dedans
  await copy(path.join(NM, '@dimforge/rapier3d-compat/rapier.es.js'), path.join(OUT, 'vendor/rapier/rapier.es.js'));
  html = mustReplace(html, RAPIER_CDN, './vendor/rapier/rapier.es.js', 'Rapier sur le CDN');

  // Polices : fichiers woff2 en local au lieu de Google Fonts
  let css = '';
  for (const [fam, weights] of Object.entries(FONTS)) {
    for (const w of weights) {
      const block = await fs.readFile(path.join(NM, '@fontsource', fam, `${w}.css`), 'utf8');
      css += block.replace(/url\(\.\/files\/([^)]+)\)/g, (_, f) => `url(./${fam}/${f})`) + '\n';
      for (const m of block.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/g)) {
        await copy(path.join(NM, '@fontsource', fam, 'files', m[1]), path.join(OUT, 'vendor/fonts', fam, m[1]));
      }
    }
  }
  // on ne garde que le woff2 (tous les navigateurs visés le lisent)
  css = css.replace(/,\s*url\([^)]+\.woff\)\s*format\('woff'\)/g, '');
  await fs.writeFile(path.join(OUT, 'vendor/fonts/fonts.css'), css);
  html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*\n?/, '');
  html = html.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/,
    '<link rel="stylesheet" href="vendor/fonts/fonts.css">');

  if (/https?:\/\/(cdn\.jsdelivr|fonts\.googleapis)/.test(html)) throw new Error('build-app : il reste une adresse CDN dans la page');

  await fs.writeFile(path.join(OUT, 'index.html'), html);
  for (const f of ['style.css', 'icon.svg', 'manifest.webmanifest']) await copy(path.join(ROOT, f), path.join(OUT, f));
  await fs.cp(path.join(ROOT, 'models'), path.join(OUT, 'models'), { recursive: true });
  await fs.cp(path.join(ROOT, 'lang'), path.join(OUT, 'lang'), { recursive: true });

  console.log(`app-dist prêt (${addons.length} addons three.js, polices et Rapier en local)`);
}

main().catch((e) => { console.error(e.message || e); process.exit(1); });
