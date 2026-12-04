// Native row actions follow the production menu's captured IDs, never a fixed
// number of Down presses that silently changes when a primary action is added.
import assert from 'node:assert/strict';
export async function chooseBrowserMenuRow(id,{press,read,wait}){
 const previous=read()?.revision??0;await press(36); // Home publishes the current row IDs.
 const captured=await wait(()=>{const value=read();return value?.revision>previous?value:false;});
 assert.ok(Array.isArray(captured.ids));const index=captured.ids.indexOf(id);
 assert.ok(index>=0,`Native Browser menu row missing: ${id}`);
 for(let at=0;at<index;at++)await press(40);
 await press(13);return {id,index,ids:captured.ids};
}
// Preserve pointer coverage using the native row/divider sizes and production
// gap, rather than copying the new leading group's pixel offset into each click.
export function browserMenuLeadingOffset({bookmark,divider,rowGap},zoom){
 assert.ok(Number.isFinite(bookmark)&&bookmark>0&&Number.isFinite(divider)&&divider>0);
 assert.ok(Number.isFinite(rowGap)&&rowGap>=0&&Number.isFinite(zoom)&&zoom>0);
 return bookmark+divider+2*rowGap*zoom;
}
