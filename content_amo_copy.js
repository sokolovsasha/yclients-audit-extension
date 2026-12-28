// content_amo_copy.js — копирование названия сделки и ID YCLIENTS, скрытие виджетов, кнопка аудита

(function () {
  if (window._sunaAmoHelperLoaded) return;
  window._sunaAmoHelperLoaded = true;

  const COPY_ICON  = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  const EYE_OFF    = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const EYE_ON     = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

  // Используем актуальную иконку расширения из icon.png.
  const AUDIT_ICON_URL = chrome.runtime.getURL('icon.png');

  const ALLOWED_WIDGETS = ['amo_triggeron', 'f5_superbuttons'];
  let widgetsHidden = localStorage.getItem('suna_hide_widgets') !== 'false';

  // ── Копирование ──────────────────────────────────────────────────────────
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

  function setCopyState(btn, ok) {
    if (ok) {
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
    } else {
      btn.dataset.state = 'err';
      btn.style.color = '#ef4444';
      setTimeout(() => {
        delete btn.dataset.state;
        btn.style.color = '#94a3b8';
      }, 900);
    }
  }

  function createCopyButton(title, getValue) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suna-amo-copy';
    btn.title = title;
    btn.innerHTML = COPY_ICON;
    btn.style.cssText = `
      position: absolute; right: 8px; top: 50%;
      transform: translateY(-50%);
      width: 24px; height: 24px; padding: 0; margin: 0;
      border: none; background: transparent; color: #94a3b8;
      cursor: pointer; border-radius: 4px;
      display: inline-flex; align-items: center; justify-content: center;
      z-index: 5; transition: color 0.15s, background 0.15s;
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
      const val = getValue();
      if (!val) return;
      copyText(val).then(() => setCopyState(btn, true)).catch(() => setCopyState(btn, false));
    });
    return btn;
  }

  // ── Копирование названия сделки ──────────────────────────────────────────
  function getDealName(wrapper) {
    const ta = wrapper.querySelector('#person_n');
    if (ta && typeof ta.value === 'string' && ta.value.trim()) return ta.value.trim();
    const hidden = wrapper.querySelector('.js-text-input-textarea-value');
    if (hidden && hidden.textContent && hidden.textContent.trim()) return hidden.textContent.trim();
    return '';
  }

  function injectCopy(wrapper) {
    if (!wrapper || wrapper.querySelector('.suna-amo-copy-name')) return;
    const ta = wrapper.querySelector('#person_n');
    if (!ta) return;

    if (window.getComputedStyle(wrapper).position === 'static') {
      wrapper.style.position = 'relative';
    }
    if (!ta.dataset.sunaAmoPad) {
      ta.style.paddingRight = '36px';
      ta.dataset.sunaAmoPad = '1';
    }

    const btn = createCopyButton('Скопировать название', () => getDealName(wrapper));
    btn.classList.add('suna-amo-copy-name');
    wrapper.appendChild(btn);
  }

  // ── Копирование ID YCLIENTS ──────────────────────────────────────────────
  function injectIdYclientsCopy() {
    const fields = document.querySelectorAll('.linked-form__field');
    fields.forEach(field => {
      const label = field.querySelector('.linked-form__field__label');
      if (!label || label.textContent.trim().toLowerCase() !== 'id yclients') return;

      const valueWrap = field.querySelector('.linked-form__field__value');
      const input = valueWrap ? valueWrap.querySelector('input.linked-form__cf') : null;
      if (!valueWrap || !input || valueWrap.querySelector('.suna-amo-copy-id')) return;

      if (window.getComputedStyle(valueWrap).position === 'static') {
        valueWrap.style.position = 'relative';
      }
      if (!input.dataset.sunaAmoPadId) {
        input.style.paddingRight = '36px';
        input.dataset.sunaAmoPadId = '1';
      }

      const btn = createCopyButton('Скопировать ID YCLIENTS', () => input.value.trim());
      btn.classList.add('suna-amo-copy-id');
      valueWrap.appendChild(btn);
    });
  }

  // ── Видимость виджетов ───────────────────────────────────────────────────
  function isDealPage() {
    return /\/leads\/detail\/\d+/.test(location.pathname);
  }

  function widgetHasAllowedCode(el) {
    const code = el.dataset && el.dataset.code;
    if (code && ALLOWED_WIDGETS.includes(code)) return true;
    if (el.querySelector) {
      for (const a of ALLOWED_WIDGETS) {
        if (el.querySelector(`.card-widgets__widget[data-code="${a}"]`)) return true;
      }
    }
    return false;
  }

  function applyWidgetsVisibility() {
    if (!isDealPage()) return;
    const elements = document.querySelector('#widgets_block .card-widgets__elements');
    if (!elements) return;

    Array.from(elements.children).forEach(child => {
      if (child.id === 'suna-audit-cta') return;
      const allow = widgetHasAllowedCode(child);
      if (!widgetsHidden || allow) {
        if (child.style.getPropertyValue('display')) {
          child.style.removeProperty('display');
        }
      } else if (
        child.style.getPropertyValue('display') !== 'none' ||
        child.style.getPropertyPriority('display') !== 'important'
      ) {
        child.style.setProperty('display', 'none', 'important');
      }
    });
  }

  function updateToggleIcon(btn) {
    btn.innerHTML = widgetsHidden ? EYE_OFF : EYE_ON;
    btn.title = widgetsHidden ? 'Показать все виджеты' : 'Скрыть лишние виджеты';
  }

  function injectWidgetsToggle() {
    if (!isDealPage()) return;
    const top = document.querySelector('#widgets_block .card-widgets__top');
    if (!top) return;
    if (top.querySelector('.suna-widgets-toggle')) return;

    if (window.getComputedStyle(top).position === 'static') {
      top.style.position = 'relative';
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suna-widgets-toggle';
    btn.style.cssText = `
      position: absolute; right: 8px; top: 50%;
      transform: translateY(-50%);
      padding: 4px; border: none; background: transparent;
      color: #94a3b8; cursor: pointer; border-radius: 4px;
      display: inline-flex; align-items: center; justify-content: center;
      transition: color 0.15s, background 0.15s;
    `;
    updateToggleIcon(btn);

    btn.addEventListener('mouseenter', () => { btn.style.color = '#2a8aa0'; });
    btn.addEventListener('mouseleave', () => { btn.style.color = '#94a3b8'; });

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      widgetsHidden = !widgetsHidden;
      localStorage.setItem('suna_hide_widgets', widgetsHidden);
      updateToggleIcon(btn);
      applyWidgetsVisibility();
    });

    top.appendChild(btn);
    applyWidgetsVisibility();
  }

  // ── Кнопка «Чек-лист аудита» ─────────────────────────────────────────────
  function injectAuditCta() {
    if (!isDealPage()) return;
    const elements = document.querySelector('#widgets_block .card-widgets__elements');
    if (!elements) return;
    if (document.querySelector('#suna-audit-cta')) return;

    const block = document.createElement('div');
    block.id = 'suna-audit-cta';
    block.className = 'card-widgets__widget';
    block.style.cssText = 'cursor: pointer;';

    const inner = document.createElement('div');
    inner.className = 'js-widget-caption-block card-widgets__widget__caption title-wrap';
    inner.style.cssText = 'display: flex; align-items: center; min-height: 48px; padding: 0 16px; transition: background 0.15s;';

    const iconWrap = document.createElement('div');
    iconWrap.style.cssText = 'display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; flex-shrink: 0; margin-left: 13px;';
    const auditImg = document.createElement('img');
    auditImg.src = AUDIT_ICON_URL;
    auditImg.alt = '';
    auditImg.setAttribute('aria-hidden', 'true');
    auditImg.width = 20;
    auditImg.height = 20;
    auditImg.style.cssText = 'display:block;width:20px;height:20px;object-fit:contain;flex-shrink:0;';
    iconWrap.appendChild(auditImg);

    const textWrap = document.createElement('span');
    textWrap.textContent = 'Чек-лист аудита';
    textWrap.style.cssText = 'flex: 1; font-family: inherit; font-size: 15px; font-weight: 400; color: #8c9ea8; margin-left: 12px;';

    inner.appendChild(iconWrap);
    inner.appendChild(textWrap);
    block.appendChild(inner);

    block.addEventListener('mouseenter', () => { inner.style.background = '#f8fafc'; });
    block.addEventListener('mouseleave', () => { inner.style.background = 'transparent'; });

    block.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (block.dataset.loading) return;

      block.dataset.loading = '1';
      textWrap.textContent = 'Загрузка…';

      try {
        chrome.runtime.sendMessage({ type: 'open-audit' }, (resp) => {
          delete block.dataset.loading;
          textWrap.textContent = 'Чек-лист аудита';

          if (chrome.runtime.lastError || !resp || !resp.ok) {
            const msg = (resp && resp.error) || (chrome.runtime.lastError && chrome.runtime.lastError.message) || 'Неизвестная ошибка';
            alert('Не удалось открыть чек-лист: ' + msg);
          }
        });
      } catch (err) {
        delete block.dataset.loading;
        textWrap.textContent = 'Чек-лист аудита';
        alert('Ошибка: ' + err.message);
      }
    });

    elements.appendChild(block);
  }

  // ── Мониторинг карточки сделки и SPA-навигации ────────────────────────────
  let active = false;
  let observer = null;
  let fallbackTimer = null;
  let taskTimer = null;
  let pending = { name: false, id: false, widgets: false };
  let routeCheckTimer = null;

  function runTasks() {
    taskTimer = null;
    if (!active || !isDealPage()) return;

    const tasks = pending;
    pending = { name: false, id: false, widgets: false };

    if (tasks.name) {
      document.querySelectorAll('.js-card-name').forEach(injectCopy);
    }
    if (tasks.id) {
      injectIdYclientsCopy();
      if (document.querySelector('#suna-audit-cta')) injectAuditCta();
    }
    if (tasks.widgets) {
      injectWidgetsToggle();
      injectAuditCta();
      applyWidgetsVisibility();
    }
  }

  function scheduleTasks(tasks) {
    if (!active) return;
    if (tasks.name) pending.name = true;
    if (tasks.id) pending.id = true;
    if (tasks.widgets) pending.widgets = true;
    if (taskTimer !== null) return;
    taskTimer = setTimeout(runTasks, 180);
  }

  function nodeMatchesOrContains(node, selector) {
    if (!node || node.nodeType !== Node.ELEMENT_NODE) return false;
    return node.matches(selector) || !!node.querySelector(selector);
  }

  function isOurMutation(record) {
    const target = record.target.nodeType === Node.ELEMENT_NODE
      ? record.target
      : record.target.parentElement;
    if (!target) return false;
    if (target.closest('.suna-amo-copy, .suna-widgets-toggle, #suna-audit-cta')) return true;
    const added = Array.from(record.addedNodes || []);
    return added.length > 0 && added.every(node =>
      node.nodeType === Node.ELEMENT_NODE &&
      (node.matches('.suna-amo-copy, .suna-widgets-toggle, #suna-audit-cta') ||
       node.closest('.suna-amo-copy, .suna-widgets-toggle, #suna-audit-cta'))
    );
  }

  function handleMutations(records) {
    if (!active) return;
    const tasks = { name: false, id: false, widgets: false };

    for (const record of records) {
      if (isOurMutation(record)) continue;
      const target = record.target.nodeType === Node.ELEMENT_NODE
        ? record.target
        : record.target.parentElement;

      if (target && target.closest('.js-card-name')) tasks.name = true;
      if (target && target.closest('.linked-form__field')) tasks.id = true;
      if (target && target.closest('#widgets_block')) tasks.widgets = true;

      for (const node of record.addedNodes || []) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (nodeMatchesOrContains(node, '.js-card-name')) tasks.name = true;
        if (nodeMatchesOrContains(node, '.linked-form__field')) tasks.id = true;
        if (nodeMatchesOrContains(node, '#widgets_block')) tasks.widgets = true;
      }
    }

    if (tasks.name || tasks.id || tasks.widgets) scheduleTasks(tasks);
  }

  function stopMonitoring() {
    active = false;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (fallbackTimer !== null) {
      clearInterval(fallbackTimer);
      fallbackTimer = null;
    }
    if (taskTimer !== null) {
      clearTimeout(taskTimer);
      taskTimer = null;
    }
    pending = { name: false, id: false, widgets: false };
  }

  function startMonitoring() {
    if (active || !isDealPage() || !document.body) return;
    active = true;

    observer = new MutationObserver(handleMutations);
    observer.observe(document.body, { childList: true, subtree: true });

    scheduleTasks({ name: true, id: true, widgets: true });
    [100, 300, 800, 1500, 3000].forEach(ms => {
      setTimeout(() => {
        if (active) scheduleTasks({ name: true, id: true, widgets: true });
      }, ms);
    });

    // Резервная проверка только недостающих элементов, только внутри сделки.
    fallbackTimer = setInterval(() => {
      if (!active || !isDealPage()) {
        syncRoute();
        return;
      }
      const nameMissing = !!document.querySelector('.js-card-name #person_n') &&
        !document.querySelector('.js-card-name .suna-amo-copy-name');
      const idField = Array.from(document.querySelectorAll('.linked-form__field'))
        .some(field => {
          const label = field.querySelector('.linked-form__field__label');
          return label && label.textContent.trim().toLowerCase() === 'id yclients' &&
            field.querySelector('input.linked-form__cf') &&
            !field.querySelector('.suna-amo-copy-id');
        });
      const widgets = document.querySelector('#widgets_block');
      const widgetsMissing = !!widgets && (
        !widgets.querySelector('.suna-widgets-toggle') ||
        !widgets.querySelector('#suna-audit-cta')
      );
      if (nameMissing || idField || widgetsMissing) {
        scheduleTasks({ name: nameMissing, id: idField, widgets: widgetsMissing });
      }
    }, 2000);
  }

  function syncRoute() {
    if (isDealPage()) startMonitoring();
    else if (active) stopMonitoring();
  }

  function notifyRouteChange() {
    window.dispatchEvent(new Event('suna-amo-route-change'));
  }

  if (!history.__sunaAmoRouteHooked) {
    history.__sunaAmoRouteHooked = true;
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
  window.addEventListener('popstate', syncRoute);
  window.addEventListener('hashchange', syncRoute);

  function start() {
    syncRoute();
    // Лёгкая страховка на случай SPA-перехода без стандартного history event.
    routeCheckTimer = setInterval(syncRoute, 5000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
