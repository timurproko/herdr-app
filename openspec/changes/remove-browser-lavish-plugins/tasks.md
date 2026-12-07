# Tasks

## 1. The Lavish plugin, its Conversation mod and its services are removed

- [x] 1.1 Delete `src/plugins/lavish/`, `src/services/lavish/`, Lavish tests and native proofs, and `docs/LAVISH.md`.
- [x] 1.2 Remove `custom-lavish` and `lib/lavish/*` from `customization.json` and the Conversation block from `Custom.json`; build and run targeted registry/packaging tests.

## 2. The Browser plugin, Bookmarks mod and browser service are removed

- [ ] 2.1 Delete `src/plugins/browser/`, `src/services/browser/`, browser tests, native proofs, fixtures, support files, `docs/BROWSER.md` and `docs/BROWSER-PERFORMANCE.md`.
- [ ] 2.2 Remove `custom-browser` and `custom-browser-bookmarks` packaging and layout entries, and the browser tab-title and status-bar FPS helpers with their callers; build and run targeted tabs/status/registry tests.

## 3. No remaining source, docs or shared test refers to Browser or Lavish

- [ ] 3.1 Update README, architecture and testing docs, `.gitattributes` and shared tests (panel kit, plugin UI contract) that used Browser or Lavish as examples or fixtures.
- [ ] 3.2 Confirm with a repository search that only archived changes, the external agent tool names and this change mention Browser or Lavish; run build and targeted tests.
