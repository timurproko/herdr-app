# Design

## Context

`main.js` renders one card per report. For Claude, `claudeView` (accounts.js) keeps only the chosen account's report and `accountPicker` draws an `inlineDropdown` at the bottom of the card; choosing sets `accountOverride` and the machine-local `claudeSelection`. The module comment says it is display selection only and never changes a Claude login. Codex and Copilot logins are not grouped, so two Codex logins render as two stacked cards. The header ends with a per-card refresh button. Codex reports carry a `credits` balance that always reads 0.

## Goals / Non-Goals

- Goals: tabs under the header for every multi-account provider; the same selection semantics; one shared tab component; a cleaner header (no per-card refresh, a drag grip); no Codex credits.
- Non-goals: switching the live login, changing pins, sidebar summary layout, the reset flows, or the shared emptyState component (owned by other work).

## Decisions

1. **Selection stays display-only.** A tab does what the dropdown did: `accountOverride` plus the stored selection. Claude keeps `claudeSelection`, Automatic Claude account (`auto` follows the session account) and the remembered fallback. Codex and Copilot get the same machine-local per-provider selection key, generalising `claudeView` into a provider view. The dropdown held no other action or status, so nothing else must move.
2. **One card per provider.** Reports group by `sourceId`; the card shows the chosen account's report. Card order already uses `orderKey` (the provider), so saved order is unchanged. Pins use `windowKey(entry.id, …)` per account and keep working; pins of a hidden account still show in the sidebar as today for Claude.
3. **Extend `pickerTabs`.** Add an options object with `style: 'underline'`: each tab is focusable (`tab_index`), a button role with an accessibility label, Tab moves between tabs and Enter/Space select (no arrow keys); the active tab is foreground, semibold and underlined in the theme accent; a hairline border sits under the strip; labels truncate at a maximum width with the full text as tooltip; the strip scrolls horizontally instead of wrapping. The existing call (Settings picker categories) keeps its current look. Existing shared bugs found on the way are fixed there with tests.
4. **One account: a fixed label in the strip.** The same strip slot, height and hairline with the label in the active tab's bright colour and weight, but no accent underline and no hover, focus or click, as there is nothing to choose. It lives inside the shared strip (a lone option), so every card reads the same. The card header already shows a sign-in or refresh state, so the shown tab, including the only one, never gets a dot. A press in the strip, including on its scrollbar, stops there so it does not start a card drag. With no known account name, no strip.
5. **Global refresh only.** Remove the header refresh button and its feedback id. Card "Refresh required" calls the same `requestRefresh(machine,cx)` as Refresh usage. Global refresh is already `force` with no `reportId`/`sourceId`, so the collector asks every discovered login of every provider, hidden tabs included; Retry-After holds still apply. A regression asserts this. Sign-in and post-reset reads keep their scoped refresh.
6. **No Codex credits.** `codexReport` stops emitting the balance; the card also drops a Codex `credits` balance from cached last-known reports. Balances are not pinnable (pins are quota windows), so no saved pin can point at it. `rate_limit_reset_credits` and Copilot AI credits are untouched.
7. **Drag grip.** The Settings grip asset and pattern (`grip.svg`, dim, tooltip "Drag to reorder") sit in the header's trailing slot, in the pin column. It is muted at rest and stronger on card hover, uses a grab cursor if gpui-kit exposes one, and is hidden with fewer than two cards. The whole card stays the `reorder.js` drag source, so a press on the grip starts the same drag.

## Risks / Trade-offs

- Merging Codex/Copilot cards changes their layout → only when several logins exist; the single-login card looks as before, minus refresh.
- Long emails → truncation with tooltip plus horizontal scroll; no card width change.
- Preview needs real screenshots → captured from an isolated instance with fixture accounts, never the person's running Herdr.

## Migration Plan

None. Selection, order and pin keys stay; the Codex credits row disappears on the next render.
