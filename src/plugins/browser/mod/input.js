// What the Browser pane sends Chromium: the address bar's text as a URL, and herdr key events as CDP input.

// "3000" and "localhost:3000" are dev servers (http); "example.com" gets https; anything else is a search.
const SEARCH = Object.freeze({
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
  startpage: 'https://www.startpage.com/sp/search?query=',
});
export function toUrl(text, engine = 'google') {
  const s = String(text ?? "").trim();
  if (!s) return null;
  if (/^\d{1,5}$/.test(s)) return Number(s)>0 && Number(s)<=65535 ? `http://localhost:${s}` : null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^https?:\/\//i.test(s) && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0):/i.test(s) && s!=='about:blank') return null;
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?([/?#]|$)/i.test(s)) return `http://${s}`;
  if (/^https?:\/\//i.test(s) || s==='about:blank') return s;
  if (!/\s/.test(s) && /^[^/]+\.[a-z]{2,}(:\d+)?([/?#]|$)/i.test(s)) return `https://${s}`;
  const prefix = typeof engine === 'string' && Object.hasOwn(SEARCH, engine) ? SEARCH[engine] : SEARCH.google;
  return prefix + encodeURIComponent(s);
}

// Native external-open is an explicit action, not URL normalization or a shell command.
export function externalUrl(value){
  if(typeof value!=='string'||value.length>8192||/[\x00-\x20\x7f\\]/.test(value))return null;
  const match=/^https?:\/\/(\[[0-9a-f:.]+\]|[a-z0-9._~-]+)(?::(\d{1,5}))?(?:[/?#]|$)/i.exec(value);
  return match&&(!match[2]||(Number(match[2])>0&&Number(match[2])<=65535))?value:null;
}

const SPECIAL = {
  enter: ["Enter", "Enter", 13, "\r"], backspace: ["Backspace", "Backspace", 8], tab: ["Tab", "Tab", 9],
  escape: ["Escape", "Escape", 27], delete: ["Delete", "Delete", 46], home: ["Home", "Home", 36], end: ["End", "End", 35],
  pageup: ["PageUp", "PageUp", 33], pagedown: ["PageDown", "PageDown", 34],
  left: ["ArrowLeft", "ArrowLeft", 37], up: ["ArrowUp", "ArrowUp", 38], right: ["ArrowRight", "ArrowRight", 39], down: ["ArrowDown", "ArrowDown", 40],
};
const EDIT = { a: "selectAll", z: "undo", y: "redo" };

// A herdr KeyEvent → { send: [CDP Input.dispatchKeyEvent params…] } | { copy, cut } | { paste } | null.
// null leaves the key to herdr: Ctrl+Shift chords (herdr's keys, and any a layout adds) and bare modifiers.
export function keyToCdp(e, mac = false) {
  const m = e.modifiers ?? {};
  const primary = mac ? m.platform : m.control;
  if ((m.control || m.platform) && m.shift) return null;
  const key = String(e.key ?? "").toLowerCase();
  if (["shift", "control", "alt", "platform", "cmd", "ctrl"].includes(key)) return null;
  const modifiers = (m.alt ? 1 : 0) | (m.control ? 2 : 0) | (m.platform ? 4 : 0) | (m.shift ? 8 : 0);
  if (primary && key === "c") return { copy: true };
  if (primary && key === "x") return { cut: true };
  if (primary && key === "v") return { paste: true };
  const sp = SPECIAL[key];
  if (sp) {
    const [k, code, vk, text] = sp;
    const base = { key: k, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
    return { send: [{ type: text && !modifiers ? "keyDown" : "rawKeyDown", ...base, ...(text && !modifiers ? { text } : {}) }, { type: "keyUp", ...base }] };
  }
  const ch = e.key_char;
  if (ch && !m.control && !m.platform && !m.alt) {
    const upper = ch.toUpperCase();
    const vk = upper.length === 1 && /[A-Z0-9]/.test(upper) ? upper.charCodeAt(0) : 0;
    const base = { key: ch, windowsVirtualKeyCode: vk, modifiers };
    return { send: [{ type: "keyDown", ...base, text: ch, unmodifiedText: ch }, { type: "keyUp", ...base }] };
  }
  if (key.length === 1 && (m.control || m.platform || m.alt)) {
    const vk = key.toUpperCase().charCodeAt(0);
    const base = { key, code: `Key${key.toUpperCase()}`, windowsVirtualKeyCode: vk, modifiers };
    return { send: [{ type: "rawKeyDown", ...base, ...(primary && EDIT[key] ? { commands: [EDIT[key]] } : {}) }, { type: "keyUp", ...base }] };
  }
  return null;
}

// A screencast frame drawn at its own aspect inside the pane: the scale and where pane points land on the page.
export function fit(pane, frame) {
  if (!pane || !frame?.width || !frame?.height) return null;
  if(frame.display?.scale>=1&&frame.display.width>0&&frame.display.height>0){
    const width=frame.display.width/frame.display.scale,height=frame.display.height/frame.display.scale;
    const viewportWidth=frame.viewport?.width??frame.width,viewportHeight=frame.viewport?.height??frame.height;
    return {scale:width/frame.width,width,height,contentWidth:width*(frame.viewport?.layoutWidth??viewportWidth)/viewportWidth,contentHeight:height*(frame.viewport?.layoutHeight??viewportHeight)/viewportHeight,viewportWidth,viewportHeight,left:0,top:0};
  }
  const s = Math.min(pane.width / frame.width, pane.height / frame.height);
  // Integer CDP viewport/raster rounding must not introduce a second scale or
  // a subpixel letterbox when this frame belongs to the current measured pane.
  const exact=Math.abs(pane.width-frame.viewport?.displayWidth)<=1&&Math.abs(pane.height-frame.viewport?.displayHeight)<=1;
  return { scale: s, width: exact?pane.width:frame.width * s, height: exact?pane.height:frame.height * s,
    viewportWidth: frame.viewport?.width ?? frame.width, viewportHeight: frame.viewport?.height ?? frame.height, left: 0, top: 0 };
}

// The pane's tab strip: the pages in its window, kept in the order they first appeared (CDP lists them most recently
// active first, which would reshuffle the strip on every click). Returns the strip and the tab to show.
export function strip(prev, pages) {
  const now = new Map(pages.map((p) => [p.id, p]));
  const tabs = [...prev.filter((t) => now.has(t.id)).map((t) => now.get(t.id)), ...pages.filter((p) => !prev.some((t) => t.id === p.id)).reverse()];
  return { tabs, front: pages[0]?.id ?? null };
}

// Only an already-admitted gesture may continue beyond the fitted image.
// CDP selection hit-testing loses its range beyond the widget. Clamp each axis
// to the interior edge, preserving travel along that edge, not hover's (-1,-1).
export function toPage(point, box, captured = false) {
  if (!point || !box) return null;
  const x = point.x - (box.left ?? 0), y = point.y - (box.top ?? 0);
  if (![x,y].every(Number.isFinite) || !(box.width>0&&box.height>0) || !captured&&(x < 0 || y < 0 || x >= box.width || y >= box.height)) return null;
  const at={x:x * box.viewportWidth / box.width,y:y * box.viewportHeight / box.height};
  if(![at.x,at.y].every(Number.isFinite))return null;
  return captured?{x:Math.max(0,Math.min(8192,box.viewportWidth-1,at.x)),y:Math.max(0,Math.min(8192,box.viewportHeight-1,at.y))}:at;
}
