# modue plugin SDK

[![CI](https://github.com/modue/plugin-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/modue/plugin-sdk/actions/workflows/ci.yml)
[![@modue/plugin-types](https://img.shields.io/npm/v/%40modue%2Fplugin-types?label=%40modue%2Fplugin-types)](https://www.npmjs.com/package/@modue/plugin-types)
[![@modue/plugin-check](https://img.shields.io/npm/v/%40modue%2Fplugin-check?label=%40modue%2Fplugin-check)](https://www.npmjs.com/package/@modue/plugin-check)
[![@modue/create-plugin](https://img.shields.io/npm/v/%40modue%2Fcreate-plugin?label=%40modue%2Fcreate-plugin)](https://www.npmjs.com/package/@modue/create-plugin)
[![Licence: ISC](https://img.shields.io/badge/licence-ISC-blue)](LICENSE)

Everything needed to write a plugin for the [modue](https://www.modue.com) desktop app: the documentation, a
template, examples, and the checker that tells you whether the marketplace will accept a package.

A plugin is one JavaScript file that registers **widgets**: what a key, a slider, a knob or a display of a modue
module does. The file runs inside the app, in a sandbox, and talks to the app through the plugin SDK. A display
widget draws its own picture with a small UI bundle.

```ts
import type { PluginStartup } from '@modue/plugin-types';

const plugin: PluginStartup = (configuration, store, log) => {
  configuration
    .registerKey({ name: 'hello' })
    .registerOnKeyUpHandler((instance) => log.info('pressed', instance.id));
};

export = plugin;
```

## Requirements

- The modue desktop app, 1.0.0 or newer
- Node.js 20 or newer

## Quick start

```sh
npm create @modue/plugin my-plugin
cd my-plugin
npm install
npm run package
```

The last command checks the types, builds the plugin, runs the checker and writes `my-plugin-0.1.0.tgz`. In the
app, **Settings → Plugins → Upload plugin…** installs that file for you alone: nobody reviews it and nobody
else sees it. [Getting started](docs/getting-started.md) explains each step.

## Documentation

| | |
|---|---|
| [Getting started](docs/getting-started.md) | From nothing to a plugin running in your app. |
| [Plugin environment](docs/plugin-environment.md) | The sandbox, how long a plugin lives, the limits. |
| [Display widgets](docs/display-widgets.md) | Drawing on a module's screen. |
| [Permissions](docs/permissions.md) | What a plugin may do, who decides it and what the app enforces. |
| [API reference](docs/api-reference.md) | The SDK calls, their parameters and the systems they work on. |
| [The manifest](docs/manifest.md) | Every field of `package.json`. |
| [Publishing](docs/publishing.md) | The developer portal, review, versions and betas, and what each rejection means. |
| [Compatibility](docs/compatibility.md) | Which app version offers which SDK version, and what changed. |
| [Using plugins](docs/using-plugins.md) | For people who install plugins: where they come from and what they are allowed to do. |

## In this repository

| Path | What it is |
|---|---|
| [`docs/`](docs) | The documentation. |
| [`template/`](template) | A working plugin: one display widget with its own UI, and one key. `npm create @modue/plugin` copies it. |
| [`examples/`](examples) | Small plugins that each show a few things, ready to build and install. |
| [`packages/plugin-check/`](packages/plugin-check) | The checker. |
| [`packages/create-plugin/`](packages/create-plugin) | The command behind `npm create @modue/plugin`. |

## Packages

| Package | What it is |
|---|---|
| [`@modue/plugin-types`](https://www.npmjs.com/package/@modue/plugin-types) | TypeScript typings of the SDK. Its major and minor are the SDK version: `2.2.x` describes SDK 2.2. |
| [`@modue/plugin-check`](https://www.npmjs.com/package/@modue/plugin-check) | `npx @modue/plugin-check .` checks a built plugin against the marketplace's rules before you pack it. |
| [`@modue/create-plugin`](https://www.npmjs.com/package/@modue/create-plugin) | `npm create @modue/plugin <name>` starts a plugin from the template. |

## Publishing a plugin

A plugin for other people goes through the marketplace: you upload the package in the developer portal, modue
reviews every version, and an accepted version appears in the app's Store exactly as you uploaded it.
[Publishing](docs/publishing.md) has the rules.

Uploading needs the developer role on your modue account: write to `contact@modue.com` from the account's email
address ([Getting a developer account](docs/publishing.md#getting-a-developer-account)).

## Questions and problems

- **The documentation, the template, the checker:** open an [issue](https://github.com/modue/plugin-sdk/issues).
  For a plugin that misbehaves in the app, attach its log file
  ([where it is](docs/using-plugins.md#find-a-plugins-log)).
- **A security problem:** do not open an issue. See the [security policy](SECURITY.md).
- **The modue app or a module:** `support@modue.com`.

Changes are welcome: see [Contributing](CONTRIBUTING.md).

## Licence

ISC, see [LICENSE](LICENSE). It covers this repository: the documentation, the template, the examples and the
tools. Your plugin is yours, under the licence you choose.
