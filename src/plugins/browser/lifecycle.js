// Mounted chrome, not an individual visible tab, owns renewal of hidden tabs.
import { pluginMod, panes, appHome, readTextFile, connectWebSocket, checking } from '../api.js';
export const browserPanes = list => list.filter(p => p.mod === 'custom-browser').map(p => p.pane);
export function syncBrowserLifecycle(owner, cx, enabled) {
  if (pluginMod !== 'custom-workspace-chrome' || checking() || owner.browserLifecycle) return;
  const state = owner.browserLifecycle = { enabled, socket: null, busy: false, seq: 0 };
  const tick = currentCx => {
    if (state.busy) return;
    state.busy = true;
    currentCx.spawn(async currentCx => {
      await currentCx.sleep(0);
      try {
        const ids = browserPanes(panes());
        if (!ids.length && !state.socket) return;
        if (!state.socket) {
          const info = JSON.parse(await readTextFile(`${appHome()}/data/browser/service.json`));
          if (!Number.isInteger(info.port) || !/^[a-f0-9]{64}$/.test(info.capability)) return;
          const socket = await connectWebSocket(`ws://127.0.0.1:${info.port}/`); state.socket = socket;
          await socket.write(JSON.stringify({auth:info.capability}));
          if (!JSON.parse(await socket.read()).authenticated) throw Error('Unavailable');
        }
        await state.socket.write(JSON.stringify({id:++state.seq,op:'sync',args:{enabled:state.enabled,panes:ids}}));
        const result = JSON.parse(await state.socket.read());
        if (result.error) throw Error('Unavailable');
        if (!state.enabled || !ids.length) { await state.socket.close(); state.socket=null; }
      } catch { if(state.socket) await state.socket.close().catch(()=>{}); state.socket=null; }
      finally { state.busy=false; }
    });
  };
  state.tick = tick;
  cx.timer.every(2000, tick);
  tick(cx);
}
export function updateBrowserLifecycle(owner, cx, enabled) {
  syncBrowserLifecycle(owner,cx,enabled);
  const state=owner.browserLifecycle;
  if(state && state.enabled!==enabled){state.enabled=enabled;state.tick(cx);}
}
