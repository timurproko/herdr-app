// Constants and frame-lookup helpers shared by the Git View and its extracted
// modules. One definition keeps symbol identities and layout values in step.
import { U, TRAILING, trailingInset } from './ui.js';
import { settings } from './host.js';
import * as host from './host.js';
import { location } from './location.js';

export const VIEWS = ['open', 'closed'];
export const VIEW_KEY = 'custom.git.view';
export const LOCAL_CONTEXT_TTL = 10000; // shell branch/footer only, never a GitHub poll
export const NOTICE_FOOTER_MAX = 120;
// The panel's 1px border plus this padding matches Spaces' 8px outer gutter.
export const LIST_INSET = 7;
export const REPOSITORY_LINE_HEIGHT = `${U.font*1.5}px`;
// Halve the complete stage-to-row gap (row inset + old half-slot padding),
// without moving any shared header consumer.
export const STAGE_TRAILING_PADDING = (TRAILING.slot/2 - trailingInset(U.insetControl,LIST_INSET))/2;
export const TEXT_CACHE_LIMIT = 512;
export const STAGE_CONTROL_OFFSET = 50; // 6px inset + title/byline and their gaps.
export function find(node, id) { return node?.id === id ? node : (node?.children ?? []).map(c => find(c, id)).find(Boolean); }
// Repository data survives agent/tab changes in the same machine and folder.
// Render passes its one native identity snapshot (`f`, the frame) explicitly
// to every synchronous lookup. Nothing reads it ambiently: callbacks, timers
// and async guards call these helpers without one and resolve live state, even
// after a native deadline abort skipped render's cleanup.
export const machinesOf = f => f?.hosts ?? host.machines();
export const settingsOf = f => f?.settings ?? settings();
export const folderKey = ({cwd,on}) => JSON.stringify([cwd,on]);
export const key = f => folderKey(location(f));
export const ROOT_INTERRUPTED='Repository read interrupted; refresh to retry';
export const CONTROLLER_CONTEXT=Symbol('git.controller-context');
export const BASE_CONTEXT=Symbol('git.base-context');
