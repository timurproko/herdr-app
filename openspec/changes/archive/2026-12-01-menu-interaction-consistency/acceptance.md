# Conditional implementation acceptance

Verdict: accepted only when an authorized human directly merges the containing exact pull-request head after required current-head validation, explicitly asks the active agent to execute that protected exact-head merge while it is currently eligible, or personally enables native auto-merge for the unchanged head and GitHub integrates it after validation succeeds.

The maintainer integration decision accepts these scenarios:
- A saved menu choice shows only its checkmark; hover and keyboard targets share one selected fill.
- Every click-opened menu opens below its trigger (beside the collapsed rail) and never covers it.
- Clicking the same trigger again, clicking outside or pressing Escape closes the menu.
- Icon, title, plus and rail menus start the same shared 2px from their trigger.
- Menus are content-sized between 180 and 360px; short menus such as the rail shortcuts are 180px.
- Start Crew has its own hover and keyboard-focus state, distinct from the row highlight.
- Focused Start Crew starts on Enter or Space like a click, never launching the row itself.
- Collapsed-rail icons, badges and their fills share the rail's centre axis.
- The Agents title has the same top spacing as Spaces.
- Usage provider disclosure fills stay inside the toggle-content column with equal label and chevron insets.

```openspec-delivery
{
  "version": 3,
  "repository": "timurproko/herdr-app",
  "change": "menu-interaction-consistency",
  "sourcePr": 154,
  "archive": "openspec/changes/archive/2026-12-01-menu-interaction-consistency/",
  "acceptanceManifest": "openspec/changes/archive/2026-12-01-menu-interaction-consistency/acceptance.md",
  "finalizedDate": "2026-12-01",
  "specBaseSha": "14f51c324176662d52f2182b26819aa4e594f846",
  "acceptanceScenarios": [
    "A saved menu choice shows only its checkmark; hover and keyboard targets share one selected fill.",
    "Every click-opened menu opens below its trigger (beside the collapsed rail) and never covers it.",
    "Clicking the same trigger again, clicking outside or pressing Escape closes the menu.",
    "Icon, title, plus and rail menus start the same shared 2px from their trigger.",
    "Menus are content-sized between 180 and 360px; short menus such as the rail shortcuts are 180px.",
    "Start Crew has its own hover and keyboard-focus state, distinct from the row highlight.",
    "Focused Start Crew starts on Enter or Space like a click, never launching the row itself.",
    "Collapsed-rail icons, badges and their fills share the rail's centre axis.",
    "The Agents title has the same top spacing as Spaces.",
    "Usage provider disclosure fills stay inside the toggle-content column with equal label and chevron insets."
  ],
  "archiveDigest": "7a6b8cf28238923b02831b9f27a15eb9a48cb5f751eca411445220eabb903b8a",
  "specDigest": "1509cdba69c09f4dd69af9c1a3225e807630d6b566d138705f27604c2c9dfdc2",
  "tasksDigest": "d048bc4d9260d22c5fa39a731064e051b4d095685dca7b5219b9097fb586394a",
  "evidenceDigest": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945",
  "knownGaps": []
}
```
