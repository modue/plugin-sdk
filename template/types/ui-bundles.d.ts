// `src/index.ts` imports `./ui-<widget>` modules that only exist at build time: tsup.config.ts
// resolves each to `ui/<widget>.tsx` and inlines the compiled widget as a string default export.
// These ambient modules give `tsc --noEmit` the same shape. Add one line per display widget.
declare module '*/ui-example' { const bundle: string; export default bundle; }
