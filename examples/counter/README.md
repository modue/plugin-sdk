# Counter (example)

A key that counts its presses and a display that shows the count. Tap the display to start again at zero.

An example of the [modue plugin SDK](https://github.com/modue/plugin-sdk). It needs no permission.

| Widget | Type | Runs on |
|---|---|---|
| Count up | key | Click, Spin |
| Counter | display, 1 × 1 | One, Slide |

## What it shows

- **A value that lasts.** The count is kept in `store`, not in a variable: the app stops a plugin when none of
  its widgets is in use and starts it again later.
- **Two widgets that talk.** The key sends an event with `instance.sendEvent`, and every Counter display
  receives it in `registerEventHandler`.
- **A display that answers a touch.** The UI calls `emit('reset')`, and the plugin gets it as an event.

## Build and install

```sh
npm install
npm run package
```

Then, in the modue app: **Settings → Plugins → Upload plugin…**, and choose `example-counter-0.1.0.tgz`.
