/* Finds every English text of the client pages and scripts, and checks that French and Arabic have it.
   Run it with:  npm run check:i18n
   Add --list to print the texts as JSON. */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const keys = new Map<string, string>(); // text -> where it was first seen
const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

function add(text: string, place: string) {
  const key = text.replace(/&(#?\w+);/g, (match, name: string) => entities[name] ?? match).replace(/\s+/g, ' ').trim();
  const sample = /^@\w+$|^\S+@\S+\.\S+$|^SD-\d+$/.test(key); // @sodam_pastry, hello@sodam.example, SD-123456
  if (/\p{L}/u.test(key) && !sample && !keys.has(key)) keys.set(key, place);
}

/* ---------- Pages: the same texts and attributes as translatePage() in i18n.ts ---------- */
const attributes = /\s(alt|placeholder|aria-label|title|data-empty|data-invalid|data-valid|data-delivery|data-pickup)="([^"]*)"/g;
const empty = new Set(['img', 'input', 'br', 'hr', 'link', 'meta', 'use', 'path', 'circle', 'rect', 'ellipse', 'stop']);
const pages = readdirSync(root).filter(name => name.endsWith('.html'));
for (const page of pages) {
  const html = read(page);
  add(/<title>([^<]*)/.exec(html)?.[1] ?? '', page);
  add(/<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '', page);
  const body = html.slice(html.indexOf('<body')).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '<!>');
  const open: boolean[] = []; // for each open tag: is it left alone?
  for (const [, tag = '', rest = '', text = ''] of body.matchAll(/<(\/?[a-zA-Z][\w-]*|!)((?:[^>"]|"[^"]*")*)>([^<]*)/g)) {
    if (tag.startsWith('/')) open.pop();
    else if (tag !== '!') {
      const lines = /data-lines="([^"]*)"/.exec(rest)?.[1];
      if (lines) add(lines, page);
      const notice = /data-notice="([^"]*)"/.exec(rest)?.[1];
      if (notice) add(notice, page);
      const leaveAlone = Boolean(lines) || /translate="no"|\slang="/.test(rest);
      if (!open.some(Boolean) && !/translate="no"|\slang="/.test(rest)) for (const [, , value = ''] of rest.matchAll(attributes)) add(value, page);
      if (!empty.has(tag) && !rest.endsWith('/')) open.push(leaveAlone);
    }
    if (!open.some(Boolean)) add(text, page);
  }
}

/* ---------- Scripts: every text inside t(...) ---------- */
const literal = /'((?:[^'\\]|\\.)*)'/g;
const scripts = (readdirSync(join(root, 'ts'), { recursive: true }) as string[]).filter(name => name.endsWith('.ts') && !name.includes('admin') && !name.includes('i18n') && !name.endsWith('.d.ts'));
for (const name of scripts) {
  const code = read(join('ts', name));
  for (const match of code.matchAll(/(?<![\w.])(?:t|translate|I18n\.t)\(|SodamI18n\.t\(/g)) {
    let depth = 1;
    let end = match.index + match[0].length;
    const start = end;
    while (depth && end < code.length) { if (code[end] === '(') depth++; if (code[end] === ')') depth--; end++; }
    // A text has a capital letter, a space or a {value}. The rest is code, like 'custom-cake'.
    for (const [, text = ''] of code.slice(start, end - 1).matchAll(literal)) if (/[A-Z{ ]/.test(text) && !text.startsWith('-')) add(text, name);
  }
}

/* ---------- Texts kept in data ---------- */
const list = (code: string, pattern: RegExp) => [...(pattern.exec(code)?.[1] ?? '').matchAll(literal)].map(match => match[1] ?? '');
list(read('ts/services/creations-service.ts'), /const samples[^=]*= \[([\s\S]*?)\];/).filter(text => text.includes(' ')).forEach(text => add(text, 'creations-service.ts'));
list(read('ts/utils/constant.ts'), /\scategories: Object\.freeze\(\{([\s\S]*?)\}\)/).filter(text => /^[A-ZÉ]/.test(text)).forEach(text => add(text, 'constant.ts'));
list(read('ts/services/config-service.ts'), /hours: \[([^\]]*)\]/).forEach(text => add(text, 'config-service.ts'));
list(read('ts/templates/order-tracker.ts'), /steps[^=]*= \[([\s\S]*?)\n  \];/).filter(text => /^[A-Z]/.test(text)).forEach(text => add(text, 'order-tracker.ts'));
['Small', 'Medium', 'Large', 'Delivery', 'Pickup', 'you'].forEach(text => add(text, 'reservation-templates.ts'));
for (const [, name = ''] of read('reserve-pastry.html').matchAll(/data-name="([^"]*)"/g)) add(name, 'reserve-pastry.html');

if (process.argv.includes('--list')) {
  console.log(JSON.stringify(Object.fromEntries(keys), null, 1));
} else {
  let problems = 0;
  for (const language of ['fr', 'ar']) {
    const add = { SodamI18n: { add: (_: string, dictionary: Record<string, string>) => { found = dictionary; } } };
    let found: Record<string, string> = {};
    new Function('window', read(`js/i18n/${language}.js`))(add);
    const missing = [...keys].filter(([key]) => !found[key]);
    // 'text|few': a plural form of 'text' (see t() in i18n.ts). It may leave out the {count}, as Arabic does for one and two.
    const plural = /\|(zero|one|two|few|many|other)$/;
    const base = (key: string) => (plural.test(key) && keys.has(key.replace(plural, '')) ? key.replace(plural, '') : key);
    const unused = Object.keys(found).filter(key => !keys.has(base(key)));
    const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    const broken = Object.entries(found).filter(([key, text]) => base(key) === key
      ? values(key) !== values(text)
      : values(text).split(',').some(name => name && !values(key).includes(name)));
    missing.forEach(([key, place]) => console.log(`${language}  missing  (${place})  ${key}`));
    unused.forEach(key => console.log(`${language}  not used  ${key}`));
    broken.forEach(([key]) => console.log(`${language}  wrong {values}  ${key}`));
    problems += missing.length + unused.length + broken.length;
    console.log(`${language}: ${keys.size - missing.length} of ${keys.size} texts translated`);
  }
  if (problems) process.exitCode = 1;
}
