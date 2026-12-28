# Changelog

## 1.2.0

- First version published to npm.
- Checks `package.json` against the schema the marketplace publishes, the files of the package, the main file
  and the plugin at startup.
- Refuses a plugin that requires a Node module `modue.permissions` does not cover.
- Writes `modue-contents.json` next to the main file.
