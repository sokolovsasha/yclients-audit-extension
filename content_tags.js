// content_tags.js — кнопка добавления метки akk_servisnik в HelpDeskEddy

(function () {
  if (window._sunaTagsLoaded) return;
  window._sunaTagsLoaded = true;

  const TEST_MODE   = false;
  const TAG_NAME    = 'akk_servisnik';
  const BTN_ID      = 'suna-add-servisnik-tag';
  const STYLE_ID    = 'suna-tags-style';
  const OVERLAY_ID  = 'suna-tags-test-overlay';

  let observer = null;
  let scanInterval = null;
  let mutationTimer = null;
  let monitoringStarted = false;

  function stopMonitoring() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (scanInterval !== null) {
      clearInterval(scanInterval);
      scanInterval = null;
    }
    if (mutationTimer !== null) {
      clearTimeout(mutationTimer);
      mutationTimer = null;
    }
    document.querySelectorAll('#' + BTN_ID).forEach(b => b.remove());
  }

  function nodeMatchesOrContains(node, selector) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.matches(selector) || !!node.querySelector(selector);
  }

  function nodeContainsButton(node) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.id === BTN_ID || !!node.querySelector('#' + BTN_ID);
  }

  function startMonitoring() {
    if (monitoringStarted || window.__sunaEddyDisabled) return;
    if (!document.body) return;

    monitoringStarted = true;
    observer = new MutationObserver((records) => {
      let shouldInject = false;

      for (const record of records) {
        for (const node of record.addedNodes) {
          if (nodeMatchesOrContains(node, '.ticket-fields__field-tags')) {
            shouldInject = true;
            break;
          }
        }

        if (!shouldInject) {
          for (const node of record.removedNodes) {
            if (nodeContainsButton(node)) {
              shouldInject = true;
              break;
            }
          }
        }

        if (shouldInject) break;
      }

      // Собственная вставка кнопки и прочие изменения внутри страницы
      // не запускают повторный поиск блока меток.
      if (!shouldInject) return;

      if (mutationTimer !== null) clearTimeout(mutationTimer);
      mutationTimer = setTimeout(() => {
        mutationTimer = null;
        injectButton();
      }, 150);
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Резервная проверка нужна для элементов, которые могут появиться
    // без подходящего childList-события в наблюдаемой части DOM.
    scanInterval = setInterval(injectButton, 1200);
    injectButton();
  }

  window.addEventListener('suna-eddy-disabled', (e) => {
    if (e.detail) {
      window.__sunaEddyDisabled = true;
      stopMonitoring();
    }
  });

  // Не запускаем наблюдение и интервал, пока не узнаем настройку.
  chrome.storage.local.get({ sunaDisableEddy: false }, (r) => {
    if (chrome.runtime?.lastError) return;
    window.__sunaEddyDisabled = !!r.sunaDisableEddy;

    if (window.__sunaEddyDisabled) {
      window.dispatchEvent(new CustomEvent('suna-eddy-disabled', { detail: true }));
      return;
    }

    startMonitoring();
  });

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      #${BTN_ID} {
        display: block;
        width: 100%;
        margin-top: 6px;
        padding: 6px 10px;
        background: #3d9dac;
        color: #fff;
        border: none;
        border-radius: 3px;
        font-size: 12px;
        font-weight: 600;
        font-family: inherit;
        cursor: pointer;
        transition: background 0.15s, transform 0.1s;
        text-align: center;
        line-height: 1.3;
      }
      #${BTN_ID}:hover    { background: #1f6f82; }
      #${BTN_ID}:active   { transform: scale(0.98); }
      #${BTN_ID}:disabled { opacity: 0.7; cursor: wait; }
      #${BTN_ID}.is-done  { background: #16a34a !important; }
      #${BTN_ID}.is-error { background: #dc2626 !important; }

      #${OVERLAY_ID} {
        position: fixed; inset: 0; z-index: 2147483647;
        background: rgba(0,0,0,0.55);
        display: flex; align-items: center; justify-content: center;
        cursor: pointer;
        animation: sunaFadeIn 0.18s ease-out;
        font-family: -apple-system, Arial, sans-serif;
      }
      #${OVERLAY_ID} .suna-bang {
        font-size: 340px; font-weight: 900; color: #ff2d2d;
        text-shadow: 0 0 40px rgba(255,45,45,0.9), 0 0 80px rgba(255,45,45,0.7), 0 8px 24px rgba(0,0,0,0.6);
        line-height: 1; user-select: none;
        animation: sunaPulse 1.1s ease-in-out infinite;
      }
      #${OVERLAY_ID} .suna-hint {
        position: absolute; bottom: 40px; left: 50%;
        transform: translateX(-50%);
        color: #fff; font-size: 15px; font-weight: 600;
        background: rgba(0,0,0,0.7); padding: 10px 20px; border-radius: 10px;
        text-align: center; white-space: nowrap;
      }
      @keyframes sunaFadeIn { from { opacity: 0 } to { opacity: 1 } }
      @keyframes sunaPulse  { 0%,100% { transform: scale(1) } 50% { transform: scale(1.06) } }
    `;
    document.head.appendChild(s);
  }

  function showExclamation(message) {
    const old = document.getElementById(OVERLAY_ID);
    if (old) old.remove();
    const overlay = document.createElement('div');
    overlay.id = OVERLAY_ID;
    overlay.innerHTML = `
      <div class="suna-bang">!</div>
      <div class="suna-hint">${message || 'Логика сработала. Метка найдена и не выбрана.'}</div>
    `;
    overlay.addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);
    setTimeout(() => { if (overlay.parentNode) overlay.remove(); }, 15000);
  }

  function getTagTexts(container) {
    return [...container.querySelectorAll('.el-select__tags-text')]
      .map(el => el.textContent.trim());
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  async function waitFor(predicate, timeout = 5000, interval = 150) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      const r = predicate();
      if (r) return r;
      await sleep(interval);
    }
    return null;
  }

  async function addTag(container) {
    if (getTagTexts(container).includes(TAG_NAME)) {
      return { ok: true, already: true };
    }

    const selectWrapper = container.querySelector('.el-select');
    const searchInput   = container.querySelector('.el-select__input');
    if (!selectWrapper || !searchInput) {
      return { ok: false, reason: 'Поле метки не найдено' };
    }

    const findOption = () => {
      const items = container.querySelectorAll('.el-select-dropdown__item');
      for (const li of items) {
        if ((li.textContent || '').trim() === TAG_NAME) return li;
      }
      return null;
    };

    let option = findOption();

    if (!option) {
      try { searchInput.focus(); } catch (_) {}
      selectWrapper.click();
      searchInput.click();
      await sleep(200);
      option = findOption();
    }

    if (!option) {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(searchInput, TAG_NAME);
      searchInput.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      option = await waitFor(findOption, 5000, 150);
    }

    if (!option) {
      return { ok: false, reason: 'Метка не найдена в списке' };
    }

    if (option.classList.contains('selected')) {
      return { ok: true, already: true };
    }

    if (TEST_MODE) {
      showExclamation('УСПЕХ: метка найдена и не выбрана. Клик не выполнен (тест).');
      return { ok: true, testMode: true };
    }

    option.click();

    const added = await waitFor(
      () => getTagTexts(container).includes(TAG_NAME),
      3000,
      120
    );

    return added
      ? { ok: true }
      : { ok: false, reason: 'Клик по метке не привёл к добавлению' };
  }

  function setBtnState(btn, state, text) {
    btn.classList.remove('is-done', 'is-error');
    btn.disabled = false;
    btn.textContent = text || TAG_NAME;
    if (state === 'done')  btn.classList.add('is-done');
    if (state === 'error') btn.classList.add('is-error');
    if (state === 'loading') {
      btn.disabled = true;
      btn.textContent = 'Добавляю…';
    }
  }

  function injectButton() {
    if (window.__sunaEddyDisabled) return;
    const block = document.querySelector('.ticket-fields__field-tags');
    if (!block) return;
    if (block.querySelector('#' + BTN_ID)) return;

    ensureStyles();

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = BTN_ID;
    btn.textContent = TAG_NAME;

    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const container = btn.closest('.ticket-fields__field-tags');
      if (!container) return;

      setBtnState(btn, 'loading');

      try {
        const r = await addTag(container);
        if (r.ok && r.already) {
          setBtnState(btn, 'done', '✓ Уже стоит');
          setTimeout(() => setBtnState(btn, null), 2200);
        } else if (r.ok && r.testMode) {
          setBtnState(btn, 'done', '✓ Логика ОК');
          setTimeout(() => setBtnState(btn, null), 2500);
        } else if (r.ok) {
          setBtnState(btn, 'done', '✓ Добавлено');
          setTimeout(() => setBtnState(btn, null), 2200);
        } else {
          setBtnState(btn, 'error', '✗ ' + r.reason);
          setTimeout(() => setBtnState(btn, null), 5000);
        }
      } catch (err) {
        setBtnState(btn, 'error', '✗ ' + (err && err.message ? err.message : 'Неизвестная ошибка'));
        setTimeout(() => setBtnState(btn, null), 5000);
      }
    });

    const inputBlock = block.querySelector('.ticket-fields__field-input');
    if (inputBlock && inputBlock.parentNode) {
      inputBlock.parentNode.insertBefore(btn, inputBlock.nextSibling);
    } else {
      block.appendChild(btn);
    }
  }

})();