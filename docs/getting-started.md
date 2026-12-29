# Getting started

From nothing to a plugin running in your modue app. You need the modue desktop app, 1.0.0 or newer, and
Node.js 20 or newer.

A plugin registers **widgets**, and the user puts a widget on a part of a module:

| Module | What a widget can drive |
|---|---|
| One | A touch display. |
| Slide | A motor slider, its display and its LEDs. |
| Click | Keys and their LEDs. |
| Spin | Knobs, the key in each knob, and their LEDs. |

## 1. Create the plugin

```sh
npm create @modue/plugin my-plugin
cd my-plugin
npm install
```

This copies the [template](../template) of this repository into a new folder `my-plugin` and writes the
folder's name into `package.json`. Open `package.json` and set:

| Field | To |
|---|---|
| `name` | Your plugin's id: a lowercase npm name, e.g. `weather` or `@yourname/weather`. Not in the `@modue/` scope, which is modue's own. It cannot be changed once a version is published. |
| `displayName`, `description` | What people see in the app. |
| `version` | `0.1.0` is fine to start. Every upload needs a new version. |

## 2. What is in it

| File | What it is |
|---|---|
| `src/index.ts` | The plugin: the function the app calls at startup. It registers one display widget and one key. |
| `ui/example.tsx`, `ui/example.css` | The picture of the display widget: `mount(root, emit)` returns `update(props)`. JSX here is not React: `h`, `render` and `Fragment` come from the app. |
| `tsup.config.ts` | The build. It makes one CommonJS file, `dist/index.js`, with everything bundled in, and turns each `ui/<name>.tsx` into a string that `src/index.ts` imports as `./ui-<name>`. |
| `types/ui-bundles.d.ts` | One line per `./ui-<name>` import, so TypeScript knows it. |
| `assets/icon.png` | The plugin's icon. Replace it: PNG, JPEG or WebP, at most 1 MB. |
| `README.md`, `CHANGELOG.md` | Required in the package. The README is the plugin's description in the marketplace. |

A plugin may not have `dependencies`: nothing is installed with it. Put what you use in `devDependencies` and
the build bundles it into `dist/index.js`.

## 3. Build, check, pack

```sh
npm run package
```

This runs the type check, the build, `plugin-check` and `npm pack`, and leaves a `.tgz` file in the folder: that
file is the plugin. [`plugin-check`](../packages/plugin-check) applies the marketplace's manifest rules and
loads the built plugin once, so most reasons for a refusal show up here and not at upload.
[Publishing](publishing.md#rejections-at-upload-and-how-to-fix-them) lists them all.

To check a package you only want to use yourself, run `npx @modue/plugin-check . --private`.

## 4. Install it in your app

In the app: **Settings → Plugins → Upload plugin…**, and choose the `.tgz`. The plugin is
installed for you alone, as a private plugin; nobody reviews it and nobody else sees it. Its widgets appear in
the editor like those of any other plugin.

A widget needs its module: a key widget a Click or a Spin, a display widget a One or a Slide.

To update it, raise `version`, run `npm run package` again and upload the new file.

## 5. Read the log

`log.info(…)`, `log.warn(…)` and `log.error(…)` write to the plugin's log file, as does an error that stops the
plugin. `console.log` is not shown anywhere: use `log`.

The file is `pluginLogs/<name>.log` in the app's data folder; the full path on each system is in
[Using plugins](using-plugins.md#find-a-plugins-log).

## 6. What a plugin can and cannot do

A plugin's main file runs in a sandbox, not in Node.js. [Plugin environment](plugin-environment.md) has the full list; the
points that surprise people:

- **One call may run for 2 seconds.** Wait for I/O with `await`, never in a loop.
- **The plugin is stopped when none of its widgets is in use** and started again when one is needed. Keep what
  must last in `store`, not in variables.
- **`fetch` and `WebSocket` work.** Declare `network` in `modue.permissions`.
- **Files and processes need a permission the user grants,** since modue 1.0.3. `require('fs')` needs
  `filesystem` and `require('child_process')` needs `childProcess` in `modue.permissions`, and the app asks
  the user before the plugin first starts ([Permissions](permissions.md#files-and-programs)). In older
  versions a plugin cannot require them. Ask for them only when no SDK call does the job.
- **No native addons, no ES modules,** no `net`, `dgram` or `worker_threads`.

The [examples](../examples) show the usual patterns: state that survives a restart, a setting, a timer and a
network request.

## 7. Publish it

When the plugin is ready for other people, see [Publishing](publishing.md); it starts with
[getting a developer account](publishing.md#getting-a-developer-account).
