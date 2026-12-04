// One content-sized bottom card for setup and read feedback; enrollment uses the quiet shared footer row.
import * as kit from 'gpui-kit';
import { U } from './ui.js';

// Authoritative repository absence is body information, not a read notice.
// Keep this exact: requested-resource/access failures are not empty states.
export const isRepositoryEmptyState=text=>text==='Not a git repository'||text==='No GitHub repository';

export function noticeCard(t,id,content) {
  return kit.div().id(`${id}-info`).flex_none().flex().w_full().px(8).py(6).gap(U.gap).items_start().rounded(U.radius).bg(t.raised)
    .child(kit.div().h(20).flex_none().flex().items_center()
      .child(kit.svg('mods/custom-changes/info.svg').id(`${id}-icon`).size(U.icon).flex_none().text_color(t.accent)))
    .child(content);
}

export function noticeFooter(t,id,cards,limit) {
  const footer=kit.div().id(id).flex_none().w_full().relative().flex().flex_col().min_h(0).py(4).px(7).border_t(1).border_color(t.border);
  if(limit!=null) {
    // overflow_y_scrollbar wraps in a size-full native component and therefore
    // fills max_h even for one line. Keep intrinsic sizing on the scroll area;
    // paint its paired scrollbar separately, outside normal flow.
    footer.max_h(limit).overflow_y_scroll();
  }
  footer.children(cards);
  if(limit!=null && kit.Scrollbar)footer.child(kit.Scrollbar.vertical(id).absolute().inset_0());
  return footer;
}
