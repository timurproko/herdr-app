// Catalog/launch records carry a provider separately; workers store provider/id.
// This key is for presentation only. Dispatch identity still includes the runner and account.
const providers = new Map([['anthropic','Claude'],['claude','Claude'],['openai-codex','Codex'],['github-copilot','Copilot']]);
const capital = word => word.charAt(0).toUpperCase()+word.slice(1);
export function modelLabel(row) {
  let {provider,model:id=''}=row;
  id=id??'';
  const slash=id.indexOf('/');
  if(!provider && slash>0){provider=id.slice(0,slash);id=id.slice(slash+1);}
  if(!provider && row.harness==='claude')provider='anthropic';
  if(provider==='claude')provider='anthropic';
  const brand=providers.get(provider)??capital(provider??'');
  const name=id.replace(/^claude-(opus|sonnet|haiku)-(\d+)[.-](\d+)$/i,(_,family,major,minor)=>`Claude ${capital(family)} ${major}.${minor}`)
    .replace(/^(opus|sonnet|haiku)$/i,capital)
    .replace(/^gpt-(\d+(?:\.\d+)?)(?:-([a-z]+))?$/i,(_,version,suffix)=>`GPT-${version}${suffix?' '+capital(suffix):''}`);
  const short=brand && name.startsWith(brand+' ')?name.slice(brand.length+1):name;
  return {key:JSON.stringify([provider??'',id]),provider,brand,short,name,caption:id?[brand,short].filter(Boolean).join(' '):'Default model'};
}

// Keep the first eligible catalog record as the default. A search can find another
// runner's spelling, but must never choose a different execution path.
export function modelChoices(models){
  const choices=new Map(), families=new Set();
  for(const entry of models){
    const label=modelLabel(entry), {key,brand,caption}=label;
    const concrete=/^claude-(opus|sonnet|haiku)-\d/i.exec(entry.model);
    if(concrete)families.add(`${brand}/${concrete[1]}`);
    if(!choices.has(key))choices.set(key,{...label,entry,terms:[caption,label.name]});
    choices.get(key).terms.push(entry.harness,entry.model,entry.provider,`${entry.provider??''}/${entry.model}`);
  }
  // Suppress the alias row, not its search terms. The caller has already
  // filtered eligibility, so an unsupported alias cannot grant access.
  const result=[];
  for(const {terms,...choice} of choices.values()){
    const {entry,brand}=choice;
    if(families.has(`${brand}/${entry.model}`))continue;
    const family=/^claude-(opus|sonnet|haiku)-\d/i.exec(entry.model)?.[1];
    const alias=family&&choices.get(modelLabel({...entry,model:family}).key);
    if(alias)terms.push(...alias.terms);
    result.push({...choice,search:terms.join(' ').toLowerCase()});
  }
  return result;
}

export function workerUses(groups){
  const uses=new Map();
  for(const g of groups){
    const use=g.number?`rule ${g.number}`:g.key==='on-demand'?'on demand':`${g.key||'normal'} tasks`;
    for(const row of g.list?.profiles??[]){
      const {key}=modelLabel(row);
      if(!uses.has(key))uses.set(key,new Set());
      uses.get(key).add(use);
    }
  }
  return uses;
}
