// Real new scroll dependencies for the older hand-linked ordinary-panel VMs.
import fs from 'node:fs';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const files={
 './notice-footer.js':'../../src/plugins/git/mod/notice-footer.js',
 './snapshot-values.js':'../../src/plugins/git/mod/snapshot-values.js',
 './entry-adapter.js':'../../src/plugins/git/mod/entry-adapter.js',
 './entry-projection.js':'../../src/plugins/git/mod/entry-projection.js',
 './frame-recovery.js':'../../src/plugins/git/mod/frame-recovery.js',
 './repository-controller.js':'../../src/plugins/git/mod/repository-controller.js',
 './selection-controller.js':'../../src/plugins/git/mod/selection-controller.js',
 './painted-layout.js':'../../src/plugins/git/mod/painted-layout.js',
 './repository-pages.js':'../../src/plugins/git/mod/repository-pages.js',
 './coordinator-pages.js':'../../src/plugins/git/mod/coordinator-pages.js',
 './pull-scope.js':'../../src/plugins/git/mod/pull-scope.js',
 './task-reveal.js':'../../src/plugins/git/mod/task-reveal.js',
 './repository-disclosure.js':'../../src/shared/group-disclosure.js',
 './row-presentation.js':'../../src/plugins/git/mod/row-presentation.js',
 './sidebar-scroll.js':'../../src/ui/sidebar-scroll.js',
 './scroll-fade.js':'../../src/ui/scroll-fade.js',
 './loading-line.js':'../../src/ui/loading-line.js',
 // Extracted Git View modules (view-first functions; no module state).
 './view-shared.js':'../../src/plugins/git/mod/view-shared.js',
 './pull-row-view.js':'../../src/plugins/git/mod/pull-row-view.js',
 './stage-controls.js':'../../src/plugins/git/mod/stage-controls.js',
 './pull-selection.js':'../../src/plugins/git/mod/pull-selection.js',
 './ordinary-scroll.js':'../../src/plugins/git/mod/ordinary-scroll.js',
 './ordinary-list-view.js':'../../src/plugins/git/mod/ordinary-list-view.js',
 './repository-header-view.js':'../../src/plugins/git/mod/repository-header-view.js',
 './coordinator-viewport.js':'../../src/plugins/git/mod/coordinator-viewport.js',
 './coordinator-view.js':'../../src/plugins/git/mod/coordinator-view.js',
 './panel-view.js':'../../src/plugins/git/mod/panel-view.js',
 './disclosure-controller.js':'../../src/plugins/git/mod/disclosure-controller.js',
 './targeted-reads.js':'../../src/plugins/git/mod/targeted-reads.js',
 './webhook-reads.js':'../../src/plugins/git/mod/webhook-reads.js',
 './coordinator-sync.js':'../../src/plugins/git/mod/coordinator-sync.js',
 './panel-input.js':'../../src/plugins/git/mod/panel-input.js',
};
const contexts=new WeakMap();
export function scrollModule(context,name,{ordinaryOnly=false}={}) {
 // Hand-linked row/PR-popup tests deliberately replace the task controller.
 // Fail if they accidentally enter All instead of silently faking its behavior.
 if(ordinaryOnly&&name==='./coordinator-pages.js')return new vm.SyntheticModule(['CoordinatorPages'],function(){this.setExport('CoordinatorPages',class {constructor(){throw Error('All scope requires the coordinator-scope fixture');}});},{context});
 if(!files[name])return null;
 const file=new URL(files[name],import.meta.url),identifier=fileURLToPath(file);
 let cache=contexts.get(context);if(!cache){cache=new Map();contexts.set(context,cache);}
 if(!cache.has(identifier))cache.set(identifier,new vm.SourceTextModule(fs.readFileSync(file,'utf8'),{context,identifier}));
 return cache.get(identifier);
}
export const Background={linear_gradient:()=>({color_space(){return this;}})};
