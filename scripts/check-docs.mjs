#!/usr/bin/env node
// Checks the Markdown of this repository: every relative link leads to a file, every #anchor to a heading,
// and no page holds a word that does not belong in public documentation. Run: node scripts/check-docs.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', 'dist', '.git']);
const SKIP_PATHS = new Set(['packages/create-plugin/template']); // a copy made while packing

// Words that do not belong on a public page: placeholders, promises about a later version, internal terms
const WORDS = /\b(TODO|FIXME|TBD|coming soon|not yet|planned|roadmap|backend|monorepo|staging)\b/i;

const pages = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    const rel = path.relative(root, file).replaceAll(path.sep, '/');
    if (SKIP.has(entry.name) || SKIP_PATHS.has(rel)) continue;
    if (entry.isDirectory()) walk(file);
    else if (entry.name.endsWith('.md')) pages.push(file);
  }
})(root);

/** The text of a page without its code blocks, which hold no links and no headings. */
const prose = (text) => text.replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, (block) => block.replace(/[^\n]/g, ''));

/** The anchors GitHub gives the headings of a page. */
function anchors(text) {
  const seen = new Map();
  const found = new Set();
  for (const [, title] of prose(text).matchAll(/^#{1,6}\s+(.+?)\s*#*$/gm)) {
    const plain = title.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '').replace(/\\(.)/g, '$1');
    const slug = plain.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    found.add(count ? `${slug}-${count}` : slug);
  }
  return found;
}

const anchorsOf = new Map();
const problems = [];

for (const page of pages) {
  const name = path.relative(root, page).replaceAll(path.sep, '/');
  const text = fs.readFileSync(page, 'utf8');
  const lines = prose(text).split('\n');

  lines.forEach((line, index) => {
    const at = `${name}:${index + 1}`;
    const word = line.match(WORDS);
    if (word) problems.push(`${at}: "${word[0]}" does not belong in public documentation`);

    for (const [, target] of line.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:)/.test(target)) continue;
      const [file, anchor] = target.split('#');
      const linked = file ? path.resolve(path.dirname(page), decodeURIComponent(file)) : page;
      if (!linked.startsWith(root) || !fs.existsSync(linked)) {
        problems.push(`${at}: ${target} leads to no file`);
        continue;
      }
      if (anchor === undefined || !linked.endsWith('.md')) continue;
      if (!anchorsOf.has(linked)) anchorsOf.set(linked, anchors(fs.readFileSync(linked, 'utf8')));
      if (!anchorsOf.get(linked).has(anchor)) problems.push(`${at}: ${target} leads to no heading`);
    }
  });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) in ${pages.length} pages`);
  process.exit(1);
}
console.log(`OK: ${pages.length} pages, every link and anchor leads somewhere`);
