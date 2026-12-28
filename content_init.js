// content_init.js — запуск, главный observer, мост банвордов → MAIN world

(function () {
  if (window._sunaInitLoaded) return;
  window._sunaInitLoaded = true;

  // Флаг "не трогать Эдди". Устанавливается асинхронно при старте.
  // null = ещё не известно, true = отключено, false = работает.
  window.__sunaEddyDisabled = null;

  let sunaInitTimer = null;
  let sunaMainObserver = null;
  let banSyncStarted = false;

  function startEddyUI() {
    makeLinksClickable();
    makeBranchIdClickable();
    injectFillButton();

    const noteFieldsSelector =
      '.ticket-user__custom-field-15 .ticket-user__field-value-text, ' +
      '[class*="custom-field-15"] [class*="field-value-text"], ' +
      '.ticket-user__custom-field-23 .ticket-user__field-value-text, ' +
      '[class*="custom-field-23"] [class*="field-value-text"]';
    const branchFieldsSelector =
      '.ticket-user__custom-field-25 .ticket-user__field-value-text, ' +
      '[class*="custom-field-25"] [class*="field-value-text"]';
    const leftBlockSelector = '[class*="ticket-left-block"]';

    function nodeMatchesOrContains(node, selector) {
      if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
      return node.matches(selector) || !!node.querySelector(selector);
    }

    function closestMatchingElement(node, selector) {
      const el = node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement;
      if (!el) return null;
      return el.matches(selector) ? el : el.closest(selector);
    }

    let pendingLinks = false;
    let pendingBranchId = false;
    let pendingFillButton = false;

    sunaMainObserver = new MutationObserver((records) => {
      for (const record of records) {
        const noteField = closestMatchingElement(record.target, noteFieldsSelector);
        if (noteField && !noteField.dataset.linksProcessed) pendingLinks = true;

        if (closestMatchingElement(record.target, branchFieldsSelector)) {
          pendingBranchId = true;
        }

        if (!document.getElementById('suna-fill-btn') &&
            closestMatchingElement(record.target, leftBlockSelector)) {
          pendingFillButton = true;
        }

        for (const node of record.addedNodes) {
          if (!pendingLinks && nodeMatchesOrContains(node, noteFieldsSelector)) {
            pendingLinks = true;
          }
          if (!pendingBranchId && nodeMatchesOrContains(node, branchFieldsSelector)) {
            pendingBranchId = true;
          }
          if (!pendingFillButton && !document.getElementById('suna-fill-btn') &&
              nodeMatchesOrContains(node, leftBlockSelector)) {
            pendingFillButton = true;
          }
        }

        if (pendingLinks && pendingBranchId && pendingFillButton) break;
      }

      if (!pendingLinks && !pendingBranchId && !pendingFillButton) return;

      clearTimeout(sunaInitTimer);
      sunaInitTimer = setTimeout(() => {
        if (window.__sunaEddyDisabled) return;

        const runLinks = pendingLinks;
        const runBranchId = pendingBranchId;
        const runFillButton = pendingFillButton;
        pendingLinks = false;
        pendingBranchId = false;
        pendingFillButton = false;

        if (runLinks) makeLinksClickable();
        if (runBranchId) makeBranchIdClickable();
        if (runFillButton && !document.getElementById('suna-fill-btn')) {
          const mgr = document.getElementById('suna-card-mgr');
          if (mgr) mgr.remove();
          injectFillButton();
        }
      }, 250);
    });

    sunaMainObserver.observe(document.body, { childList: true, subtree: true });
  }

  function sendCustomBanWords() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    chrome.storage.local.get({ customBanWords: [], banExclusions: [] }, (r) => {
      if (chrome.runtime?.lastError) return;
      window.dispatchEvent(new CustomEvent('suna-custom-words', {
        detail: r.customBanWords || []
      }));
      window.dispatchEvent(new CustomEvent('suna-ban-exclusions', {
        detail: r.banExclusions || []
      }));
    });
  }

  function sendHlSettings() {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) return;
    const HL_DEFAULTS = { none: 0, solid: 2, double: 1.5, wavy: 1, dashed: 1.5, dotted: 1 };
    chrome.storage.local.get({
      banHlStyle: 'wavy', banHlColor: '#ff9400', banHlThickness: 1.5,
      banHlOffset: 2, banHlGlow: 0, banHlBg: 0, banHlTextColor: 'inherit',
      banShowReplace: false,
      themePref: 'auto',
    }, r => {
      if (chrome.runtime?.lastError) return;
      const style = r.banHlStyle || 'wavy';
      const savedThickness = r.banHlThickness;
      // Current options store one numeric thickness for every underline style.
      // Keep support for legacy per-style objects already present in storage.
      const thickness = (typeof savedThickness === 'number' && Number.isFinite(savedThickness))
        ? savedThickness
        : (savedThickness && typeof savedThickness === 'object'
            ? savedThickness[style] ?? HL_DEFAULTS[style] ?? 1
            : HL_DEFAULTS[style] ?? 1);
      window.dispatchEvent(new CustomEvent('suna-hl-settings', {
        detail: {
          style, color: r.banHlColor || '#ff9400', thickness,
          offset: r.banHlOffset ?? 2,
          glow:   r.banHlGlow   ?? 0,
          bg:     r.banHlBg     ?? 0,
          textColor: r.banHlTextColor || 'inherit',
          showReplace: !!r.banShowReplace,
          themePref: r.themePref || 'auto',
        }
      }));
    });
  }

  function startBanBridge() {
    if (banSyncStarted) return;
    banSyncStarted = true;

    sendCustomBanWords();
    setTimeout(sendCustomBanWords, 1500);

    if (typeof chrome !== 'undefined' && chrome.storage?.local) {
      chrome.storage.local.get({ banEnabled: true }, r => {
        if (chrome.runtime?.lastError) return;
        const enabled = r.banEnabled !== false;
        document.documentElement?.setAttribute('data-suna-ban-enabled', String(enabled));
        window.dispatchEvent(new CustomEvent('suna-ban-init', { detail: enabled }));
      });
    }

    sendHlSettings();

    chrome.storage.onChanged.addListener(changes => {
      const keys = ['banHlStyle','banHlColor','banHlThickness','banHlOffset','banHlGlow','banHlBg','banHlTextColor','banShowReplace','themePref'];
      if (keys.some(k => k in changes)) sendHlSettings();
      if ('customBanWords' in changes || 'banExclusions' in changes) sendCustomBanWords();
    });
  }

  // Основной запуск после чтения настройки "не трогать Эдди"
  chrome.storage.local.get({ sunaDisableEddy: false }, (r) => {
    if (chrome.runtime?.lastError) return;
    window.__sunaEddyDisabled = !!r.sunaDisableEddy;
    // Shared DOM state lets MAIN-world scripts read the setting even if they start later.
    document.documentElement?.setAttribute('data-suna-eddy-disabled', String(window.__sunaEddyDisabled));

    if (window.__sunaEddyDisabled) {
      // Сообщаем всем, включая MAIN world, что Эдди отключён
      window.dispatchEvent(new CustomEvent('suna-eddy-disabled', { detail: true }));
      // На случай, если что-то успело создаться — чистим
      document.querySelectorAll('#suna-fill-btn, #suna-card-mgr, #suna-add-servisnik-tag').forEach(el => el.remove());
      return;
    }

    startEddyUI();
    startBanBridge();
  });

  // Поддержка сообщений от бэкграунда и опций
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (window.__sunaEddyDisabled) {
      // Пока не знаем настройку — тоже не делаем ничего, кроме ответа
      if (msg && msg.type === 'add-to-note') {
        sendResponse({ ok: false, error: 'eddy disabled' });
        return;
      }
    }

    if (msg && msg.type === 'add-to-note') {
      const links = msg.links || [];
      if (typeof fillClientCardOnPage === 'function') {
        fillClientCardOnPage(links);
        sendResponse({ ok: true });
      } else {
        sendResponse({ ok: false, error: 'fillClientCardOnPage not found' });
      }
    }
  });

  // При включении/выключении настройки — перезагружаем страницу
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if ('sunaDisableEddy' in changes) {
      location.reload();
    }
  });
})();