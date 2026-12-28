// One line per `./ui-<name>` import of src/index.ts: tsup.config.ts builds ui/<name>.tsx into that string.
declare module '*/ui-counter' { const bundle: string; export default bundle; }
