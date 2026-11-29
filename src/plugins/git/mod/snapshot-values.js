// Controllers own/freeze values at publication. Selectors may recognize those
// values for structural sharing, but never register objects while rendering.
const owned=new WeakMap();
let revision=0;
export const isSnapshotValue=value=>value!==null&&typeof value==='object'&&owned.has(value);
// Assigned only while owning facts; render-time receipt keys just read it.
export const snapshotRevision=value=>owned.get(value)??null;
export function snapshotValue(value,seen=new WeakMap()) {
  if(value===null||typeof value!=='object') {
    if(typeof value==='function')throw Error('Publications cannot contain callbacks');
    return value;
  }
  if(owned.has(value))return value;
  if(!Array.isArray(value)&&Object.prototype.toString.call(value)!=='[object Object]')throw Error('Publications contain value records only');
  if(seen.has(value))return seen.get(value);
  const copy=Array.isArray(value)?value.slice():{...value};seen.set(value,copy);
  for(const [key,item]of Object.entries(value))copy[key]=snapshotValue(item,seen);
  Object.freeze(copy);owned.set(copy,++revision);return copy;
}
