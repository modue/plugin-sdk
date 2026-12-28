#!/usr/bin/env node
// Checks a modue plugin package against the marketplace's rules before upload.
// Usage: plugin-check [plugin-dir] [--private] [--schema <url or file>]
//   --private  check for the desktop app's "Upload plugin" (private install)
//              instead of the developer portal: the @modue/ scope is then forbidden.
//   --schema   where the manifest rules come from: the marketplace's JSON Schema of package.json.
//              Default: $MODUE_PLUGIN_SCHEMA, then the schema the marketplace publishes.
// Exit code 0 = ready to upload, 1 = problems listed, 2 = could not run.
import { execSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv/dist/2020.js';

/** Written next to the main file: what the plugin registers at startup (record.mjs). */
const CONTENTS_FILE = 'modue-contents.json';

const args = process.argv.slice(2);
const isPrivate = args.includes('--private');
const schemaAt = args.indexOf('--schema');
const schemaSource = (schemaAt >= 0 ? args.splice(schemaAt, 2)[1] : undefined)
  ?? process.env.MODUE_PLUGIN_SCHEMA
  ?? 'https://api.modue.com/api/v1/plugin-manifest-schema';
const dir = path.resolve(args.find((a) => !a.startsWith('--')) ?? '.');
const problems = [];
const notes = [];
const problem = (m) => problems.push(m);

const pkgPath = path.join(dir, 'package.json');
if (!fs.existsSync(pkgPath)) {
  console.error(`No package.json in ${dir}`);
  process.exit(2);
}
let pkg;
try {
  pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
} catch (e) {
  console.error(`package.json is not valid JSON: ${e.message}`);
  process.exit(2);
}

// --- package.json fields: the marketplace's schema is the one source of the manifest rules ---
let manifestSchema;
try {
  if (/^https?:/.test(schemaSource)) {
    const response = await fetch(schemaSource);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    manifestSchema = await response.json();
  } else manifestSchema = JSON.parse(fs.readFileSync(schemaSource, 'utf8'));
} catch (e) {
  console.error(`Could not read the manifest schema from ${schemaSource}: ${e.message}`);
  process.exit(2);
}
const validate = new Ajv({ allErrors: true, strict: false, verbose: true }).compile(manifestSchema);
if (!validate(pkg)) {
  for (const e of validate.errors) {
    const field = e.instancePath.slice(1).replaceAll('/', '.');
    const value = e.keyword === 'required' ? '' : ` (got ${JSON.stringify(e.data)?.slice(0, 80)})`;
    problem(`${field ? `${field} ` : ''}${e.message}${value}`);
  }
}
const name = pkg.name ?? '';
if (isPrivate && name.startsWith('@modue/')) problem('private plugins may not use the reserved @modue/ scope; use your own scope, e.g. @yourname/<plugin>');
if (pkg.description?.includes('\n')) problem('description must be one line');
if (pkg.type && pkg.type !== 'commonjs') problem(`type should be "commonjs" (the app loads the main file with require); got "${pkg.type}"`);
if (!pkg.modue?.sdk) notes.push('modue.sdk is recommended, e.g. "2.0"');
if ((pkg.modue?.permissions ?? []).includes('microphone')) {
  problem('modue.permissions must not list "microphone": it is not a manifest permission (the app\'s privacy switch controls it); remove it and say in README.md that the plugin records audio');
}

// --- modue.oauth (docs/api-reference.md, Sign-in with OAuth; the app checks it only at sign-in) ---
const oauth = pkg.modue?.oauth;
if (oauth !== undefined) {
  if (!oauth || typeof oauth !== 'object' || Array.isArray(oauth)) problem('modue.oauth must be an object of providers by key');
  else {
    const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };
    const isLoopback = (u) => {
      try { const x = new URL(u); return x.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(x.hostname) && !x.search && !x.hash; } catch { return false; }
    };
    const reserved = ['response_type', 'client_id', 'redirect_uri', 'scope', 'state', 'code_challenge', 'code_challenge_method'];
    for (const [key, p] of Object.entries(oauth)) {
      const at = `modue.oauth.${key}`;
      if (!/^[a-z0-9][a-z0-9_-]{0,39}$/.test(key)) problem(`${at}: the key must be lowercase letters, digits, "-" or "_" (at most 40)`);
      if (!p || typeof p !== 'object') { problem(`${at} must be an object`); continue; }
      if (!['device_code', 'auth_code_pkce'].includes(p.flow)) problem(`${at}.flow must be "device_code" or "auth_code_pkce"`);
      if (typeof p.clientId !== 'string' || !p.clientId || p.clientId.length > 256) problem(`${at}.clientId must be the client ID of your application at the provider`);
      if (p.name !== undefined && (typeof p.name !== 'string' || !p.name || p.name.length > 40)) problem(`${at}.name must be 1-40 characters`);
      const flowUrl = { device_code: 'deviceAuthorizationUrl', auth_code_pkce: 'authorizationUrl' }[p.flow];
      const urls = flowUrl ? ['tokenUrl', flowUrl] : ['tokenUrl'];
      for (const f of urls) if (!isHttps(p[f])) problem(`${at}.${f} must be an https URL`);
      if (p.revokeUrl !== undefined && !isHttps(p.revokeUrl)) problem(`${at}.revokeUrl must be an https URL`);
      if (p.scopes !== undefined && (!Array.isArray(p.scopes) || p.scopes.length > 50 || !p.scopes.every((s) => typeof s === 'string' && /^[A-Za-z0-9:._\-/]{1,256}$/.test(s)))) {
        problem(`${at}.scopes must be a list of at most 50 scopes without spaces`);
      }
      if (p.flow === 'auth_code_pkce') {
        if (p.redirectUri !== undefined && !isLoopback(p.redirectUri)) problem(`${at}.redirectUri must be a loopback URL, e.g. "http://127.0.0.1:8888/callback"`);
        const params = p.authorizationParams ?? {};
        const bad = Object.keys(params).filter((k) => reserved.includes(k));
        if (bad.length) problem(`${at}.authorizationParams must not set ${bad.join(', ')}`);
      }
      const u = p.userInfo;
      if (u !== undefined) {
        if (!u || !isHttps(u.url)) problem(`${at}.userInfo.url must be an https URL`);
        if (!u || typeof u.idField !== 'string' || !u.idField) problem(`${at}.userInfo.idField must be the dot path of the user ID, e.g. "id"`);
        if (u?.revalidateMinutes !== undefined && !(Number.isInteger(u.revalidateMinutes) && u.revalidateMinutes >= 5 && u.revalidateMinutes <= 1440)) {
          problem(`${at}.userInfo.revalidateMinutes must be a whole number from 5 to 1440`);
        }
      }
      if (p.clientSecret !== undefined) notes.push(`${at}.clientSecret ships in the package and anyone can read it: keep it only for providers whose installed-app secret is not confidential (Google "Desktop app")`);
    }
    if (!(pkg.modue?.permissions ?? []).includes('network')) notes.push('modue.oauth is declared: also declare "network" in modue.permissions, the plugin calls the provider\'s API');
  }
}

// --- files on disk ---
const rel = (p) => path.join(dir, p);
const insidePackage = (p) => typeof p === 'string' && !path.isAbsolute(p) && !p.split(/[\\/]/).includes('..');
if (pkg.main) {
  if (!insidePackage(pkg.main)) problem(`main must be a relative path inside the package (got "${pkg.main}")`);
  else if (!fs.existsSync(rel(pkg.main))) problem(`main file ${pkg.main} does not exist: run the build first`);
}
const imageMagic = (file) => {
  const b = fs.readFileSync(file).subarray(0, 12);
  if (b[0] === 0x89 && b[1] === 0x50) return 'png';
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpeg';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
};
const checkImage = (field, p, maxMb) => {
  if (!p) return;
  if (!insidePackage(p)) return problem(`${field} must be a relative path inside the package (got "${p}")`);
  const file = rel(p);
  if (!fs.existsSync(file)) return problem(`${field} file ${p} does not exist (paths are case-sensitive)`);
  if (!imageMagic(file)) return problem(`${field} file ${p} must be a PNG, JPEG or WebP image (SVG and GIF are refused)`);
  if (fs.statSync(file).size > maxMb * 1024 * 1024) problem(`${field} file ${p} must be at most ${maxMb} MB`);
};
checkImage('icon', pkg.icon, 1);
checkImage('modue.mainImage', pkg.modue?.mainImage, 5);
const shots = pkg.modue?.screenshots ?? [];
shots.forEach((s, i) => checkImage(`modue.screenshots.${i}`, s, 5));
if (new Set(shots).size !== shots.length) problem('modue.screenshots must not list the same file twice');
for (const doc of ['README.md', 'CHANGELOG.md']) {
  if (!fs.existsSync(rel(doc))) problem(`${doc} is missing`);
}
if (fs.existsSync(rel('CHANGELOG.md')) && pkg.version && !fs.readFileSync(rel('CHANGELOG.md'), 'utf8').includes(pkg.version)) {
  problem(`CHANGELOG.md has no entry for version ${pkg.version}`);
}

// --- the registrations, recorded: what the plugin holds, written next to the main file ---
const contentsPath = pkg.main && insidePackage(pkg.main) ? path.join(path.dirname(rel(pkg.main)), CONTENTS_FILE) : undefined;
if (contentsPath && fs.existsSync(rel(pkg.main))) {
  const run = spawnSync(process.execPath, [fileURLToPath(new URL('./record.mjs', import.meta.url)), rel(pkg.main), contentsPath], {
    cwd: dir, encoding: 'utf8', timeout: 30_000,
    // modue's own plugins have every Node module in the app; any other gets those of its permissions (record.mjs)
    env: { ...process.env, MODUE_PLUGIN_PERMISSIONS: name.startsWith('@modue/') ? '*' : (pkg.modue?.permissions ?? []).join(',') },
  });
  if (run.status !== 0) {
    problem(`could not run ${pkg.main} to record its widgets and control sets: ${(run.stderr || run.error?.message || `exit ${run.status}`).trim().split('\n')[0]}`);
  } else {
    const contents = JSON.parse(fs.readFileSync(contentsPath, 'utf8'));
    const sets = Object.values(contents.widgetGroups).reduce((n, groups) => n + groups.length, 0);
    notes.push(`wrote ${path.relative(dir, contentsPath).replace(/\\/g, '/')}: ${contents.widgets.length} widget(s), ${sets} control set(s), translations in ${Object.keys(contents.i18n).join(', ') || 'no language'}`);
  }
}

// --- what npm pack would ship (docs/publishing.md, Building and packing) ---
try {
  const out = execSync('npm pack --dry-run --json --ignore-scripts', { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const files = JSON.parse(out)[0].files.map((f) => f.path.replace(/\\/g, '/'));
  const must = ['package.json', 'README.md', 'CHANGELOG.md', pkg.main, pkg.icon, pkg.modue?.mainImage, ...shots, contentsPath && fs.existsSync(contentsPath) && path.relative(dir, contentsPath)]
    .filter(Boolean)
    .map((p) => p.replace(/\\/g, '/'));
  for (const m of must) {
    if (!files.includes(m)) problem(`npm pack would not include ${m}: add its folder to "files" in package.json`);
  }
  const suspicious = files.filter((f) => /^(src|tests?|node_modules|\.git|\.github)\//.test(f) || /\.(test|spec)\.[cm]?[jt]s$/.test(f) || /tsconfig|tsup\.config|\.eslintrc|\.env/.test(f));
  if (suspicious.length) notes.push(`npm pack would also ship ${suspicious.length} file(s) the marketplace does not need (sources, tests, configs): ${suspicious.slice(0, 5).join(', ')}${suspicious.length > 5 ? ', ...' : ''}. Tighten "files".`);
} catch (e) {
  notes.push(`could not run "npm pack --dry-run" (${e.message.split('\n')[0]}); file inclusion not checked`);
}

// --- what the marketplace derives from the code (docs/publishing.md) ---
if (pkg.main && fs.existsSync(rel(pkg.main))) {
  const src = fs.readFileSync(rel(pkg.main), 'utf8');
  const widgets = [...src.matchAll(/\.register(Key|Knob|Slider|Display|LedCluster)\(/g)].map((m) => m[1]);
  const groups = [...src.matchAll(/\.register(LedKeyLedGroup|LedSlideLedGroup|LedKnobKeyGroup)\(/g)].map((m) => m[1]);
  if (widgets.length + groups.length === 0) problem('the main file has no configuration.register<Widget>(...) call: the plugin could not be assigned to any control');
  else {
    const count = (xs) => Object.entries(xs.reduce((a, x) => ((a[x] = (a[x] ?? 0) + 1), a), {})).map(([k, v]) => `${k}×${v}`).join(', ');
    notes.push(`widgets found in ${pkg.main}: ${count(widgets) || 'none'}${groups.length ? `; groups: ${count(groups)}` : ''}`);
  }
  if (/\bregisterDisplay\(/.test(src) && !/\.(setUI|addLayer)\(/.test(src)) notes.push('registerDisplay without setUI or addLayer: the display widget has nothing to draw');
  if (/require\(["'](electron|@modue\/plugin-types)["']\)/.test(src)) problem('the main file requires electron or @modue/plugin-types at runtime; those are not available to plugins');
}

// --- report ---
const target = isPrivate ? 'the desktop app "Upload plugin" (private install)' : 'the developer portal';
for (const n of notes) console.log(`note: ${n}`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s) before uploading to ${target}:`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log(`\nOK: ${name}@${pkg.version} passes the checks for ${target}. Pack with: npm pack`);
