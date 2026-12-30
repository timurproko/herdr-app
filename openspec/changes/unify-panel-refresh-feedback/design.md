# Design

## Context

`panelMessage` in `src/ui/panel-kit.js` has a special blue loading branch. Git’s actual `No open pull requests` row is `bodyMessage` in `ordinary-list-view.js`, not that branch or the kit’s current plain row. Both Git views exclude cold reads from header progress, and `src/ui/loading-line.js` also clears the line when cold. Files uses the kit but does not yet package the line. Settings uses a different `loadingStatus`.

## Goals / Non-Goals

**Goals:** One source for the empty and refreshing row, one existing header progress animation, no shift as pending becomes empty. Preserve Git’s placement below the tabs and the coordinator verification tooltip.

**Non-goals:** No changes to read admission, retry bounds, cache or pin decisions, manual refresh buttons, load-more controls, loaded file rows, Settings or Plugins Checking.

## Decisions

- Reuse the existing Git empty row in the shared panel message path rather than approximating its padding, wrapping and font in a second renderer. Use `Refreshing…` for the loading state and remove dot-only options. Keep repository name formatting and error classification in Git. Preserve the same outer list insets in ordinary, pending-agent and coordinator paths. Keep internal state markers separate from displayed text.
- While the cold message is present, drive the same `loading-line.js` lifecycle as warm work, including pending verification and eligible quiet retries. Remove the cold veto from both rendering and line synchronization. Keep one line directly below Git’s header and above Open/Closed. Retain the native gradient, opacity cycle, fades, reduced-motion fallback and scope guards. Do not equate every unknown count or dormant warm retry with work.
- Package that same helper through Files’ `panel.json` for the sidebar while it shows the shared pending row. Respect its own visibility, context and motion preference. Headerless viewer content uses the message only; do not invent a header or change the viewer’s native chrome.

## Risks / Trade-offs

- Different parent containers can offset identical text → compare actual row and text geometry against the settled empty state at 100% and 130% zoom in windowless render tests.
- A late fade callback could clear newer feedback → exercise cold-to-warm overlap, completion, failure, retirement and reduced motion with controlled timers. Preserve existing assertions on loaded content, notices, verification and read counts.
- Several existing requirements explicitly mandate the opposite cold presentation → update their full scenarios together. Elsewhere, “Loading” continues to name the pending state, not literal panel copy.
