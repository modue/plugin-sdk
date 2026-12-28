// A display that asks a web address once a minute and shows whether it answers.
// It shows a widget setting, a timer for each widget on a module that is stopped again, `fetch` with a time
// limit, and what the widget draws when the request fails. `fetch` is why package.json declares `network`.
import type { PluginStartup, IPluginWidgetInstance } from '@modue/plugin-types';
import statusUI from './ui-status'; // ui/status.tsx as a string (see tsup.config.ts)

const EVERY_MS = 60_000;
const TIMEOUT_MS = 10_000;

const plugin: PluginStartup = (configuration, _store, log) => {
  const timers = new Map<string, ReturnType<typeof setInterval>>(); // by instance.id

  const check = async (instance: IPluginWidgetInstance, address: string) => {
    let url: URL;
    try {
      url = new URL(address);
    } catch {
      instance.updateProps?.({ state: 'unset', host: '', detail: 'Set an address' });
      return;
    }
    const controller = new AbortController();
    const limit = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const started = Date.now();
    try {
      const response = await fetch(url.href, { signal: controller.signal });
      instance.updateProps?.({
        state: response.ok ? 'up' : 'down',
        host: url.host,
        detail: `${response.status} in ${Date.now() - started} ms`,
      });
    } catch (error) {
      // No network, an unknown host, a refused connection or the time limit
      log.warn('no answer from', url.href, String(error));
      instance.updateProps?.({ state: 'down', host: url.host, detail: 'No answer' });
    } finally {
      clearTimeout(limit);
    }
  };

  const stop = (id: string) => {
    clearInterval(timers.get(id));
    timers.delete(id);
  };

  const start = (instance: IPluginWidgetInstance, address: string) => {
    stop(instance.id);
    void check(instance, address);
    timers.set(instance.id, setInterval(() => void check(instance, address), EVERY_MS));
  };

  const address = (instance: IPluginWidgetInstance) => String((instance.configuration as { url?: unknown })?.url ?? '');

  configuration
    .registerDisplay({ name: 'Web status' })
    .setSize(1, 2) // rows, columns
    .setUI(statusUI, { state: 'unset', host: '', detail: 'Set an address' })
    .addInput({ key: 'url', name: 'Address', description: 'For example https://example.com' }, 'string')
    .registerOnInitializeHandler((instance) => start(instance, address(instance)))
    .registerOnConfigurationChangeHandler(({ key, value }, instance) => {
      if (key === 'url') start(instance, String(value ?? ''));
    })
    // Sent by the UI when the display is tapped (ui/status.tsx): ask now, without waiting for the timer.
    .registerEventHandler('refresh', (_value, instance) => void check(instance, address(instance)))
    .registerOnDeactivateHandler(stop);

  // The app calls this when it stops the plugin
  return () => {
    timers.forEach((timer) => clearInterval(timer));
    timers.clear();
  };
};

export = plugin;
