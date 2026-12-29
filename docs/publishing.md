# Publishing a plugin

How a plugin gets from your computer to the marketplace: what the package must contain, what the marketplace reads from it, how review works and what each rejection means. To build a plugin and use it yourself you need none of this: see [Getting started](getting-started.md).

Before you upload, run [`plugin-check`](../packages/plugin-check) in the plugin's folder. It applies the marketplace's own rules and lists every problem at once.

## How a plugin gets to users

1. You develop the plugin in your own repository, starting from the [template](../template) ([Getting started](getting-started.md)).
2. You build it into one bundled file and pack it with `npm pack`. The result is a `.tgz` file.
3. In the **developer portal**, <https://admin.modue.com/developer>, signed in with an email code, you upload the `.tgz`. Your account needs the developer role for this ([Getting a developer account](#getting-a-developer-account)). That is the only input: the marketplace listing (name, descriptions, tags, icon and images) is part of the package ([The manifest](manifest.md), [The listing](#the-listing)).
4. modue **reviews every version** and accepts or rejects it. A rejection comes with a reason, shown in the portal.
5. Once accepted, the version is published: the desktop app lists the plugin in its Store and installs it from the modue registry.

The uploaded `.tgz` is published exactly as uploaded. Nothing is rebuilt or repacked, and what the reviewer saw is what users run. The package is the single source of the listing: nobody edits a name or a description in a form, and the next accepted version replaces the whole listing.

## Getting a developer account

Uploading to the marketplace needs the **developer** role on your modue account. You do not need it to build a
plugin and use it yourself ([Getting started](getting-started.md)).

1. Write to `contact@modue.com` from the email address of your modue account, with a line about what you are
   building.
2. modue grants the role by hand and answers by email.
3. Sign in at <https://admin.modue.com/developer> with that address and set your **display name** at the top
   of the page. It is shown as the plugin's author; your email is never shown. An upload without a display
   name is refused.

## What the package contains

`npm pack` puts every file in a `package/` folder inside the `.tgz`. The marketplace needs:

| Path in the package | Required | What it is |
|---|---|---|
| `package.json` | yes | The manifest; see [The manifest](manifest.md). |
| the `main` file, e.g. `dist/index.js` | yes | The bundled plugin code; see [The main file](#the-main-file). |
| the `icon` file, e.g. `assets/icon.png` | yes | The marketplace icon: PNG, JPEG or WebP, at most 1 MB. |
| the `modue.mainImage` file | no | Header image of the plugin details: PNG, JPEG or WebP, at most 5 MB. |
| the `modue.screenshots` files | no | Screenshots in the plugin details, in the listed order: PNG, JPEG or WebP, at most 5 MB each. |
| `README.md` | yes | **The plugin's description** in the marketplace, and shown to reviewers. Markdown. |
| `CHANGELOG.md` | yes | Shown with each version in the app. Markdown, newest first. |
| other `*.md` files, e.g. `docs/setup.md` | no | Shown as documentation pages in the plugin details, by file name. |

Nothing else is shown or run. `plugin-check` also writes `modue-contents.json` next to the main file, a description of what the plugin registers; it belongs in the package ([plugin-check](../packages/plugin-check)). Keep source files, tests and `node_modules` out of the package with `files` in `package.json`.

Limits: the upload may be at most 100 MB, and the package at most 200 MB unpacked.

npm always packs `package.json` and `README.md`. It packs `CHANGELOG.md` and the image files only if `files` lists them (or their folder), so a missing image is usually a `files` entry away. Image formats are recognised from the bytes, not from the file name.

## package.json

Every field, with the rule the marketplace applies to it, is in [The manifest](manifest.md). What each entry of `modue.permissions` opens, and what the user is asked, is in [Permissions](permissions.md).

## The main file

- **One bundled CommonJS file.** Bundle everything the plugin uses at runtime into it, e.g. with [tsup](https://tsup.egoist.dev) (`format: ['cjs']`, `bundle: true`). The built-ins the app offers (`path`, `events`, `crypto`, …, and since modue 1.0.3 `fs` or `child_process` with their permission) can stay external; see [Plugin environment](plugin-environment.md#what-the-sandbox-offers).
- **It exports the startup function** as the module itself (`export = plugin` in TypeScript, `module.exports = plugin` in JavaScript). The app calls it with the plugin SDK:

  ```ts
  import type { PluginStartup } from '@modue/plugin-types'

  const plugin: PluginStartup = async (configuration, store, log) => {
    configuration.registerKnob({ /* … */ })
    // Optional: return a function that cleans up when the plugin stops
    return () => {}
  }

  export = plugin
  ```

  `configuration` is the plugin SDK (`IPluginSDKService`), `store` is the plugin's persistent storage and `log` its logger.
- **Types:** `@modue/plugin-types` on npm holds the SDK's type definitions; install it as a devDependency. Its major and minor are the SDK version it describes.

## What the marketplace reads from your code

At upload, the marketplace scans the main file for **SDK method calls**, i.e. `.registerX(` as in `configuration.registerKnob(` or a chained `.registerKnob(`. A function of your own named `registerSomething(` does not count. From these calls it derives, without anyone typing them in:

**Characteristics: the single controls your plugin can drive**

| SDK call | Assignable to | Exists on |
|---|---|---|
| `registerKey` | keys (Click keys 1–5, Spin knob keys) | Click, Spin |
| `registerKnob` | knobs (Spin knobs 1–3) | Spin |
| `registerSlider` | the slider | Slide |
| `registerDisplay` | displays (One display, Slide display) | One, Slide |
| `registerLedCluster` | LEDs (Slide LED bars, Click LEDs, Spin LED rings) | Slide, Click, Spin |

Single LEDs are driven through `registerLedCluster`; there is no `registerLed`.

**Groups: sets of controls your plugin takes over as one unit** (the control sets of the [API reference](api-reference.md#registering-widgets))

| SDK call | Group | Exists on |
|---|---|---|
| `registerLedKeyLedGroup` | LedKeyLed: a key and its two LEDs | Click |
| `registerLedSlideLedGroup` | LedSlide: the slider and both LED bars | Slide |
| `registerLedKnobKeyGroup` | LedKnobKey: a knob, its key and LED ring | Spin |

**Device types:** every module (One, Slide, Click, Spin) that has a control or group your plugin registers. The app offers your plugin as usable only when such a module is connected.

**Platforms:** from `os` in `package.json` ([The manifest](manifest.md)).

Event handlers (`registerOnKeyDownHandler`, `registerEventHandler`, …) are not characteristics.

These values are shown in the review and the marketplace, and nobody can edit them. To change them, change the code and upload a new version. A plugin with no widget or group call can't be assigned to any control.

## The listing

What the marketplace shows, and where it comes from:

| Shown as | Comes from | Notes |
|---|---|---|
| Name | `displayName` | Up to 200 characters. |
| Short description | `description` | Up to 500 characters; shown in lists. |
| Description | `README.md` | Markdown; shown in the plugin details. |
| Tags | `keywords` | Labels for search, e.g. `["music", "productivity"]`. No special meaning. |
| Icon | the `icon` file | PNG, JPEG or WebP, at most 1 MB. |
| Main image | the `modue.mainImage` file | Header of the plugin details; at most 5 MB. |
| Screenshots | the `modue.screenshots` files | In the listed order; at most 5 MB each. |
| Author | your display name | Set in the developer portal; never the email. |
| Device types, groups, platforms | the code and `os` | [What the marketplace reads from your code](#what-the-marketplace-reads-from-your-code). |

Each accepted version replaces the whole listing with its package's. A version without `modue.mainImage` or `modue.screenshots` removes them. modue can only hide a plugin or change its place in the lists; to change a name, a description or an image, upload a new version.

## Building and packing

```sh
npm install
npm run package   # type check, build, plugin-check, npm pack: writes <name>-<version>.tgz
```

That is the script of the [template](../template). In a plugin with its own build, run the three steps in this order: the build, `npx @modue/plugin-check .`, `npm pack`.

`dist/` is usually gitignored, so always build before packing. Check the contents of the `.tgz` with `npm pack --dry-run`: it should list `package.json`, `README.md`, `CHANGELOG.md`, your `dist/` files and the images named in package.json, and nothing else.

## Review rules

- A package name belongs to the account whose first version was accepted. Only that account (or modue) can submit new versions of it.
- **One pending submission per package** at a time. Withdraw a pending one in the portal to replace it.
- Each version number can be published once: an accepted version keeps its number, even when disabled. Raise `version` for every upload; a lower number never becomes the latest.
- **Channels.** The `version` names the channel, as on npm: `1.4.0` is **stable** (what every user installs), `1.4.0-beta.1` is a **beta** (users on the stable channel do not get it; the registry's `beta` tag). Number the betas of a release upwards: `1.4.0-beta.1`, `1.4.0-beta.2`, … (`npm version prerelease --preid=beta`). A beta leaves your marketplace listing as it is; the listing follows the newest stable version. Once a beta proved itself, set the version to `1.4.0` (`npm version 1.4.0`), pack and upload it: it is reviewed like any version, becomes the latest stable one, and the listing then follows its package. A release outranks its betas (`1.4.0-beta.9` < `1.4.0`).
- After acceptance you can disable and re-enable versions, or the whole plugin, in the portal. Disabled versions can't be installed.
- modue can hide a plugin from the marketplace listing (it stays installable for existing users) and delete it. The name stays taken after deletion.

## Rejections at upload, and how to fix them

The developer portal shows the message. Package problems are a 400 with code `INVALID_PLUGIN_PACKAGE`, listing every broken `package.json` field at once.

| Message (abridged) | Fix |
|---|---|
| `not a gzipped tarball` | Upload the `.tgz` written by `npm pack`, not a zip or a folder. |
| `package.json is missing` / `is not valid JSON` | Pack from the plugin's root folder; fix the JSON. |
| `package.json name must be an npm package name` | Use a lowercase npm name, e.g. `@<scope>/<name>` or `<name>`. |
| `package.json displayName is required` / `must be at most 200 characters` | Add the marketplace name to package.json. |
| `package.json description must be at most 500 characters` | Shorten it; the long text belongs in `README.md`. |
| `package.json keywords must be a list of strings` | `"keywords": ["music", "productivity"]`. |
| `package.json version must be x.y.z, or x.y.z-beta.N for a beta` | Use `1.2.0` or `1.2.0-beta.1`, not `1.2`, `1.2.0-beta` or `1.2.0-rc.1`. |
| `package.json main is required` / `main file … is not in the package` | Set `main`, build before packing, and include the build output in `files`. |
| `package.json icon is required` | Add `"icon": "assets/icon.png"` and the file. |
| `package.json icon … must be a relative path inside the package` (also `modue.mainImage`, `modue.screenshots`) | Use a path relative to the package root, without `/`, a drive letter or `..`. |
| `package.json icon file … is not in the package` (also `modue.mainImage`, `modue.screenshots.N`) | Add the file, list its folder in `files`, and check the spelling and case against `npm pack --dry-run`. |
| `… file … must be a PNG, JPEG or WebP image` | Use one of those formats; SVG and GIF are refused. |
| `… file … must be at most 1 MB` / `5 MB` | Shrink the image. |
| `package.json modue.screenshots must not list the same file twice` | Remove the duplicate. |
| `package.json modue.permissions… lists a permission modue does not know` / `must not list the same permission twice` | Use only `systemControl`, `systemActionExecution`, `network`, `filesystem`, `childProcess`, `notifications`, each once. |
| `package.json dependencies must be empty` (also `optionalDependencies`, `peerDependencies`) | Bundle them into the main file and move build tools to `devDependencies`. |
| `package.json os… lists an operating system modue does not run on` / `leaves no platform` | Use only `win32`, `darwin`, `linux`, and name at least one. |
| `package.json devMode must be removed` | Delete `devMode` from package.json. |
| `README.md is missing` / `CHANGELOG.md is missing` | Add them; list `CHANGELOG.md` in `files`. |
| `unpacked size exceeds 200 MB` | Leave assets and dependencies you don't need out of the bundle. |
| 409 `PACKAGE_NAME_TAKEN` | The name belongs to another developer or to a deleted plugin, or is a new name in `@modue/`, modue's own scope; choose another. |
| 409 `VERSION_EXISTS` | Raise `version`. |
| 409 `SUBMISSION_PENDING` | Wait for the review or withdraw the pending submission. |
| 422 `Set a display name…` | Set your display name in the developer portal. |

## Checklist

- [ ] `name` is a lowercase npm package name, outside the `@modue/` scope; `version` is `x.y.z` (or `x.y.z-beta.N` for a beta) and higher than the last published one.
- [ ] `displayName`, `description` (one line) and `keywords` say what the marketplace should show.
- [ ] `main` points at the bundled CommonJS file, which exports the startup function.
- [ ] `icon` (and optionally `modue.mainImage`, `modue.screenshots`) point at PNG, JPEG or WebP files in the package.
- [ ] `dependencies`, `optionalDependencies` and `peerDependencies` are empty or absent; everything is bundled.
- [ ] `os` lists where it runs (or is absent for all platforms).
- [ ] `modue.permissions` lists everything the plugin needs and nothing else ([Permissions](permissions.md#for-authors)).
- [ ] No `devMode`.
- [ ] `README.md` (the description) and `CHANGELOG.md` exist, and the changelog has an entry for this version. A plugin that declares `filesystem` or `childProcess` says in its README why.
- [ ] `files` includes the build output, the image folder and `CHANGELOG.md`; `npm pack --dry-run` lists nothing else.
- [ ] The widgets and groups the plugin should offer are registered with `configuration.registerX(...)` calls in the main file.
- [ ] `npx @modue/plugin-check .` ends with `OK`.
- [ ] Your display name is set in the portal.
