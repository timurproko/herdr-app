# Browser plugin

Browser is optional and **off by default**. Install this customization normally, then enable **Settings → Plugins → Browser**. Node.js 20+ and a local Edge or Chrome are required; Requirements Check always checks the GUI computer, not the Settings machine selection. No browser is installed automatically.

This adapts [noxire-dev/herdr-browser](https://github.com/noxire-dev/herdr-browser) at `2d7e2471f9c23985c097078543b9f5510addcc76`, Copyright (c) 2026 Sina Dilek, MIT. The original license and attribution ship beside the adapted code in `custom-browser`. It retains CDP screencast image rendering, not a native webview. No upstream installer, MCP/agent tools or Claude configuration changes are included.

## Open a tab

With a space open, choose **Open Browser** in the command palette or the **+** menu. Each invocation opens a new central tab. Type an HTTP(S) URL, a bare domain, a search, or a localhost port such as `3000` into the address bar and press Enter. Back, Forward and Reload affect only that tab. Browsing is always on the GUI client: a remote space does not turn localhost into the remote machine, and no existing preview/Lavish route is changed.

A mod script can open a URL with the supported host command (import `run` from its packaged `./host.js`):

```js
run('tab.new', {
  space, name: 'Browser', mod: 'custom-browser',
  props: { url: 'https://example.com' }
});
```

A script-created or restored Browser tab still requires the plugin to be enabled. HTTP and HTTPS are supported; file/data/javascript URLs and embedded credentials are refused. Disconnected actions are never automatically replayed. Submit an address to explicitly reconnect after failure.

## Limits

This is a CDP screencast, not a native webview. Standard pointer/wheel, ordinary key editing and explicit clipboard shortcuts are forwarded. IME composition is not equivalent to a native browser input and is not guaranteed. File-picker/uploads and browser popups are unsupported; popup targets are closed and downloads are blocked. There is no download manager, browser extension integration or access to the person's normal browser logins. The dedicated profile can retain logins made inside Browser.

## Ownership and security

The GUI-local Node worker launches a separate headless browser with a private CDP pipe: there is no DevTools TCP port or wildcard origin flag. The UI bridge binds an OS-assigned `127.0.0.1` port, rejects web Origins and authenticates a random capability from private app-home state before accepting bounded, page-scoped operations. It is not a general CDP or evaluation endpoint. The same OS account is trusted; this does not defend against a compromised login account.

Profile and service ownership records live in `<appHome>/data/browser/`. Frame SVGs live in `<appHome>/mods/custom-browser-frames/<random-session>/`, not the source checkout or the Browser mod folder. At most 40 recent files, three protected image layers and one in-progress write per tab are retained, with an 8 MiB base64 payload limit. Unknown files and symlinked directories are not adopted or recursively deleted. Cookies/history persist in the private profile; frames are transient.

The mounted workspace chrome renews the exact native Browser pane list every two seconds, including hidden tabs. Closing a tab releases its page; closing the last one or disabling Browser stops the owned browser and bridge. A crash or abandoned lifecycle expires after 45 seconds. Locks and exact session identities guard replacement; uncertain live ownership refuses another browser rather than killing a process by name. Re-enabling permits a fresh explicit open; no uncertain input is replayed. A normal app deployment does not restart the desktop or existing terminals.
