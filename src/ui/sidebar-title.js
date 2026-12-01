// Generic sidebar composition. Panels contribute metadata, never peer imports.
import { sidebarPanels } from './plugins.js';
import { settings } from './host.js';
import { panelTitle, menuPopover } from './ui.js';
import { PanelSwitch } from './panel-switch.js';
export function sidebarTitle(t, panelId, id, owner) {
  const panels = sidebarPanels(), panel = panels.find(p => p.id === panelId);
  if (!panel) return null;
  const multiple = panels.length > 1;
  const trigger = panelTitle(t, { id, icon:panel.icon, label:panel.name, nativeMenu:true }, multiple ? () => {} : null);
  if (!multiple) return trigger;
  return menuPopover(t, { id:`${id}-choices`, owner, key:JSON.stringify([panelId,panels.map(p=>p.id)]), trigger,
    create:()=>new PanelSwitch(), props:{panelSwitch:panelId}, height:120, zoom:settings().zoom });
}
