// The checker against the marketplace's schema: a plugin that is ready, and one that is not.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

// A copy of what https://api.modue.com/api/v1/plugin-manifest-schema serves, so the tests need no network
const here = path.dirname(fileURLToPath(import.meta.url)); // import.meta.dirname needs Node 20.11
const schema = process.env.MODUE_PLUGIN_SCHEMA ?? path.join(here, 'schema.fixture.json');
const cli = path.join(here, 'cli.mjs');

function check(manifest, main = 'module.exports = (c) => c.registerKey({ name: "a" })') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'plugin-check-'));
  fs.mkdirSync(path.join(dir, 'dist'));
  fs.writeFileSync(path.join(dir, 'dist/index.js'), main);
  fs.writeFileSync(path.join(dir, 'icon.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  fs.writeFileSync(path.join(dir, 'README.md'), '# test');
  fs.writeFileSync(path.join(dir, 'CHANGELOG.md'), '## 1.0.0-beta.1');
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify({ name: '@modue/test', displayName: 'Test', version: '1.0.0-beta.1', main: 'dist/index.js', icon: 'icon.png', files: ['dist', 'icon.png', 'CHANGELOG.md'], ...manifest }),
  );
  const run = spawnSync(process.execPath, [cli, dir, '--schema', schema], { encoding: 'utf8' });
  const contentsFile = path.join(dir, 'dist/modue-contents.json');
  run.contents = fs.existsSync(contentsFile) ? JSON.parse(fs.readFileSync(contentsFile, 'utf8')) : undefined;
  fs.rmSync(dir, { recursive: true });
  return run;
}

test('a complete beta package passes', () => {
  const run = check({});
  assert.equal(run.status, 0, run.stdout + run.stderr);
});

test('the registrations are recorded next to the main file', () => {
  const run = check({});
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /wrote dist\/modue-contents\.json: 1 widget\(s\), 0 control set\(s\)/);
  assert.deepEqual(run.contents, {
    widgets: [{ name: 'a', widgetType: 'key' }],
    widgetGroups: { ledKeyLedGroups: [], ledSlideLedGroups: [], ledKnobKeyGroups: [] },
    i18n: {},
  });
});

test('the SDK calls that return a Promise answer as on a fresh install', () => {
  const run = check(
    {},
    `module.exports = async (c) => {
      const secrets = c.useSecrets();
      await secrets.isAvailable().then((a) => { if (!a.available) throw new Error('secrets'); });
      if ((await secrets.get('token')) !== undefined) throw new Error('token');
      const [account] = await c.useAuth().listAccounts('provider');
      if (account !== undefined) throw new Error('account');
      await c.useSystemNotifications().subscribe({}, () => {}).then((subscription) => subscription.stop());
      c.registerKey({ name: 'a' });
    }`,
  );
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.deepEqual(run.contents.widgets, [{ name: 'a', widgetType: 'key' }]);
});

test('a main file that cannot run is a problem', () => {
  const run = check({}, 'module.exports = () => { throw new Error("boom") }');
  assert.equal(run.status, 1, run.stdout + run.stderr);
  assert.match(run.stdout, /could not run dist\/index\.js .*boom/);
});

test('devMode, a dependency and an unknown permission are each reported', () => {
  const run = check({ devMode: true, dependencies: { ajv: '1' }, modue: { permissions: ['camera'] } });
  assert.equal(run.status, 1, run.stdout + run.stderr);
  for (const field of ['devMode', 'dependencies', 'modue.permissions.0']) assert.match(run.stdout, new RegExp(`- ${field} `));
});

test('outside @modue/ a Node module needs its permission, as in the app; a guarded require does not fail', () => {
  const key = 'module.exports = (c) => c.registerKey({ name: "a" })';
  const files = `const fs = require("node:fs"); require("os"); ${key}`;
  const undeclared = check({ name: '@acme/test' }, files);
  assert.equal(undeclared.status, 1, undeclared.stdout + undeclared.stderr);
  assert.match(undeclared.stdout, /could not run dist\/index\.js .*Module "fs" needs the filesystem permission/);

  assert.equal(check({ name: '@acme/test', modue: { permissions: ['filesystem'] } }, files).status, 0);
  assert.match(check({ name: '@acme/test', modue: { permissions: ['filesystem'] } }, `require("child_process"); ${key}`).stdout, /needs the childProcess permission/);
  assert.match(check({ name: '@acme/test' }, `require("net"); ${key}`).stdout, /Module "net" is not available to plugins/);
  assert.equal(check({ name: '@acme/test' }, `try { require("fs") } catch {} require("path"); ${key}`).status, 0, 'guarded, and a built-in every plugin has');
  assert.equal(check({}, `require("fs"); require("net"); ${key}`).status, 0, 'modue\'s own plugins have every module');
});
