// content_amo_cat.js — изолированный модуль кота-помощника для AmoCRM

(function () {
  if (window._sunaAmoCatLoaded) return;
  window._sunaAmoCatLoaded = true;

  const CAT_STORAGE_KEY = 'suna_cat_chat_';
  let catEnabled = true;
  let catImageName = '1.png';
  let wrapper = null;
  let btn = null;
  let chatBox = null;
  let textarea = null;
  let currentDealId = null;
  let storageKey = null;

  // Загрузка настроек при старте
  chrome.storage.local.get({ amoCatEnabled: true, amoCatImage: '1.png' }, (r) => {
    catEnabled = !!r.amoCatEnabled;
    catImageName = r.amoCatImage || '1.png';
    scan();
  });

  // Реакция на смену настроек в реальном времени (без перезагрузки)
  chrome.storage.onChanged.addListener((changes) => {
    if ('amoCatEnabled' in changes) catEnabled = !!changes.amoCatEnabled.newValue;
    if ('amoCatImage' in changes) {
      catImageName = changes.amoCatImage.newValue || '1.png';
      if (btn) btn.querySelector('img').src = chrome.runtime.getURL('cats/' + catImageName);
    }
    scan();
  });

  function isDealPage() {
    return /\/leads\/detail\/\d+/.test(location.pathname);
  }

  // Создание элементов кота
  function createCatElements() {
    wrapper = document.createElement('div');
    wrapper.className = 'suna-cat-chat-wrapper';
    // Скрыт по умолчанию, чтобы не прыгать в левый угол
    wrapper.style.cssText = `
      position: fixed;
      width: 56px; height: 56px;
      z-index: 2147483647;
      display: none; /* Скрываем до появления Аммы */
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

    const catImg = document.createElement('img');
    catImg.src = chrome.runtime.getURL('cats/' + catImageName);
    catImg.style.cssText = `
      position: absolute;
      top: 0; left: 0;
      width: 100%; height: 100%;
      object-fit: cover;
      z-index: 1;
    `;

    // Дополнительная SVG-лупа удалена: на кнопке остаётся только изображение кота.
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

    // Обработчики кнопки и закрытия
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      chatBox.style.display = chatBox.style.display === 'none' ? 'flex' : 'none';
      if (chatBox.style.display === 'flex') textarea.focus();
    });

    header.querySelector('.suna-cat-close').addEventListener('click', () => {
      chatBox.style.display = 'none';
    });

    document.addEventListener('click', (e) => {
      if (chatBox.style.display === 'flex' && !wrapper.contains(e.target)) {
        chatBox.style.display = 'none';
      }
    });

    // Таймер сохранения
    let saveTimer;
    textarea.addEventListener('input', () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        if (storageKey) localStorage.setItem(storageKey, textarea.value);
      }, 600);
    });
  }

  function updatePosition() {
    const ammaBtn = document.querySelector('button[aria-label="Открыть чат с Аммой"]');
    
    if (!catEnabled || !ammaBtn) {
      if (wrapper) wrapper.style.display = 'none';
      return;
    }

    if (!wrapper) createCatElements();

    const rect = ammaBtn.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const bottomOffset = window.innerHeight - rect.bottom; 
      const rightOffset = window.innerWidth - rect.left; 
      const catSize = 56;
      
      wrapper.style.bottom = (bottomOffset + (rect.height - catSize) / 2) + 'px';
      wrapper.style.right = (rightOffset + 12) + 'px';
      wrapper.style.display = 'flex'; // Показываем, когда координаты вычислены
    } else {
      wrapper.style.display = 'none';
    }

    // Проверка смены сделки для сброса текста
    const newId = location.pathname.match(/\/leads\/detail\/(\d+)/)?.[1] || 'unknown';
    if (newId !== currentDealId) {
      currentDealId = newId;
      storageKey = CAT_STORAGE_KEY + currentDealId;
      if (textarea) textarea.value = localStorage.getItem(storageKey) || '';
    }
  }

  function scan() {
    if (!isDealPage()) {
      if (wrapper) wrapper.style.display = 'none';
      return;
    }

    if (!catEnabled) {
      if (wrapper) wrapper.remove();
      wrapper = null;
      return;
    }

    updatePosition();
  }

  // Постоянные проверки (на изменение DOM и ресайз)
  setInterval(scan, 1000);
  window.addEventListener('resize', updatePosition);
  const obs = new MutationObserver(() => scan());
  
  document.addEventListener('DOMContentLoaded', () => {
    obs.observe(document.body, { childList: true, subtree: true });
  });

})();
