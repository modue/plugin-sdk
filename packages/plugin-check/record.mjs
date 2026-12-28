#!/usr/bin/env node
// Runs a plugin's main file against a recording stand-in of the SDK and writes what it registers:
// the widgets, control sets and translations.
// The shape is the one the app's plugin host reports for a running plugin (ISDKWidgetBase, IWidgetGroups, II18n).
// Usage: node record.mjs <main file> <output file>. Started by cli.mjs in its own process: a plugin may leave timers.
import fs from 'node:fs';
import Module, { createRequire } from 'node:module';
import path from 'node:path';

const [mainFile, outFile] = process.argv.slice(2);
if (!mainFile || !outFile) {
  console.error('Usage: record.mjs <main file> <output file>');
  process.exit(2);
}

const WIDGET_TYPES = { registerKey: 'key', registerKnob: 'knob', registerSlider: 'slider', registerLedCluster: 'ledCluster', registerDisplay: 'display' };
const GROUPS = { registerLedKeyLedGroup: 'ledKeyLedGroups', registerLedSlideLedGroup: 'ledSlideLedGroups', registerLedKnobKeyGroup: 'ledKnobKeyGroups' };

const contents = {
  widgets: [],
  widgetGroups: { ledKeyLedGroups: [], ledSlideLedGroups: [], ledKnobKeyGroups: [] },
  i18n: {},
};

/** What a recorded method returns instead of the recorder itself. */
const NOTHING = Symbol('nothing');

/**
 * An object on which every method exists: `onCall` records the calls that matter and may answer them;
 * otherwise a call returns the object again, so chains work. As text it is '' (plugins build strings from
 * getLanguage() and getTheme() while registering).
 */
function recorder(onCall = () => undefined) {
  const self = new Proxy(function () {}, {
    get(_target, prop) {
      // Not a thenable: `await plugin(...)` must resolve with it, not wait for it.
      if (prop === 'then') return undefined;
      if (prop === Symbol.toPrimitive) return () => '';
      if (typeof prop === 'symbol') return undefined;
      return (...args) => {
        const answer = onCall(prop, args);
        return answer === NOTHING ? undefined : (answer ?? self);
      };
    },
    apply: () => self,
  });
  return self;
}

/** The persistent store of the plugin: empty, as on a fresh install. */
const store = recorder((method) => (['get', 'load', 'getStore', 'delete', 'push'].includes(method) ? NOTHING : undefined));

/** A registered widget: the register props, then what its chain sets (size, UI). */
function widget(type, [props, platform]) {
  const { name, category, modules } = props ?? {};
  const entry = {
    name,
    widgetType: type,
    ...(category !== undefined && { category }),
    ...(modules !== undefined && { modules }),
    ...(platform !== undefined && { platform }),
    ...(type === 'display' && { rows: 1, columns: 1 }),
  };
  contents.widgets.push(entry);
  return recorder((method, args) => {
    if (method === 'setSize') [entry.rows, entry.columns] = args;
    if (method === 'setUI') [entry.uiBundle, entry.uiProps] = args;
    return undefined;
  });
}

/** A registered control set, as the app receives it: without the `fields` builder; `default` only when true. */
function group(kind, [props]) {
  const { fields, default: isDefault, ...rest } = props ?? {};
  contents.widgetGroups[kind].push({ ...rest, ...(isDefault === true && { default: true }) });
}

/** A rejection as the SDK gives it: an Error with a `code`. */
function rejection(code) {
  return Promise.reject(Object.assign(new Error(code), { code }));
}

/** What the SDK opens (a capture, a playback, a subscription, a MIDI port): `stop` and `close` resolve. */
const session = () => recorder((method) => (method === 'stop' || method === 'close' ? Promise.resolve() : undefined));

/**
 * The SDK services whose methods return a Promise (IPluginSDKService in plugin-types), answered as on a fresh
 * install: no secret stored, nobody signed in, no microphone, MIDI port or service found. The recorder is no
 * Promise, so without these a `.then` on such a call throws, and a list of accounts reads as an account.
 */
const SERVICES = {
  useSecrets: { get: () => undefined, set: () => undefined, delete: () => undefined, isAvailable: () => ({ available: true, backend: 'unknown' }) },
  useAuth: { listAccounts: () => [], signOut: () => undefined, authorize: () => rejection('cancelled'), getAccessToken: () => rejection('reauth-required') },
  useSystemNotifications: { subscribe: session, dismiss: () => undefined },
  useMicrophoneCapture: { listDevices: () => [], start: session, startLevel: session },
  useAudioPlayback: { play: session },
  useServiceDiscovery: { browse: () => [] },
  useMidi: { listPorts: () => ({ inputs: [], outputs: [], virtual: false }), openInput: session, openOutput: session },
};

function service(answers) {
  return recorder((method) => (Object.hasOwn(answers, method) ? Promise.resolve(answers[method]()) : undefined));
}

const configuration = recorder((method, args) => {
  if (method in WIDGET_TYPES) return widget(WIDGET_TYPES[method], args);
  if (method in GROUPS) group(GROUPS[method], args);
  if (Object.hasOwn(SERVICES, method)) return service(SERVICES[method]);
  if (method === 'convertImage') return Promise.resolve('');
  if (method === 'registerI18n') [contents.i18n] = args;
  if (method === 'getLanguage') return 'en';
  if (method === 'getTheme') return 'dark';
  return undefined;
});

// As in the app's sandbox: a plugin has a few harmless built-ins, `fs` with the filesystem permission,
// `child_process` with childProcess, `os` with either, and no other Node module. A require the plugin
// guards with try/catch so fails here as it does there, without failing the check.
const permissions = process.env.MODUE_PLUGIN_PERMISSIONS ?? '*';
if (permissions !== '*') {
  const granted = permissions.split(',');
  const needs = { fs: 'filesystem', 'fs/promises': 'filesystem', child_process: 'childProcess' };
  const always = ['events', 'path', 'buffer', 'url', 'util', 'assert', 'timers', 'process', 'crypto'];
  const nodeRequire = Module.prototype.require;
  Module.prototype.require = function require(request) {
    const name = String(request).replace(/^node:/, '');
    if (Module.isBuiltin(name) && !always.includes(name)) {
      if (needs[name] && !granted.includes(needs[name])) {
        throw new Error(`Module "${name}" needs the ${needs[name]} permission: declare "${needs[name]}" in modue.permissions (the user must then allow it in the app), or use the SDK instead`);
      }
      if (name === 'os' && !granted.includes('filesystem') && !granted.includes('childProcess')) {
        throw new Error('Module "os" comes with the filesystem or childProcess permission: declare one in modue.permissions');
      }
      if (!needs[name] && name !== 'os') throw new Error(`Module "${name}" is not available to plugins: use fetch, WebSocket or the SDK instead`);
    }
    return nodeRequire.apply(this, arguments);
  };
}

try {
  const plugin = createRequire(path.resolve(mainFile))(path.resolve(mainFile));
  if (typeof plugin !== 'function') throw new Error('the main file does not export the startup function');
  const unmount = await plugin(configuration, store, recorder());
  if (typeof unmount === 'function') unmount();
  fs.writeFileSync(outFile, JSON.stringify(contents));
  process.exit(0);
} catch (error) {
  console.error(error?.stack ?? String(error));
  process.exit(1);
}
