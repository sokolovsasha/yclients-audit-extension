// content.js — кнопка «Лояльность» в суперпанели YCLIENTS + стилизация ссылок

(function() {
  if (window.__yclLoyaltyBtnInit) return;
  window.__yclLoyaltyBtnInit = true;

  const STYLE_ID = 'suna-loyalty-btn-style';
  const BLOCK_CLASS = 'suna-loyalty-block';
  const BTN_CLASS = 'suna-loyalty-btn';

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .${BLOCK_CLASS} {
        margin: 0 0 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(0,0,0,0.08);
      }
      
      /* Общие стили для кнопки Лояльность и для ссылок в суперпанели */
      .${BTN_CLASS}, .suna-panel-link-btn {
        display: block;
        width: 100%;
        background: #2a8aa0;
        color: #fff !important;
        border: none;
        padding: 9px 14px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        text-align: center;
        transition: background 0.15s, transform 0.1s;
        white-space: nowrap;
        line-height: 1.3;
        text-decoration: none !important;
        box-sizing: border-box;
      }
      
      .${BTN_CLASS}:hover, .suna-panel-link-btn:hover {
        background: #1f6f82;
        color: #fff !important;
      }
      
      .${BTN_CLASS}:active, .suna-panel-link-btn:active {
        transform: scale(0.98);
      }

      /* Отступы для ссылок, чтобы они не слипались с текстом */
      .suna-panel-link-btn {
        margin: 6px 0 10px 0;
      }
    `;
    document.head.appendChild(style);
  }

  function getGroupId() {
    const panel = document.querySelector('.super-panel');
    if (panel) {
      const link = panel.querySelector('a[href*="/group_settings/"]');
      if (link) {
        const m = (link.getAttribute('href') || '').match(/\/group_settings\/(\d+)/);
        if (m) return m[1];
      }
    }

    const anyLink = document.querySelector('a[href*="/group_settings/"]');
    if (anyLink) {
      const m = (anyLink.getAttribute('href') || '').match(/\/group_settings\/(\d+)/);
      if (m) return m[1];
    }

    const urlM = location.pathname.match(/\/group_settings\/(\d+)/);
    if (urlM) return urlM[1];

    if (panel) {
      const attrs = ['data-group-id', 'data-groupid', 'data-company-id', 'data-companyid', 'data-id'];
      for (const attr of attrs) {
        if (panel.hasAttribute(attr)) return panel.getAttribute(attr);
      }
    }

    return null;
  }

  function openLoyaltyTabs(groupId) {
    const urls = [
      `https://yclients.com/group_loyalty_card_types/${groupId}`,
      `https://yclients.com/group_loyalty_certificate_types/${groupId}`,
      `https://yclients.com/group_loyalty_abonement_types/${groupId}`,
      `https://yclients.com/group_loyalty_transactions/${groupId}?start_date=01.01.2000`
    ];
    try {
      chrome.runtime.sendMessage({ action: 'openTabs', urls });
    } catch (err) {
      urls.forEach(u => window.open(u, '_blank'));
    }
  }

  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function stylePanelLinks() {
    const links = document.querySelectorAll('.super-panel dd a');
    links.forEach(a => {
      const href = a.getAttribute('href') || '';
      
      // Стилизуем ссылки на настройки группы (Сеть) и на AmoCRM (Ссылка)
      if (href.includes('/group_settings/') || href.includes('amocrm.ru/leads/')) {
        a.classList.add('suna-panel-link-btn');
      }

      // Меняем текст ссылки на AmoCRM
      if (href.includes('amocrm.ru/leads/') && a.textContent.trim() === 'Ссылка') {
        a.textContent = 'Ссылка на АМО';
      }
    });
  }

  function injectButton(panel) {
    // Стилизуем ссылки при каждом скане
    stylePanelLinks();

    if (panel.querySelector('.' + BLOCK_CLASS)) return;
    if (!isVisible(panel)) return;

    const groupId = getGroupId();
    if (!groupId) return;

    ensureStyles();

    const block = document.createElement('div');
    block.className = BLOCK_CLASS;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = BTN_CLASS;
    btn.textContent = 'Лояльность';
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const id = getGroupId();
      if (id) openLoyaltyTabs(id);
    });

    block.appendChild(btn);

    let targetNode = null;
    const dts = panel.querySelectorAll('dt');
    for (const dt of dts) {
      if (dt.textContent.trim().includes('Главная сеть')) {
        targetNode = dt;
        break;
      }
    }

    if (targetNode && targetNode.parentNode) {
      targetNode.parentNode.insertBefore(block, targetNode);
    } else {
      const dl = panel.querySelector('dl');
      if (dl) {
        dl.insertBefore(block, dl.firstChild);
      } else {
        panel.insertBefore(block, panel.firstChild);
      }
    }
  }

  function scan() {
    document.querySelectorAll('.super-panel').forEach(injectButton);
    // Если панели нет, но ссылки есть на странице (на всякий случай)
    stylePanelLinks();
  }

  const observer = new MutationObserver(() => scan());
  observer.observe(document.body, { childList: true, subtree: true });

  setInterval(scan, 800);

  scan();
  setTimeout(scan, 1000);
  setTimeout(scan, 3000);
})();