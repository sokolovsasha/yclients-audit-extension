// content_clck.js — сокращение ссылок по хоткею через clck.ru
// Хоткей всегда включён, пока расширение установлено и активно.
// Комбинация: Ctrl+Shift+L (на Mac — Cmd+Shift+L). Не настраивается.

(function () {
  if (window._sunaHkLoaded) return;
  window._sunaHkLoaded = true;

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const HOTKEY = isMac ? 'meta+shift+l' : 'ctrl+shift+l';

  function eventKey(e) {
    const p = [];
    if (e.ctrlKey)  p.push('ctrl');
    if (e.metaKey)  p.push('meta');
    if (e.altKey)   p.push('alt');
    if (e.shiftKey) p.push('shift');

    let k = e.key.toLowerCase();
    if (!['control', 'meta', 'alt', 'shift'].includes(k)) {
      if (e.code) {
        if (e.code.startsWith('Key')) k = e.code.slice(3).toLowerCase();
        else if (e.code.startsWith('Digit')) k = e.code.slice(5);
        else if (e.code === 'Semicolon') k = ';';
        else if (e.code === 'Quote') k = "'";
        else if (e.code === 'Comma') k = ',';
        else if (e.code === 'Period') k = '.';
        else if (e.code === 'Slash') k = '/';
        else if (e.code === 'BracketLeft') k = '[';
        else if (e.code === 'BracketRight') k = ']';
        else if (e.code === 'Backslash') k = '\\';
        else if (e.code === 'Backquote') k = '`';
      }
      p.push(k);
    }
    return p.join('+');
  }

  document.addEventListener('keydown', e => {
    const tag = e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable) return;
    if (eventKey(e) !== HOTKEY) return;

    e.preventDefault();
    e.stopPropagation();

    try {
      if (chrome && chrome.runtime && chrome.runtime.id) {
        chrome.runtime.sendMessage({ type: 'suna-hotkey', command: 'copy-short-url' }).catch(() => {});
      }
    } catch (err) {
      // Игнорируем "Extension context invalidated"
    }
  }, true);
})();