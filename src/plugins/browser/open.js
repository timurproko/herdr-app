import { spaces, panes, run, shared } from '../api.js';
export function browserMenu(context = {}) {
  const space = context.space ?? spaces().find(s => s.active)?.id;
  const generation=shared('custom.browser.generation');
  return [{id:'browser.open',label:'Open Browser',group:'Tab',words:'web internet url chrome edge',icon:'mods/custom-browser/browser.svg',
    run() {
      if (shared('custom.browser.generation')!==generation || !space || !spaces().some(s => s.id === space && s.active)) return;
      run('tab.new',{space,name:'Browser',mod:'custom-browser',props:{key:`browser-${Date.now()}-${Math.random().toString(36).slice(2)}`}});
    }}];
}
// Like Files, disablement closes only this plugin's panes, never neighboring work.
export function closeBrowserTabs() {
  const all=panes(),closed=new Set();
  for(const pane of all.filter(p=>p.mod==='custom-browser')) {
    if(all.every(p=>p.tab!==pane.tab||p.mod==='custom-browser')){
      if(!closed.has(pane.tab)){closed.add(pane.tab);run('tab.close',{id:pane.tab});}
    } else run('pane.close',{pane:pane.pane});
  }
}
