// content_manager.js — иконка копирования ФИО менеджера сопровождения (dashboard YCLIENTS)

(function () {
  const host = location.hostname;
  const isYclientsHost =
    host === 'yclients.ru' ||
    host === 'yclients.com' ||
    host.endsWith('.yclients.ru');

  // Скрипт нужен только на страницах /dashboard/{id}.
  if (!isYclientsHost || !/^\/dashboard\/\d+\/?$/.test(location.pathname)) return;
  if (window._sunaManagerLoaded) return;
  window._sunaManagerLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    .suna-manager-copy {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-left: 8px;
      width: 22px;
      height: 22px;
      padding: 0;
      border: none;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      border-radius: 4px;
      vertical-align: middle;
      transition: color 0.15s, background 0.15s;
    }
    .suna-manager-copy:hover {
      color: #2a8aa0;
      background: rgba(42,138,160,0.12);
    }
    .suna-manager-copy.suna-manager-copy--ok {
      color: #16a34a !important;
    }
    .suna-manager-copy svg {
      width: 15px;
      height: 15px;
      display: block;
    }
  `;
  document.head.appendChild(style);

  const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return Promise.reject(new Error('clipboard API unavailable'));
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
  }

  function injectManagerCopy() {
    const nameEl = document.querySelector('#manager_block .col-xs-8 h3');
    if (!nameEl || nameEl.dataset.sunaCopyDone) return false;

    nameEl.dataset.sunaCopyDone = '1';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suna-manager-copy';
    btn.title = 'Скопировать ФИО менеджера';
    btn.setAttribute('aria-label', 'Скопировать ФИО менеджера');
    btn.innerHTML = COPY_ICON;

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const name = nameEl.textContent.trim();
      if (!name) return;

      const ok = () => {
        btn.classList.add('suna-manager-copy--ok');
        setTimeout(() => btn.classList.remove('suna-manager-copy--ok'), 900);
      };

      copyText(name).then(ok).catch(() => { fallbackCopy(name); ok(); });
    });

    nameEl.appendChild(btn);
    return true;
  }

  // Обычно блок уже есть к document_idle. Если он загружается позже,
  // наблюдаем за DOM только до появления имени менеджера.
  if (!injectManagerCopy()) {
    const root = document.body || document.documentElement;
    const observer = new MutationObserver(() => {
      if (injectManagerCopy()) observer.disconnect();
    });
    observer.observe(root, { childList: true, subtree: true });
  }
})();
