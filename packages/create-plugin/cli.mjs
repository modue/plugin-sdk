#!/usr/bin/env node
// npm create @modue/plugin <folder | @scope/name>
import path from 'node:path';
import { create } from './index.mjs';

const target = process.argv[2];
if (!target || target.startsWith('-')) {
  console.error('Usage: npm create @modue/plugin <folder>\n   or: npm create @modue/plugin @yourname/<name>');
  process.exit(2);
}

try {
  const { dir, name } = create(target);
  const folder = path.relative(process.cwd(), dir) || '.';
  console.log(`Created the plugin ${name} in ${dir}

  cd ${folder}
  npm install
  npm run package

Then, in the modue app: Settings → Plugins → Upload plugin…, and choose the .tgz file.
Documentation: https://github.com/modue/plugin-sdk`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
