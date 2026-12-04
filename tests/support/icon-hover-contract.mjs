// Reviewed source inventory: a new direct hover or activation requires classification.
// Calls through iconButton/refreshButton/iconActionChrome need no private chrome.
export function hoverCalls(source) {
  const calls=[];
  for(const match of source.matchAll(/(?:\.hover\s*\(|(?<=[{,])\s*hover\s*:\s*)/g)) {
    const start=match.index;
    if(match[0].includes(':')) {
      let depth=0,quote=null,escape=false,i=start+match[0].length;
      for(;i<source.length;i++) {
        const c=source[i];
        if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote=null;}
        else if(c==='"'||c==="'"||c==='`')quote=c;
        else if('([{'.includes(c))depth++;
        else if(')]}'.includes(c)){if(!depth)break;depth--;}
        else if(c===','&&!depth)break;
      }
      calls.push(source.slice(start,i).trim().replace(/\s+/g,' '));continue;
    }
    let depth=1,quote=null,escape=false,i=start+match[0].length;
    for(;i<source.length&&depth;i++) {
      const c=source[i];
      if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote=null;}
      else if(c==='"'||c==="'"||c==='`')quote=c;
      else if(c==='(')depth++;else if(c===')')depth--;
    }
    calls.push(source.slice(start,i).replace(/\s+/g,' '));
  }
  return calls.sort();
}
export function activationCounts(source) {
  return Object.fromEntries(['on_click','on_change','on_mouse_up','on_mouse_down','on_key_down'].map(name=>[name,[...source.matchAll(new RegExp('\\.'+name+'\\s*\\(', 'g'))].length]));
}
export function auditIconHovers(sources,inventory) {
  const failures=[];
  for(const [file,source]of Object.entries(sources)) {
    if(inventory.excluded.some(prefix=>file.startsWith(prefix)))continue;
    const calls=hoverCalls(source),actions=activationCounts(source),record=inventory.files[file];
    if(!calls.length&&!Object.values(actions).some(Boolean)&&!record)continue;
    if(!record || JSON.stringify(calls)!==JSON.stringify(record.hovers) || JSON.stringify(actions)!==JSON.stringify(record.activations))failures.push(file);
  }
  for(const file of Object.keys(inventory.files))if(!(file in sources))failures.push(file);
  return [...new Set(failures)].sort();
}
