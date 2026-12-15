/* The blocks every page shares are written once, in partials/, and copied into the pages:
     npm run build:pages     copies them (npm run build does it too)
     npm run check:pages     only says which pages differ, for example after a page was edited by hand

   In a page, a block sits between two comments, indented like the block itself:
     <!-- include site-header current="creations.html" -->
     …filled in by this script…
     <!-- /include site-header -->

   In a partial:
     {root}       the way back to the site folder: nothing, "../" in admin/, "/" when the page says root="/" (404.html)
     {current:x}  becomes aria-current="page" on the page x. A page is its own current page unless it says current="…". */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');
const block = /^([ \t]*)<!-- include ([\w-]+)((?: [\w-]+="[^"]*")*) -->\n[\s\S]*?^\1<!-- \/include \2 -->$/gm;

const partials = new Map<string, string>();
async function partial(name: string) {
  if (!partials.has(name)) partials.set(name, (await readFile(join(root, 'partials', `${name}.html`), 'utf8')).replace(/\n+$/, ''));
  return partials.get(name)!;
}

const pages = [
  ...(await readdir(root)).filter(name => name.endsWith('.html')),
  ...(await readdir(join(root, 'admin'))).filter(name => name.endsWith('.html')).map(name => `admin/${name}`)
];
const changed: string[] = [];
const unknown: string[] = [];

for (const page of pages) {
  const file = join(root, page);
  const before = await readFile(file, 'utf8');
  const jobs: Promise<string>[] = [];
  before.replace(block, (match, indent: string, name: string, options: string) => {
    jobs.push((async () => {
      const values = Object.fromEntries([...options.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
      const prefix = values.root ?? (page.startsWith('admin/') ? '../' : '');
      const current = values.current ?? page.split('/').pop();
      let body: string;
      try { body = await partial(name); } catch { unknown.push(`${page}: partials/${name}.html`); return match; }
      body = body
        .replaceAll('{root}', prefix)
        .replace(/\{current:([^}]+)\}/g, (_, target: string) => (target === current ? ' aria-current="page"' : ''));
      const lines = body.split('\n').map(line => (line ? indent + line : line));
      return `${indent}<!-- include ${name}${options} -->\n${lines.join('\n')}\n${indent}<!-- /include ${name} -->`;
    })());
    return match;
  });
  const filled = await Promise.all(jobs);
  const after = before.replace(block, () => filled.shift()!);
  if (after === before) continue;
  changed.push(page);
  if (!checkOnly) await writeFile(file, after);
}

if (unknown.length) {
  console.error(`Missing partials:\n  ${unknown.join('\n  ')}`);
  process.exit(1);
}
if (checkOnly && changed.length) {
  console.error(`These pages differ from partials/ (run npm run build:pages):\n  ${changed.join('\n  ')}`);
  process.exit(1);
}
console.log(changed.length
  ? `Updated ${changed.length} ${changed.length === 1 ? 'page' : 'pages'}: ${changed.join(', ')}`
  : `All ${pages.length} pages match partials/.`);
