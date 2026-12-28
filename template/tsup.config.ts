import { defineConfig, type Options } from 'tsup';
import * as fs from 'fs';
import path from 'path';

// tsup brings esbuild: its type and its API come from tsup, so the plugin needs no dependency of its own.
type Plugin = NonNullable<Options['esbuildPlugins']>[number];

const cssInlinePlugin: Plugin = {
  name: 'css-inline',
  setup(b) {
    b.onLoad({ filter: /\.css$/ }, async (args) => {
      const css = await fs.promises.readFile(args.path, 'utf8');
      return {
        contents: `(function(){var s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s)})();`,
        loader: 'js',
      };
    });
  },
};

const uiBundleInlinePlugin: Plugin = {
  name: 'ui-bundle-inline',
  setup(b) {
    b.onResolve({ filter: /^\.\/ui-/ }, (args) => {
      const widgetName = args.path.replace('./ui-', '');
      const dir = path.resolve(args.resolveDir, '..', 'ui');
      const tsxPath = path.resolve(dir, `${widgetName}.tsx`);
      const tsPath = path.resolve(dir, `${widgetName}.ts`);
      const resolvedPath = fs.existsSync(tsxPath) ? tsxPath : tsPath;
      return { path: resolvedPath, namespace: 'ui-bundle' };
    });

    b.onLoad({ filter: /.*/, namespace: 'ui-bundle' }, async (args) => {
      const result = await b.esbuild.build({
        entryPoints: [args.path],
        bundle: true,
        format: 'cjs',
        write: false,
        minify: true,
        jsx: 'transform',
        jsxFactory: 'h',
        jsxFragment: 'Fragment',
        plugins: [cssInlinePlugin],
      });
      return {
        contents: `export default ${JSON.stringify(result.outputFiles[0].text)};`,
        loader: 'js',
      };
    });
  },
};

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs'],
  clean: true,
  dts: false,
  outDir: 'dist',
  bundle: true,
  noExternal: [/./],
  external: ['path'],
  esbuildPlugins: [uiBundleInlinePlugin],
});
