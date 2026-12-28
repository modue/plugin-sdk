# Plugin environment

A plugin's main file runs inside the modue desktop app, in a sandbox. It is not Node.js and it is not a
browser: this page says how long a plugin lives, where the limits are and what it can use. The UI of a display
widget is separate code that runs in a page of the app: see [Display widgets](display-widgets.md#ui-bundle).

## Lifecycle

All plugins run in one host process, each in its own sandbox (QuickJS, not Node).

| When | What happens |
|---|---|
| App launch | Every plugin starts, so the app knows its widgets. |
| Idle | A plugin none of whose widgets is in use (in the current preset on a connected module, in the app's UI) is stopped after 60 seconds. It is started again when a widget needs it. The entry function and the cleanup function therefore run many times: keep what must last in `store`, not in variables. |
| Stop | The cleanup function runs; after 5 seconds the plugin is ended. |
| Uncaught error | The plugin ends. Plugins bundled with the app are restarted after 2, 5 and 15 seconds (the count starts over after 10 minutes without a crash); other plugins stay stopped and the user gets a message with a restart button. |

## Limits

| Limit | Value |
|---|---|
| Startup | The plugin must finish starting within 120 seconds, or it is stopped and the user is told. While it loads, each step may take up to 10 seconds. |
| Each call | Once started, each call into the plugin (a handler, a timer, with the promise jobs it starts) may run for 2 seconds. A longer one ends the plugin. Wait for I/O with `await`, never in a loop. |
| Memory | 128 MB per plugin. |

## What the sandbox offers

| | Available |
|---|---|
| Globals | `fetch`, `Headers`, `Response`, `WebSocket`, `URL`, `URLSearchParams`, `TextEncoder`, `TextDecoder`, `atob`, `btoa`, `Buffer`, `AbortController`, `AbortSignal`, `Event`, `EventTarget`, `setTimeout`, `setInterval`, `setImmediate` and their `clear…`, `queueMicrotask`, `process`. `console.log`, `info` and `debug` write nothing; `console.warn` and `error` go to the app's log. Use `log`. |
| `require` | The plugin's own files and JSON, and the built-ins `events`, `path`, `buffer`, `url`, `util`, `assert`, `timers`, `process`, `crypto`. |
| Node modules | `fs` and `fs/promises` with the `filesystem` permission, `child_process` with `childProcess`, and `os` with either, since modue 1.0.3 ([Permissions](permissions.md#files-and-programs)). They are small versions of Node's: the common functions, text output from processes, at most 16 running processes and 16 open files. A local `http` server is only for modue's own plugins. |
| Not available | Native addons (`.node`), ES modules, and other built-ins such as `net`, `dgram` or `worker_threads`. Use the SDK instead, e.g. `useServiceDiscovery()` for multicast DNS and `useMidi()` for MIDI. |

## Network

`fetch` and `WebSocket` work in every plugin, without a question to the user. Declare `network` in
`modue.permissions` when the plugin uses them ([Permissions](permissions.md)).

## Logs

`log.info(…)`, `log.warn(…)`, `log.error(…)` and `log.debug(…)` write to the plugin's log file, as does an
error that ends the plugin. `console.log` writes nothing. Where the file is on each system:
[Using plugins](using-plugins.md#find-a-plugins-log).
