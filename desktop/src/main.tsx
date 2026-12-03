// NextMusic Desktop renderer — clean entry for the Docker Web HD rebuild.
// Legacy DOM layout locking, MutationObservers, card patching, wheel rewriting,
// context-menu injection and legacy keyboard navigation have been removed.
import './polyfills';
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../../App';
import { settings, onSettings } from '../../src/services/settings';

class ErrorBoundary extends React.Component<{ children?: React.ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) { return { err: (e.stack || e.message || String(e)).slice(0, 1800) }; }
  render() { return this.state.err ? <pre style={{ color: '#f66', background: '#121212', margin: 0, padding: 24, fontSize: 12, whiteSpace: 'pre-wrap' }}>{this.state.err}</pre> : this.props.children; }
}

createRoot(document.getElementById('root')!).render(<ErrorBoundary><App /></ErrorBoundary>);
document.title = 'NextMusic';

const nm = (window as unknown as Record<string, any>).nmDesktop as
  | { platform: string; minimize: () => void; toggleMaximize: () => void; close: () => void; setTbStyle?: (s: unknown) => void }
  | undefined;

function applyPreferences() {
  const s = settings.get();
  const zoom = Math.max(.75, Math.min(2, Number(String(s.uiScale || '100%').replace('%', '')) / 100));
  document.documentElement.style.zoom = String(zoom);
  const bg = s.light ? '#f6f7f9' : s.pureBlack ? '#000000' : '#121212';
  document.documentElement.style.background = bg;
  document.body.style.background = bg;
  document.documentElement.dataset.nmTheme = s.light ? 'light' : s.pureBlack ? 'black' : 'dark';
  if (nm?.platform === 'win32') nm.setTbStyle?.({ color: '#00000000', symbolColor: s.light ? '#26282c' : '#ffffffcc' });
}
applyPreferences();
onSettings(applyPreferences);

// Remove service workers left by pre-rebuild deployments; the new shell does not use one.
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister())).catch(() => {});

// Native window chrome only. It never measures or mutates application content.
if (nm) {
  document.documentElement.classList.add('nm-electron');
  const css = document.createElement('style');
  css.id = 'nm2-window-chrome';
  css.textContent = `
    #nm2-toprail{position:fixed;inset:0 0 auto 0;height:36px;display:flex;z-index:2147483600;-webkit-app-region:drag;background:transparent}
    #nm2-toprail .rail-side{width:174px;flex:none;background:transparent}
    #nm2-toprail .rail-main{flex:1}
    #nm2-toprail .rail-btns,#nm2-toprail .rail-btns *{-webkit-app-region:no-drag}
    .nm-electron [data-nm2="shell"]{height:calc(100% - 36px);margin-top:36px}
    input:focus,textarea:focus{outline:none}
    ::selection{background:rgba(30,215,96,.32)}
    *{-webkit-tap-highlight-color:transparent}
    ::-webkit-scrollbar{width:10px;height:10px}
    ::-webkit-scrollbar-thumb{border-radius:6px;border:3px solid transparent;background-clip:content-box;background-color:rgba(128,128,128,.35)}
    ::-webkit-scrollbar-track{background:transparent}
  `;
  document.head.appendChild(css);
  const rail = document.createElement('div'); rail.id = 'nm2-toprail';
  const side = document.createElement('div'); side.className = 'rail-side';
  const main = document.createElement('div'); main.className = 'rail-main';
  rail.append(side, main);
  if (nm.platform !== 'darwin' && nm.platform !== 'win32') {
    const group = document.createElement('div'); group.className = 'rail-btns';
    group.style.cssText = 'position:absolute;right:0;top:0;display:flex;height:36px';
    const buttons: [string, string, () => void][] = [
      ['–', 'rgba(128,128,128,.16)', () => nm.minimize()], ['□', 'rgba(128,128,128,.16)', () => nm.toggleMaximize()], ['×', '#e81123', () => nm.close()],
    ];
    buttons.forEach(([label, hover, fn]) => {
      const b = document.createElement('button'); b.textContent = label; b.type = 'button';
      b.style.cssText = 'width:46px;height:36px;border:0;background:transparent;color:#aaa;cursor:pointer;font:14px sans-serif';
      b.onmouseenter = () => { b.style.background = hover; b.style.color = '#fff'; }; b.onmouseleave = () => { b.style.background = 'transparent'; b.style.color = '#aaa'; }; b.onclick = fn;
      group.appendChild(b);
    });
    rail.appendChild(group);
  }
  document.body.appendChild(rail);
} else {
  const css = document.createElement('style'); css.textContent = 'input:focus,textarea:focus{outline:none}::selection{background:rgba(30,215,96,.32)}'; document.head.appendChild(css);
}
