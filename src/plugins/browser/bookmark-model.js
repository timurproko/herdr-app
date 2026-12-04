// Pure shared bookmark contract. No host, disk, browser-profile or network access.
export const BOOKMARK_LIMITS = Object.freeze({bytes:1048576,bookmarks:4096,folders:256,title:256,url:8192});
const fail = message => { throw Error(message); };
const object = value => value && typeof value==='object' && !Array.isArray(value);
const idValid = value => typeof value==='string' && /^[a-zA-Z0-9_-]{1,96}$/.test(value);
export function bookmarkTitle(value) {
  if(typeof value!=='string')return '';
  return [...value.replace(/[\x00-\x1f\x7f-\x9f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()].slice(0,BOOKMARK_LIMITS.title).join('');
}
export function bookmarkUrl(value) {
  if(typeof value!=='string'||value.length>BOOKMARK_LIMITS.url||/[\x00-\x20\x7f\\]/.test(value))return null;
  const match=/^(https?):\/\/(\[[0-9a-f:.]+\]|[a-z0-9](?:[a-z0-9._~-]*[a-z0-9])?)(?::([0-9]{1,5}))?([/?#].*)?$/i.exec(value);
  if(!match||match[3]&&(+match[3]<1||+match[3]>65535)||/%(?![a-f0-9]{2})/i.test(value))return null;
  const scheme=match[1].toLowerCase(),host=match[2].toLowerCase(),port=match[3]?String(+match[3]):'';
  const suffix=match[4]??'/';
  return `${scheme}://${host}${port&&port!==(scheme==='https'?'443':'80')?':'+port:''}${suffix[0]==='/'?suffix:'/'+suffix}`;
}
export const emptyBookmarks = () => ({version:1,revision:0,folders:[],bookmarks:[]});
export function validateBookmarks(value) {
  if(!object(value)||value.version!==1||!Number.isSafeInteger(value.revision)||value.revision<0||!Array.isArray(value.folders)||!Array.isArray(value.bookmarks)||value.folders.length>BOOKMARK_LIMITS.folders||value.bookmarks.length>BOOKMARK_LIMITS.bookmarks)fail('Bookmark data unavailable. Unsupported or invalid collection.');
  const fields=(row,allowed)=>Object.keys(row).every(key=>allowed.includes(key));
  if(!fields(value,['version','revision','folders','bookmarks']))fail('Bookmark data unavailable. Unsupported collection fields.');
  const ids=new Set(),folders=new Set(),urls=new Set();
  const check=row=>{if(!object(row)||!idValid(row.id)||ids.has(row.id)||!row.title||bookmarkTitle(row.title)!==row.title)fail('Bookmark data unavailable. Invalid entry.');ids.add(row.id);};
  for(const row of value.folders){check(row);if(!fields(row,['id','title']))fail('Bookmark data unavailable. Unsupported folder fields.');folders.add(row.id);}
  for(const row of value.bookmarks){check(row);if(!fields(row,['id','title','url','folderId']))fail('Bookmark data unavailable. Unsupported entry fields.');if(bookmarkUrl(row.url)!==row.url||urls.has(row.url)||(row.folderId!==null&&!folders.has(row.folderId)))fail('Bookmark data unavailable. Invalid address or folder.');urls.add(row.url);}
  // Project only known fields after full validation; never silently repair disk data.
  return {version:1,revision:value.revision,folders:value.folders.map(({id,title})=>({id,title})),bookmarks:value.bookmarks.map(({id,title,url,folderId})=>({id,title,url,folderId}))};
}
export function mutateBookmarks(value,request,newId) {
  const next=validateBookmarks(value);
  if(!object(request)||request.revision!==next.revision)fail('Bookmarks changed. Refresh before trying again.');
  const title=()=>bookmarkTitle(request.title)||fail('Enter a name.');
  const folder=()=>request.folderId===null||next.folders.some(f=>f.id===request.folderId)?request.folderId:fail('Folder no longer exists.');
  const row=kind=>next[kind].find(r=>r.id===request.id)||fail('Bookmark or folder no longer exists.');
  switch(request.op){
    case 'add': {const url=bookmarkUrl(request.url)||fail('Only credential-free HTTP and HTTPS bookmarks are supported.');if(next.bookmarks.some(b=>b.url===url))fail('Page is already bookmarked.');next.bookmarks.push({id:newId(),title:bookmarkTitle(request.title)||url.split('/')[2],url,folderId:folder()});break;}
    case 'new-folder':next.folders.push({id:newId(),title:title()});break;
    case 'rename':row('bookmarks').title=title();break;
    case 'rename-folder':row('folders').title=title();break;
    case 'move':row('bookmarks').folderId=folder();break;
    case 'move-new':{const bookmark=row('bookmarks'),id=newId();next.folders.push({id,title:title()});bookmark.folderId=id;break;}
    case 'delete':row('bookmarks');next.bookmarks=next.bookmarks.filter(b=>b.id!==request.id);break;
    case 'delete-folder':row('folders');next.folders=next.folders.filter(f=>f.id!==request.id);next.bookmarks.forEach(b=>{if(b.folderId===request.id)b.folderId=null;});break;
    default:fail('Unsupported bookmark action.');
  }
  next.revision++;
  return validateBookmarks(next);
}
export function bookmarkSections(collection,query='',folds=new Set()) {
  const search=String(query).trim().toLowerCase();
  const rows=collection.bookmarks.filter(b=>!search||b.title.toLowerCase().includes(search)||b.url.toLowerCase().includes(search));
  return [{id:null,rows:rows.filter(b=>b.folderId===null)},...collection.folders.map(folder=>{
    const matching=rows.filter(b=>b.folderId===folder.id);return {...folder,count:matching.length,collapsed:!search&&folds.has(folder.id),rows:matching};
  }).filter(folder=>!search||folder.count)];
}
