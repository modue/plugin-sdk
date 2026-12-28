# Security policy

## What to report here

- A vulnerability in the tools of this repository: `@modue/plugin-check`, `@modue/create-plugin`, the template.
- A way for a plugin's main file to get out of its sandbox in the modue desktop app, or for a plugin to do
  something without the permission that guards it ([Permissions](docs/permissions.md) says what each one
  guards and what none does).
- A way to get a package past the marketplace's checks, or to publish under a name that belongs to someone else.
- A published plugin that does harm.

## How to report

Do not open a public issue. Use
[**Report a vulnerability**](https://github.com/modue/plugin-sdk/security/advisories/new) on this repository:
the report goes to the maintainers alone. If you cannot use GitHub, write to `contact@modue.com`.

Include what you need to show the problem: the versions of the modue app, the operating system and the
packages, the steps, and what an attacker gains. A small plugin that shows it is the best report.

We acknowledge every report and tell you what we found and what we do about it. Please give us the time to
ship a fix before you publish the details.

## Supported versions

| What | Supported |
|---|---|
| `@modue/plugin-check`, `@modue/create-plugin` | The newest version on npm |
| The modue desktop app | The newest release |

## What is by design

These are described in the documentation and are not vulnerabilities:

- A plugin the user allowed **Files** or **Programs** has the access of an app the user installed. That is
  what the question in the app says.
- A private plugin, installed from a file, is reviewed by nobody.
- What [Permissions](docs/permissions.md#what-needs-no-permission) lists as needing no permission, and the
  two switches that are on at first.
- Every plugin can make network requests.
