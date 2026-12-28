// Native-like mount/changed-size delivery after one accepted tree. Not a
// controller tick or direct painted-layout setter; execute the real callbacks.
import {nodes} from './choice-menu.mjs';
export function gitWorkReceipt(tree,cx) {
  for(const node of nodes(tree))if(/^git-work-/.test(node.attrs?.id?.[0]??''))node.attrs.on_size_change?.[0]?.({width:1,height:1},cx);
  return tree;
}
export function withGitWorkReceipts(panel, building=()=>false) {
  const render=panel.render.bind(panel);
  panel.render=cx=>{const tree=render(cx);return building()?tree:gitWorkReceipt(tree,cx);};
  return panel;
}
export function nativePaintReceipts(measure) {
  let previous=new Map();
  return (tree,cx)=>{
    if(!tree)return;
    const observers=nodes(tree).filter(node=>node.attrs.on_size_change?.[0]&&
      (node.attrs.id?.[0]==='git-association-pending'||node.attrs.id?.[0]?.startsWith('pulls-content-')));
    const next=new Map(),geometry=observers.length?measure(tree):null;
    for(const node of observers) {
      const id=node.attrs.id[0],callback=node.attrs.on_size_change[0];
      const size=geometry.get(node),stamp=JSON.stringify([size.width,size.height]);next.set(id,stamp);
      if(previous.get(id)!==stamp)callback({width:size.width,height:size.height},cx);
    }
    previous=next;gitWorkReceipt(tree,cx);
  };
}
