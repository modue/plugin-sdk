# Contributing

Thank you for helping. This page says what belongs in this repository, how to work on it, and what a change
needs before it can be merged.

## What is here, and what is not

| Here | Not here |
|---|---|
| The documentation (`docs/`) | The modue desktop app and the SDK itself |
| The template and the examples | The typings: `@modue/plugin-types` is generated from the app's source |
| `@modue/plugin-check` and `@modue/create-plugin` | The marketplace and the developer portal |
| | Plugins: a plugin lives in its author's own repository |

A problem with something in the right column is still welcome as an
[issue](https://github.com/modue/plugin-sdk/issues): it reaches the people who can change it. A pull request
here cannot change it.

## Before you start

- **A small fix** (a typo, a broken link, a wrong sentence): open the pull request.
- **Anything larger** (a new page, a new check, a change to the template): open an issue first and say what
  you want to do. It saves you the work when the answer is no, or when someone is already on it.
- **A security problem**: not an issue and not a pull request. See the [security policy](SECURITY.md).

## Working on it

You need Node.js 20 or newer. There is nothing to install at the top of the repository.

| To check | Run |
|---|---|
| The documentation: links, anchors, wording | `node scripts/check-docs.mjs` |
| The checker | `cd packages/plugin-check && npm ci && npm test` |
| The create command | `cd packages/create-plugin && npm test` |
| The template or an example | In its folder: `npm install --no-save ../packages/plugin-check` (from an example: `../../packages/plugin-check`), then `npm run package` |

The last line builds the plugin with the checker of your checkout and not with the one on npm. CI runs all of
this on every pull request, and also creates a plugin with the packed create command and builds it.

To see a plugin run, install the `.tgz` in the modue app with **Settings → Plugins → Upload plugin…**.

## What a change needs

- **Documentation** says what is true of a released version of the modue app. Where a call or a rule came with
  a version, say so ("since modue 1.0.3", "since SDK 2.1") and add it to
  [Compatibility](docs/compatibility.md). A limit is stated as a limit. Nothing is promised for a later version.
- **One word for one thing**: plugin, widget, module, control set, marketplace, developer portal, the app.
- **A change to a check** comes with a test in `cli.test.mjs`.
- **A change to a package** raises the `version` in its `package.json` and adds a line to its `CHANGELOG.md`.
  `packages/create-plugin` carries a copy of `template/`, so a change to the template reaches new plugins with
  the next version of that package: raise it when the change should reach them.
- **An example** stays small: it shows a few things, builds as it is, and its README says what it shows and
  which permissions it declares.

## Releases

Maintainers merge to `main`. A package whose version is not on npm is then published by the
[Publish workflow](.github/workflows/publish.yml), with npm's trusted publishing and no stored token. The first
version of a new package is published by hand.

## Licence

By contributing you agree that your contribution is under the [ISC licence](LICENSE) of this repository.
