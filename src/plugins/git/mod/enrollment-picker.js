// Coordinator-only navigation. Notice checks and enrollment remain elsewhere.
import { div, svg } from 'gpui-kit';
import { sidebarFooterSurface, sidebarFooterRow } from './panel-kit.js';
import { U, pillChevron } from './ui.js';
import { choiceDropdown } from './choice-menu.js';

export class EnrollmentPicker {
  constructor({focus,current,onChoose,displayName=repo=>repo}) {this.focus=focus;this.current=current;this.onChoose=onChoose;this.displayName=displayName;this.index=0;}
  stop() {this.opening=null;}
  valid(opening) {return Boolean(opening && this.current()?.key===opening.key);}
  choose(opening,repository,cx) {
    if(this.opening!==opening)return;
    const valid=this.valid(opening) && opening.choices.includes(repository);
    this.stop();cx.notify();
    if(valid)this.onChoose(repository);
  }
  render(t,presentation) {
    if(this.opening && !this.valid(this.opening))this.stop();
    if(!presentation?.choices.length)return null;
    const opening=this.opening,rows=opening?.choices??presentation.choices;
    const trigger=sidebarFooterRow(t,{id:'git-enrollment',label:'Add this repo',open:Boolean(opening)})
      .child(svg('mods/custom-workspace-chrome/plus.svg').id('git-enrollment-icon').size(U.smallIcon).flex_none())
      .child(div().min_w(0).whitespace_nowrap().child('Add this repo')).child(pillChevron(Boolean(opening),12));
    return sidebarFooterSurface('git-enrollment-footer',{panel:true}).border_t(1).border_color(t.border)
          .child(choiceDropdown(t,{id:'git-enrollment',label:'Add this repo',open:Boolean(opening),focus:this.focus,trigger,
            onOpen:(open,cx)=>{
              if(!open){if(this.opening===opening)this.stop();}
              else if(!this.opening && this.valid(presentation)){
                this.opening={key:presentation.key,choices:[...presentation.choices]};this.index=0;this.keyboard=false;
              }
              cx.notify();
            },
            index:this.index,keyboard:this.keyboard===true,
            onKeyDown:(event,cx)=>{
              if(this.opening!==opening || !this.valid(opening)){if(this.opening===opening)this.stop();cx.notify();return;}
              if(event.key==='escape')this.stop();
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
