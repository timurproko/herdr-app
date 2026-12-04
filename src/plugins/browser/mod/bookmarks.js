// Browser's contextual sidebar. Collection rendering is added independently of
// the shared registry/projection contract so no feature owns a second layout writer.
import {View,div} from 'gpui-kit';
import {theme} from './host.js';
import {panelMessage} from './panel-kit.js';
export default class Bookmarks extends View {
  render(){const t=theme();return div().id('bookmarks-panel').size_full().bg(t.chrome).child(panelMessage(t,'bookmarks-loading',{loading:true}));}
}
