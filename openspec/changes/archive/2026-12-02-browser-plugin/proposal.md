# Proposal

## Why

The person needs to judge browser performance inside a central Herdr tab without installing a separate mod or agent integration. The MIT-licensed herdr-browser already supplies CDP screencast rendering and input forwarding for App 0.1.18, but its installer, fixed debugging port and unmanaged browser lifetime do not meet this customization's boundaries.

## What Changes

- Add an optional, initially disabled Browser plugin using the repository's declaration, owned mod and generated packaging conventions.
- Contribute Open Browser to the command palette and + menu; create a central `custom-browser` tab through `tab.new`, with an address bar and optional `url` prop for script-created tabs.
- Adapt the upstream image-frame renderer and mouse, wheel, key and clipboard forwarding; retain its byte-faithful MIT license and source/revision attribution next to the adapted code.
- Add a guarded service on the GUI client machine with private browser profile, plugin-only CDP transport, bounded app-home frame storage and shutdown after the last Browser tab closes or the plugin is disabled.
- Display measured frame throughput and compare upstream's 250 ms interval with lower intervals in a disposable App 0.1.18 host before selecting the shipped single interval constant.
- Document enable/open instructions, exact native versus test evidence and limits. Exclude MCP, agent-driving tools, Claude configuration, upstream installation, Lavish routing, sidebar panels and native host changes.

## Capabilities

### New Capabilities

- `browser-tabs`: Optional central browser tabs, local guarded browser ownership, private screencast transport/storage, input forwarding and honest performance feedback.

### Modified Capabilities

None. Existing independent-plugin lifecycle, host-execution admission and deployment ownership contracts remain applicable; their behavior for existing plugins is not changed.

## Impact

- New canonical implementation under `src/plugins/browser/` and `src/services/browser/`; plugin-owned `mod/`, `plugin.js` and `panel.json`.
- `customization.json` registers the feature, plugin consumer and deployed service outputs; existing `tools/plugins.mjs` generates its package without a separate installer.
- Palette and + menu gain generic plugin contribution consumption through the existing registry boundary, not imports of Browser implementation.
- Runtime files remain under the resolved Herdr app home. Node and a locally installed Edge/Chrome are prerequisites; no browser auto-install, external service or portable profile data.
- Focused plugin/service/package tests and an opt-in disposable native-host proof cover the new behavior; no full local suite or production-home deployment.
