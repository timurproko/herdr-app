import { appHome, exec, shared, setShared } from '../api.js';
import { updateBrowserLifecycle } from './lifecycle.js';
import { browserMenu, closeBrowserTabs } from './open.js';

export default {
  id: 'browser', name: 'Browser', category: 'Tools', version: '1.0.0',
  icon: 'mods/custom-browser/browser.svg', defaultEnabled: false,
  description: 'Browse in central tabs using a separate local Edge or Chrome. Screencast performance is shown in fps.',
  onEnabledChange(next) { setShared('custom.browser.generation',(Number(shared('custom.browser.generation'))||0)+1);if(!next)closeBrowserTabs(); },
  advancedSettings: true,
  settings: [{ key: 'searchEngine', type: 'select', label: 'Default search engine', default: 'google',
    options: [['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['bing', 'Bing'], ['brave', 'Brave'], ['startpage', 'Startpage']] }],
  menus: { palette: browserMenu, 'new-tab': browserMenu },
  lifecycle: { 'sidebar.sync': ({owner,cx,enabled}) => updateBrowserLifecycle(owner,cx,enabled) },
  prerequisites: [{ id: 'browser', label: 'Local Node and Edge / Chrome',
    about: 'Runs on this computer, including when a remote space is selected. No browser is installed automatically.',
    async check(cx) {
      const r = await exec('node', [`${appHome()}/.customizations/runtime/lib/browser/browser.cjs`, 'check', appHome()],
        { on: null, timeout: 10000, read: true, current: () => cx.isCurrent?.() !== false });
      if (r.code !== 0) return { status: 'missing', detail: 'Install Node.js 20+ and Edge or Chrome on this computer.' };
      try {
        const info=JSON.parse(r.stdout);
        if(info.launcherReason==='normal-user')return {status:'error',detail:'Run this app and its local execution context as the normal user, not as administrator.'};
        if(info.launcherError)return {status:'error',detail:'Browser launcher unavailable. Rebuild and deploy the customization.'};
        if(!info.browser)return {status:'missing',detail:'Install Edge or Chrome on this computer.'};
        return info.mode==='headless'?{status:'ready',detail:'Headless fallback; some sites may refuse Browser.'}:{status:'ready'};
      }
      catch { return { status: 'error', detail: 'Could not check the local browser.' }; }
    } }],
};
