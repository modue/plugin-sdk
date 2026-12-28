// create(): what a new plugin folder holds, and what is refused.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { create } from './index.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'create-plugin-'));
const manifest = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));

test('a folder name becomes the plugin name', () => {
  const cwd = tmp();
  const { dir, name } = create('weather', cwd);
  assert.equal(name, 'weather');
  assert.equal(dir, path.join(cwd, 'weather'));
  assert.equal(manifest(dir).name, 'weather');
  for (const file of ['.gitignore', 'src/index.ts', 'ui/example.tsx', 'assets/icon.png', 'README.md', 'CHANGELOG.md']) {
    assert.ok(fs.existsSync(path.join(dir, file)), `${file} is missing`);
  }
  for (const file of ['node_modules', 'dist', 'gitignore']) {
    assert.ok(!fs.existsSync(path.join(dir, file)), `${file} was copied`);
  }
});

test('a scoped name gets the folder of its last part', () => {
  const cwd = tmp();
  const { dir } = create('@yourname/weather', cwd);
  assert.equal(dir, path.join(cwd, 'weather'));
  assert.equal(manifest(dir).name, '@yourname/weather');
});

test('an empty folder that exists is used', () => {
  const cwd = tmp();
  fs.mkdirSync(path.join(cwd, 'weather'));
  assert.equal(manifest(create('weather', cwd).dir).name, 'weather');
});

test('a packed template gets its .gitignore back', () => {
  const cwd = tmp();
  const packed = path.join(cwd, 'packed');
  fs.mkdirSync(packed);
  fs.writeFileSync(path.join(packed, 'gitignore'), 'dist\n');
  fs.writeFileSync(path.join(packed, 'package.json'), '{\n  "name": "my-plugin"\n}\n');
  const { dir } = create('weather', cwd, packed);
  assert.equal(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), 'dist\n');
  assert.ok(!fs.existsSync(path.join(dir, 'gitignore')));
});

test('names the marketplace would refuse are refused', () => {
  const cwd = tmp();
  assert.throws(() => create('My Plugin', cwd), /cannot be a plugin name/);
  assert.throws(() => create('@yourname', cwd), /cannot be a plugin name/);
  assert.throws(() => create('@modue/weather', cwd), /modue's own/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test('a folder that is not empty is left alone', () => {
  const cwd = tmp();
  fs.mkdirSync(path.join(cwd, 'weather'));
  fs.writeFileSync(path.join(cwd, 'weather', 'notes.txt'), 'mine');
  assert.throws(() => create('weather', cwd), /not empty/);
  assert.deepEqual(fs.readdirSync(path.join(cwd, 'weather')), ['notes.txt']);
});
