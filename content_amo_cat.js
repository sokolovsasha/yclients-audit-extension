// content_amo_cat.js — изолированный модуль кота-помощника для AmoCRM

(function () {
  if (window._sunaAmoCatLoaded) return;
  window._sunaAmoCatLoaded = true;

  const CAT_STORAGE_KEY = 'suna_cat_chat_';
  let catEnabled = true;
  let catImageName = '1.png';
  let wrapper = null;
  let btn = null;
  let catImg = null;
  let chatBox = null;
  let textarea = null;
  let currentDealId = null;
  let storageKey = null;

  let observer = null;
  let scanTimer = null;
  let active = false;
  let outsideClickHandlerInstalled = false;

  const AMMA_SELECTOR = 'button[aria-label="Открыть чат с Аммой"]';

  // Загрузка настроек при старте
  chrome.storage.local.get({ amoCatEnabled: true, amoCatImage: '1.png' }, (r) => {
    catEnabled = !!r.amoCatEnabled;
    catImageName = r.amoCatImage || '1.png';
    scan();
  });

  // Реакция на смену настроек без полного пересканирования страницы
  chrome.storage.onChanged.addListener((changes) => {
    if ('amoCatEnabled' in changes) {
      catEnabled = !!changes.amoCatEnabled.newValue;
      if (!catEnabled) {
        stopMonitoring();
        removeCatElements();
        return;
      }
      scan();
    }

    if ('amoCatImage' in changes) {
      catImageName = changes.amoCatImage.newValue || '1.png';
      if (catImg) catImg.src = chrome.runtime.getURL('cats/' + catImageName);
    }
  });

  function isDealPage() {
    return /\/leads\/detail\/\d+/.test(location.pathname);
  }

  function hideCat() {
    if (wrapper) wrapper.style.display = 'none';
  }

  function removeCatElements() {
    if (wrapper) wrapper.remove();
    wrapper = null;
    btn = null;
    catImg = null;
    chatBox = null;
    textarea = null;
  }

  // Создание элементов кота
  function createCatElements() {
    if (wrapper || !document.body) return;

    wrapper = document.createElement('div');
    wrapper.className = 'suna-cat-chat-wrapper';
    // Скрыт по умолчанию, чтобы не прыгать в левый угол
    wrapper.style.cssText = `
      position: fixed;
      width: 56px; height: 56px;
      z-index: 2147483647;
      display: none;
      align-items: center;
      justify-content: center;
    `;

    const glow = document.createElement('div');
    glow.style.cssText = `
      position: absolute;
      top: 10px; left: -6px; right: -6px; bottom: -10px;
      background: linear-gradient(135deg, #ff7e5f, #feb47b, #86a8e7, #91eae4, #c084fc);
      filter: blur(12px);
      z-index: 0;
      border-radius: 12px;
      pointer-events: none;
    `;

    btn = document.createElement('button');
    btn.type = 'button';
    btn.title = 'Открыть чат с котом';
    btn.style.cssText = `
      position: relative;
      width: 56px; height: 56px;
      border-radius: 12px;
      border: none;
      background: linear-gradient(135deg, #2b3545 0%, #1e242d 100%);
      cursor: pointer;
      padding: 0;
      z-index: 1;
      overflow: hidden;
    `;

    catImg = document.createElement('img');
    catImg.src = chrome.runtime.getURL('cats/' + catImageName);
    catImg.style.cssText = `
      position: absolute;
      top: 0; left: 0;
      width: 100%; height: 100%;
      object-fit: cover;
      z-index: 1;
    `;
    btn.appendChild(catImg);

    chatBox = document.createElement('div');
    chatBox.style.cssText = `
      position: absolute; bottom: 70px; right: 0; width: 300px;
      background: #fff; border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.2);
      border: 1px solid #e2e8f0; display: none; z-index: 2147483647;
      flex-direction: column; overflow: hidden;
    `;

    const header = document.createElement('div');
    header.style.cssText = 'display: flex; justify-content: space-between; align-items: center; padding: 12px 14px; background: #f8fafc; border-bottom: 1px solid #e2e8f0;';
    header.innerHTML = `
      <span style="font-weight: 600; font-size: 14px; color: #1e293b;">Кот никому ничего не расскажет</span>
      <button class="suna-cat-close" style="background: none; border: none; font-size: 20px; color: #94a3b8; cursor: pointer; padding: 0; line-height: 1;">&times;</button>
    `;

    textarea = document.createElement('textarea');
    textarea.placeholder = 'Запишите что-нибудь...';
    textarea.style.cssText = `
      width: 100%; height: 150px; border: none; resize: none;
      padding: 12px 14px; font-family: inherit; font-size: 14px;
      color: #1e293b; outline: none;
    `;

    chatBox.appendChild(header);
    chatBox.appendChild(textarea);
    wrapper.appendChild(glow);
    wrapper.appendChild(btn);
    wrapper.appendChild(chatBox);
    document.body.appendChild(wrapper);

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      chatBox.style.display = chatBox.style.display === 'none' ? 'flex' : 'none';
      if (chatBox.style.display === 'flex') textarea.focus();
    });

    header.querySelector('.suna-cat-close').addEventListener('click', () => {
      chatBox.style.display = 'none';
    });

    if (!outsideClickHandlerInstalled) {
      outsideClickHandlerInstalled = true;
      document.addEventListener('click', (e) => {
        if (chatBox && chatBox.style.display === 'flex' && wrapper && !wrapper.contains(e.target)) {
          chatBox.style.display = 'none';
        }
      });
    }

    // Таймер сохранения — согласованная задержка 600 мс
    let saveTimer;
    textarea.addEventListener('input', () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (storageKey) localStorage.setItem(storageKey, textarea.value);
      }, 600);
    });

    if (storageKey) textarea.value = localStorage.getItem(storageKey) || '';
  }

  function updateDealStorageKey() {
    const newId = location.pathname.match(/\/leads\/detail\/(\d+)/)?.[1] || 'unknown';
    if (newId === currentDealId) return;

    currentDealId = newId;
    storageKey = CAT_STORAGE_KEY + currentDealId;
    if (textarea) textarea.value = localStorage.getItem(storageKey) || '';
  }

  function updatePosition() {
    if (!active || !catEnabled || !isDealPage()) {
      hideCat();
      return;
    }

    const ammaBtn = document.querySelector(AMMA_SELECTOR);
    if (!ammaBtn) {
      hideCat();
      return;
    }

    createCatElements();
    if (!wrapper) return;

    const rect = ammaBtn.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const bottomOffset = window.innerHeight - rect.bottom;
      const rightOffset = window.innerWidth - rect.left;
      const catSize = 56;

      wrapper.style.bottom = (bottomOffset + (rect.height - catSize) / 2) + 'px';
      wrapper.style.right = (rightOffset + 12) + 'px';
      wrapper.style.display = 'flex';
      updateDealStorageKey();
    } else {
      hideCat();
    }
  }

  function scan() {
    if (!isDealPage()) {
      hideCat();
      stopMonitoring();
      return;
    }

    if (!catEnabled) {
      hideCat();
      stopMonitoring();
      removeCatElements();
      return;
    }

    if (active) updatePosition();
    else startMonitoring();
  }

  function scheduleScan() {
    if (scanTimer !== null) return;
    scanTimer = setTimeout(() => {
      scanTimer = null;
      scan();
    }, 80);
  }

  function nodeHasAmmaButton(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.matches(AMMA_SELECTOR) || !!node.querySelector(AMMA_SELECTOR);
  }

  function handleMutations(records) {
    if (!active) return;

    for (const record of records) {
      if (record.type === 'attributes') {
        const target = record.target;
        if (target && target.matches && target.matches('button') &&
            (target.matches(AMMA_SELECTOR) || record.oldValue === 'Открыть чат с Аммой')) {
          scheduleScan();
          return;
        }
      }

      for (const node of record.addedNodes) {
        if (nodeHasAmmaButton(node)) {
          scheduleScan();
          return;
        }
      }

      for (const node of record.removedNodes) {
        if (nodeHasAmmaButton(node)) {
          scheduleScan();
          return;
        }
      }
    }
  }

  function startMonitoring() {
    if (active || !isDealPage() || !catEnabled || !document.body) return;

    active = true;
    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['aria-label'],
      attributeOldValue: true
    });

    // Первичный поиск выполняется сразу; позднее появление кнопки ловит Observer.
    updatePosition();
  }

  function stopMonitoring() {
    active = false;

    if (observer) {
      observer.disconnect();
      observer = null;
    }

    if (scanTimer !== null) {
      clearTimeout(scanTimer);
      scanTimer = null;
    }

    hideCat();
  }

  function syncRoute() {
    if (isDealPage() && catEnabled) {
      startMonitoring();
      updatePosition();
    } else {
      stopMonitoring();
      if (!isDealPage()) hideCat();
      if (!catEnabled) removeCatElements();
    }
  }

  // Отслеживание SPA-переходов без постоянного секундного polling.
  function notifyRouteChange() {
    window.dispatchEvent(new Event('suna-amo-cat-route-change'));
  }

  if (!history.__sunaAmoCatRouteHooked) {
    history.__sunaAmoCatRouteHooked = true;
    for (const method of ['pushState', 'replaceState']) {
      const original = history[method];
      history[method] = function (...args) {
        const result = original.apply(this, args);
        notifyRouteChange();
        return result;
      };
    }
  }

  window.addEventListener('suna-amo-route-change', syncRoute);
  window.addEventListener('suna-amo-cat-route-change', syncRoute);
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);
  window.addEventListener('resize', updatePosition);

  // document_idle может наступить после DOMContentLoaded, поэтому запускаем сразу.
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncRoute, { once: true });
  } else {
    syncRoute();
  }

})();
