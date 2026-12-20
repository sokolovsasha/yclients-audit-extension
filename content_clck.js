// content_clck.js — сокращение ссылок по хоткею через clck.ru
// Ctrl+Shift+L (Windows/Linux), Cmd+Shift+L (macOS).
// Скрипт запускается только на разрешённых доменах из manifest.json.

(function () {
  if (window._sunaHkLoaded) return;

  const host = location.hostname.toLowerCase();
  const allowedDomains = [
    'yclients.ru',
    'yclients.com',
    'amocrm.ru',
    'helpdeskeddy.com'
  ];
  const isAllowedHost = allowedDomains.some(
    domain => host === domain || host.endsWith('.' + domain)
  );
  if (!isAllowedHost) return;

  window._sunaHkLoaded = true;

  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const HOTKEY = isMac ? 'meta+shift+l' : 'ctrl+shift+l';

  function eventKey(e) {
    const p = [];
    if (e.ctrlKey) p.push('ctrl');
    if (e.metaKey) p.push('meta');
    if (e.altKey) p.push('alt');
    if (e.shiftKey) p.push('shift');

    let k = String(e.key || '').toLowerCase();
    if (!['control', 'meta', 'alt', 'shift'].includes(k)) {
      if (e.code) {
        if (e.code.startsWith('Key')) k = e.code.slice(3).toLowerCase();
        else if (e.code.startsWith('Digit')) k = e.code.slice(5);
      }
      p.push(k);
    }
    return p.join('+');
  }

  function showError(message) {
    const id = 'suna-clck-toast';
    document.getElementById(id)?.remove();
    const toast = document.createElement('div');
    toast.id = id;
    toast.textContent = message || 'Не удалось сократить или скопировать ссылку';
    toast.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483647;background:#b42318;color:#fff;padding:9px 16px;border-radius:8px;font:600 13px -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);pointer-events:none;max-width: min(520px, calc(100vw - 40px));';
    (document.body || document.documentElement).appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }

  document.addEventListener('keydown', e => {
    const target = e.target;
    const tag = target && target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return;
    if (eventKey(e) !== HOTKEY) return;

    e.preventDefault();
    e.stopPropagation();

    try {
      if (!chrome?.runtime?.id) {
        showError('Расширение было перезагружено. Обновите страницу.');
        return;
      }
      chrome.runtime.sendMessage(
        { type: 'suna-hotkey', command: 'copy-short-url' },
        response => {
          const runtimeError = chrome.runtime.lastError;
          if (runtimeError) {
            showError('Ошибка расширения: ' + runtimeError.message);
            return;
          }
          if (!response || !response.ok) {
            showError(response?.error || 'Не удалось скопировать ссылку');
          }
        }
      );
    } catch (err) {
      showError('Ошибка расширения: ' + (err?.message || String(err)));
    }
  }, true);
})();
