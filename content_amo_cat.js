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

    const starIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    starIcon.setAttribute('width', '14');
    starIcon.setAttribute('height', '14');
    starIcon.setAttribute('viewBox', '0 0 14 14');
    starIcon.setAttribute('fill', 'none');
    starIcon.style.cssText = 'position: absolute; right: 6px; top: 6px; z-index: 3;';
    starIcon.innerHTML = '<path d="M5.74775 0.594419C6.12281 0.541024 7.79338 0.648751 7.92762 1.01048C7.69736 1.18184 7.40332 1.38695 7.21219 1.59257L7.20037 1.60544C5.75041 1.53287 4.78224 1.6397 3.50277 2.41652C2.36432 3.10774 1.50304 4.23088 1.1943 5.53485C0.904051 6.77181 1.11583 8.0734 1.78331 9.15449C2.41252 10.1632 3.62609 11.1024 4.79041 11.3697C6.04023 11.6612 7.35465 11.4429 8.44327 10.7633C9.87385 9.86337 10.3699 8.76145 10.727 7.1798C11.1344 7.15898 11.5539 7.17306 11.9626 7.18045C11.7008 8.4151 11.3162 9.37506 10.5971 10.4071C10.7089 10.4937 10.7651 10.561 10.8591 10.6655C11.2613 11.0975 11.6122 11.5174 12.0348 11.944C12.4186 12.3313 12.9167 12.7778 13.2597 13.1787C12.9064 13.4739 12.7811 13.6204 12.5183 14.0001C11.5531 13.1131 10.7565 12.1487 9.8518 11.2325C9.59736 11.3517 9.27003 11.5679 9.01513 11.713C5.22341 13.8715 0.337492 11.5981 0.0195701 7.11106C-0.0876529 5.59772 0.23553 4.15965 1.2419 2.95516C2.36868 1.59852 3.99096 0.748552 5.74775 0.594419Z" fill="white"></path><path d="M13.9082 3.07462C13.5365 2.86046 12.7539 2.49057 12.395 2.17885C11.9998 1.8357 11.2935 0.71089 11.0296 0.0724493C10.8543 -0.0350259 10.5946 -0.0399614 10.5084 0.175169C9.91365 1.65867 8.81246 2.3798 7.41211 3.04054C8.59113 3.55539 9.57465 3.74108 10.2332 4.91707C10.4143 5.24036 10.5174 5.88501 10.665 6.18066C10.7894 6.1406 10.9701 6.0885 11.0869 6.04105C11.2856 5.63885 11.3612 5.03273 11.4516 4.84863C11.6968 4.34915 13.4204 3.32063 13.9082 3.07462Z" fill="white"></path>';

    btn.appendChild(catImg);
    btn.appendChild(starIcon);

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
      }, 300);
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