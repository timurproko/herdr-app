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
