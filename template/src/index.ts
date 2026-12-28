// src/index.ts: the plugin. The app calls this function each time the plugin starts.
import type { PluginStartup, IPluginWidgetInstance } from '@modue/plugin-types';
import exampleUI from './ui-example'; // ui/example.tsx as a string (see tsup.config.ts)

const plugin: PluginStartup = (configuration, store, log) => {
  const levels = new Map<string, number>(); // one entry per display widget in use, keyed by instance.id

  const show = (instance: IPluginWidgetInstance) =>
    instance.updateProps?.({
      label: (instance.configuration as { label?: string })?.label ?? 'Level',
      level: levels.get(instance.id) ?? 0,
    });

  configuration
    .registerDisplay({ name: 'Level' })
    .setSize(2, 2) // rows, columns
    .setUI(exampleUI, { label: 'Level', level: 0 })
    .addInput({ key: 'label', name: 'Label', description: 'Shown above the bar' }, 'string')
    // 'toggle' comes from a tap on the widget (ui/example.tsx) and from the key below.
    .registerEventHandler('toggle', (_value, instance) => {
      levels.set(instance.id, levels.get(instance.id) ? 0 : 100);
      show(instance);
    })
    .registerOnInitializeHandler((instance) => {
      levels.set(instance.id, 0);
      show(instance);
    })
    .registerOnDeactivateHandler((id) => {
      levels.delete(id);
    });

  configuration
    .registerKey({ name: 'Toggle level' })
    .registerOnKeyUpHandler((instance) => {
      instance.sendEvent('toggle', null);
      log.info('Toggle level pressed');
    });

  return () => levels.clear();
};

export = plugin;
