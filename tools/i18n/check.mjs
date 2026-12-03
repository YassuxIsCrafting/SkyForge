// Vérifie la traduction anglaise : node tools/i18n/check.mjs
// - textes passés à tr()/trf() mais absents de lang/en.js  → à traduire
// - textes français dans le code sans tr()/trf()           → à entourer (ou à ignorer si ce n'est pas affiché)
// - traductions de lang/en.js que le jeu n'utilise plus      → à supprimer
import fs from 'node:fs';
import * as acorn from 'acorn';
import EN from '../../lang/en.js';

const src = fs.readFileSync('index.html', 'utf8');
const open = '<script type="module">';
const start = src.indexOf(open) + open.length;
const code = src.slice(start, src.indexOf('</script>', start));
const lineOf = (pos) => src.slice(0, start + pos).split('\n').length;
const french = (s) => /[À-ÿ]/.test(s) || (/[a-z]{3,} [a-z]{2,}/i.test(s) && !/[{};=<>]|#include|px |\(/.test(s.replace(/<[^>]+>/g, '')));

const used = new Set(); const missing = []; const bare = [];
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
(function walk(n, parent) {
  if (!n || typeof n.type !== 'string') return;
  const call = n.type === 'CallExpression' && n.callee.type === 'Identifier' && (n.callee.name === 'tr' || n.callee.name === 'trf');
  if (call) {
    const a = n.arguments[0];
    if (a && a.type === 'Literal' && typeof a.value === 'string') { used.add(a.value); if (!EN[a.value]) missing.push(`${lineOf(a.start)}: ${JSON.stringify(a.value)}`); }
  } else if (n.type === 'Literal' && typeof n.value === 'string' && french(n.value)
    && !(parent && parent.type === 'CallExpression' && ['tr', 'trf'].includes(parent.callee.name))) {
    bare.push(`${lineOf(n.start)}: ${JSON.stringify(n.value).slice(0, 90)}`);
  } else if (n.type === 'TemplateLiteral' && french(n.quasis.map((q) => q.value.cooked).join(' '))) {
    bare.push(`${lineOf(n.start)}: \`${n.quasis.map((q) => q.value.cooked).join('${…}').slice(0, 90)}\``);
  }
  for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, n)); else if (v && typeof v.type === 'string') walk(v, n); }
})(ast, null);

const html = src.slice(0, start).replace(/&amp;/g, '&');
const unused = Object.keys(EN).filter((k) => !used.has(k) && !html.includes(k));
const show = (title, list) => console.log(`\n${title} (${list.length})${list.length ? '\n  ' + list.join('\n  ') : ''}`);
show('À traduire dans lang/en.js', missing);
show('Texte français sans tr()/trf() (vérifier s\'il est affiché)', bare);
show('Traductions inutilisées', unused.map((k) => JSON.stringify(k).slice(0, 90)));
