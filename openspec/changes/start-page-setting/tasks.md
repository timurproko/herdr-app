# Tasks

## 1. Inverted Settings preference with compatible storage

- [ ] 1.1 Add normalized showStartPage and inverse update handling while retaining version-1 closeOnLastTab storage; extend spaces-settings and preference snapshot fixtures for old true/false, absent defaults and inverse save/read round trips.
- [ ] 1.2 Bind the Settings row and accessible switch label to Show Start page in empty spaces with the exact requested description; cover rendered text and switch state in focused Settings/space-start fixtures.
- [ ] 1.3 Document the OFF default, mapping and customization-owned cross-mod/portable storage boundary in README.md and docs/ARCHITECTURE.md; preserve unrelated fleet/confirmation fields and check them with focused fleet-preferences/fleet-toggle-live fixtures.

## 2. Preference-controlled local and remote creation

- [ ] 2.1 Branch the shared ordinary creation boundary: OFF uses native space.new without bootstrap argv/marker/probes/swap or receiver dependency, ON retains the guarded adapter; exercise local/remote, empty-window, captured folder, refusal and in-flight-toggle cases in space-creation-dispatch and space-creation fixtures.
- [ ] 2.2 Cover sidebar plus/rows/compact rail, menus, picker, palette, shortcut and ordinary worktree routes in focused creation-route fixtures; retain explicit-agent worktree requests and existing-space navigation and update package mappings for new shared imports if required.
- [ ] 2.3 Update creation behavior and retained ON adapter limitations in README.md, docs/ARCHITECTURE.md and docs/TESTING.md; run only the affected creation fixture commands and record their results.

## 3. Existing close and lifecycle behavior under the unified switch

- [ ] 3.1 Extend focused close-space fixtures for positive ON/OFF policy across confirmation on/off, tab/pane controls, pane-backed Agents menu, picker, palette and shortcuts; retain captured-target, split and silent Start-only close behavior.
- [ ] 3.2 Extend spaces-settings, spaces-startup and space-start fixtures for last-tab process exit, live toggle reconciliation, automatic-space exemption and existing empty-space preservation; retain move-specific retention and run targeted tab-move coverage if its reader changes.
- [ ] 3.3 Reconcile close-policy wording and targeted command documentation, run only the affected close/lifecycle/preference fixtures, and pass pinned OpenSpec validation with every mapped outcome complete.
