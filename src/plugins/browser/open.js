import { spaces, run } from '../api.js';
export function browserMenu(context = {}) {
  const space = context.space ?? spaces().find(s => s.active)?.id;
  return [{id:'browser.open',label:'Open Browser',group:'Tab',words:'web internet url chrome edge',icon:'mods/custom-browser/browser.svg',
    run() {
      if (!space || !spaces().some(s => s.id === space && s.active)) return;
      run('tab.new',{space,name:'Browser',mod:'custom-browser',props:{key:`browser-${Date.now()}-${Math.random().toString(36).slice(2)}`}});
    }}];
}
