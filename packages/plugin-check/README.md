# @modue/plugin-check

Checks a plugin for the modue desktop app before you pack it: the manifest rules the modue marketplace applies
when you upload a version, and a trial start of the plugin, with every problem listed at once.

```sh
npx @modue/plugin-check .            # a package for the developer portal
npx @modue/plugin-check . --private  # a package you install yourself with "Upload plugin…"
```

Run it in the plugin's folder after the build and before `npm pack`. A plugin started from the
[template](https://github.com/modue/plugin-sdk/tree/main/template) runs it as part of `npm run package`.

## What it checks

- **`package.json`**, against the JSON Schema the marketplace publishes at
  `https://api.modue.com/api/v1/plugin-manifest-schema`. The rules are read from there at each run, so the
  checker and the marketplace cannot disagree.
- **The files**: the main file, the icon, the images, `README.md` and `CHANGELOG.md` exist, have the right
  format and size, and are in what `npm pack` would ship.
- **The main file**: it registers at least one widget and does not require `electron` or
  `@modue/plugin-types` when it runs.
- **The plugin at startup.** The checker runs the main file once against a stand-in of the SDK, with the Node
  modules that `modue.permissions` cover. A plugin that throws there is reported as a problem: for instance one
  that requires `fs` without declaring `filesystem`.
- **The rest of the rules** that a schema cannot hold: the providers under `modue.oauth`, a one-line
  `description`, and a `CHANGELOG.md` entry for the version.

It also writes `modue-contents.json` next to the main file: the widgets (with their size, category, modules and
UI), the control sets and the translations the plugin registered in that run. The file is part of the package
and describes what the plugin holds without running it. The SDK calls that return a Promise answer in that run
as on a fresh install: no secret stored, nobody signed in, no microphone, MIDI port or service found.

The marketplace has checks of its own at upload that only it can make, such as whether the version number is
new and how large the package is. [Publishing](https://github.com/modue/plugin-sdk/blob/main/docs/publishing.md#rejections-at-upload-and-how-to-fix-them)
lists every rejection.

## Run it only on code you trust

The trial start runs the plugin's main file in Node.js, with the rights of your user account. The stand-in of
the SDK is not a sandbox. Check your own plugin, or one whose code you would run anyway.

## Options

| Option | Meaning |
|---|---|
| `[folder]` | The plugin's folder. Default: the current folder. |
| `--private` | Check for a private install with the app's **Upload plugin…** and not for the developer portal. The `@modue/` scope is then refused. |
| `--schema <url or file>` | Another source of the manifest rules. Also the `MODUE_PLUGIN_SCHEMA` environment variable. |

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Ready to upload. |
| 1 | Problems, listed. |
| 2 | The check could not run, e.g. no `package.json` or the schema could not be read. |

Lines that start with `note:` are advice and do not change the exit code.

## Requirements

Node.js 20 or newer, and a network connection for the schema unless `--schema` names a file.

The rules themselves, and what each rejection means, are in
[Publishing](https://github.com/modue/plugin-sdk/blob/main/docs/publishing.md) and
[The manifest](https://github.com/modue/plugin-sdk/blob/main/docs/manifest.md).
