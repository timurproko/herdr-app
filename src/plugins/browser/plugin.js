import { appHome, exec, shared, setShared } from '../api.js';
import { updateBrowserLifecycle } from './lifecycle.js';
import { browserMenu, closeBrowserTabs } from './open.js';
import {retentionState,changeBrowsingData} from './privacy.js';

export default {
  id: 'browser', name: 'Browser', category: 'Tools', version: '1.0.0',
  icon: 'mods/custom-browser/browser.svg', defaultEnabled: false,
  description: 'Browse in central tabs using a separate local Edge or Chrome. Screencast performance is shown in fps.',
  onEnabledChange(next) { setShared('custom.browser.generation',(Number(shared('custom.browser.generation'))||0)+1);if(!next)closeBrowserTabs(); },
  sidebar: {id:'bookmarks',name:'Bookmarks',mod:'custom-browser-bookmarks',icon:'mods/custom-workspace-chrome/star.svg',
    context:{priority:0,matches:({pane})=>pane?.mod==='custom-browser',session:({pane})=>{const page=shared('custom.browser.bookmarks.pages')?.[pane?.pane];return page?.pane===pane?.pane&&page?.tab===pane?.tab&&page?.generation===shared('custom.browser.generation')&&page?.expires>Date.now()?page.instance:null;}}},
  advancedSettings: true,
  settings: [{ key: 'searchEngine', type: 'select', label: 'Default search engine', default: 'google',
    options: [['google', 'Google'], ['duckduckgo', 'DuckDuckGo'], ['bing', 'Bing'], ['brave', 'Brave'], ['startpage', 'Startpage']] },
    {key:'keepSiteData',type:'toggle',label:'Keep cookies and site data',default:true,
      live:{state:retentionState,confirm:{title:'Change browsing data retention?',detail:'This disconnects all Browser pages in this app, including other windows. Off uses a disposable session; saved data remains until Clear browsing data.',label:'Change'},
        set:(context,next,state)=>changeBrowsingData(context,'keep',state,next)}}],
  settingsActions:[{id:'clearBrowsingData',label:'Clear browsing data',buttonLabel:'Clear',
    about:'Remove Browser cookies, logins, site storage, history and cache on this computer.',
    available:context=>retentionState(context).available,snapshot:retentionState,
    confirm:{title:'Clear browsing data?',detail:'This signs you out and disconnects all Browser pages in this app, including other windows. Only Browser data is removed, not your personal Edge or Chrome data. Search and display preferences stay.',label:'Clear'},
    run:(context,state)=>changeBrowsingData(context,'clear',state)}],
  menus: { palette: browserMenu, 'new-tab': browserMenu },
  lifecycle: { 'sidebar.sync': ({owner,cx,enabled}) => updateBrowserLifecycle(owner,cx,enabled) },
  prerequisites: [{ id: 'browser', label: 'Local Node and Edge / Chrome',
    about: 'Runs on this computer, including when a remote space is selected. No browser is installed automatically.',
    async check(cx) {
      const r = await exec('node', [`${appHome()}/.customizations/runtime/lib/browser/browser.cjs`, 'check', appHome()],
        { on: null, timeout: 10000, read: true, current: () => cx.isCurrent?.() !== false });
      if (r.code !== 0) return { status: 'missing', detail: 'Install Node.js 20+ and Edge or Chrome on this computer.' };
      try { const data=JSON.parse(r.stdout);return data.browser ? { status: 'ready', profile:data.profile } : { status: 'missing', profile:data.profile, detail: 'Install Edge or Chrome on this computer.' }; }
      catch { return { status: 'error', detail: 'Could not check the local browser.' }; }
    } }],
};
