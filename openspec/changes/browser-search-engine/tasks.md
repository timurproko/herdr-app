# Tasks

## 1. Browser Settings saves a standard default-engine choice

- [ ] 1.1 Declare the collapsed Browser Settings section and `searchEngine` select with Google, DuckDuckGo, Bing, Brave and Startpage; cover field label, default and options in the Browser plugin tests.
- [ ] 1.2 Cover registry persistence, disable/re-enable retention and machine independence with focused plugin tests, preserving other settings and display choices.
- [ ] 1.3 Cover the production Settings disclosure/dropdown and shared right-aligned control column using focused Settings/UI-contract tests; document the setting location, options and changed default in `docs/BROWSER.md`.

## 2. Address searches use the latest engine while direct navigation stays unchanged

- [ ] 2.1 Add allowlisted HTTPS search templates and Google fallback to the final `toUrl` branch only; cover every engine, encoded Unicode/delimiters, missing/malformed/unknown IDs and unchanged URL/domain/port/scheme cases in focused input tests.
- [ ] 2.2 Pass the current registry preference at address submission and initial normalization; cover tabs created before a setting change, two independent tab instances, no automatic navigation on selection and unchanged history/reload behavior in packaged-view tests.
- [ ] 2.3 Document next-search application to already-open tabs and no URL/port behavior changes in `docs/BROWSER.md`; run affected entries selected from `node scripts/test-ci.mjs --list --windows` directly with their VM flags and record exact results without a full-suite run.
- [ ] 2.4 Capture the actual native Browser Settings row and open dropdown in a disposable app, check restored selection and existing-tab next-search destinations, and save screenshots/results outside the checkout in the crew task folder; stop every disposable instance/server started and record shutdown before reporting.
