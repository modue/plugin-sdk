# Display widgets

A display widget is what a module's screen shows. It is registered with `registerDisplay`
([API reference](api-reference.md#registering-widgets)) and drawn in one of two ways, which both work on all
systems:

- a **UI bundle**: the widget renders its own HTML and CSS, from a script built with the plugin. The
  [template](../template) and both [examples](../examples) do this;
- a **layout**: rows and columns of ready-made text, slider and image components.

| Call | Parameters | Description |
|---|---|---|
| `setSize(rows, columns)` | `rows: number`, `columns: number` | How many grid cells the widget takes. Throws when larger than the screen. |
| `setUI(uiBundle, initialProps?)` | `uiBundle: string` (the built UI script), `initialProps?: object` | UI bundle version: the widget renders its own UI, see [UI bundle](#ui-bundle) below. Send later data with `instance.updateProps(props)`. |
| `addLayer(creator)` | `(layer) => void` | Layout version: adds a layer built from rows, columns and components. |

## UI bundle

A UI bundle needs SDK 2: `"sdk": "2.0"` or newer under `modue` in `package.json`.

`setUI(uiBundle, initialProps?)` takes the source of a CommonJS module, usually built with tsup and imported into the plugin as a string. Its default export (or `module.exports`) is the mount function:

```tsx
export default function mount(root, emit) {
  return function update(props) {
    render(root, <div className="value" onClick={() => emit('tap')}>{props.value}</div>);
  };
}
```

| Part | Description |
|---|---|
| `mount(root, emit)` | Called once when the widget is shown. `root` is the widget's element. Must return `update`. |
| `update(props)` | Called with `initialProps` merged with every `instance.updateProps(props)` so far. |
| `emit(name, data)` | Runs the widget's handler `registerEventHandler(name, (data, instance) => …)` in the plugin. |
| `h` / `createElement`, `render(root, vnode)`, `Fragment` | Provided by the app (a ~1 KB runtime), not imported: set tsup's `jsxFactory` to `h` or `createElement`. The root of `render` must be an element; a `Fragment` works only inside one. |

| Topic | Behaviour |
|---|---|
| Size | One grid cell is 116 × 113 px, with 8 px between cells; a widget of 2 × 2 cells is 240 × 234 px. |
| Updates | The screen is captured at up to 30 frames per second. `updateProps` is delivered at once, then merged and delivered at most every 30 ms per widget. It is dropped while the instance is not active. |
| Touch | The whole widget is one touch area. A touch arrives as `pointerdown`/`mousedown`, `pointermove`/`mousemove` on the element under the finger, then `pointerup`/`mouseup` and `click`. When the finger slides off the widget, `pointercancel` comes before `pointerup` and there is no `click`. The events have `buttons` 0: do not test it. |
| CSS | Each `<style>` the UI adds applies only to its widget; `html`, `body` and `:root` in a selector mean the widget. `@font-face` and `@keyframes` names are shared by all widgets: prefix them with the plugin's name. The Inter font is available by name. |
| `document` | `document.head`, `document.body`, `getElementById`, `querySelector` and `querySelectorAll` refer to the widget's element. |
| Where it runs | Not in the plugin's sandbox. On the module the UI runs in one page of the app, together with the widgets of every other plugin; it has no `require` and no SDK. In the app's preview it runs in a sandboxed iframe that blocks network requests, images from URLs (use `data:` URLs) and `eval`. Fetch data in the main file and send it with `updateProps`. |
| Secrets | Send the UI what it shows, nothing else. Tokens and passwords stay in the main file: the page is shared, and the app does not keep one widget's UI apart from another's. |

## Layout

### Layout elements (layers, rows, columns)

| Call | Parameters | Description |
|---|---|---|
| `addRow(creator)` / `addColumn(creator)` | `(element) => void` | Adds a nested row or column. |
| `addDisplayText(name, creator)` | `name: string`, `(text) => void` | Adds a text (or icon) component. |
| `addDisplaySlider(name, creator)` | `name: string`, `(slider) => void` | Adds a touch slider component. |
| `addDisplayImage(name, creator)` | `name: string`, `(image) => void` | Adds an image component. |

### Common to every element and component

| Call | Parameters | Description |
|---|---|---|
| `setBackgroundColor(value)` | `string` | Background colour. |
| `setSize(width, height)` | `number`, `number` | Size in pixels. |
| `setMargin(top, right, bottom, left)` | four numbers | Outer margin. |
| `setBorderRadius(topLeft, topRight, bottomRight, bottomLeft)` | four numbers | Corner radius. |
| `setXAlign(value)` / `setYAlign(value)` | `'start' \| 'center' \| 'end'` | Alignment of the content. |
| `registerOnTouchStartHandler(handler)` | `(instance) => void` | A finger touched the element. |
| `registerOnTouchMoveHandler(handler)` | `({ deltaX, deltaY }, instance) => void` | The finger moved. Only the preview in the app sends this; a module does not. |
| `registerOnTouchEndHandler(handler)` | `(instance) => void` | The finger was lifted. |

### Text component

| Call | Parameters | Description |
|---|---|---|
| `setText(value)` | `string` | The text. |
| `setColor(value)` | `string` | Text colour. |
| `setFontSize(value)` | `number` | Font size (default 16). |
| `setFontWeight(value)` | `'bold' \| 'light'` | Font weight. |
| `setFontStyle(value)` | `'italic'` | Italic text. |
| `setLetterSpacing(value)` / `setLineHeight(value)` | `number` | Spacing. |
| `setTextWrap(value)` | `'wrap' \| 'clip' \| 'ellipsis'` | What happens to text that does not fit. |
| `setTextAlign(value)` | `'left' \| 'center' \| 'right'` | Horizontal alignment. |
| `setIsIcon(value)` | `boolean` | Treat the text as an icon name. |

### Slider component

| Call | Parameters | Description |
|---|---|---|
| `setColor(value)` / `setBackgroundColor(value)` | `string` | Colours of the filled part and the track. |
| `setIcon(value)`, `setIconColor(value)`, `setIconBackgroundColor(value)` | `string` | The slider's icon. |
| `setOrientation(value)` | `'horizontal' \| 'vertical'` | Direction (default horizontal). |
| `registerOnChangeHandler(handler)` | `(value: number, instance) => void` | The user moved the slider. |

### Image component

| Call | Parameters | Description |
|---|---|---|
| `setImageBase64Data(value)` | `string` | The image as base64. |
