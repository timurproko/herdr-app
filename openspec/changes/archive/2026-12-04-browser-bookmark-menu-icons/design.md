## Context
Browser already uses shared menuRow/optionsMenu composition. Spaces' menu uses divider(t,{compact:true,inset:8}) below its New space row. Bookmark context menus already support leading icons. All navigation routes publish one GUI-local Browser title record.

## Decisions
- Let optionsMenu render a declared leading row group before controls, using the existing menuRow renderer and the caller-provided Spaces divider element. Keep row indices in visible keyboard order and account for the divider in popup placement.
- Reuse existing pencil, folder, folder-plus, trash and exact pane split-right SVGs; add only missing star outline/filled and tab-plus glyphs to src/shared in the existing 1.5px rounded line style. Use normal neutral Delete styling, matching Files' shared context menu.
- Share Git strip height/outer/label inset tokens with Bookmarks' search field so its text and caret align without changing the row divider or height.
- Put the star panel identity in its title and registry, keep globe site fallbacks, and compose headers through one shared Pin/Refresh/Close helper (contextual Bookmarks deliberately has no source Pin).
- Split local Requirements into shared Node.js20+ and Edge/Chrome definitions, with one location note. Consume the additive launch status from browser-unavailable-selfheal; missing/unknown evidence stays Not checked, never All ready. That task owns the actual disposable-profile launch probe and nonready identity publication; this PR does not duplicate or modify service startup.
- Retain the last document title through navigation-start and loading events, reject old title reads after navigation intent changes, and allow current title/hostname facts to display while loading. A settled untitled page clears the retained title and uses its hostname; about:blank clears to Browser.

## Risks
Shared optionsMenu defaults remain unchanged for other callers. Keep PR173/183 overlap minimal and avoid capture, hover and pacing changes. Native proof runs only in an explicitly reserved foreground slot with isolated App/Core/browser profiles and local pages; stop every owned process/server before reporting.

## Validation
Targeted Browser menu/bookmark/title/alignment tests, customization build import validation, and native before/after screenshots at 100% and 130% including Browser options, bookmark/folder menus, New folder and search/Git alignment. No full test suite or real-profile deployment.
