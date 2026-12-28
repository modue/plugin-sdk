// Copies the plugin template into a new folder and names the plugin.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// The published package carries its own copy of the template (pack-template.mjs); a checkout uses the repository's.
const packed = path.join(here, 'template');
export const TEMPLATE = fs.existsSync(packed) ? packed : path.join(here, '..', '..', 'template');

const LEFT_OUT = new Set(['node_modules', 'dist', 'package-lock.json', 'modue-contents.json']);

/** Copies a template folder without what a build or an install left in it. */
export function copyTemplate(from, to) {
  fs.cpSync(from, to, {
    recursive: true,
    filter: (source) => !LEFT_OUT.has(path.basename(source)) && !source.endsWith('.tgz'),
  });
}

// The marketplace's rule for `name`: an npm name, lowercase, with or without a scope.
const NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

/**
 * Creates the plugin. `target` is a folder (its name becomes the plugin's name) or a scoped name such as
 * `@yourname/weather` (the folder is then `weather`). Throws an Error with a message for the user.
 */
export function create(target, cwd = process.cwd(), template = TEMPLATE) {
  const scoped = target.startsWith('@');
  const dir = path.resolve(cwd, scoped ? target.slice(target.indexOf('/') + 1) : target);
  const name = scoped ? target : path.basename(dir);

  if (!NAME.test(name) || name.length > 214) {
    throw new Error(`"${name}" cannot be a plugin name: use lowercase letters, digits, ".", "_" and "-", e.g. weather or @yourname/weather.`);
  }
  if (name.startsWith('@modue/')) {
    throw new Error("The @modue/ scope is modue's own: use your own scope, or a name without one.");
  }
  if (fs.existsSync(dir) && fs.readdirSync(dir).length > 0) {
    throw new Error(`${dir} exists and is not empty.`);
  }

  copyTemplate(template, dir);
  // npm leaves .gitignore files out of a package, so the packed template holds it under another name
  const ignore = path.join(dir, 'gitignore');
  if (fs.existsSync(ignore)) fs.renameSync(ignore, path.join(dir, '.gitignore'));

  const manifest = path.join(dir, 'package.json');
  const text = fs.readFileSync(manifest, 'utf8');
  const named = text.replace(/"name": "[^"]*"/, `"name": ${JSON.stringify(name)}`);
  if (named === text && JSON.parse(text).name !== name) throw new Error('The template has no "name" to replace.');
  fs.writeFileSync(manifest, named);

  return { dir, name };
}
