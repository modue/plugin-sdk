// A key that counts its presses, and a display that shows the count.
// It shows two things: a value kept in `store`, which is still there after the plugin was stopped and
// started again, and two widgets of one plugin that talk to each other through an event.
import type { PluginStartup } from '@modue/plugin-types';
import counterUI from './ui-counter'; // ui/counter.tsx as a string (see tsup.config.ts)

const plugin: PluginStartup = (configuration, store) => {
  const count = () => Number(store.get('count') ?? 0);

  configuration
    .registerDisplay({ name: 'Counter' })
    .setSize(1, 1) // rows, columns
    .setUI(counterUI, { count: count() })
    .registerOnInitializeHandler((instance) => instance.updateProps?.({ count: count() }))
    // Sent by the key below, and by this widget after a reset: every display of the plugin shows the new count.
    .registerEventHandler('changed', (_value, instance) => instance.updateProps?.({ count: count() }))
    // Sent by the UI when the display is tapped (ui/counter.tsx).
    .registerEventHandler('reset', (_value, instance) => {
      store.set('count', 0);
      instance.sendEvent('changed', 0);
    });

  configuration
    .registerKey({ name: 'Count up' })
    .registerOnKeyDownHandler((instance) => {
      store.set('count', count() + 1);
      instance.sendEvent('changed', count());
    });
};

export = plugin;
