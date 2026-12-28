# Web status (example)

A display that asks a web address once a minute and shows whether it answers: a green dot and the status with
the time it took, or a red dot when nothing came back. Tap the display to ask at once.

An example of the [modue plugin SDK](https://github.com/modue/plugin-sdk).

| Widget | Type | Runs on |
|---|---|---|
| Web status | display, 1 row × 2 columns | One, Slide |

## Permissions

`network`: the plugin sends a request to the address you set in the widget's settings, and to no other
address. It sends nothing else and stores nothing.

## What it shows

- **A widget setting.** `addInput` adds the address field, and `registerOnConfigurationChangeHandler` starts
  over when the user changes it.
- **A timer that is stopped.** Each widget on a module has its own timer, started when the widget becomes
  active and cleared when it stops being active and when the plugin stops.
- **A request with a time limit.** `fetch` with an `AbortController`, awaited: a call into a plugin may run for
  2 seconds, and waiting with `await` does not count.
- **An error state.** A request that fails is not an error of the plugin: the widget says "No answer", and the
  reason goes to the log.

## Build and install

```sh
npm install
npm run package
```

Then, in the modue app: **Settings → Plugins → Upload plugin…**, and choose `example-http-status-0.1.0.tgz`.
