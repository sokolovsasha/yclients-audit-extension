// content_snow.js — новогодний снег и переключатель в панели YCLIENTS
(() => {
  'use strict';

  if (window.__sunaSnowInit) return;
  window.__sunaSnowInit = true;

  const STORAGE_KEY = 'sunaSnowEnabled';
  const BUTTON_ID = 'suna-snow-toggle';
  const STYLE_ID = 'suna-snow-style';
  const LAYER_ID = 'suna-snow-layer';
  const SNOWMAN_ID = 'suna-snowman';
  const LICENSE_SECTION_SELECTOR = '.erp-tariff-choose-section.erp-tariff-choose-license__section';
  const PANEL_SELECTOR = '.toolbar-panel__top';
  const SNOW_BUTTON_SELECTOR = '#' + BUTTON_ID;
  const prefersReducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let snowEnabled = true;
  let storageReady = false;

  function isHolidayPeriod() {
    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    return (month === 11 && day >= 22) || (month === 0 && day <= 15);
  }

  function ensureSnowStyles() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${LAYER_ID} {
        position: fixed;
        inset: 0;
        overflow: hidden;
        pointer-events: none;
        z-index: 1002;
        contain: strict;
      }

      #${LAYER_ID} .suna-snowflake {
        position: absolute;
        top: -12vh;
        left: var(--snow-left);
        color: #fff;
        font-family: Arial, sans-serif;
        font-size: var(--snow-size);
        line-height: 1;
        opacity: var(--snow-opacity);
        text-shadow: 0 0 4px rgba(90, 130, 170, .35);
        will-change: transform;
        animation: suna-snow-fall var(--snow-duration) linear var(--snow-delay) infinite;
      }

      @keyframes suna-snow-fall {
        from { transform: translate3d(0, -2vh, 0) rotate(0deg); }
        to { transform: translate3d(var(--snow-drift), 115vh, 0) rotate(360deg); }
      }

      #suna-snowman {
        position: absolute; top: 4px; right: 18px; width: 158px; height: 190px;
        z-index: 1003; pointer-events: none; transform-origin: 50% 100%;
        animation: suna-snowman-bob 3.8s ease-in-out infinite;
        filter: drop-shadow(0 5px 5px rgba(30, 48, 65, .18));
      }
      #suna-snowman svg { display: block; width: 100%; height: 100%; overflow: visible; }
      @keyframes suna-snowman-bob {
        0%, 100% { transform: translateY(0) rotate(-1deg); }
        50% { transform: translateY(-5px) rotate(1deg); }
      }
      @media (max-width: 768px) {
        #suna-snowman { width: 104px; height: 128px; right: 5px; top: 2px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #suna-snowman { animation: none; }
        #${LAYER_ID} { display: none !important; }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function removeSnow() {
    document.getElementById(LAYER_ID)?.remove();
  }

  function isTariffChangePage() {
    return /^\/tariffs\/\d+\/change\/?$/.test(window.location.pathname);
  }

  function removeSnowman() {
    const snowman = document.getElementById(SNOWMAN_ID);
    const host = snowman && snowman.parentElement;
    if (snowman) snowman.remove();
    if (host && host.dataset.sunaSnowmanPositionAdded === 'true') {
      host.style.removeProperty('position');
      delete host.dataset.sunaSnowmanPositionAdded;
    }
  }

  function createSnowman() {
    if (!storageReady || !snowEnabled || !isHolidayPeriod() || prefersReducedMotion || !isTariffChangePage() ||
        document.getElementById(SNOWMAN_ID)) return;
    const section = document.querySelector(LICENSE_SECTION_SELECTOR);
    if (!section) return;
    if (window.getComputedStyle(section).position === 'static') {
      section.style.position = 'relative';
      section.dataset.sunaSnowmanPositionAdded = 'true';
    }
    const snowman = document.createElement('div');
    snowman.id = SNOWMAN_ID;
    snowman.setAttribute('aria-hidden', 'true');
    snowman.innerHTML = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 220" role="presentation">',
      '<defs><linearGradient id="suna-snow-body" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfe5f4"/></linearGradient><linearGradient id="suna-snow-hat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6262"/><stop offset="1" stop-color="#c92d46"/></linearGradient></defs>',
      '<path d="M22 202 Q55 190 88 199 Q128 187 160 202" fill="none" stroke="#d9edf8" stroke-width="8" stroke-linecap="round"/>',
      '<path d="M47 125 22 107l-13 3m13-3-3-13m3 13-13 9M132 124l24-20 14 2m-14-2 2-13m-2 13 13 8" fill="none" stroke="#8b5a3c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
      '<circle cx="90" cy="151" r="52" fill="url(#suna-snow-body)" stroke="#b8d5e8" stroke-width="2"/><circle cx="90" cy="75" r="39" fill="url(#suna-snow-body)" stroke="#b8d5e8" stroke-width="2"/>',
      '<path d="M58 105 Q90 119 122 105l-2 15q-30 14-60 0z" fill="#2879d0"/><path d="m105 111 10 5-4 34-13-3z" fill="#1e68b5"/>',
      '<circle cx="72" cy="70" r="4" fill="#25364a"/><circle cx="108" cy="70" r="4" fill="#25364a"/><circle cx="61" cy="87" r="6" fill="#f28b91" opacity=".75"/><circle cx="119" cy="87" r="6" fill="#f28b91" opacity=".75"/>',
      '<path d="m89 78 28 8-28 8z" fill="#f28b32" stroke="#d96c20" stroke-width="1.5" stroke-linejoin="round"/><path d="M79 96q11 11 22 0" fill="none" stroke="#34475b" stroke-width="3" stroke-linecap="round"/>',
      '<circle cx="90" cy="139" r="4" fill="#526779"/><circle cx="90" cy="158" r="4" fill="#526779"/><circle cx="90" cy="177" r="4" fill="#526779"/>',
      '<path d="M52 43h76l-7-10H59z" fill="#f5f7fb" stroke="#d5e3ed" stroke-width="2"/><path d="M65 34 70 9q20-10 40 0l5 25z" fill="url(#suna-snow-hat)" stroke="#b92d43" stroke-width="2"/><path d="M70 25q20-10 42 0" fill="none" stroke="#ff9b9b" stroke-width="3" opacity=".8"/><circle cx="91" cy="7" r="7" fill="#fff" stroke="#d5e3ed" stroke-width="2"/>',
      '</svg>'
    ].join('');
    section.appendChild(snowman);
  }

  function createSnow() {
    if (!isHolidayPeriod() || !snowEnabled || prefersReducedMotion ||
        document.getElementById(LAYER_ID)) {
      return;
    }

    ensureSnowStyles();

    const layer = document.createElement('div');
    layer.id = LAYER_ID;
    layer.setAttribute('aria-hidden', 'true');

    const count = window.innerWidth <= 768 ? 28 : 45;
    for (let i = 0; i < count; i += 1) {
      const flake = document.createElement('span');
      flake.className = 'suna-snowflake';
      flake.textContent = '❄';
      flake.style.setProperty('--snow-left', (Math.random() * 100).toFixed(2) + '%');
      flake.style.setProperty('--snow-size', (8 + Math.random() * 12).toFixed(1) + 'px');
      flake.style.setProperty('--snow-opacity', (0.35 + Math.random() * 0.55).toFixed(2));
      flake.style.setProperty('--snow-duration', (10 + Math.random() * 14).toFixed(1) + 's');
      flake.style.setProperty('--snow-delay', (-Math.random() * 24).toFixed(1) + 's');
      flake.style.setProperty('--snow-drift', (-45 + Math.random() * 90).toFixed(1) + 'px');
      layer.appendChild(flake);
    }

    (document.body || document.documentElement).appendChild(layer);
  }

  function renderSnow() {
    if (snowEnabled && isHolidayPeriod() && !prefersReducedMotion) {
      createSnow();
      createSnowman();
    } else {
      removeSnow();
      removeSnowman();
    }
  }

  function createSnowIcon() {
    const icon = document.createElement('span');
    icon.slot = 'custom-icon';
    icon.style.cssText = 'display:inline-flex;width:20px;height:20px;align-items:center;justify-content:center;';
    icon.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
        aria-hidden="true">
        <path d="M12 2v20M4 7l16 10M4 17 20 7"/>
        <path d="m8.5 4.5 3.5 2 3.5-2M8.5 19.5l3.5-2 3.5 2M3.5 10.5 7 9.5l1-3.5M16 18l1-3.5 3.5-1M3.5 13.5 7 14.5l1 3.5M16 6l1 3.5 3.5 1"/>
      </svg>`;
    return icon;
  }

  function updateButton(button) {
    const label = snowEnabled ? 'Выключить снег' : 'Включить снег';
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
    button.dataset.snowEnabled = String(snowEnabled);
    button.toggleAttribute('disabled', !storageReady);
  }

  function insertToggle() {
    if (!isHolidayPeriod()) return;
    const toolbar = document.querySelector(PANEL_SELECTOR);
    if (!toolbar || toolbar.querySelector(SNOW_BUTTON_SELECTOR)) return;

    const button = document.createElement('y-core-icon-button');
    button.id = BUTTON_ID;
    button.setAttribute('variant', 'text');
    button.setAttribute('data-locator', 'y-core-icon-button');
    button.setAttribute('data-yc-component', '');
    button.setAttribute('aria-label', 'Переключатель снега');
    button.setAttribute('title', 'Переключатель снега');
    button.appendChild(createSnowIcon());
    button.addEventListener('click', () => {
      if (!storageReady) return;
      snowEnabled = !snowEnabled;
      updateButton(button);
      renderSnow();
      try {
        chrome.storage.local.set({ [STORAGE_KEY]: snowEnabled });
      } catch (_) {}
    });

    updateButton(button);
    const notificationButton = toolbar.querySelector(
      'y-core-icon-button.notification-center-ignore-click-outside'
    );
    if (notificationButton) {
      notificationButton.insertAdjacentElement('afterend', button);
    } else {
      toolbar.appendChild(button);
    }
  }

  function syncState(enabled) {
    snowEnabled = enabled !== false;
    storageReady = true;
    const button = document.getElementById(BUTTON_ID);
    if (button) updateButton(button);
    refreshSeasonalUI();
  }

  function refreshSeasonalUI() {
    if (isHolidayPeriod()) {
      insertToggle();
      if (storageReady) renderSnow();
    } else {
      removeSnow();
      removeSnowman();
      document.getElementById(BUTTON_ID)?.remove();
    }
  }

  function scheduleSeasonalRefresh() {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1
    );
    window.setTimeout(() => {
      refreshSeasonalUI();
      scheduleSeasonalRefresh();
    }, Math.max(1000, nextMidnight.getTime() - now.getTime()));
  }

  try {
    chrome.storage.local.get(STORAGE_KEY, result => {
      if (chrome.runtime.lastError) {
        syncState(true);
        return;
      }
      syncState(result[STORAGE_KEY] !== false);
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local' || !changes[STORAGE_KEY]) return;
      syncState(changes[STORAGE_KEY].newValue !== false);
    });
  } catch (_) {
    syncState(true);
  }

  // Панель может появляться после загрузки приложения или пересоздаваться в SPA.
  refreshSeasonalUI();
  scheduleSeasonalRefresh();
  const toolbarObserver = new MutationObserver(records => {
    const licenseSectionChanged = records.some(record =>
      [...record.addedNodes, ...record.removedNodes].some(node => {
        if (node.nodeType !== Node.ELEMENT_NODE) return false;
        return node.matches?.(LICENSE_SECTION_SELECTOR) ||
          Boolean(node.querySelector?.(LICENSE_SECTION_SELECTOR));
      })
    );
    const toolbarChanged = records.some(record =>
      [...record.addedNodes, ...record.removedNodes].some(node => {
        if (node.nodeType !== Node.ELEMENT_NODE) return false;
        return node.matches?.(PANEL_SELECTOR) ||
          Boolean(node.querySelector?.(PANEL_SELECTOR)) ||
          node.matches?.(SNOW_BUTTON_SELECTOR);
      })
    );
    if (toolbarChanged) insertToggle();
    if (licenseSectionChanged) {
      if (snowEnabled) createSnowman();
      else removeSnowman();
    }
  });

  if (document.body) {
    toolbarObserver.observe(document.body, { childList: true, subtree: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      insertToggle();
      if (document.body) {
        toolbarObserver.observe(document.body, { childList: true, subtree: true });
      }
    }, { once: true });
  }

})();
