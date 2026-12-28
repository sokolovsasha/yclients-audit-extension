// content.js — кнопка «Лояльность» в суперпанели YCLIENTS + кнопка клиентской базы + быстрые промокоды

(function() {
  if (window.__yclLoyaltyBtnInit) return;
  window.__yclLoyaltyBtnInit = true;

  const STYLE_ID = 'suna-loyalty-btn-style';
  const BLOCK_CLASS = 'suna-loyalty-block';
  const BTN_CLASS = 'suna-loyalty-btn';
  const PROMO_BLOCK_CLASS = 'suna-promo-shortcuts';
  const PROMO_ROOT_SELECTOR = '.erp-tariff-choose-payment';
  const PROMO_FOOTER_SELECTOR = '.erp-tariff-choose-payment__footer-terms';
  const TARIFF_ACTIONS_CLASS = 'suna-tariff-page-actions';
  const EDITOR_REDIRECT_HASH = '#suna-open-license-editor';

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

      .suna-panel-link-btn {
        margin: 6px 0 10px 0;
      }

      .${PROMO_BLOCK_CLASS} {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
        margin: 10px 0 12px;
      }

      /* Быстрые промокоды возвращены к прежнему светлому оформлению. */
      .${PROMO_BLOCK_CLASS} button {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 36px;
        padding: 8px 14px;
        border: 1px solid #2a8aa0;
        border-radius: 7px;
        background: #fff;
        color: #236f80;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.3;
        cursor: pointer;
        box-sizing: border-box;
      }

      .${PROMO_BLOCK_CLASS} button:hover {
        background: #eaf5f7;
      }

      .${PROMO_BLOCK_CLASS} button:active {
        transform: scale(0.98);
      }

      /* Ряд ссылок тарифа: визуальное оформление копируется с нативного элемента поддержки YCLIENTS. */
      .${TARIFF_ACTIONS_CLASS} {
        display: flex !important;
        flex-direction: row !important;
        align-items: center;
        justify-content: center !important;
        flex-wrap: wrap;
        gap: 16px;
        width: 100%;
        margin: 10px 0 12px;
        text-align: center;
        box-sizing: border-box;
      }

      .${TARIFF_ACTIONS_CLASS} > * { flex: 0 0 auto; }

      /* Ссылки «Настройки тарифа» и «Редактор лицензий» — в фирменном бирюзовом цвете. */
      .${TARIFF_ACTIONS_CLASS} > a {
        background: #2a8aa0 !important;
        color: #fff !important;
        border: 1px solid #2a8aa0 !important;
        border-radius: 7px !important;
        text-decoration: none !important;
        transition: background 0.15s, border-color 0.15s, transform 0.1s;
      }

      .${TARIFF_ACTIONS_CLASS} > a:hover {
        background: #1f6f82 !important;
        border-color: #1f6f82 !important;
        color: #fff !important;
      }

      .${TARIFF_ACTIONS_CLASS} > a:active {
        transform: scale(0.98);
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

      if (href.includes('/group_settings/') || href.includes('amocrm.ru/leads/')) {
        a.classList.add('suna-panel-link-btn');
      }

      if (href.includes('/group_settings/') && a.textContent.trim() !== 'Сеть филиала') {
        a.textContent = 'Сеть филиала';
      }

      if (href.includes('amocrm.ru/leads/') && a.textContent.trim() === 'Ссылка') {
        a.textContent = 'Ссылка на AMO';
      }
    });
  }

  function injectButton(panel) {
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

  // Добавляет бирюзовый фильтр «Клиенты с записями» первым в список сегментов.
  function injectClientsWithRecordsButton(clientId) {
    if (!clientId) return;
    document.querySelectorAll('.suna-clients-records-block').forEach(block => block.remove());
    const list = document.querySelector('.clients-segments__list');
    if (!list) return;
    const marker = 'data-suna-clients-with-records';
    if (list.querySelector('[' + marker + ']')) return;
    const template = list.querySelector('button.selectable-card.clients-segments__card');
    if (!template) return;
    const card = template.cloneNode(true);
    card.setAttribute(marker, 'true');
    card.type = 'button';
    card.title = 'Клиенты с записями';
    card.setAttribute('aria-pressed', 'false');
    card.style.setProperty('--y-core-card-basic-title-line-clamp', '1');
    card.style.setProperty('outline', '2px solid #2a9d8f', 'important');
    card.style.setProperty('outline-offset', '-2px', 'important');
    card.style.setProperty('position', 'sticky', 'important');
    card.style.setProperty('left', '0', 'important');
    card.style.setProperty('z-index', '5', 'important');
    card.style.setProperty('background-color', '#fff', 'important');
    const cardBody = card.querySelector('y-core-card-basic');
    if (cardBody) {
      cardBody.setAttribute('title-text', 'Клиенты с записями');
      cardBody.querySelectorAll('[slot="annotation-info"]').forEach(annotation => annotation.remove());
    }
    card.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      const currentId = location.pathname.match(/^\/clients\/(\d+)(?:\/|$)/)?.[1];
      if (!currentId) return;
      const filters = [{
        operation: 'AND',
        children: [{
          id: 'records-availability',
          state: { value: true }
        }]
      }];
      const targetUrl = 'https://yclients.ru/clients/' + currentId +
        '/base?filters=' + encodeURIComponent(JSON.stringify(filters)) + '&page=1&pageSize=10';
      location.assign(targetUrl);
    });
    list.insertBefore(card, list.firstChild);
  }

  // Перемещает штатную левую стрелку прокрутки к правому краю закреплённой карточки.
  function positionClientsSegmentsBackArrow() {
    const card = document.querySelector('.clients-segments__list [data-suna-clients-with-records]');
    const arrow = document.querySelector('.clients-segments__arrow_backward');
    if (!card || !arrow) return;

    const cardWidth = card.getBoundingClientRect().width;
    const arrowWidth = arrow.getBoundingClientRect().width;
    if (!cardWidth || !arrowWidth) return;

    arrow.style.setProperty('left', Math.max(0, cardWidth - arrowWidth) + 'px', 'important');
    arrow.style.setProperty('z-index', '6', 'important');
  }

  function findPromoInput(root) {
    const inputs = Array.from(root.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"])'));
    const byMeaning = inputs.find(input => {
      const marker = [input.name, input.id, input.placeholder, input.getAttribute('aria-label'), input.getAttribute('autocomplete')]
        .filter(Boolean).join(' ').toLowerCase();
      return /promo|promocode|coupon|промокод|промо/.test(marker);
    });
    if (byMeaning) return byMeaning;

    // Если поле не размечено, ищем текстовое поле рядом с кнопкой «Применить».
    const applyButton = findApplyButton(root);
    if (applyButton) {
      const candidates = inputs.filter(input => {
        const relation = input.compareDocumentPosition(applyButton);
        return Boolean(relation & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (candidates.length) return candidates[candidates.length - 1];
    }

    return inputs.length === 1 ? inputs[0] : null;
  }

  function findApplyButton(root) {
    return Array.from(root.querySelectorAll('button, input[type="button"], input[type="submit"], [role="button"]'))
      .find(element => {
        const label = (element.innerText || element.value || element.getAttribute('aria-label') || '').trim();
        return /^применить$/i.test(label);
      }) || null;
  }

  function setPromoInputValue(input, value) {
    const prototype = input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');

    if (descriptor && descriptor.set) {
      descriptor.set.call(input, value);
    } else {
      input.value = value;
    }

    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    input.focus();
  }

  function injectPromoCodeButtons() {
    const roots = Array.from(document.querySelectorAll(PROMO_ROOT_SELECTOR));
    if (!roots.length) {
      const footer = document.querySelector(PROMO_FOOTER_SELECTOR);
      const fallbackRoot = footer?.closest(PROMO_ROOT_SELECTOR) || footer;
      if (fallbackRoot) roots.push(fallbackRoot);
    }

    roots.forEach(root => {
      const input = findPromoInput(root);
      if (!input) return;

      ensureStyles();

      let shortcuts = root.querySelector('.' + PROMO_BLOCK_CLASS);
      if (!shortcuts) {
        shortcuts = document.createElement('div');
        shortcuts.className = PROMO_BLOCK_CLASS;
        shortcuts.dataset.sunaPromoShortcuts = 'true';

        [
          { label: 'start_akk', value: 'start_akk' },
          { label: 'care25%', value: 'care25%' }
        ].forEach(item => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = item.label;
          button.addEventListener('click', event => {
            event.preventDefault();
            event.stopPropagation();
            const currentInput = findPromoInput(root);
            if (currentInput) setPromoInputValue(currentInput, item.value);
          });
          shortcuts.appendChild(button);
        });
      }

      // Ставим быстрые промокоды сразу после строки с полем и кнопкой «Применить».
      const applyButton = findApplyButton(root);
      const footer = root.querySelector(PROMO_FOOTER_SELECTOR);
      const anchor = (footer && footer.contains(input) && (!applyButton || footer.contains(applyButton)))
        ? footer
        : (applyButton?.parentElement || input.parentElement || root);

      if (anchor === root) {
        if (shortcuts.parentElement !== root) root.appendChild(shortcuts);
      } else if (shortcuts.parentElement !== anchor.parentElement || shortcuts.previousElementSibling !== anchor) {
        anchor.insertAdjacentElement('afterend', shortcuts);
      }
    });
  }

  function getTariffPageId() {
    return location.pathname.match(/^\/tariffs\/(\d+)\/change\/?$/)?.[1] || null;
  }

  function openBackgroundTab(url) {
    try {
      // Background handler opens URLs in inactive tabs.
      chrome.runtime.sendMessage({ action: 'openTabs', urls: [url] });
    } catch (err) {
      window.open(url, '_blank');
    }
  }

  function injectTariffPageActions(id) {
    if (!id) return;

    const paymentBlock = document.querySelector(PROMO_ROOT_SELECTOR);
    if (!paymentBlock) return;

    const paymentControls = paymentBlock.querySelector('.erp-payment-summary-details__controls');
    const supportContainer = paymentBlock.querySelector('.erp-tariff-choose-payment-support-control-container');
    if (!paymentControls || !supportContainer || !supportContainer.parentElement) return;

    ensureStyles();

    let actions = paymentBlock.querySelector('.' + TARIFF_ACTIONS_CLASS);
    if (!actions) {
      actions = document.createElement('div');
      actions.className = TARIFF_ACTIONS_CLASS;

      // В блоке поддержки YCLIENTS не всегда есть обычный <a>/<button>:
      // иногда подпись рендерится web-компонентом. Берём первый реальный
      // элемент оформления и переносим его классы и вычисленные стили на <a>.
      const styleSource = supportContainer.querySelector('*') || supportContainer;
      let nativeStyle = null;
      try { nativeStyle = window.getComputedStyle(styleSource); } catch (_) {}

      const makeNativeLink = (label, onClick) => {
        const link = document.createElement('a');
        link.href = '#';
        link.textContent = label;
        link.setAttribute('role', 'link');
        link.setAttribute('aria-label', label);

        // Классы страницы плюс фактические computed styles нативной подписи.
        if (styleSource?.classList) {
          styleSource.classList.forEach(className => link.classList.add(className));
        }
        if (nativeStyle) {
          [
            'color', 'font-family', 'font-size', 'font-weight', 'font-style',
            'line-height', 'letter-spacing', 'text-decoration', 'text-transform',
            'background-color', 'border', 'border-radius', 'padding',
            'min-height', 'height', 'display', 'align-items', 'justify-content',
            'cursor', 'white-space'
          ].forEach(property => {
            const value = nativeStyle.getPropertyValue(property);
            if (value) link.style.setProperty(property, value);
          });
        }
        // Делаем кнопки немного свободнее: увеличиваем внутренние отступы,
        // не меняя размер шрифта и оформление остальных элементов страницы.
        link.style.setProperty('padding', '7px 14px', 'important');
        link.style.setProperty('min-height', '38px', 'important');
        link.style.setProperty('height', 'auto', 'important');

        // Ссылка остаётся ссылкой, даже если исходный элемент был web-компонентом.
        link.style.setProperty('pointer-events', 'auto');
        link.addEventListener('click', event => {
          event.preventDefault();
          event.stopPropagation();
          onClick();
        });
        return link;
      };

      const planLink = makeNativeLink('Настройки тарифа', () => {
        const currentId = getTariffPageId();
        if (currentId) openBackgroundTab(`https://yclients.ru/settings/salon/plan/${currentId}`);
      });

      const editorLink = makeNativeLink('Редактор лицензий', () => {
        const currentId = getTariffPageId();
        if (currentId) openBackgroundTab(`https://yclients.ru/settings/menu/${currentId}${EDITOR_REDIRECT_HASH}`);
      });

      actions.append(planLink, editorLink);
    }

    // Строго между строкой оплаты и блоком «Задать вопрос по лицензии».
    if (actions.parentElement !== supportContainer.parentElement ||
        actions.nextElementSibling !== supportContainer) {
      supportContainer.parentElement.insertBefore(actions, supportContainer);
    }
  }

  function followLicenseEditorLink() {
    if (!location.pathname.startsWith('/settings/menu/') ||
        location.hash !== EDITOR_REDIRECT_HASH ||
        window.__sunaLicenseEditorRedirecting) {
      return;
    }

    // Блок «Инструменты» и его ссылки могут появиться асинхронно.
    const toolsBlock = document.querySelector('#tools.menu-group, li#tools');
    if (!toolsBlock) return;

    const link = toolsBlock.querySelector('a[data-locator="link_tools.tariff"]') ||
      Array.from(toolsBlock.querySelectorAll('a')).find(anchor =>
        anchor.textContent.trim().toLowerCase() === 'редактор лицензий'
      );

    const href = link?.getAttribute('href');
    if (!href) return;

    window.__sunaLicenseEditorRedirecting = true;
    const targetUrl = new URL(href, location.origin);
    history.replaceState(null, '', location.pathname + location.search);
    location.replace(targetUrl.href);
  }

  let scanScheduled = false;
  let isScanning = false;

  function scan() {
    if (isScanning) return;
    isScanning = true;
    try {
      document.querySelectorAll('.super-panel').forEach(injectButton);
      stylePanelLinks();

      // Маршрутные обработчики запускаются только на своих страницах.
      // ID извлекается один раз за scan, а не повторно внутри каждого обработчика.
      const pathname = location.pathname;
      const clientsId = pathname.match(/^\/clients\/(\d+)(?:\/|$)/)?.[1];
      if (clientsId) {
        injectClientsWithRecordsButton(clientsId);
        positionClientsSegmentsBackArrow();
      }

      const tariffId = pathname.match(/^\/tariffs\/(\d+)\/change\/?$/)?.[1];
      if (tariffId) {
        injectPromoCodeButtons();
        injectTariffPageActions(tariffId);
      }

      followLicenseEditorLink();
    } finally {
      isScanning = false;
    }
  }

  // Объединяем пачку DOM-изменений в одну проверку.
  // Собственные вставки расширения могут вызвать ещё один callback,
  // но повторный scan теперь идемпотентен и не создаёт бесконечный цикл.
  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    queueMicrotask(() => {
      scanScheduled = false;
      scan();
    });
  }

  const observer = new MutationObserver(records => {
    const onlyTimeChanges = records.every(record =>
      record.target.nodeType === 1 &&
      record.target.closest('.suna-loyalty-time')
    );

    if (onlyTimeChanges) return;
    scheduleScan();
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // Резервная проверка на случай SPA-состояний, которые не сопровождаются
  // заметным изменением DOM. Частота снижена с 800 мс до 5 секунд.
  setInterval(scheduleScan, 5000);

  scan();
})();
