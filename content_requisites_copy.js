// content_requisites_copy.js — копирование значений из любых полей на странице /settings/salon/[ID]

(function () {
  if (window._sunaRequisitesCopyLoaded) return;
  window._sunaRequisitesCopyLoaded = true;

  const COPY_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        resolve();
      } catch (e) { reject(e); }
    });
  }

  const observedRoots = new WeakSet();

  function getWrapper(node) {
    if (!node || node.nodeType !== 1) return null;
    if (node.matches('y-core-field-wrapper')) return node;
    return node.closest('y-core-field-wrapper');
  }

  function injectCopyButton(wrapper) {
    if (!wrapper || !wrapper.isConnected) return;

    const wrapperRoot = wrapper.shadowRoot;
    if (!wrapperRoot) return;
    observeRoot(wrapperRoot);

    const innerWrapper = wrapperRoot.querySelector('.y-core-field-wrapper');
    const inputHost = wrapper.querySelector('y-core-field-input');
    if (!innerWrapper || !inputHost || !inputHost.shadowRoot) return;

    observeRoot(inputHost.shadowRoot);
    const input = inputHost.shadowRoot.querySelector('input');
    if (!input || innerWrapper.querySelector('.suna-copy-btn')) return;

    const validTypes = ['text', 'tel', 'email', 'number', ''];
    if (!validTypes.includes(input.type)) return;

    if (!input.dataset.sunaPad) {
      input.style.paddingRight = '34px';
      input.dataset.sunaPad = '1';
    }

    if (window.getComputedStyle(innerWrapper).position === 'static') {
      innerWrapper.style.position = 'relative';
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suna-copy-btn';
    btn.title = 'Скопировать значение';
    btn.setAttribute('aria-label', 'Скопировать значение');
    btn.innerHTML = COPY_ICON;
    btn.style.cssText = `
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      width: 22px;
      height: 22px;
      padding: 0;
      margin: 0;
      border: none;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      border-radius: 4px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      z-index: 5;
      transition: color 0.15s, background 0.15s;
    `;

    btn.addEventListener('mouseenter', () => {
      if (btn.dataset.state) return;
      btn.style.color = '#2a8aa0';
      btn.style.background = 'rgba(42,138,160,0.12)';
    });
    btn.addEventListener('mouseleave', () => {
      if (btn.dataset.state) return;
      btn.style.color = '#94a3b8';
      btn.style.background = 'transparent';
    });
    btn.addEventListener('mousedown', (e) => e.preventDefault());

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();

      const value = String(input.value || '').trim();

      if (!value) {
        btn.dataset.state = 'empty';
        btn.style.color = '#f59e0b';
        btn.style.background = 'rgba(245,158,11,0.12)';
        setTimeout(() => {
          delete btn.dataset.state;
          btn.style.color = '#94a3b8';
          btn.style.background = 'transparent';
        }, 700);
        return;
      }

      copyText(value).then(() => {
        btn.dataset.state = 'ok';
        btn.innerHTML = CHECK_ICON;
        btn.style.color = '#16a34a';
        btn.style.background = 'rgba(22,163,74,0.12)';
        setTimeout(() => {
          delete btn.dataset.state;
          btn.innerHTML = COPY_ICON;
          btn.style.color = '#94a3b8';
          btn.style.background = 'transparent';
        }, 900);
      }).catch(() => {
        btn.dataset.state = 'err';
        btn.style.color = '#ef4444';
        setTimeout(() => {
          delete btn.dataset.state;
          btn.style.color = '#94a3b8';
        }, 900);
      });
    });

    innerWrapper.appendChild(btn);
  }

  function scanTree(node) {
    if (!node) return;

    if (node.nodeType === 1) {
      const wrapper = getWrapper(node);
      if (wrapper) injectCopyButton(wrapper);

      if (node.shadowRoot) {
        observeRoot(node.shadowRoot);
        scanTree(node.shadowRoot);
      }

      if (node.children) {
        for (const child of node.children) scanTree(child);
      }
    } else if (node.nodeType === 9 || node.nodeType === 11) {
      if (node.children) {
        for (const child of node.children) scanTree(child);
      }
    }
  }

  function handleMutations(root, mutations) {
    if (!/\\/settings\\/salon\\/\\d+/.test(location.pathname)) return;

    const host = root.host;
    if (host) {
      const wrapper = getWrapper(host);
      if (wrapper) injectCopyButton(wrapper);
    }

    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) scanTree(node);
    }
  }

  function observeRoot(root) {
    if (!root || observedRoots.has(root)) return;
    observedRoots.add(root);

    const observer = new MutationObserver((mutations) => {
      handleMutations(root, mutations);
    });
    observer.observe(root, { childList: true, subtree: true });
  }

  function injectCopyButtons() {
    if (!/\\/settings\\/salon\\/\\d+/.test(location.pathname)) return;
    scanTree(document);
  }

  function start() {
    if (!/\\/settings\\/salon\\/\\d+/.test(location.pathname)) return;
    observeRoot(document.body);
    injectCopyButtons();
    [100, 300, 800, 1500, 3000].forEach((ms) => setTimeout(injectCopyButtons, ms));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();