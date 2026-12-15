/* Builds what the pages share, from one source each:
     npm run build:pages     writes it (npm run build does it too)
     npm run check:pages     only says what differs, for example after a page was edited by hand
     npm run watch           TypeScript, and this again after each change in css/, partials/ or a page

   1. Blocks every page shares, written once in partials/. In a page they sit between two comments,
      indented like the block itself:
        <!-- include site-header current="creations.html" -->
        …filled in by this script…
        <!-- /include site-header -->
      In a partial:
        {root}       the way back to the site folder: nothing, "../" in admin/, "/" when the page says root="/" (404.html)
        {current:x}  becomes aria-current="page" on the page x. A page is its own current page unless it says current="…".

   2. One style file per page. The page lists its style files, in order, and links one file made from them:
        <!-- styles
          css/base/variables.css
          css/pages/about.css
        -->
        <link rel="stylesheet" href="css/bundles/about.css?v=…">   ← written by this script
        <!-- /styles -->
      The files are joined in that order, so the cascade is the same; url(…) inside them is rewritten for
      css/bundles/. ?v= changes with the content, so a browser never keeps an old one. */
import { readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, posix } from 'node:path';

const root = join(import.meta.dirname, '..');
const checkOnly = process.argv.includes('--check');
const bundleFolder = 'css/bundles';
const includeBlock = /^([ \t]*)<!-- include ([\w-]+)((?: [\w-]+="[^"]*")*) -->\n[\s\S]*?^\1<!-- \/include \2 -->$/gm;
const stylesBlock = /^([ \t]*)<!-- styles((?: [\w-]+="[^"]*")*)\n([\s\S]*?)^\1-->\n[\s\S]*?^\1<!-- \/styles -->$/gm;
const options = (text: string) => Object.fromEntries([...text.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value]));
const prefixOf = (page: string, values: Record<string, string>) => values.root ?? (page.startsWith('admin/') ? '../' : '');

async function listPages() {
  return [
    ...(await readdir(root)).filter(name => name.endsWith('.html')),
    ...(await readdir(join(root, 'admin'))).filter(name => name.endsWith('.html')).map(name => `admin/${name}`)
  ];
}

/** A style file with its url(…) pointing from css/bundles/ instead of from its own folder. */
function moveUrls(css: string, from: string) {
  return css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, quote: string, url: string) => {
    if (/^(data:|https?:|\/|#)/.test(url)) return match;
    const target = posix.normalize(posix.join(posix.dirname(from), url));
    return `url(${quote}${posix.relative(bundleFolder, target)}${quote})`;
  });
}

async function build() {
  const problems: string[] = [];
  const changed: string[] = [];
  const partials = new Map<string, string>();
  const sources = new Map<string, string>();
  const bundles = new Map<string, string>();

  for (const page of await listPages()) {
    const file = join(root, page);
    const before = await readFile(file, 'utf8');

    // 1. Shared blocks
    const blocks: { indent: string; name: string; text: string }[] = [];
    before.replace(includeBlock, (_, indent: string, name: string, text: string) => { blocks.push({ indent, name, text }); return ''; });
    const filled: string[] = [];
    for (const { indent, name, text } of blocks) {
      if (!partials.has(name)) {
        try { partials.set(name, (await readFile(join(root, 'partials', `${name}.html`), 'utf8')).replace(/\n+$/, '')); }
        catch { problems.push(`${page}: partials/${name}.html is missing`); partials.set(name, ''); }
      }
      const values = options(text);
      const current = values.current ?? page.split('/').pop();
      const body = partials.get(name)!
        .replaceAll('{root}', prefixOf(page, values))
        .replace(/\{current:([^}]+)\}/g, (_, target: string) => (target === current ? ' aria-current="page"' : ''));
      filled.push(`${indent}<!-- include ${name}${text} -->\n${body.split('\n').map(line => (line ? indent + line : line)).join('\n')}\n${indent}<!-- /include ${name} -->`);
    }
    let after = before.replace(includeBlock, () => filled.shift()!);

    // 2. One style file
    const styles: { indent: string; text: string; list: string[] }[] = [];
    after.replace(stylesBlock, (_, indent: string, text: string, list: string) => {
      styles.push({ indent, text, list: list.split('\n').map(line => line.trim()).filter(Boolean) });
      return '';
    });
    if (styles.length > 1) problems.push(`${page}: only one <!-- styles --> block per page`);
    const links: string[] = [];
    for (const { indent, text, list } of styles) {
      const parts: string[] = [];
      for (const source of list) {
        if (!sources.has(source)) {
          try { sources.set(source, moveUrls(await readFile(join(root, source), 'utf8'), source)); }
          catch { problems.push(`${page}: ${source} is missing`); sources.set(source, ''); }
        }
        parts.push(`/* ==== ${source} ==== */\n${sources.get(source)!.trim()}\n`);
      }
      const name = page.replace(/\.html$/, '').replace(/\//g, '-');
      const content = `/* Made by npm run build from the files below, listed in ${page}. Edit those, not this file. */\n\n${parts.join('\n')}`;
      bundles.set(`${bundleFolder}/${name}.css`, content);
      const version = createHash('sha1').update(content).digest('hex').slice(0, 8);
      links.push(`${indent}<!-- styles${text}\n${list.map(source => `${indent}  ${source}`).join('\n')}\n${indent}-->\n`
        + `${indent}<link rel="stylesheet" href="${prefixOf(page, options(text))}${bundleFolder}/${name}.css?v=${version}">\n${indent}<!-- /styles -->`);
    }
    after = after.replace(stylesBlock, () => links.shift()!);

    if (after !== before) {
      changed.push(page);
      if (!checkOnly) await writeFile(file, after);
    }
  }

  // The style files themselves, and none left over from a page that is gone
  const existing = (await readdir(join(root, bundleFolder)).catch(() => [] as string[])).filter(name => name.endsWith('.css'));
  for (const [path, content] of bundles) {
    const current = await readFile(join(root, path), 'utf8').catch(() => null);
    if (current === content) continue;
    changed.push(path);
    if (!checkOnly) await writeFile(join(root, path), content);
  }
  for (const name of existing) {
    const path = `${bundleFolder}/${name}`;
    if (bundles.has(path)) continue;
    changed.push(`${path} (no page uses it)`);
    if (!checkOnly) await unlink(join(root, path));
  }
  return { changed, problems, pages: bundles.size };
}

async function run() {
  const { changed, problems, pages } = await build();
  if (problems.length) {
    console.error(`Problems:\n  ${problems.join('\n  ')}`);
    return false;
  }
  if (checkOnly && changed.length) {
    console.error(`These differ from partials/ and the style files (run npm run build:pages):\n  ${changed.join('\n  ')}`);
    return false;
  }
  console.log(changed.length ? `Updated ${changed.length}: ${changed.join(', ')}` : `All pages and their ${pages} style files are up to date.`);
  return true;
}

if (!process.argv.includes('--watch')) {
  if (!(await run())) process.exit(1);
} else {
  await run();
  let timer: NodeJS.Timeout | undefined;
  const again = (file: string | null) => {
    if (file && (file.includes('bundles') || !/\.(css|html)$/.test(file))) return;
    clearTimeout(timer);
    timer = setTimeout(() => { run().catch(error => console.error(error)); }, 150);
  };
  watch(join(root, 'css'), { recursive: true }, (_, file) => again(file));
  watch(join(root, 'partials'), (_, file) => again(file));
  watch(root, (_, file) => again(file));
  watch(join(root, 'admin'), (_, file) => again(file));
  console.log('Watching css/, partials/ and the pages. Ctrl+C to stop.');
}
