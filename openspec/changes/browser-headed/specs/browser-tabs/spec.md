## MODIFIED Requirements

### Requirement: Screencast and direct input forwarding
Browser tabs SHALL stream installed Edge/Chrome through CDP images and forward pointer, wheel, key and clipboard actions to their owned page. Supported Windows SHALL use headed isolated-desktop launch; unavailable platforms SHALL retain headless fallback. Resizing SHALL preserve image-to-page input coordinates. Disconnected or retired pages SHALL stop accepting input and expose concise recovery feedback.

#### Scenario: Resize and interact
- **WHEN** a page is resized, clicked, scrolled and typed into
- **THEN** image sizing and forwarded coordinates target the same page content
- **AND** ordinary editing keys and explicit copy/paste work without terminal-input injection

#### Scenario: Browser exits during input
- **WHEN** the owned browser exits or its connection is lost
- **THEN** pending requests settle within bounded deadlines and the tab stops input forwarding
- **AND** recovery requires an explicit action rather than replaying uncertain navigation or input

#### Scenario: Two headed pages with preserved display contracts
- **WHEN** two Browser panes use the supported Windows headed companion and one changes size, Quality or page Zoom
- **THEN** each pane retains its independent page, capture and input geometry with existing raster and queue bounds
- **AND** hidden but open Herdr tabs retain ownership without activating a browser on the person's desktop

### Requirement: Plugin-private browser transport and profile
CDP SHALL use a private pipe, never a DevTools TCP listener or wildcard remote origins. The authenticated page-scoped UI bridge SHALL remain separate from CDP. The browser SHALL use a separate private profile under the resolved Herdr app home. Transport credentials and profile data SHALL NOT enter portable preferences, public logs, source files or agent configuration.

#### Scenario: Browser startup
- **WHEN** Browser starts Edge or Chrome
- **THEN** it does not reuse the person's normal browser profile or attach to an arbitrary existing debugger
- **AND** no debugger TCP port or `--remote-allow-origins=*` flag is used

#### Scenario: Untrusted connection
- **WHEN** a web page or unauthenticated client attempts the plugin's transport
- **THEN** it cannot issue browser operations or receive frames
- **AND** ownership validation refuses stale or other-tab target identifiers

#### Scenario: Headed helper handle boundary
- **WHEN** the Windows launcher creates a browser
- **THEN** only explicitly required private browser pipe and safe standard handles are inherited
- **AND** job, parent-liveness, status and unrelated handles are not inherited by the browser and no general CDP or helper endpoint is exposed

## ADDED Requirements

### Requirement: Contained headed Windows browser
Supported Windows SHALL run genuine installed headed Edge/Chrome on a separate owned desktop selected before browser execution. Browser windows, taskbar buttons and Alt-Tab entries SHALL NOT appear on the person's desktop or steal its focus. Browser SHALL NOT switch the input desktop, conceal already-exposed windows or weaken the browser sandbox to meet containment.

#### Scenario: Startup and additional page windows
- **WHEN** the companion starts, creates additional owned pages or encounters first-run and promotion windows
- **THEN** all browser windows remain on the owned non-input desktop from creation through teardown with no taskbar or Alt-Tab entry on the person's desktop
- **AND** capture and forwarded human input continue without exposing or activating a browser window there

#### Scenario: Popup and native dialog restrictions
- **WHEN** a page requests a popup, file chooser, download or unsupported native dialog
- **THEN** existing popup closure, chooser interception and download denial remain effective
- **AND** unsupported dialogs are refused or cancelled without exposing a browser or broker window on the person's desktop

### Requirement: Packaged crash-safe isolated launcher
The Windows launcher SHALL be minimal reviewed source built and packaged by the existing customization build and CI, without a separate installer or elevation. Browser descendants SHALL be contained from creation and terminated on launcher or worker death. Owned desktop resources SHALL be released on exit. Cleanup SHALL preserve private profiles and unrelated or uncertain ownership.

#### Scenario: Packaged installation
- **WHEN** a Windows customization is built and deployed
- **THEN** the launcher is compiled from reviewed repository source, included in normal ownership-hashed runtime output and executable without the source checkout or first-use compilation
- **AND** compiler failure, missing or tampered helper output is actionable rather than silently treated as a successful headed launch

#### Scenario: Failure before resume
- **WHEN** the launcher or worker dies at any startup phase, including between browser creation and resume
- **THEN** no uncontained suspended browser or owned descendant survives completed teardown and the named desktop disappears after its last owner exits
- **AND** uncertain teardown retains ownership evidence and refuses replacement rather than deleting profiles or killing unrelated processes

#### Scenario: Exit and abandoned service
- **WHEN** the last tab closes, the plugin is disabled, the app lease expires, or the browser, worker or helper crashes
- **THEN** bounded cleanup ends only this owner's browser tree and releases its desktop and pipe resources
- **AND** hidden-open-tab ownership, the eight-page bound, 45-second app lease and conservative frame/profile recovery remain intact

### Requirement: Honest headless fallback and recovery
Browser SHALL retain headless operation when separate-desktop support is unavailable, including non-Windows platforms, and disclose the effective fallback only through existing Requirements/status/error surfaces. Uncertain ownership, failed containment or post-navigation failure SHALL require explicit recovery, not an automatic relaunch, downgrade or replay. The three-dots menu and empty-tab message SHALL remain unchanged by launch-mode handling.

#### Scenario: Unsupported desktop platform
- **WHEN** Browser starts on a platform without separate-desktop support
- **THEN** it uses the private headless companion and existing streaming/input path
- **AND** existing feedback states that headless fallback is in use and sites may refuse it, without new chrome or menu entries

#### Scenario: Windows capability refusal and unsafe failure
- **WHEN** a separate-desktop capability is positively unavailable before any browser is created, or a pre-navigation failed launch has completed proven cleanup
- **THEN** headless fallback may start with truthful existing feedback and no uncertain user-action replay
- **WHEN** ownership or containment is uncertain, helper integrity fails, or a live headed page fails
- **THEN** Browser reports the error through existing recovery surfaces without automatically restarting or reusing uncertain resources

#### Scenario: Incompatible live companion
- **WHEN** an old or incompatible live companion cannot provide the required launch-mode/lifecycle contract
- **THEN** it is not silently replaced or declared a compatible headed session
- **AND** existing explicit close-all-tabs, wait-up-to-45-seconds and reopen recovery preserves the private profile

### Requirement: Human-operated challenges without stealth
Browser SHALL preserve genuine browser identity and ordinary automation reporting, with no UA/client-hint spoofing, fingerprint patches, automation-hiding scripts or challenge solving. Only the person SHALL interact with site challenges through forwarded input. Site refusals and unexercised challenge completion SHALL be documented honestly; headed mode SHALL NOT imply guaranteed site acceptance.

#### Scenario: Human search and protected content
- **WHEN** a person uses Google search, a Cloudflare-protected page or DuckDuckGo in the headed stream
- **THEN** ordinary input reaches that page and any challenge is left for that person to complete, with no automated challenge answer or identity alteration
- **AND** qualification records actual usable results/protected content and follow-up navigation, or the exact refusal or missing human proof, separately for fresh and reused owned profiles

#### Scenario: No challenge or persistent refusal
- **WHEN** a site loads without a challenge or still refuses after human interaction
- **THEN** the result is reported as content success without challenge-completion proof, or as refusal, respectively
- **AND** Browser retains the existing explicit system-browser alternative without cookie transfer, automatic opening or claims of universal compatibility
