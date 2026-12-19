// content_amo_copy.js — копирование названия сделки и ID YCLIENTS, скрытие виджетов, кнопка аудита

(function () {
  if (window._sunaAmoHelperLoaded) return;
  window._sunaAmoHelperLoaded = true;

  const COPY_ICON  = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
  const EYE_OFF    = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  const EYE_ON     = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
  const AUDIT_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>';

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
        child.style.removeProperty('display');
      } else {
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
    iconWrap.style.cssText = 'display: flex; align-items: center; justify-content: center; width: 20px; height: 20px; color: #8c9ea8; flex-shrink: 0; margin-left: 13px;';
    iconWrap.innerHTML = AUDIT_ICON.replace(/width="16" height="16"/g, 'width="20" height="20"');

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

  // ── Основной цикл ────────────────────────────────────────────────────────
  function scan() {
    if (!isDealPage()) return;
    document.querySelectorAll('.js-card-name').forEach(injectCopy);
    injectIdYclientsCopy();
    injectWidgetsToggle();
    injectAuditCta();
    applyWidgetsVisibility();
  }

  let timer = null;
  const obs = new MutationObserver(() => {
    clearTimeout(timer);
    timer = setTimeout(scan, 250);
  });

  function start() {
    scan();
    [100, 300, 800, 1500, 3000].forEach(ms => setTimeout(scan, ms));
    obs.observe(document.body, { childList: true, subtree: true });
    setInterval(scan, 1500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();