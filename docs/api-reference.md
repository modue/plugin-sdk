# API reference

The calls of the plugin SDK, with their parameters, what they do and the systems they work on. The types of
everything here are in [`@modue/plugin-types`](https://www.npmjs.com/package/@modue/plugin-types).

What is not a call has its own page:

| Page | What it holds |
|---|---|
| [Display widgets](display-widgets.md) | What a module's screen shows: the UI bundle, and the layout components. |
| [Plugin environment](plugin-environment.md) | The sandbox, the lifecycle of a plugin and the limits. |
| [Permissions](permissions.md) | What a plugin may do, who decides it and what the app enforces. |
| [The manifest](manifest.md) | Every field of `package.json`. |
| [Compatibility](compatibility.md) | Which SDK version each app version offers. |

## How to read the "Systems" column

| Value | Meaning |
|---|---|
| **All systems** | Done by the app or by the modue hardware itself. Works the same on Windows, macOS and Linux. |
| **Windows**, **macOS**, **Linux** | Asks the operating system, through the app's native helper on Windows and macOS and through system tools on Linux. Only the listed systems are supported; on the others the call does nothing. |

## Contents

- [Plugin entry point](#plugin-entry-point)
- [Registering widgets](#registering-widgets)
- [Widget lifecycle and events](#widget-lifecycle-and-events)
- [The widget instance](#the-widget-instance)
- [Widget and plugin settings](#widget-and-plugin-settings)
- [System data: subscriptions](#system-data-subscriptions)
- [System commands](#system-commands)
- [Windows-only group](#windows-only-group)
- [macOS-only group](#macos-only-group)
- [Linux-only group](#linux-only-group)
- [Storage, logs, messages, shell commands](#storage-logs-messages-shell-commands)
- [Secrets](#secrets)
- [Sign-in with OAuth](#sign-in-with-oauth)
- [Microphone and audio playback](#microphone-and-audio-playback)
- [Notifications of other apps](#notifications-of-other-apps)
- [Language and theme](#language-and-theme)
- [Values and data shapes](#values-and-data-shapes)
- [MIDI](#midi)

---

## Plugin entry point

A plugin exports one function. The app calls it once when the plugin starts.

```js
module.exports = (configuration, store, log) => {
  configuration
    .registerKey({ name: 'playPause' })
    .useSystemControlSystemMediaPlayer()
    .registerOnKeyDownHandler((instance) => {
      instance.setControlSystemMediaPlayer('play/pause');
    });
};
```

| Argument | Description | Systems |
|---|---|---|
| `configuration` | The SDK object: registers widgets and gives access to every other call on this page. | All systems |
| `store` | The plugin's own stored data, see [Storage, logs, messages, shell commands](#storage-logs-messages-shell-commands). | All systems |
| `log` | Writes to the plugin's log file, see [Storage, logs, messages, shell commands](#storage-logs-messages-shell-commands). | All systems |

The function may return another function; the app calls it when the plugin stops, so the plugin can clean up. A plugin is started and stopped many times while the app runs, see [Plugin environment](plugin-environment.md).

The main file is CommonJS: export the function with `module.exports`, not `export default`. The app calls what the file exports.

All `register…` and `use…` methods return the object they were called on, so calls can be chained.

---

## Registering widgets

Called on `configuration`. All of these work on **all systems**.

| Call | Parameters | Description |
|---|---|---|
| `registerKey(props, platform?)` | `props: { name: string, modules? }`, `platform?: 'win32' \| 'darwin' \| 'linux'` | Registers a key widget. With `platform`, the widget exists only on that system. Since SDK 2.1, `modules` (some of `'one'`, `'slide'`, `'click'`, `'spin'`) limits the modules the app offers it on, e.g. `{ name: 'Go to First Preset', modules: ['spin'] }`; the same for knobs, sliders and LEDs. |
| `registerKnob(props, platform?)` | same | Registers a knob widget. |
| `registerSlider(props, platform?)` | same | Registers a slider (fader) widget. |
| `registerLedCluster(props, platform?)` | same | Registers an LED widget. Chain `.addLedColors()` to give it the app's LED colour settings (colour mode, colour set, custom colours); `instance.setLevel()` then lights it in the colours the user chose. |
| `registerDisplay(props, platform?)` | same | Registers a screen widget: its calls are in [Display widgets](display-widgets.md). `props` also takes an optional `category`: a translation key for the heading the app lists the widget under on the plugin's page. |
| `registerLedKeyLedGroup(group)` | `{ name, leftLedWidgetName, keyWidgetName, rightLedWidgetName, fields?, default? }` | Offers three registered widgets as one set: LED, key, LED. `fields` adds the set's own settings: `(set) => set.addDropdown(...)`. Since SDK 2.1, `default: true` lists the set before the plugin's other sets of its module (every group type). Throws when a named widget is not registered. |
| `registerLedSlideLedGroup(group)` | `{ name, leftLedWidgetName, slideWidgetName, rightLedWidgetName, fields?, default? }` | A set of LED, slider, LED. |
| `registerLedKnobKeyGroup(group)` | `{ name, ledWidgetName, keyWidgetName, knobWidgetName?, fields?, default? }` | A set of LED, key, knob. Since SDK 2.1 the knob is optional: a set without it sets the LED and the key and leaves the knob as it is. |
| `registerI18n(i18n)` | translations object | Registers the plugin's translations, see [Language and theme](#language-and-theme). |

### Input handlers of each widget type

| Widget | Call | Handler | Description |
|---|---|---|---|
| Key | `registerOnKeyDownHandler(handler)` | `(instance) => void` | The key was pressed. |
| Key | `registerOnKeyUpHandler(handler)` | `(instance) => void` | The key was released. |
| Knob | `registerOnChangeHandler(handler)` | `(value: number, instance) => void` | The knob was turned one step; `value` is `1` clockwise, `-1` counter-clockwise. |
| Slider | `registerOnChangeHandler(handler)` | `(value: number, instance) => void` | The slider was moved; `value` is its position, 0 to 100. |

---

## Widget lifecycle and events

Available on every registered widget. All work on **all systems**.

| Call | Handler | Description |
|---|---|---|
| `registerOnInitializeHandler(handler)` | `(instance) => void` | The widget became active: it is in the current preset on a connected module. Also runs after a preset switch. |
| `registerOnDeactivateHandler(handler)` | `(id: string) => void` | The widget stopped being active. |
| `registerEventHandler(eventName, handler)` | `(value, instance) => void` | Receives events sent with `instance.sendEvent(eventName, value)` by any widget of the same plugin. |
| `registerOnLanguageChangeHandler(handler)` | `(language: string, instance) => void` | The user changed the app's language. |
| `registerOnThemeChangeHandler(handler)` | `(theme: 'light' \| 'dark', instance) => void` | The app's theme changed. |
| `registerOnConfigurationChangeHandler(handler)` | `({ key, value, arrayIndex?, arrayKey? }, instance) => void` | The user changed one of the widget's settings. |

---

## The widget instance

Every handler receives `instance`: the one active copy of the widget the event belongs to.

### Properties (all systems)

| Property | Type | Description |
|---|---|---|
| `id` | `string` | The instance's id. |
| `name` | `string` | The widget's registered name. |
| `isActive` | `boolean` | Whether the widget is active. Commands of an inactive instance are not sent. |
| `configuration` | `object` | The widget's settings, by field `key`. |
| `numberOfLeds` | `number` | LED widgets only: how many LEDs the widget has. |
| `components` | `{ [name]: component }` | Display widgets (layout version) only: the named components, each with `set(value)`. |
| `presets`, `currentPreset` | `PluginPreset[]`, `PluginPreset \| null` | Filled when the widget calls `usePresets()`. |

These lists are filled by the subscriptions of [System data: subscriptions](#system-data-subscriptions) and follow their systems:

| Property | Filled by |
|---|---|
| `applications` | `useSystemInstalledApps()` |
| `runningApplications` | `useSystemRunningApps()` |
| `availableAudioApplications` | `useAudioApps()` |
| `speakers` | `useSystemAvailableDevices()` |
| `microphones` | `useSystemAvailableMicrophoneDevices()` |

### Methods that set the widget itself (all systems)

| Call | Parameters | Description |
|---|---|---|
| `instance.set(value)` | Slider: `number` (0 to 100). LED widget: `string[]`, one colour per LED. | Moves the motor fader or lights the LEDs. Keys, knobs and displays have no `set`. |
| `instance.setLevel(level, options?)` | `level: number` (0 to 1), `options?: { reverse?: boolean }` | LED widget only: lights the LEDs as a level meter in the colours of `addLedColors()`. The LED the level ends in is partly lit, the ones above are off. `reverse` fills from the last LED. |
| `instance.components[name].set(value, options?)` | Text: `string`. Slider: `number`. Image: `string` (the image as base64; `options.imageConverter` changes how it is scaled). | Changes one component of a layout display widget. Returns a promise. |
| `instance.updateProps(props)` | `props: object` | Display widgets with a UI bundle only: sends new data to the widget's UI. |
| `instance.sendEvent(eventName, value)` | `eventName: string`, `value: any` | Sends an event to the handlers registered with `registerEventHandler` in this plugin. |

---

## Widget and plugin settings

Settings fields can be added to a widget (shown when the user configures that widget) and to the plugin (`configuration.useConfiguration()`, shown on the plugin's settings page). All work on **all systems**.

Every field takes the same first argument:

| Property | Type | Description |
|---|---|---|
| `key` | `string` | Name of the value in `instance.configuration` (widget) or in storage (plugin). |
| `name` | `string` | Label shown to the user; translated with the plugin's translations. |
| `description` | `string?` | Help text. |
| `defaultValue` | `any?` | Value used until the user sets one. |
| `visibleWhen` | condition? | Shows the field only when the condition holds. |
| `validators` | list? | A failing validator blocks saving. |
| `section` | `string?` | A heading over this field and the fields right after it with the same `section`, e.g. `'LED colors'`; translated like `name`. Shown on a widget's, function's and control set's settings in the module editor. |

| Call | Extra parameters | Description |
|---|---|---|
| `addInput(field, type?, options?)` | `type`: `'string'` (default), `'number'`, `'directory'`, `'password'`, `'keystroke'`, `'secret'`. `options`: `{ min?, max?, unit? }` | A text, number, folder, password, shortcut or secret field. |
| `addTextarea(field)` | | Multi-line text. |
| `addReadonly(field)` | | Text the user cannot edit. |
| `addSwitch(field, options)` | | On / off. |
| `addDropdown(field, options?)` | `field.source`: `(instance) => options` (may be async), `field.refreshSourceSeconds?`, `field.dependencies?: string[]` | A list to pick one from. The source can depend on other fields and refresh on a timer. |
| `addRadio(field, source)` | `source: { label, value }[]` | Pick one of a fixed set. |
| `addSegmented(field, source)` | same, and each option may add `swatch?` (a colour dot before its label), `swatchKey?` (the dot takes the current value of that colour field; wins over `swatch`), `gradient?: string[]` (a strip of these colours under the label, left to right) and `description?` (replaces the field's description while the option is chosen). Colours are hex (`#RGB`, `#RRGGBB` or `#RRGGBBAA`); others are ignored. | Pick one, shown as segments. |
| `addMultiselect(field, source)` | same | Pick several. |
| `addMultiselectDropdown(field, source)` | same | Pick several, in a dropdown. |
| `addSlider(field, options?)` | `{ min?, max?, step? }` | A number on a slider. |
| `addRange(field, options?)` | `{ min?, max?, step? }` | A from–to pair. |
| `addColor(field)` | `field.palette?: { label, value, swatch? }[]` | Colour picker; the value is `#RRGGBB`. With a `palette`, fixed swatches replace the picker, e.g. for LEDs, which show only a few colours well: `value` is what is stored (the RGB the LED gets), `swatch` the colour drawn on screen when it differs, `label` the name shown for the chosen one (translated like `name`). |
| `addSelectIcon(field, options?)` | `options.iconSet`: `'material'` (default) or, since SDK 2.2 (modue 1.0.2), `'widget'` | Icon picker; the value is the icon's name. `'material'` offers Material Symbols names, drawn with the `'Material Symbols Outlined'` font. `'widget'` offers the widget design system's icons (Hugeicons Bulk Rounded, 24 × 24). A display widget draws one with an element that has `data-modue-icon="<name>"` and `mask-image: var(--modue-icon)`: the app sets `--modue-icon` to the icon as a `url()`, and leaves it unset for a name it does not have, so give `var()` a fallback. |
| `addDate(field)` / `addTime(field)` | | Date or time. |
| `addFile(field, options?)` / `addMultiFile(field, options?)` | `{ filters?: { name, extensions }[] }` | One file or several. |
| `addButton(field)` | `field.handler: () => void`, `field.renderer?` | A button that runs the handler. |
| `addArray(field, creator)` | `(fields) => fields.add…` | A list of rows, each with the given fields. |
| `addGroup(field, creator)` | `(fields) => fields.add…` | A titled group of fields. |
| `addWizard(field, steps)` | `steps: { title, description?, visibleWhen?, fields }[]` | Plugin settings only: fields split into steps. |
| `registerOnConfigurationChangeHandler(handler)` | | See [Widget lifecycle and events](#widget-lifecycle-and-events). On the plugin settings the handler gets no `instance`. |

---

## System data: subscriptions

Called on a widget when registering it. The handler runs on every change; most subscriptions also send the current value when the widget starts.

| Call | Handler receives | Description | Systems |
|---|---|---|---|
| `useSystemVolume(handler)` | `value: number` (0 to 100) | Volume of the default output. | Windows, macOS, Linux |
| `useSystemOutputMute(handler?)` | `value: boolean` | Whether the output is muted. | Windows, macOS, Linux |
| `useMicrophoneSystemVolume(handler, fieldKey?)` | `value: number` | Microphone volume. `fieldKey` names a settings field that holds the device to follow. | Windows, macOS, Linux |
| `useMicrophoneSystemMuteState(handler, fieldKey?)` | `value: boolean` | Whether the microphone is muted. | Windows, macOS, Linux |
| `useSystemAvailableDevices(handler?)` | `{ devices }`: list of [audio devices](#values-and-data-shapes) | Output devices. Also fills `instance.speakers`. | Windows, macOS, Linux |
| `useSystemAvailableMicrophoneDevices(handler?)` | `{ devices }`: list of audio devices | Input devices. Also fills `instance.microphones`. | Windows, macOS, Linux |
| `useAudioApps(handler?)` | `{ audioAvailableApps }`: list of [audio apps](#values-and-data-shapes) | Apps that play sound. Also fills `instance.availableAudioApplications`. | Windows, macOS, Linux |
| `useSystemInstalledApps(handler?)` | `{ apps }`: list of `{ id, name, icon? }` | Installed apps. Also fills `instance.applications`. | Windows, macOS, Linux |
| `useSystemRunningApps(handler?)` | `{ apps }`: list of `{ id }` | Which installed apps are running. Also fills `instance.runningApplications`. | Windows, macOS, Linux (since SDK 2.1, X11 with `wmctrl`) |
| `useSystemFocusedApp(handler)` | `{ id, elevated? }` | Since SDK 2.1. The app whose window is in front. `id` is an id from `useSystemInstalledApps`, or `null` for an app that list does not have. `elevated` (Windows only): `true` when the app runs as administrator and modue does not, so Windows drops keys sent to it. | Windows, macOS, Linux (X11 with `xdotool`) |
| `useSystemPeakValue(handler)` | `{ app_id, value: { left, right } }` | Sound level of apps. On macOS use `useAudioTap` of the [macOS group](#macos-only-group) instead. | Windows, Linux |
| `useMicrophonePeakValue(handler)` | `{ value: { left, right }, paused? }` | Sound level of the default microphone. On macOS a Bluetooth microphone reports 0 until another app records from it (always 0 before macOS 14.2); `paused` is then `'untilInUse'` (or `'unsupported'`), so a widget can say why the meter is still. | Windows, macOS, Linux |
| `useSystemMonitorResources(handler?, options?)` | [resources](#values-and-data-shapes) | CPU, GPU, RAM, disk, network and sensors, about once a second. `options.include` adds costly sections: `'perCore'`, `'processes'`, `'storageHealth'`. | Windows, macOS, Linux |
| `useSensorAccess(handler)` | `{ elevated, driverInstalled, driverName?, sensorsAvailable? }` | Whether the app can read low-level sensors (admin rights, the sensor driver). | Windows, Linux |
| `useSystemNowPlaying(handler)` | [now playing](#values-and-data-shapes) | The track the system's media controls show. Also enables `instance.system.nowPlaying`. | Windows, macOS, Linux |
| `usePresets(handler?)` | `{ presets, currentPreset }` | The user's presets and the current one. Also fills `instance.presets` and `instance.currentPreset`. | All systems |

---

## System commands

Called on `instance`. A command marked "enable with" does nothing until the widget calls that method when it is registered.

### Done by the app or the hardware

| Call | Parameters | Description | Systems |
|---|---|---|---|
| `sendHIDCodes(keyCodes, applicationId?)` | `keyCodes: number[]` (USB HID key codes) | The modue types the keys as a USB keyboard. Since modue 1.0.3 needs `systemControl`; a report that presses nothing (a release) always goes through. | All systems |
| `sendHIDMouse(buttons?, xAxis?, yAxis?, wheel?, horizontalWheel?)` | all `number` | The modue moves, clicks or scrolls as a USB mouse. Since modue 1.0.3 needs `systemControl`. | All systems |
| `openUrl(url)` | `url: string` | Opens the link in the default browser or mail client. Only `http:`, `https:` and `mailto:`. Needs `systemControl`. | All systems |
| `switchToNextPreset()` | | Switches to the next preset, after the last one to the first. Resolves with an [action result](#action-results). | All systems |
| `switchToPreviousPreset()` | | Switches to the previous preset, before the first one to the last. Resolves with an [action result](#action-results). | All systems |
| `switchToPreset(presetIdentifier)` | `string`: preset id (preferred) or name | Switches to that preset. Resolves with an [action result](#action-results). | All systems |

### Done by the operating system

All of these need the `systemControl` permission, except `system.nowPlaying.triggerMessage()` and `system.triggerVolume()`, which only ask for a value to be sent again. `system.nowPlaying.sendAction` needs it since modue 1.0.3.

| Call | Parameters | Description | Enable with | Systems |
|---|---|---|---|---|
| `setSystemVolume(volume, deviceType, deviceId?)` | `volume: number` (0 to 100), `deviceType: 'Speakers' \| 'Microphone'`, `deviceId?: string` (default device when omitted) | Sets the volume of an output or input device. | `useSystemVolume(handler)` | Windows, macOS, Linux |
| `setSystemOutputMute(value)` | `boolean` | Mutes or unmutes the output. | `useSystemOutputMute()` | Windows, macOS, Linux |
| `muteMicrophone(deviceId)` / `unmuteMicrophone(deviceId)` | `deviceId: string` | Mutes or unmutes a microphone. | `useSystemMuteMicrophone()` / `useSystemUnmuteMicrophone()` | Windows, macOS, Linux |
| `setControlSystemMediaPlayer(action, position?)` | `action`: see [media actions](#media-actions); `position?: number` in seconds, for `'seek'` | Controls the current media player. | `useSystemControlSystemMediaPlayer()` | Windows, macOS, Linux (see media actions) |
| `openApp(appId)` | `appId: string`, an id from `instance.applications` | Starts an app, or brings it to the front when it already runs. Resolves with an [action result](#action-results). | `useOpenApp()` | Windows, macOS, Linux |
| `focusApp(name)` | `name: string` | Brings an app to the front. | | Windows, macOS, Linux |
| `pressKeystrokes(keyCodes, appId?)` | `keyCodes: number[]`, `appId?: string` | Presses a key combination in the system; with `appId`, in that app. Resolves with an [action result](#action-results). | `useKeystrokes()` | Windows, macOS, Linux |
| `setSwitchVirtualDesktop(side)` | `'Left' \| 'Right'` | Moves to the neighbouring virtual desktop. | `useSystemSwitchVirtualDesktop()` | Windows, macOS, Linux |
| `takeScreenshot(folder?, options?)` | `folder?: string` (the system's screenshots folder when empty), `options?: { screenId?, fileName?, format?: 'png' \| 'jpg' }` | Saves one screen as a file. Resolves with `{ success, path?, error?, message? }`; `error` is `'folder'`, `'screen'`, `'permission'`, `'denied'`, `'unsupported'` or `'failed'`. | `useSystemTakeScreenshot()` | Windows, macOS, Linux (whole desktop only) |
| `listScreens()` | | Resolves with the connected screens: `{ id, name, primary }[]`. | `useSystemTakeScreenshot()` | Windows, macOS (empty on Linux) |
| `system.nowPlaying.sendAction(action, position?)` | as `setControlSystemMediaPlayer` | Controls the player that is playing. | `useSystemNowPlaying(handler)` | Windows, macOS, Linux |
| `system.nowPlaying.triggerMessage()` | | Asks for the current track to be sent again to the `useSystemNowPlaying` handler. | `useSystemNowPlaying(handler)` | Windows, macOS, Linux |
| `system.triggerVolume()` | | Asks for the current volume to be sent again to the `useSystemVolume` handler. | `useSystemVolume(handler)` | Windows, macOS, Linux |

### Action results

Since SDK 2.1 `openApp`, `pressKeystrokes`, `switchToPreset`, `switchToNextPreset` and `switchToPreviousPreset` resolve with `{ success, error?, message? }` and never reject. In an app older than 1.0.0 they resolve `undefined`.

| `error` | Meaning |
|---|---|
| `'denied'` | The plugin does not have the `systemControl` permission. |
| `'unsupported'` | The widget did not call `useOpenApp()` or `useKeystrokes()`, or the system has no support. |
| `'timeout'` | No answer came in time. The action may still have happened. |
| `'blocked'` | `pressKeystrokes` on Windows: the window in front runs as administrator and modue does not, so Windows dropped the keys. |
| `'failed'` | Anything else; `message` says what. |

For `pressKeystrokes`, success means the system accepted the keys, not that the app acted on them. A preset switch to the preset that is already current succeeds with the `message` `'Already active'`.

### Media actions

| Action | Description | Systems |
|---|---|---|
| `'play/pause'` | Play or pause. | Windows, macOS, Linux |
| `'next'` / `'previous'` | Next or previous track. | Windows, macOS, Linux |
| `'skipForward'` / `'skipBackward'` | 15 seconds forward or back. | Windows, macOS |
| `'seek'` | To `position`, in seconds from the start of the track. | Windows, macOS |
| `'shuffle'` | Shuffle on or off. | Windows, macOS |
| `'repeat'` | The next repeat mode: off, list, track. | Windows, macOS |

A player that does not offer an action (a browser tab has no shuffle) ignores it.

---

## Windows-only group

Opt-ins are set with `useWindowsSDK((windows) => windows.use…())` when the widget is registered. Commands are on `instance.windows`, which is `undefined` on other systems, so call them as `instance.windows?.…`. Since modue 1.0.3 the commands of this group need `systemControl`, except `triggerAppVolume` ([Permissions](permissions.md#what-needs-no-permission)).

`@modue/plugin-types` declares every opt-in call of the three system groups since 2.2.3. With an older version, update it, or cast the group for a call TypeScript does not know: `useWindowsSDK((windows) => (windows as any).useZoom())`.

| Command | Parameters | Description | Enable with |
|---|---|---|---|
| `setAppVolume(volume, applicationId)` | `volume: number` (0 to 100), `applicationId: string` from `instance.availableAudioApplications` | Sets one app's volume. | `useAppVolume(fieldKey, handler)` |
| `triggerAppVolume(appId)` | `appId: string` | Asks for the app's volume to be sent again. | `useAppVolume(fieldKey, handler)` |
| `setMuteApp(applicationId)` / `setUnmuteApp(applicationId)` | `applicationId: string` | Mutes or unmutes one app. | `useMuteApp()` / `useUnmuteApp()` |
| `setChooseOutputDevice(deviceId)` | `deviceId: string` from `instance.speakers` | Makes the device the default output. | `useChooseOutputDevice()` |
| `setChooseInputDevice(deviceId)` | `deviceId: string` from `instance.microphones` | Makes the device the default input. | `useChooseInputDevice()` |
| `setCycleAppWindows(direction)` | `'Forward' \| 'Backward'` | One step in the app switcher (Alt+Tab). | `useCycleApp()` |
| `setCycleBrowserTab(direction)` | `'Forward' \| 'Backward'` | Next or previous tab in the focused window (Ctrl+Tab). | `userCycleBrowserTab()` |
| `setScroll(direction, speed)` | `'Up' \| 'Down' \| 'Left' \| 'Right'`, `speed: number` | Scrolls, as a mouse wheel does. | `useScroll()` |
| `setOpenPath(path)` | `path: string`; environment variables such as `%USERPROFILE%` are expanded | Opens a folder in Explorer; shows a file in its folder. A file is never run or opened. | `useOpenPath()` |
| `setZoom(direction)` | `'In' \| 'Out'` | Zooms the focused window (Ctrl +/-). | `useZoom()` |
| `setScreenBrightness(brightness)` | `number` (0 to 100) | Sets the display brightness. | `useSystemScreenBrightness(handler)` |

| Subscription | Handler receives | Description |
|---|---|---|
| `useAppVolume(fieldKey, handler)` | `(appId: string, value: number, instance)` | The volume of the app chosen in the settings field `fieldKey`. Call it once per field for a widget with several app slots. |
| `useSystemScreenBrightness(handler)` | `(value: number, instance)` | The display brightness, 0 to 100. |
| `useSystemPeakValue(handler)` | `({ app_id, value: { left, right } }, instance)` | Older form of the cross-platform `useSystemPeakValue` of [System data: subscriptions](#system-data-subscriptions); prefer that one. |

---

## macOS-only group

Opt-ins are set with `useMacOsSDK((macos) => macos.use…())`. Commands are on `instance.macos`, `undefined` on other systems. Since modue 1.0.3 they need `systemControl`, except `disableAudioTap`. The note on TypeScript in the [Windows-only group](#windows-only-group) applies here too.

| Command | Parameters | Description | Enable with |
|---|---|---|---|
| `enableAudioTap(appId)` / `disableAudioTap(appId)` | `appId: string`, the app's bundle id | Starts or stops listening to one app's sound, which makes its level and volume available. macOS 14.2 or newer. | none; `useAudioTap(config)` gives the app list and levels |
| `setAppTapVolume(appId, volume)` | `appId: string`, `volume: number` from `0.0` (silent) to `2.0` (boost); `1.0` is unchanged | Sets the volume of a tapped app. | none |
| `setMuteApp(applicationId)` / `setUnmuteApp(applicationId)` | `applicationId: string`, the app's bundle id | Mutes or unmutes one app through its audio tap. Unmute puts back the volume from before the mute. macOS 14.2 or newer. | `useMuteApp()` / `useUnmuteApp()` |
| `setChooseOutputDevice(deviceId)` | `deviceId: string` | Makes the device the default output. | `useChooseOutputDevice()` |
| `setChooseInputDevice(deviceId)` | `deviceId: string` | Makes the device the default input. | `useChooseInputDevice()` |
| `setCycleAppWindows(direction)` | `'Forward' \| 'Backward'` | One step in the app switcher (Cmd+Tab). Needs the Accessibility permission for modue. | `useCycleApp()` |
| `setScroll(direction, speed)` | `'Up' \| 'Down' \| 'Left' \| 'Right'`, `speed: number` | Scrolls, as a mouse wheel does. Needs the Accessibility permission. | `useScroll()` |
| `setOpenPath(path)` | `path: string`; `~` is the home folder | Opens a folder in Finder; shows a file or an app in Finder. | `useOpenPath()` |
| `setScreenBrightness(brightness)` | `number` (0 to 100) | Sets the brightness of the built-in or an Apple display. | `useSystemScreenBrightness(handler)` |

| Subscription | Handler receives | Description |
|---|---|---|
| `useAudioTap({ onAppsChange?, onLevelsChange? })` | `onAppsChange(apps, instance)`: `{ id, name, icon?, active, volume }[]`. `onLevelsChange(levels, instance)`: `{ [appId]: { left, right, spectrum? } }` | The apps that can be tapped, and the sound levels of the tapped ones. |
| `useSystemScreenBrightness(handler)` | `(value: number, instance)` | The display brightness, 0 to 100. |
| `useSystemNowPlaying(handler)` | now playing | Older form of the cross-platform `useSystemNowPlaying` of [System data: subscriptions](#system-data-subscriptions); prefer that one. |

---

## Linux-only group

Opt-ins are set with `useLinuxSDK((linux) => linux.use…())`. Commands are on `instance.linux`, `undefined` on other systems. Since modue 1.0.3 they need `systemControl`. The note on TypeScript in the [Windows-only group](#windows-only-group) applies here too.

| Command | Parameters | Description | Enable with |
|---|---|---|---|
| `setAppVolume(volume, appId)` | `volume: number` (0 to 100), `appId: number` from `instance.availableAudioApplications` | Sets one app's volume. | `useAppVolume(fieldKey, handler)` |
| `muteApp(appId)` / `unmuteApp(appId)` | `appId: number` | Mutes or unmutes one app. | `useMuteApp()` / `useUnmuteApp()` |
| `setChooseOutputDevice(deviceId)` | `deviceId: string` | Makes the device the default output. | `useChooseOutputDevice()` |
| `setChooseInputDevice(deviceId)` | `deviceId: string` | Makes the device the default input. | `useChooseInputDevice()` |

| Subscription | Handler receives | Description |
|---|---|---|
| `useAppVolume(fieldKey, handler)` | `(appId: string, value: number, instance)` | The volume of the app chosen in the settings field `fieldKey`. One field per widget. |
| `useSystemPeakValue(handler)` | `({ app_id, value: { left, right } }, instance)` | Older form of the cross-platform `useSystemPeakValue`; prefer that one. |

---

## Storage, logs, messages, shell commands

| Call | Parameters | Description | Systems |
|---|---|---|---|
| `store.get(propertyName)` | `string` | Reads a stored value of this plugin. | All systems |
| `store.set(propertyName, data)` | `string`, any value | Stores a value. A value whose name matches a plugin settings field shows in that field. | All systems |
| `store.remove(propertyName)` | `string` | Removes a stored value. | All systems |
| `log.info(…)` / `log.warn(…)` / `log.error(…)` / `log.debug(…)` | any values | Writes to the plugin's log file, `<userData>/pluginLogs/<name>.log` (without `@modue/`). `console.log` writes nothing, see [Plugin environment](plugin-environment.md). | All systems |
| `configuration.useMessages().showMessage(message)` | `{ title, message, actions: { name, handler }[], disableCancelAction? }` | Shows a dialog in the app with the given buttons. | All systems |
| `configuration.useServiceDiscovery().browse(type, options?)` | `type`: `'_name._tcp'` or `'_name._udp'`, `options?: { timeoutMs? }` (500–10000, default 3000) | Finds services on the local network with multicast DNS (DNS-SD / Bonjour), e.g. Home Assistant (`'_home-assistant._tcp'`). Resolves after the timeout with `{ name, type, host, port, addresses, txt }[]`, empty when nothing answered. Plugins can't open UDP sockets, so the app sends the query. Needs the plugin's **Local network** permission (off by default); without it, rejects with `code: 'plugin-permission-denied'`. | All systems |
| `configuration.convertImage(input, options)` | `input: Uint8Array \| ArrayBuffer`, `options: { width, height, fit?: 'cover' \| 'contain' \| 'fill', format?: 'jpeg' \| 'png' }`; `width` and `height` from 1 to 2048 pixels | Since SDK 2.1. Scales an image (JPEG, PNG, WebP, GIF, AVIF, TIFF, SVG) in the app and resolves with a data URL of that size. Give a display widget this, not the original photo. Rejects for an image over 64 MB or one it cannot read. | All systems |
| `configuration.getPluginPermissions()` | | Returns the plugin's switches as the app last sent them: `{ systemControl, systemActionExecution, microphone?, notifications?, localNetwork?, filesystem?, childProcess? }` ([Permissions](permissions.md#for-authors)). | All systems |
| `configuration.useCommands().executeCommand(command)` | `command: string` | Runs a shell command. Needs the `systemActionExecution` permission and, since modue 1.0.3, `childProcess` as well ([Permissions](permissions.md#commands)). | Windows, macOS, Linux |
| `configuration.useCommands().executeCommandWithResponse(command, handler, timeout?)` | `handler: ({ success, output?, error? }) => void`, `timeout?: number` in ms | Runs a shell command and passes its output to the handler. Needs the same permissions; without them `success` is `false` and `error` starts with `Permission denied`. | Windows, macOS, Linux |

---

## Secrets

`configuration.useSecrets()` gives encrypted storage for tokens and passwords. Values never appear in settings, presets or the app's state; they are deleted when the plugin is uninstalled. All work on **all systems**.

| Call | Parameters | Description |
|---|---|---|
| `get(key)` | `key: string`, or the value of a `'secret'` settings field | Resolves with the stored value, or `undefined`. |
| `set(key, value)` | `key: string`, `value: string` (up to 64 KiB) | Stores the value. |
| `delete(key)` | `key: string` | Removes the value. |
| `isAvailable()` | | Resolves with whether secrets can be saved, encrypted with a system key. On Linux without a keyring `available` is false and `set()` fails. A keyring installed or unlocked later is found only after modue restarts. |

Each method rejects with an error whose `code` is `'unavailable'`, `'invalid-key'`, `'too-large'` or `'failed'`.

---

## Sign-in with OAuth

`configuration.useAuth()` signs the plugin in to a provider declared under `modue.oauth` in the plugin's `package.json`. The app runs the sign-in, keeps the tokens encrypted and refreshes them. All work on **all systems**.

| Call | Parameters | Description |
|---|---|---|
| `authorize(provider, options?)` | `provider: string` (its key in `package.json`), `options?: { scopes?: string[] }` | Starts a sign-in; resolves with the account `{ provider, id, name, scopes }`. Call it from a user action, such as a settings button. Can wait up to 30 minutes. |
| `getAccessToken(provider, accountId?)` | `accountId?: string` (first account when omitted) | Resolves with `{ accessToken, clientId, expiresAt, account }`. Call it before each API request; the token is refreshed when due. Rejects with `reauth-required` when the user must sign in again. |
| `listAccounts(provider)` | | Resolves with the signed-in accounts. |
| `signOut(provider, accountId?)` | all accounts when `accountId` is omitted | Signs out and revokes the tokens. |

### Declaring a provider

The plugin brings its own client: you register an application at the provider as a **public** client, without a secret, and declare it under `modue.oauth` in `package.json`. The tokens are kept apart from `useSecrets()`, which cannot read them, and are deleted when the plugin is uninstalled. The plugin never sees a refresh token. No permission is needed.

Two flows, both without a client secret:

- `device_code` (RFC 8628): the app shows a dialog with a code and a button that opens the provider's page; the user approves there. For providers that support it: Twitch, Microsoft, GitHub, Google (limited scopes).
- `auth_code_pkce` (RFC 7636): the app opens the provider's page in the browser and receives the answer on a loopback redirect, `http://127.0.0.1:<port>/<path>`. For Spotify, Google, X, most OpenID Connect providers.

Providers that accept only confidential clients (a client secret in the code exchange: Discord, Slack, Notion, …) **cannot** be used: a secret in a package is readable by anyone. Say so instead of shipping a secret.

`modue.oauth` maps a key of your choice (lowercase letters, digits, `-` and `_`; at most 40 characters) to the provider. The plugin passes that key to every call.

```json
"modue": {
  "oauth": {
    "twitch": {
      "name": "Twitch",
      "flow": "device_code",
      "clientId": "<your Twitch client ID>",
      "deviceAuthorizationUrl": "https://id.twitch.tv/oauth2/device",
      "tokenUrl": "https://id.twitch.tv/oauth2/token",
      "revokeUrl": "https://id.twitch.tv/oauth2/revoke",
      "scopes": ["user:read:chat"],
      "userInfo": {
        "url": "https://id.twitch.tv/oauth2/validate",
        "authScheme": "OAuth",
        "idField": "user_id",
        "nameField": "login",
        "revalidateMinutes": 60
      }
    },
    "spotify": {
      "name": "Spotify",
      "flow": "auth_code_pkce",
      "clientId": "<your Spotify client ID>",
      "authorizationUrl": "https://accounts.spotify.com/authorize",
      "tokenUrl": "https://accounts.spotify.com/api/token",
      "redirectUri": "http://127.0.0.1:8888/callback",
      "scopes": ["user-read-playback-state"],
      "userInfo": { "url": "https://api.spotify.com/v1/me", "idField": "id", "nameField": "display_name" }
    }
  }
}
```

| Field | Flow | Rule |
|---|---|---|
| `flow` | both | `device_code` or `auth_code_pkce`. |
| `clientId` | both | The client ID of your application at the provider. Public, fine to ship. |
| `name` | both | Shown in the sign-in dialog; default: the key. At most 40 characters. |
| `tokenUrl` | both | Token endpoint. Every URL must be `https:`. |
| `revokeUrl` | both | Optional; called on `signOut` (RFC 7009). |
| `scopes` | both | The scopes the plugin may ask for (default `[]`). `authorize` asks for all of them unless it names a subset; an undeclared scope is rejected. |
| `userInfo` | both | Optional. Who signed in: `url` is called with `Authorization: <authScheme> <token>` (`authScheme` default `Bearer`); `idField`, `nameField` are dot paths in the JSON answer (`data.0.id` for Twitch Helix `/users`). `revalidateMinutes` (5–1440) re-checks a token in use and refreshes it when rejected; Twitch requires 60. Without `userInfo` the plugin has one account per provider, ID `default`. |
| `clientSecret` | both | Only for providers that give installed apps a non-confidential secret (Google "Desktop app" clients). Never a real secret. |
| `deviceAuthorizationUrl` | `device_code` | Device authorization endpoint. |
| `authorizationUrl` | `auth_code_pkce` | Authorization endpoint. |
| `redirectUri` | `auth_code_pkce` | Loopback only: `http://127.0.0.1`, `http://localhost` or `http://[::1]`, with a path, no query. Without a port the app picks a free one (Google, Microsoft ignore the loopback port); with a port (Spotify needs one) register exactly this URI at the provider. Default `http://127.0.0.1/callback`. |
| `authorizationParams` | `auth_code_pkce` | Extra authorization parameters, e.g. `{ "access_type": "offline", "prompt": "consent" }` for a Google refresh token. Cannot set `response_type`, `client_id`, `redirect_uri`, `scope`, `state`, `code_challenge`, `code_challenge_method`. |

The app validates the declaration only when a sign-in or token call runs: an invalid one fails that call with `not-configured` and the app log names the field. `npx @modue/plugin-check` checks it before upload.

Each call rejects with an error whose `code` is `'unknown-provider'` (not in `modue.oauth`), `'not-configured'` (invalid declaration), `'invalid-scopes'`, `'busy'` (another sign-in is open), `'cancelled'` (user closed the dialog), `'expired'`, `'denied'` (user refused on the provider's page), `'no-account'`, `'reauth-required'` (the provider no longer accepts the tokens; the account was removed: show "sign in again"), `'unavailable'` (no OS encryption), `'network'` or `'failed'`.

Widgets that need the account check `listAccounts()` (or catch `'no-account'` / `'reauth-required'`) and show "Sign in in the plugin settings" instead of failing silently. Declare `network` in `modue.permissions`: the plugin calls the provider's API. In the README, say which provider the plugin signs in to and what it reads or changes there.

Plugin settings also have `useInternalAuthorizationHandler(handler, action?)`: the handler receives, as an object, the query parameters of a link `modue://{pluginName}/{action}?{query}` (or `modue://{pluginName}?{query}` without `action`). In the plugin name, `@` is dropped and `/` becomes `-`.

---

## Microphone and audio playback

Both work on **all systems**.

### Microphone: `configuration.useMicrophoneCapture()`

Needs the plugin's `microphone` permission.

| Call | Parameters | Description |
|---|---|---|
| `listDevices()` | | Resolves with the microphones: `{ id, label, isDefault }[]`. |
| `start(options?)` | `{ device?, sampleRate?, chunkMs?, echoCancellation?, noiseSuppression?, maxSeconds?, format?: 's16le', channels?: 1 }` | Starts capturing raw audio, for at most 60 seconds. Resolves with a session. |
| `startLevel(options?)` | `{ device?, intervalMs?, echoCancellation?, noiseSuppression? }` | Starts reading only the level of a microphone, with no time limit. Resolves with a session. |

| Session call | Description |
|---|---|
| `onChunk(handler)` | Capture only: `handler(base64Pcm)` gets each chunk, 16-bit signed little-endian mono PCM. Returns a function that removes the handler. |
| `onLevel(handler)` | Level only: `handler({ rms, peak })` in dBFS, every `intervalMs`. |
| `onEnd(handler)` | `handler(reason)` runs once when the session ends. |
| `stop()` | Stops the session. |

`start` and `startLevel` reject with an error whose `code` is `'plugin-permission-denied'`, `'os-permission-denied'`, `'no-device'`, `'busy'` or `'failed'`. Up to 8 sessions can run in the whole app.

### Playback: `configuration.useAudioPlayback()`

| Call | Parameters | Description |
|---|---|---|
| `play(source, options?)` | `source`: `{ url, headers? }` (http or https) or `{ data, mimeType }` (base64, up to 10 MB). `options?: { volume? }` | Plays on the default output. A new `play()` stops this plugin's previous playback. Resolves with `{ id, onEnd(handler), stop() }`. Rejects with `'invalid-source'`, `'too-large'` or `'failed'`. |

---

## Notifications of other apps

`configuration.useSystemNotifications()` reads the notifications other apps show. Needs the plugin's `notifications` permission. Works on **all systems**, with these differences:

| System | Source | Notes |
|---|---|---|
| Windows | The user's notification database, read about every 2 seconds | `app` is the app's AppUserModelID. |
| macOS | The Notification Center database, about every 2 seconds | `app` is the bundle id. macOS 15 needs Full Disk Access for modue. |
| Linux | The desktop's notification server | Needs `busctl` (part of systemd). |

| Call | Parameters | Description |
|---|---|---|
| `subscribe(options, handler)` | `options: { apps?: string[], history?: boolean }`, `handler: ({ id, app, title, body, time }) => void` | Calls the handler for each new notification of the listed apps (every app when empty). With `history: true`, first for those still shown. Resolves with a subscription: `onRemoved(handler)`, `onEnd(handler)`, `stop()`. |
| `dismiss(ids)` | `ids: string[]` | Removes notifications from the system's notification centre. Linux only; rejects with `'unsupported'` elsewhere. |

`subscribe` rejects with `'plugin-permission-denied'`, `'os-permission-denied'`, `'unsupported'`, `'invalid-options'` or `'failed'`.

---

## Language and theme

All work on **all systems**.

| Call | Parameters | Description |
|---|---|---|
| `configuration.registerI18n(i18n)` | translations by language | Registers the plugin's translations; names of widgets and settings fields are looked up in them. |
| `configuration.getLanguage()` | | The app's current language code. |
| `configuration.onLanguageChange(handler)` | `(language: string) => void` | Runs when the language changes. Returns a function that removes the handler. |
| `configuration.getTheme()` | | `'light'` or `'dark'`. |
| `configuration.onThemeChange(handler)` | `(theme) => void` | Runs when the theme changes. Returns a function that removes the handler. |

---

## Values and data shapes

| Name | Shape |
|---|---|
| Audio device | `{ id: string, name: string, device_type: 'Speakers' \| 'Microphone', isDefault?: boolean }` |
| Audio app | `{ id: number, key?: string, name: string, icon: string, volume: number }` |
| Installed app | `{ id: string, name: string, icon?: string }` |
| Preset | `{ id: string, name: string, isDefault: boolean }` |
| Now playing | `{ title, artist, album, elapsedTime, duration, artwork, playerUniqueIdentifier, description, isPlaying }`; times in seconds, `artwork` as base64 |
| Resources | `cpu`, `gpu`: `{ usageInPercentage, temperatureInCelsius, clockInMhz, fanSpeedInRpm }`; `ram`: `{ usageInPercentage }`; `disk`: `{ storageUsedInPercentage, storageUsedInBytes?, storageTotalInBytes?, storageAvailableInBytes? }`; `network`: `{ wifi, ethernet }`, each `{ downloadInKbs, uploadInKbs }`; optional details: `cpuDetails`, `ramDetails`, `gpus`, `volumes`, `physicalDisks`, `networkInterfaces`, `fans`, `topProcesses`, `battery`, `uptimeInSeconds`, `sensorAccess` |
| Direction values | Cycle: `'Forward'`, `'Backward'`. Scroll: `'Up'`, `'Down'`, `'Left'`, `'Right'`. Zoom: `'In'`, `'Out'`. Desktop: `'Left'`, `'Right'`. |
| Platform | `'win32'` (Windows), `'darwin'` (macOS), `'linux'` (Linux) |

---

## MIDI

`configuration.useMidi()` reaches the computer's MIDI ports. Plugins can't load native MIDI libraries (the sandbox refuses `.node` addons), so the app opens the ports. No permission is needed.

| System | Ports | Virtual ports |
|---|---|---|
| macOS | Every CoreMIDI source and destination. Ids are CoreMIDI unique ids. | Yes: `{ virtual: 'Name' }` |
| Windows | Every port WinMM lists, including loopMIDI ports. Ids are the port names (WinMM cuts them to 31 characters); a second port with the same name is `'Name #2'`. | No: ask the user to create a loopMIDI port and open it by id |
| Linux | Not supported: every call rejects with `'unsupported'`. | No |

| Call | Parameters | Description |
|---|---|---|
| `listPorts()` | – | Resolves with `{ inputs, outputs, virtual }`: ports as `{ id, name, online }`, and whether `{ virtual }` ports can be created here. |
| `openInput(port, handler)` | `port`: an input id or `{ virtual: name }`, `handler: ({ type, bytes, channel?, number?, value? }) => void` | Calls the handler for each message received on the port. Resolves with `{ portId, onEnd(handler), close() }`. |
| `openOutput(port)` | `port`: an output id or `{ virtual: name }` | Resolves with `{ portId, onEnd(handler), close(), send(bytes) }`. |
| `output.send(bytes)` | `bytes: number[]`, 1–1024 integers from 0 to 255 | Sends one or more messages (running status is allowed). Not answered; throws `'invalid-options'` for bad bytes. Bytes sent after the port ended are dropped. |

- A received message always starts with its status byte. `type` is `note_on`, `note_off`, `control_change`, `pitch_bend`, `program_change`, `channel_pressure`, `polyphonic_pressure`, `sysex` or `system`. A note-on with velocity 0 is a `note_off`. `channel` is 1–16; pitch bend `value` is 0–16383. A sysex arrives whole, F0 to F7.
- A virtual port (macOS) is a source (`openOutput`) or destination (`openInput`) other apps see under the name (1–63 characters) while the plugin keeps it open.
- `onEnd` reasons: `'closed'` (the plugin closed it), `'unavailable'` (the device was unplugged), `'error'` (the app's MIDI service restarted: open the port again).
- Ports close when the plugin stops. Several plugins may open the same port.
- Calls reject with an error whose `code` is `'unsupported'`, `'not-found'`, `'invalid-options'` or `'failed'`.

```js
const midi = configuration.useMidi();
const { inputs, outputs } = await midi.listPorts();
const out = await midi.openOutput(outputs[0].id);
out.send([0x90, 60, 127]);
const input = await midi.openInput(inputs[0].id, (message) => log.info(message.type, message.bytes));
input.onEnd((reason) => log.info('MIDI input ended:', reason));
```
