# The manifest

A plugin's manifest is its `package.json`: the normal npm fields, and a `modue` section. The app reads it when
it loads the plugin, and the marketplace reads it when you upload a version.

The rules are also published as a JSON Schema, generated from the code that validates uploads, so the two
cannot disagree:

```
https://api.modue.com/api/v1/plugin-manifest-schema
```

Add `"$schema": "https://api.modue.com/api/v1/plugin-manifest-schema"` to your `package.json` and an editor
validates it and completes the fields as you type. [`plugin-check`](../packages/plugin-check) applies the same
schema from the command line.

## Fields

The app loads a package that has `name`, `version` and `main` and breaks none of the rules below. The
marketplace requires more: the second column says what an upload needs.

| Field | For an upload | Rule |
|---|---|---|
| `name` | required | An npm package name, scoped or not: `@<scope>/<name>` or `<name>`; lowercase letters, digits, `.`, `_`, `-`. The `@modue/` scope is modue's own: a new name in it is refused. This is the package id: unique, never reused, also after deletion. The first accepted upload claims it for your account. |
| `version` | required | `major.minor.patch` for a stable release, e.g. `1.4.0`; `major.minor.patch-beta.N` for a beta, e.g. `1.4.0-beta.1` ([Review rules](publishing.md#review-rules)). No other pre-release tags (`-rc.1`, `-alpha.1`) and no build tags. Every upload is a new version, and a version number can be used only once. The highest active stable version is the one users get. |
| `displayName` | required | The name shown in the app and the marketplace, e.g. `Weather`. Up to 200 characters; trimmed. |
| `description` | optional | The short description shown in lists: one line, up to 500 characters. The long description is `README.md`. |
| `keywords` | optional | Tags: free labels for search, e.g. `["music", "productivity"]`. Stored lowercase, without duplicates; no special meaning. |
| `main` | required | Path of the built plugin, e.g. `dist/index.js`: one bundled CommonJS file ([The main file](publishing.md#the-main-file)). Over 5 MB the app logs a warning; over 50 MB it refuses the plugin. A UI bundle built into the file counts too. |
| `type` | optional | `"commonjs"`, or absent. An SDK 2 plugin with `"type": "module"` and a `.js` main is an ES module and is refused, as is any `.mjs` main. |
| `icon` | required | Path of the icon inside the package, e.g. `assets/icon.png`: PNG, JPEG or WebP, at most 1 MB. |
| `modue.sdk` | recommended | The SDK version the plugin needs, `major.minor`: the lowest one that has everything the plugin uses, e.g. `"2.0"`. The newest is `"2.2"`. An app that offers only an older minor does not run the plugin and tells the user to update the app. Without the field the plugin runs as SDK 1.0 ([Compatibility](compatibility.md)). |
| `modue.permissions` | if the plugin needs them | What the plugin needs beyond driving its controls: a list of `systemControl`, `systemActionExecution`, `network`, `filesystem`, `childProcess`, `notifications`, each at most once. Missing or empty means none. What each one opens: [Permissions](permissions.md). |
| `modue.mainImage` | optional | Path of the main image, the header of the plugin's page: PNG, JPEG or WebP, at most 5 MB. |
| `modue.screenshots` | optional | Paths of screenshots, in display order; each PNG, JPEG or WebP, at most 5 MB. No path twice. |
| `modue.oauth` | optional | Sign-in providers by key, see [Declaring a provider](api-reference.md#declaring-a-provider). |
| `modue.defaults` | optional | `{ [widgetName]: { module: 'one' \| 'slide' \| 'click' \| 'spin', slot? } }`. Has no effect in the app. To list a control set first, use `default: true` on the group ([Registering widgets](api-reference.md#registering-widgets)). |
| `os` | optional | Where the plugin runs, as a list with npm's meaning: `win32` (Windows), `darwin` (macOS), `linux` (Linux). Missing or empty means all three. A string instead of a list is refused, as is any other operating system. Name the systems the plugin runs on: the app does not understand npm's `!x` form and does not install a plugin that uses it. The marketplace offers the plugin only on these systems. |
| `dependencies`, `optionalDependencies`, `peerDependencies` | must be empty or absent | Nothing is installed with a plugin: it comes from the modue registry as one package. Bundle what you need into `main`. |
| `devDependencies` | optional | Build tools only (tsup, typescript, `@modue/plugin-types`). Never installed for users. |
| `files` | recommended | What `npm pack` includes, e.g. `["dist", "assets", "CHANGELOG.md"]`. List the folders of your images. |
| `devMode` | must be absent or `false` | `true` marks a development build inside the app's own plugins folder, and gives a package no access ([Compatibility](compatibility.md#modue-103)). Leave it out. |
| `author`, `license`, `repository` | optional | Normal npm metadata. Write `author` as a string, `"Name <email>"`: the app refuses an object when a plugin is installed from a file. It is shown in the app for such a plugin; in the marketplace the author is your display name. |
| `$schema` | optional | The schema address above, for editors. |

Paths (`main`, `icon`, `modue.mainImage`, `modue.screenshots`) are relative to the package root, exactly as
`npm pack --dry-run` lists them (case matters). Absolute paths and `..` are rejected. Other fields, such as
`scripts`, are allowed and ignored.

## Example

```json
{
  "$schema": "https://api.modue.com/api/v1/plugin-manifest-schema",
  "name": "@yourname/weather",
  "version": "1.3.2",
  "displayName": "Weather",
  "description": "Weather widgets for One and Slide",
  "keywords": ["weather", "one", "slide"],
  "icon": "assets/icon.png",
  "main": "dist/index.js",
  "files": ["dist", "assets", "CHANGELOG.md"],
  "os": ["win32", "darwin"],
  "type": "commonjs",
  "scripts": { "build": "tsup" },
  "license": "ISC",
  "devDependencies": {
    "@modue/plugin-types": "^2.2.2",
    "tsup": "^8.5.0",
    "typescript": "^5.8.3"
  },
  "modue": {
    "sdk": "2.0",
    "permissions": ["network"],
    "mainImage": "assets/header.png",
    "screenshots": ["assets/one.png", "assets/slide.png"]
  }
}
```
