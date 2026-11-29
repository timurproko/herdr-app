// Controllers own/freeze values at publication. Selectors may recognize those
// values for structural sharing, but never register objects while rendering.
const owned=new WeakSet();
export const isSnapshotValue=value=>value!==null&&typeof value==='object'&&owned.has(value);
export function snapshotValue(value) {
  if(value===null||typeof value!=='object') {
    if(typeof value==='function')throw Error('Publications cannot contain callbacks');
    return value;
  }
  if(owned.has(value))return value;
  if(!Array.isArray(value)&&Object.prototype.toString.call(value)!=='[object Object]')throw Error('Publications contain value records only');
  const copy=Array.isArray(value)?value.map(snapshotValue):Object.fromEntries(Object.entries(value).map(([key,item])=>[key,snapshotValue(item)]));
  Object.freeze(copy);owned.add(copy);return copy;
}
