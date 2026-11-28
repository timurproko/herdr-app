import { View } from 'gpui-kit';

// Public View construction supplies the ambient async cx. This object is never
// mounted and registers no timer/loop. Unlike a saved init/render cx, the async
// flavour resolves the current host turn after native promise continuation.
class ExecClock extends View {
  init(_props,cx) { this.sleep=ms=>cx.sleep(ms); }
}
const clock=new ExecClock();
export const execSleep = ms => clock.sleep(ms);
