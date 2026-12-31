// Catalog/launch records carry a provider separately; workers store provider/id.
// This key is for presentation only. Dispatch identity still includes the runner and account.
const providers = new Map([['anthropic','Claude'],['claude','Claude'],['openai-codex','Codex'],['github-copilot','Copilot']]);
const capital = word => word.charAt(0).toUpperCase()+word.slice(1);
// Humanize only the label. Raw IDs still key search, dispatch and saved choices.
const dateStamp=/-(20\d{2})-?(\d{2})-?(\d{2})$/;
function readable(id){
  return id.replace(dateStamp,'').replace(/\b(\d+)-(\d+)\b/,'$1.$2')
    .split(/[-_\s/]+/).filter(Boolean)
    .map(word=>/^gpt$/i.test(word)?'GPT':capital(word)).join(' ')
    .replace(/^GPT (?=\d)/,'GPT-');
}
export function modelLabel(row,names) {
  let {provider,model:id=''}=row;
  id=id??'';
  const slash=id.indexOf('/');
  if(!provider && slash>0){provider=id.slice(0,slash);id=id.slice(slash+1);}
  if(!provider && row.harness==='claude')provider='anthropic';
  if(provider==='claude')provider='anthropic';
  const key=JSON.stringify([provider??'',id]),brand=providers.get(provider)??readable(provider??'');
  const known=names?.get(key)??row.displayName;
  const raw=provider&&id.startsWith(provider+'/')?id.slice(provider.length+1):id;
  const name=typeof known==='string'&&known.trim()&&known!==id?known.trim():readable(raw);
  const short=brand && name.startsWith(brand+' ')?name.slice(brand.length+1):name;
  return {key,provider,brand,short,name,caption:id?[brand,short].filter(Boolean).join(' '):'Default model'};
}

// Use the same provider-scoped display names in Settings and launch confirmations.
export function catalogNames(models){
  const names=new Map(), unique=new Map();
  for(const entry of models){
    const {key,name}=modelLabel(entry);
    unique.set(key,entry);
    if(entry.displayName&&!names.has(key))names.set(key,name);
  }
  // Duplicate runners are the same choice. Only distinct IDs whose visible
  // captions collide under one provider need their release dates restored.
  const groups=new Map();
  for(const entry of unique.values()){
    const {key,provider,caption,name}=modelLabel(entry,names);
    const group=JSON.stringify([provider,caption]);
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push({key,name,date:dateStamp.exec(entry.model)});
  }
  for(const group of groups.values()){
    if(group.length<2)continue;
    for(const {key,name,date} of group)if(date)names.set(key,`${name} (${date.slice(1).join('-')})`);
  }
  return names;
}

// Keep the first eligible catalog record as the default. A search can find another
// runner's spelling, but must never choose a different execution path.
export function modelChoices(models,names,{allModels=false}={}){
  const choices=new Map(), families=new Set();
  for(const entry of models){
    const label=modelLabel(entry,names), {key,brand,caption}=label;
    const concrete=/^claude-(opus|sonnet|haiku)-\d/i.exec(entry.model);
    if(concrete)families.add(`${brand}/${concrete[1]}`);
    if(!choices.has(key))choices.set(key,{...label,entry,variants:[],terms:[caption,label.name]});
    choices.get(key).variants.push(entry);
    choices.get(key).terms.push(entry.harness,entry.model,entry.provider,`${entry.provider??''}/${entry.model}`);
  }
  // Suppress the alias row, not its search terms. The caller has already
  // filtered eligibility, so an unsupported alias cannot grant access.
  const byProvider=new Map();
  for(const {terms,...choice} of choices.values()){
    const {entry,brand}=choice;
    if(!allModels&&families.has(`${brand}/${entry.model}`))continue;
    const family=/^claude-(opus|sonnet|haiku)-\d/i.exec(entry.model)?.[1];
    const alias=family&&choices.get(modelLabel({...entry,model:family}).key);
    if(!allModels&&alias)terms.push(...alias.terms);
    if(!byProvider.has(choice.provider))byProvider.set(choice.provider,[]);
    byProvider.get(choice.provider).push({...choice,search:terms.join(' ').toLowerCase()});
  }
  return [...byProvider.values()].flat();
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
