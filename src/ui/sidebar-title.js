// Generic sidebar composition. Panels contribute metadata, never peer imports.
import { sidebarPanels } from './plugins.js';
import { settings } from './host.js';
import { panelTitle, menuPopover, subtleActionFill } from './ui.js';
import { PanelSwitch, PANEL_MENU_HEIGHT } from './panel-switch.js';
export function sidebarTitle(t, panelId, id, owner, frame) {
  const available=sidebarPanels({scope:'all'}),panel=available.find(p=>p.id===panelId);
  if (!panel) return null;
  const panels=available.filter(p=>!p.context),multiple=!panel.context && panels.length>1;
  const trigger = panelTitle(t, { id, icon:panel.icon, label:panel.name, nativeMenu:true }, multiple ? () => {} : null);
  if (!multiple) return trigger;
  return menuPopover(t, { id:`${id}-choices`, owner, key:JSON.stringify([panelId,panels.map(p=>p.id)]), trigger,
    create:()=>new PanelSwitch(), props:{panelSwitch:panelId}, height:PANEL_MENU_HEIGHT, zoom:(frame?.settings??settings()).zoom, openFill:subtleActionFill(t) });
}
