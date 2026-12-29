# Using plugins

For people who install plugins in the modue desktop app. No programming is needed for anything on this page.

A plugin adds **widgets**: things a key, a knob, a slider or a display of your modules can do. It runs inside
the app and can do what the app lets it: this page says what that is, and where you decide.

## Where plugins come from

| Source | Who checked it | Updates |
|---|---|---|
| The **Store** in the app | modue reviews every version before it is published. The file the reviewer saw is the file you install: nothing is rebuilt in between. | Installed by the app, in the background. |
| A file you upload (a **private plugin**) | Nobody. | None: you upload a newer file. |

## Install a plugin from the Store

Open **Store** in the app and install the plugin from its page. Its widgets then appear in the editor with the
others.

## Install a plugin from a file

A plugin file ends in `.tgz`. In the app: **Settings → Plugins → Upload plugin…**, and choose the file.

The app asks *Install a private plugin?* and tells you that the software has not been reviewed by modue. That
is exactly the situation: install a file only when you trust where it came from. The plugin stays on this
computer, nobody else sees it, and it does not update by itself. To update it, upload a newer file.

Private plugins need modue 1.0.0 or newer.

## What a plugin is allowed to do

Each plugin has a **Permissions & data** page in the app's settings. It holds one switch for each thing the
plugin may be allowed:

| Switch | What it allows | At first |
|---|---|---|
| System control | Act on your system: change the volume and mute, also of single apps; choose the audio device; press keystrokes and type through your modules; open and focus apps; control the media player; switch windows, tabs and virtual desktops; scroll and zoom; set the screen brightness; take screenshots; open links and folders. | On |
| System action execution | Run system commands on this computer. Since modue 1.0.3 a plugin also needs **Programs** for this. | On |
| Microphone | Hear the selected microphone, for example to show its input level. | Off |
| Notifications from other apps | Read the notifications other apps show, including message text and sign-in codes. | Off |
| Local network | Find devices and services on your network, such as Home Assistant, with their names and addresses. | Off |
| Files | Read, change and delete any file on this computer. | Off, and asked about |
| Programs | Run other programs on this computer. | Off, and asked about |

The last two appear only for a plugin that asks for them, since modue 1.0.3. In modue 1.0.2 and older
**System action execution** alone decides whether a plugin can run commands, and it is on at first: turn it
off for a plugin that has no reason to run commands.

Some things have no switch. Every plugin can make network requests and read the state of your system that the
app offers to plugins, such as the volume, the apps that are running and the track that is playing. The list
is in [Permissions](permissions.md#what-needs-no-permission).

In modue 1.0.2 and older **System control** guards less than the table says: with the switch off a plugin can
still type keys through your modules, control the media player, and change the volume of single apps, the
default audio device and the screen brightness. Update the app, or do not install a plugin you would not
trust with that.

### The question about files and programs

When a plugin wants to read your files or run other programs, the app asks before the plugin starts for the
first time: *Allow \<name\> to access your computer?*

What **Allow** means, in plain words: the plugin gets the same access to this computer as an app you install
yourself. modue cannot limit it to one folder or to one program. Allow it only if you trust who made the
plugin.

**Don't allow** is always safe. The plugin, or the part of it that needs this access, will not work. You can
change your answer at any time on the plugin's **Permissions & data** page. A plugin from the Store that
cannot start at all without the access is removed again; install it once more and the app asks again.

## Remove a plugin

Uninstall the plugin in the app. Its settings, its log and the secrets it stored, such as sign-in tokens, are
removed with it. A private plugin can come back only if you upload its file again.

## Find a plugin's log

Every plugin writes a log file. It is the first thing its author needs when something does not work.

| System | Log file |
|---|---|
| Windows | `%APPDATA%\modue\pluginLogs\<name>.log` |
| macOS | `~/Library/Application Support/modue/pluginLogs/<name>.log` |
| Linux | `~/.config/modue/pluginLogs/<name>.log` |

`<name>` is the plugin's package name. A name with a scope is a folder and a file: the log of
`@yourname/weather` is `pluginLogs/@yourname/weather.log`. Plugins by modue leave the scope out: the log of
`@modue/weather` is `pluginLogs/weather.log`.

## When something goes wrong

- **A plugin stopped.** The app shows a message with a button that starts it again. If it keeps stopping, send
  its log to the plugin's author.
- **A problem with a plugin from the Store.** The plugin's page names its author. For a plugin by modue, and
  for the app or a module, write to `support@modue.com`.
- **You think a plugin does something it should not.** Copy its log file first, because uninstalling removes
  the log. Then turn its switches off or uninstall it, and tell us: see the
  [security policy](../SECURITY.md).
