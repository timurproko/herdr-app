# Browser integration scope delta

## MODIFIED Requirements

### Requirement: Upstream attribution and limited scope
Adapted upstream code SHALL retain its complete MIT license and attribution beside the vendored code and in its shipped package. Browser SHALL omit upstream MCP, agent-driving tools and installer behavior. Documentation SHALL state enable/open instructions and IME, file-picker and download limits without promising unsupported native browser capabilities. Separately enabled integrations SHALL NOT duplicate its service or weaken these boundaries.

#### Scenario: Package and documentation inspection
- **WHEN** Browser is built and its documentation is read
- **THEN** attribution identifies the upstream repository and pinned revision with its original license
- **AND** no MCP server, agent automation tools, Claude configuration edit or native Herdr change is installed
- **AND** Browser alone installs no Lavish reroute or sidebar contribution beyond optional Browser bookmarks; separately enabled plugins may contribute through shared integration contracts
- **AND** the person can find Settings → Plugins → Browser and Open Browser instructions plus the script URL-prop example and known input/download limits
