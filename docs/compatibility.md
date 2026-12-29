# Compatibility

Which app runs which plugin, and how the versions are numbered. This documentation covers the modue desktop
app 1.0.0 and newer.

## Version numbers

| What | Form | Meaning |
|---|---|---|
| Plugin SDK | `major.minor`, e.g. `2.1` | What the app offers to plugins. A new minor adds to the SDK. |
| `modue.sdk` in a plugin's `package.json` | `major.minor` | The lowest SDK version that has everything the plugin uses. |
| [`@modue/plugin-types`](https://www.npmjs.com/package/@modue/plugin-types) | `major.minor.patch` | Its major and minor are the SDK version the typings describe: `2.2.x` describes SDK 2.2. The patch number is for corrections of the typings alone. |
| [`@modue/plugin-check`](../packages/plugin-check), [`@modue/create-plugin`](../packages/create-plugin) | `major.minor.patch` | Their own versions, by [semantic versioning](https://semver.org). The rules the checker applies come from the marketplace, not from the checker's version. |

An app runs a plugin whose SDK major it knows and whose minor is not newer than its own. A plugin that asks
for a newer minor is refused with a message to update the app. So state the lowest minor you need: a plugin
with `"sdk": "2.0"` runs in every app this page covers, and newer typings do not change that.

A plugin without `modue.sdk` runs as SDK 1.0, the form of plugins older than this documentation. Set the
field: everything described here is SDK 2.

## SDK versions

| SDK | In the modue desktop app from | What it added |
|---|---|---|
| 2.0 | before 1.0.0 | The base of this documentation. |
| 2.1 | 1.0.0 | `modules` on a widget and `default: true` on a control set; a control set without a knob in `registerLedKnobKeyGroup`; `useSystemFocusedApp`; `useSystemRunningApps` on Linux; `convertImage`; [action results](api-reference.md#action-results). |
| 2.2 | 1.0.2 | The `'widget'` icon set of `addSelectIcon`. |

## App versions

What changed for plugins and their authors, newest first.

### modue 1.0.3

- **Files and programs are permissions the user grants.** A plugin that declares `filesystem` or
  `childProcess` can require `fs` or `child_process` once the user allows it
  ([Permissions](permissions.md#files-and-programs)). In older versions a plugin outside `@modue/` that is
  installed from the Store or from a file cannot require them; the declaration is accepted and has no effect.
- **Changed: a command needs `childProcess` as well.** `executeCommand` and `executeCommandWithResponse` of a
  plugin outside `@modue/` need the **System action execution** switch and the **Programs** permission
  ([Permissions](permissions.md#commands)). In 1.0.2 and older the switch alone decides, and it is on at
  first, so there a plugin's commands run whatever it declares. A plugin that runs commands must add
  `childProcess` to `modue.permissions` and publish a new version, or its commands stop in 1.0.3.
- **Changed: System control guards every call that acts on the system.** `sendHIDCodes`, `sendHIDMouse`,
  `system.nowPlaying.sendAction` and the commands of the Windows, macOS and Linux groups are carried out only
  while the plugin's **System control** switch is on, as the other system commands always were
  ([Permissions](permissions.md#what-needs-no-permission)). The switch is on at first, so a plugin changes
  nothing; declare `systemControl` if it uses one of these calls.
- **Changed: `devMode` gives no access.** In older versions a plugin with `"devMode": true` in the app's own
  plugins folder could require the Node modules without a permission. It now has the access of any installed
  plugin.

### modue 1.0.2

- SDK 2.2: the `'widget'` icon set of `addSelectIcon`.

### modue 1.0.0

- SDK 2.1.
- Private plugins: a plugin installed from a `.tgz` file with **Upload plugin…**
  ([Getting started](getting-started.md#4-install-it-in-your-app)).
