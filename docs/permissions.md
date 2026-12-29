# Permissions

What a plugin may do beyond driving its own widgets, who decides it, and what the app enforces. This page is
for plugin authors and for the people who install plugins. It describes the app as it is, including what it
does not guard.

## How it works

Three things decide what a plugin can do.

1. **Switches in the app.** Every plugin has a **Permissions & data** page with the switches of the table
   below. The user owns them. A call whose switch is off is not carried out.
2. **A question before the first start**, for access to files and to other programs. The app asks only about
   what the plugin declares, and the answer is off until the user allows it
   ([Files and programs](#files-and-programs)).
3. **The declaration**, `modue.permissions` in the plugin's `package.json` ([The manifest](manifest.md)). It
   tells modue's reviewers what a version uses ([Publishing](publishing.md)), and it decides whether the app
   offers the plugin access to files and programs. The app does not use it for anything else: the first five
   switches exist for every plugin, with the same start values, whatever the plugin declares.

| Permission | Name in `modue.permissions` | In the app | At first | What it guards |
|---|---|---|---|---|
| System control | `systemControl` | A switch | **On** | Every call that acts on the system: the [system commands](api-reference.md#system-commands) (volume and mute, keystrokes, opening and focusing apps, media players, virtual desktops, screenshots, `openUrl`), typing and pointing through the hardware (`sendHIDCodes`, `sendHIDMouse`), and the commands of the three system groups. In modue 1.0.2 and older it guards fewer calls: see [What needs no permission](#what-needs-no-permission). |
| System action execution | `systemActionExecution` | A switch | **On** | `executeCommand` and `executeCommandWithResponse`, see [Commands](#commands). |
| Notifications from other apps | `notifications` | A switch | **Off** | `useSystemNotifications()`: the notifications other apps show, with their text. |
| Microphone | none | A switch | **Off** | `useMicrophoneCapture()`: the sound of a microphone. |
| Local network | none | A switch | **Off** | `useServiceDiscovery()`: finding devices and services on the local network. |
| Files | `filesystem` | A question, then a switch; only for a plugin that declares it | **Off** | `require('fs')` and `require('fs/promises')`, see [Files and programs](#files-and-programs). |
| Programs | `childProcess` | A question, then a switch; only for a plugin that declares it | **Off** | `require('child_process')` and `process.kill`, and since modue 1.0.3 the two command calls. |
| Network | `network` | Nothing: **not enforced** | | `fetch` and `WebSocket` work in every plugin. The declaration tells the reviewers that this plugin uses them. |

`microphone` and `localNetwork` are not names the manifest takes: the marketplace refuses a list that holds
them. A call to either before the user turns its switch on rejects with the code `'plugin-permission-denied'`.

## What needs no permission

Through the SDK, every plugin can do the following, whatever its switches say:

- drive its own widgets, keep its own data and secrets, show a dialog in the app (`showMessage`), play audio
  and open MIDI ports;
- make network requests;
- read the state of the system that [System data](api-reference.md#system-data-subscriptions) lists: volume
  and mute, audio devices, the sound level of apps and of the default microphone, the apps installed and
  running, the app in front, the track that is playing, the use of processor, memory, disks and network, and
  the user's presets;
- switch presets, and ask for a value it already receives to be sent again (the `trigger…` calls).

**In modue 1.0.2 and older** the **System control** switch does not guard everything that acts on the system.
There a plugin can also, whatever its switches say:

- type keys and move the pointer as the modue hardware does (`sendHIDCodes`, `sendHIDMouse`);
- control the media player through `system.nowPlaying.sendAction`;
- use everything in the three system groups ([Windows](api-reference.md#windows-only-group),
  [macOS](api-reference.md#macos-only-group), [Linux](api-reference.md#linux-only-group)): the volume and
  mute of single apps, the default input and output device, the app switcher and browser tabs, scrolling,
  zoom, opening a folder in the file manager, screen brightness, and on macOS listening to the sound level of
  one app.

Since modue 1.0.3 all of these need **System control**. Two exceptions, so that turning the switch off leaves
nothing behind: a HID report that presses nothing (it releases the keys) always goes through, and so does
`disableAudioTap`.

What no plugin can do, with any permission: load native addons (`.node`), open raw sockets (`net`, `dgram`)
or start threads ([Plugin environment](plugin-environment.md#what-the-sandbox-offers)).

## Files and programs

`filesystem` and `childProcess` are different from the others: they open a Node module, not an SDK call.

- **Full trust.** A plugin with `filesystem` can read, change and delete every file the user can open,
  including the data of other apps. A plugin with `childProcess` can run any program. modue cannot limit either
  to a folder or to one program, and a plugin that can write any file can also arrange for a program to run.
  Treat each as the access of an app the user installs themselves.
- **The user is asked first.** Before the plugin first starts, the app asks *Allow \<name\> to access your
  computer?*, lists what the plugin declared, says that modue cannot limit what the plugin does with it, and
  offers **Allow** and **Don't allow**. One answer covers what is listed. Afterwards each permission has its
  own switch on the plugin's **Permissions & data** page.
- **Without the permission the module is not there.** `require('fs')` throws, so a plugin that requires it at
  the top of its main file does not start. Switching a permission restarts the plugin.
- **Only what is declared is offered.** The app asks about, and shows a switch for, `filesystem` and
  `childProcess` only when `modue.permissions` holds them. A plugin that requires `fs` without declaring
  `filesystem` never gets it.
- **Plugins by modue are not asked about.** A plugin in the `@modue/` scope, from the Store or built into the
  app, is part of the product and has these modules as the app itself does. The scope is reserved: the
  marketplace refuses a new `@modue/` name from anyone else, and the app refuses to install a `@modue/` plugin
  from a file.

The modules are small versions of Node's, with the limits listed in
[Plugin environment](plugin-environment.md#what-the-sandbox-offers).

Since modue 1.0.3. In modue 1.0.2 and older, a plugin outside `@modue/` that is installed from the Store or
from a file cannot require these modules, whatever it declares ([Compatibility](compatibility.md)).

## Commands

`executeCommand` and `executeCommandWithResponse` run a shell command, and a command is a program.

- **Since modue 1.0.3** a plugin outside `@modue/` needs both the **System action execution** switch and the
  **Programs** permission, so it must declare `childProcess` and the user must allow it. Without it the command
  is not run, and `executeCommandWithResponse` answers with `success: false` and
  `Permission denied: running a command needs the childProcess permission`.
- **In modue 1.0.2 and older** the **System action execution** switch is the only guard, and it is on at
  first. Every plugin, a private one included, can run commands until the user turns that switch off.

## For authors

Declare every permission that applies, and nothing else.

| Declare | When the plugin |
|---|---|
| `systemControl` | changes the system volume or output mute, mutes or unmutes the microphone, presses keystrokes, opens or focuses apps, sends media player commands, switches virtual desktops, takes screenshots or opens links; types or points through the hardware (`sendHIDCodes`, `sendHIDMouse`); calls a command of a system group |
| `systemActionExecution` and `childProcess` | runs commands with `executeCommand` or `executeCommandWithResponse` |
| `network` | makes network requests (HTTP, WebSocket) |
| `filesystem` | reads or writes files with `fs` |
| `childProcess` | starts processes with `child_process` |
| `notifications` | reads the notifications other apps show |

Ask for `filesystem` and `childProcess` only when no SDK call does the job, and say in your README why the
plugin needs them. A user who reads *any file on this computer* deserves the reason.

A user can refuse or turn off any permission, so write the plugin to keep working without it:

```js
let fs;
try {
  fs = require('fs');
} catch {
  log.warn('No access to files: the export widget is off');
}
```

`configuration.getPluginPermissions()` returns the plugin's switches as the app last sent them:
`{ systemControl, systemActionExecution, microphone?, notifications?, localNetwork?, filesystem?, childProcess? }`.

`"sdk": "2.2"` does not mean the modules are there: modue 1.0.2 offers SDK 2.2 without them. Test for the
module, as above.
