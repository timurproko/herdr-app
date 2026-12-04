// Model the SDK ownership rule absent from the permissive geometry mocks:
// parenting consumes an element, including later mutation of that same instance.
export function singleUseElements(){
 const ownership=new WeakMap();
 const mutable=value=>{if(ownership.get(value)?.used)throw Error('element div was already added to a parent; elements are single-use');};
 const consume=value=>{if(ownership.has(value)){mutable(value);ownership.get(value).used=true;}};
 const element=()=>{
  const node={kids:[],attrs:{},mouse:{},actions:{}};let proxy;
  proxy=new Proxy(node,{get(n,key){
   if(key in n)return n[key];if(key==='then'||typeof key==='symbol')return undefined;
   return(...args)=>{
    mutable(proxy);
    if(key==='when')return args[0]?args[1](proxy):proxy;
    if(key==='child'){consume(args[0]);n.kids.push(args[0]);}
    else if(key==='children'){for(const child of args[0]){consume(child);n.kids.push(child);}}
    else if(key==='on_mouse_down')n.mouse[args[0]]=args[1];
    else if(key==='on_action'){n.actions[args[0]]=args[1];n.attrs[key]=args;}
    else{if(key==='trigger'||key==='content')consume(args[0]);n.attrs[key]=args;}
    return proxy;
   };
  }});ownership.set(proxy,{used:false});return proxy;
 };
 return {element,svg:asset=>element().asset(asset),Popover:{new:id=>element().id(id)},finish:root=>{consume(root);return root;}};
}
