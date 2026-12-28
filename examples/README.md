# Examples

Small plugins that each show a few things. Every one builds and installs as it is, and uses the same build as
the [template](../template).

| Example | Widgets | What it shows |
|---|---|---|
| [`counter`](counter) | a key and a display | A value kept in `store`, two widgets that talk through an event, a display that answers a touch. No permission. |
| [`http-status`](http-status) | a display | A widget setting, a timer per widget, `fetch` with a time limit, an error state. Declares `network`. |

## Run one

```sh
cd examples/counter
npm install
npm run package
```

Then, in the modue app: **Settings → Plugins → Upload plugin…**, and choose the `.tgz` file the last command
wrote.

To start a plugin of your own, use the template instead: `npm create @modue/plugin my-plugin`
([Getting started](../docs/getting-started.md)).
