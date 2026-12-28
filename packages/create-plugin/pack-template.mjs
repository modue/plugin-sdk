// prepack: puts a copy of the repository's template into this package. postpack (--clean): removes it again,
// so a checkout always creates plugins from the repository's template.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyTemplate } from './index.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const copy = path.join(here, 'template');

fs.rmSync(copy, { recursive: true, force: true });
if (!process.argv.includes('--clean')) {
  copyTemplate(path.join(here, '..', '..', 'template'), copy);
  // npm leaves .gitignore files out of a package: create() gives the file its name back
  fs.renameSync(path.join(copy, '.gitignore'), path.join(copy, 'gitignore'));
}
