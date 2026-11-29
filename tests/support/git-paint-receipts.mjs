// Native-like mount/changed-size delivery after one accepted tree. Not a
// controller tick or direct painted-layout setter; execute the real callbacks.
import {nodes} from './choice-menu.mjs';
export function nativePaintReceipts(measure) {
  let previous=new Map();
  return (tree,cx)=>{
    if(!tree)return;
    const geometry=measure(tree),next=new Map();
    for(const node of nodes(tree)) {
      const id=node.attrs.id?.[0],callback=node.attrs.on_size_change?.[0];
      if(!callback||!(id==='git-association-pending'||id?.startsWith('pulls-content-')))continue;
      const size=geometry.get(node),stamp=JSON.stringify([size.width,size.height]);next.set(id,stamp);
      if(previous.get(id)!==stamp)callback({width:size.width,height:size.height},cx);
    }
    previous=next;
  };
}
