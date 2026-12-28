# @modue/create-plugin

Starts a plugin for the modue desktop app from the template of the
[modue plugin SDK](https://github.com/modue/plugin-sdk).

```sh
npm create @modue/plugin my-plugin
cd my-plugin
npm install
npm run package
```

The first command creates the folder `my-plugin` with a working plugin in it: one display widget with its own
UI, one key, the build and the checker. The folder's name becomes the plugin's `name` in `package.json`. To
start with a scoped name, give the name instead: `npm create @modue/plugin @yourname/weather` creates the
folder `weather`.

`npm run package` builds the plugin and writes a `.tgz` file. In the app, **Settings → Plugins → Upload
plugin…** installs it for you alone.

What comes next is in [Getting started](https://github.com/modue/plugin-sdk/blob/main/docs/getting-started.md).

## What it refuses

- A folder that exists and is not empty.
- A name that is not a lowercase npm package name.
- A name in the `@modue/` scope, which is modue's own.

It needs Node.js 20 or newer, has no dependencies and makes no network request: the template is part of the
package.
