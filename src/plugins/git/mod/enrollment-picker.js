// Coordinator-only navigation. Notice checks and enrollment remain elsewhere.
import { div, svg } from 'gpui-kit';
import { sidebarFooterSurface, sidebarFooterRow, sidebarFooterContentWidth } from './panel-kit.js';
import { U, pillChevron } from './ui.js';
import { choiceDropdown } from './choice-menu.js';

const KEY_CONTEXT='CustomGitEnrollment';
const KEY_ACTIONS=[{key:'enter',action:'custom-changes.enrollment.choose'},{key:'up',action:'custom-changes.enrollment.previous'},{key:'down',action:'custom-changes.enrollment.next'},{key:'escape',action:'custom-changes.enrollment.dismiss'}];
export class EnrollmentPicker {
  static bindKeys(cx) {cx.bind_keys?.(KEY_ACTIONS.map(({key,action})=>({keystroke:key,action,context:KEY_CONTEXT})));}
  constructor({focus,triggerFocus,current,onChoose,displayName=repo=>repo}) {this.focus=focus;this.triggerFocus=triggerFocus;this.current=current;this.onChoose=onChoose;this.displayName=displayName;this.index=0;}
  stop() {this.opening=null;}
  valid(opening) {return Boolean(opening && this.current()?.key===opening.key);}
  choose(opening,repository,cx) {
    if(this.opening!==opening)return;
    const valid=this.valid(opening) && opening.choices.includes(repository);
    this.stop();cx.notify();
    if(valid)this.onChoose(repository);
  }
  render(t,presentation,zoom=1) {
    // Match the frame's display key during paint. Native callbacks still
    // validate against the current provider before opening or choosing.
    if(this.opening && this.opening.key!==presentation?.key)this.stop();
    if(!presentation?.choices.length)return null;
    const opening=this.opening,rows=opening?.choices??presentation.choices;
    const changeOpen=(open,cx)=>{
      if(!open){if(this.opening===opening){this.stop();if(opening)cx.timer?.after(0,()=>{if(!this.opening&&this.valid(opening))this.triggerFocus?.focus?.();});}}
      else if(!this.opening && this.valid(presentation)){
        this.opening={key:presentation.key,choices:[...presentation.choices],serial:this.sequence=(this.sequence??0)+1};this.index=0;this.keyboard=false;
      }
      cx.notify();
    };
    const trigger=sidebarFooterRow(t,{id:'git-enrollment',label:'Add this repo',open:Boolean(opening),width:this.width})
      .tab_index(0).when(Boolean(this.triggerFocus),el=>el.track_focus(this.triggerFocus))
      .on_key_down((event,cx)=>{if(['enter','space',' '].includes(event.key)){
        cx.stop_propagation();changeOpen(!this.opening,cx);
      }})
      .child(svg('mods/custom-workspace-chrome/plus.svg').id('git-enrollment-icon').size(U.smallIcon).flex_none())
      .child(div().min_w(0).whitespace_nowrap().child('Add this repo')).child(pillChevron(Boolean(opening),12));
    return sidebarFooterSurface('git-enrollment-footer',{panel:true}).border_t(1).border_color(t.border)
      .on_size_change((size,cx)=>{
        const width=sidebarFooterContentWidth(size,zoom,true);
        if(this.valid(presentation) && Number.isFinite(width) && width>0 && Math.abs(width-(this.width??0))>.01){this.width=width;cx.notify();}
      })
          .child(choiceDropdown(t,{id:'git-enrollment',label:'Add this repo',open:Boolean(opening),focus:this.focus,trigger,
            onOpen:changeOpen,keyContext:KEY_CONTEXT,keyActions:KEY_ACTIONS,menuId:`git-enrollment-menu-${opening?.serial??'closed'}`,
            onMenuSize:()=>{
              // Controlled Popover opening can precede its first native paint.
              // Focus only once the captured content is actually mounted.
              if(opening && this.opening===opening && !opening.focused && this.valid(opening)){opening.focused=true;this.focus?.focus?.();}
            },
            index:this.index,keyboard:this.keyboard===true,
            onKeyDown:(event,cx)=>{
              if(this.opening!==opening || !this.valid(opening)){if(this.opening===opening)this.stop();cx.notify();return;}
              if(event.key==='escape')changeOpen(false,cx);
              else if(event.key==='enter'){this.choose(opening,opening.choices[this.index],cx);cx.stop_propagation();return;}
              else if(event.key==='up'||event.key==='down'){this.keyboard=true;this.index=(this.index+(event.key==='up'?rows.length-1:1))%rows.length;}
              else return;
              cx.stop_propagation();cx.notify();
            },
            rows:rows.map((repository,index)=>({id:`git-enrollment-choice-${index}`,label:this.displayName(repository),accessibility:`Open Git settings for ${this.displayName(repository)}`,
              onHover:(over,cx)=>{if(over&&this.opening===opening&&this.valid(opening)){this.index=index;this.keyboard=false;cx.notify();}},
              onClick:(_e,cx)=>this.choose(opening,repository,cx)})),
          })).accessibility_label('Add this repo');
  }
}
