// content_card_io.js — уведомление + запись в карточку клиента через iframe

// ─── УВЕДОМЛЕНИЕ ──────────────────────────────────────────────────────────────

function showSunaMsg(text, color = '#1d1d1f', timeout = 5000) {
  const old = document.getElementById('suna-msg');
  if (old) old.remove();
  const d = document.createElement('div');
  d.id = 'suna-msg';
  d.style.cssText = `
    position:fixed;top:16px;right:16px;z-index:999999;
    background:${color};color:#fff;
    padding:12px 18px;border-radius:10px;
    font-family:-apple-system,sans-serif;font-size:13px;
    font-weight:500;box-shadow:0 4px 16px rgba(0,0,0,0.3);
    max-width:420px;word-break:break-word;line-height:1.4;
  `;
  d.textContent = text;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), timeout);
}

// ─── КЛИК БЕЗ javascript: НАВИГАЦИИ ─────────────────────────────────────────

function safeClick(el) {
  const guard = e => e.preventDefault();
  el.addEventListener('click', guard, true);
  el.click();
  el.removeEventListener('click', guard, true);
}

// ─── КНОПКИ КАРТОЧКИ (поиск по селекторам, тексту и иконкам) ────────────────
const SUNA_CARD_EDIT_SEL = [
  '#user-card-edit-start',
  'button[data-action="edit"]',
  '[data-action="edit"]',
  'i.el-icon-edit',
  '[class*="icon-edit"]'
].join(', ');

const SUNA_CARD_SAVE_SEL = [
  '#user-card-edit-save2',
  '#user-card-edit-save',
  'button[data-action="save"]',
  '[data-action="save"]',
  '[onclick*="user-card-edit-form"]'
].join(', ');

function _sunaIsVisible(el) {
  try {
    if (!el) return false;
    if (el.offsetWidth === 0 && el.offsetHeight === 0) return false;
    return !!(el.offsetParent !== null || el.getClientRects().length);
  } catch (_) { return true; }
}

function _sunaFindCardEditBtn(doc) {
  if (!doc) return null;
  try {
    const bySel = [...doc.querySelectorAll(SUNA_CARD_EDIT_SEL)];
    let vis = bySel.find(_sunaIsVisible);
    if (vis) return vis;

    const byText = [...doc.querySelectorAll('button, [role="button"], a, .el-button, div')]
      .filter(b => /^редактировать/i.test((b.textContent || '').trim()));
    vis = byText.find(_sunaIsVisible);
    if (vis) return vis;

    const icons = [...doc.querySelectorAll('i.el-icon-edit, svg[class*="edit"]')];
    const parents = icons.map(icon => icon.closest('button, [role="button"], a, .el-button') || icon);
    vis = parents.find(_sunaIsVisible);
    if (vis) return vis;

    return bySel[0] || byText[0] || parents[0] || null;
  } catch (_) { return null; }
}

function _sunaFindCardSaveBtn(doc) {
  if (!doc) return null;
  try {
    const bySel = [...doc.querySelectorAll(SUNA_CARD_SAVE_SEL)];
    let vis = bySel.find(_sunaIsVisible);
    if (vis) return vis;

    const byText = [...doc.querySelectorAll('button, [role="button"], a, .el-button, div')]
      .filter(b => /^сохранить/i.test((b.textContent || '').trim()));
    vis = byText.find(_sunaIsVisible);
    if (vis) return vis;

    return bySel[0] || byText[0] || null;
  } catch (_) {}
  return null;
}

const SUNA_CARD_FIELD_LABELS = {
  '15': 'Заметка',
  '23': 'Ссылка на карты / сайт',
  '25': 'ID филиала',
};

function _sunaNormLabel(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function _sunaFindCardFieldInput(doc, fieldId) {
  if (!doc) return null;
  try {
    const byId = doc.getElementById ? doc.getElementById('custom-fields-' + fieldId) : null;
    if (byId) return byId;

    const byName = doc.querySelector(
      `textarea[name="custom_fields[${fieldId}]"], input[name="custom_fields[${fieldId}]"]`
    );
    if (byName) return byName;

    const label = SUNA_CARD_FIELD_LABELS[fieldId];
    const wanted = _sunaNormLabel(label);
    if (!wanted) return null;

    const byPlaceholder = [...doc.querySelectorAll('textarea[placeholder], input[placeholder]')]
      .filter(el => _sunaNormLabel(el.getAttribute('placeholder')) === wanted);
    if (byPlaceholder.length) return byPlaceholder.find(_sunaIsVisible) || byPlaceholder[0];

    const byRow = [];
    for (const row of doc.querySelectorAll('[class*="el-plus-row"], [class*="custom-field-list__field"], .el-form-item')) {
      const input = row.querySelector('textarea, input, [contenteditable="true"]');
      if (!input) continue;
      const text = _sunaNormLabel(row.textContent);
      if (text === wanted || text.startsWith(wanted)) byRow.push(input);
    }
    if (byRow.length) return byRow.find(_sunaIsVisible) || byRow[0];
  } catch (_) {}
  return null;
}

function _sunaSetFieldValue(el, value) {
  if (el.isContentEditable) {
    el.textContent = value;
  } else {
    const proto = el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value); else el.value = value;
  }
  el.dispatchEvent(new Event('input',  { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function _sunaGetFieldValue(el) {
  return (el.isContentEditable ? el.textContent : el.value) || '';
}

function _sunaCollectDocs(root = document, depth = 2) {
  const docs = [root];
  if (depth <= 0) return docs;
  let frames = [];
  try { frames = [...root.querySelectorAll('iframe, frame')]; } catch (_) {}
  for (const f of frames) {
    let d = null;
    try { d = f.contentDocument || (f.contentWindow && f.contentWindow.document); } catch (_) {}
    if (d) docs.push(..._sunaCollectDocs(d, depth - 1));
  }
  return docs;
}

function _sunaFindCardDoc() {
  const docs = _sunaCollectDocs();
  for (const d of docs) {
    const btn = _sunaFindCardEditBtn(d);
    if (btn && _sunaIsVisible(btn)) return d;
  }
  for (const d of docs) {
    if (_sunaFindCardEditBtn(d)) return d;
  }
  console.warn('[YSuna Audit] карточка не найдена; документов просмотрено:', docs.length,
    'кандидатов на кнопку:', docs.reduce((n, d) => {
      try { return n + d.querySelectorAll(SUNA_CARD_EDIT_SEL).length; } catch (_) { return n; }
    }, 0));
  return null;
}

const SUNA_CARD_CLOSE_SELS = [
  '.contact-card-drawer__close',
  '.iframe-dialog__close-btn',
  '.el-dialog__close',
  '.el-drawer__close-btn',
  '.el-icon-close',
  '[data-action="close"]',
  '[class*="drawer"] [class*="close"]'
];

async function _sunaCloseCard(cardDoc) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  for (let attempt = 0; attempt < 3; attempt++) {
    const docs = [...new Set([cardDoc, document].filter(Boolean))];
    let btn = null;
    for (const sel of SUNA_CARD_CLOSE_SELS) {
      for (const d of docs) {
        try { btn = [...d.querySelectorAll(sel)].find(_sunaIsVisible) || null; } catch (_) {}
        if (btn) break;
      }
      if (btn) break;
    }

    if (!btn) return;
    btn.click();
    await sleep(400);

    const stillOpen = _sunaCollectDocs().some(d => {
      const e = _sunaFindCardEditBtn(d);
      return e && _sunaIsVisible(e);
    });
    if (!stillOpen) return;
  }
  console.warn('[YSuna Audit] карточку закрыть не удалось — крестик не сработал');
}

function _sunaLineDedupKey(line) {
  const m = String(line).match(/https?:\/\/\S+/);
  return _sunaToRuDomain(m ? m[0].replace(/\/$/, '') : String(line));
}

function _sunaToRuDomain(url) {
  return String(url || '').replace(/yclients\.com/gi, 'yclients.ru');
}

function fillClientCardOnPage(linksArray, fieldId = '15') {
  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

  function waitFor(fn, tries = 20, interval = 300) {
    return new Promise(resolve => {
      let i = 0;
      const check = () => {
        const result = fn();
        if (result) return resolve(result);
        if (++i >= tries) return resolve(null);
        setTimeout(check, interval);
      };
      check();
    });
  }

  async function run() {
    let iframeDoc = _sunaFindCardDoc();

    if (!iframeDoc) {
      const infoBtn =
        document.querySelector('.hde-info-btn') ||
        document.querySelector('[class*="ticket-user__field-input-button"] span') ||
        document.querySelector('[class*="ticket-user__field-input-button"]') ||
        document.querySelector('.ticket-user__avatar') ||
        document.querySelector('.ticket-user__name') ||
        document.querySelector('[class*="ticket-user"] [class*="edit"]');

      if (!infoBtn) {
        showSunaMsg('❌ Иконка карточки не найдена. Откройте карточку вручную и нажмите снова.', '#ff9f0a', 6000);
        return;
      }

      infoBtn.click();
      await wait(800);

      iframeDoc = await waitFor(() => _sunaFindCardDoc(), 15, 300);

      if (!iframeDoc) {
        showSunaMsg('❌ Карточка не открылась. Попробуйте открыть её вручную.', '#ff3b30', 6000);
        return;
      }
      await wait(500);
    }

    let field = await waitFor(() => _sunaFindCardFieldInput(iframeDoc, fieldId), 5, 200);
    
    if (!field) {
      const editBtn = await waitFor(() => _sunaFindCardEditBtn(iframeDoc), 15, 300);
      if (!editBtn) {
        showSunaMsg('❌ Кнопка «Редактировать» не найдена в карточке', '#ff3b30', 6000);
        return;
      }

      safeClick(editBtn);
      await wait(800);

      field = await waitFor(() => _sunaFindCardFieldInput(iframeDoc, fieldId), 15, 300);
    }

    if (!field) {
      const label = SUNA_CARD_FIELD_LABELS[fieldId] || ('custom-fields-' + fieldId);
      showSunaMsg(`❌ Поле «${label}» не найдено в карточке`, '#ff3b30', 6000);
      return;
    }

    const current = _sunaGetFieldValue(field).trim();
    const currentRu = _sunaToRuDomain(current);
    const newLinks = linksArray
      .map(l => _sunaToRuDomain(l))
      .filter(l => l && !currentRu.includes(_sunaLineDedupKey(l)));

    if (newLinks.length === 0) {
      showSunaMsg('⚠️ Все ссылки уже есть в карточке', '#ff9f0a');
    } else {
      _sunaSetFieldValue(field, current ? current + '\n' + newLinks.join('\n') : newLinks.join('\n'));
    }

    await wait(250);

    const saveBtn = _sunaFindCardSaveBtn(iframeDoc);

    if (!saveBtn) {
      showSunaMsg('❌ Кнопка «Сохранить» не найдена', '#ff3b30', 6000);
      return;
    }

    saveBtn.click();
    await wait(700);

    await _sunaCloseCard(iframeDoc);

    showSunaMsg('✅ Карточка обновлена', '#1a7f37');
  }

  run();
}

function deleteCardLinks(toRemove, fieldId = '15') {
  function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
  function waitFor(fn, tries = 20, interval = 300) {
    return new Promise(resolve => {
      let i = 0;
      const check = () => { const r = fn(); if (r) return resolve(r); if (++i >= tries) return resolve(null); setTimeout(check, interval); };
      check();
    });
  }

  async function run() {
    let iframeDoc = _sunaFindCardDoc();

    if (!iframeDoc) {
      const infoBtn =
        document.querySelector('.hde-info-btn') ||
        document.querySelector('[class*="ticket-user__field-input-button"] span') ||
        document.querySelector('[class*="ticket-user__field-input-button"]') ||
        document.querySelector('.ticket-user__avatar') ||
        document.querySelector('.ticket-user__name') ||
        document.querySelector('[class*="ticket-user"] [class*="edit"]');
      if (!infoBtn) { showSunaMsg('❌ Иконка карточки не найдена', '#ff9f0a', 6000); return; }
      infoBtn.click();
      await wait(800);
      iframeDoc = await waitFor(() => _sunaFindCardDoc(), 15, 300);
      if (!iframeDoc) { showSunaMsg('❌ Карточка не открылась', '#ff3b30', 6000); return; }
      await wait(500);
    }

    let field = await waitFor(() => _sunaFindCardFieldInput(iframeDoc, fieldId), 5, 200);
    
    if (!field) {
      const editBtn = await waitFor(() => _sunaFindCardEditBtn(iframeDoc), 15, 300);
      if (!editBtn) { showSunaMsg('❌ Кнопка редактирования не найдена', '#ff3b30', 6000); return; }
      safeClick(editBtn);
      await wait(800);
      field = await waitFor(() => _sunaFindCardFieldInput(iframeDoc, fieldId), 15, 300);
    }

    if (!field) {
      const label = SUNA_CARD_FIELD_LABELS[fieldId] || ('custom-fields-' + fieldId);
      showSunaMsg(`❌ Поле «${label}» не найдено в карточке`, '#ff3b30', 6000);
      return;
    }

    const rmSet = new Set(toRemove.map(u => _sunaToRuDomain(String(u).replace(/\/$/, ''))));
    let lines = _sunaGetFieldValue(field).split('\n').map(l => l.trim()).filter(Boolean);
    lines = lines.filter(l => {
      if (fieldId === '15') {
        const m = l.match(/https?:\/\/yclients\.(?:com|ru)\/dashboard\/\d+/);
        return !(m && rmSet.has(_sunaToRuDomain(m[0].replace(/\/$/, ''))));
      }
      const m = l.match(/https?:\/\/\S+/);
      const url = m ? _sunaToRuDomain(m[0].replace(/[.,!?;:)\]"'»>]+$/, '').replace(/\/$/, '')) : null;
      return !(url && rmSet.has(url));
    });

    _sunaSetFieldValue(field, lines.join('\n'));
    await wait(250);

    const saveBtn = _sunaFindCardSaveBtn(iframeDoc);
    if (!saveBtn) { showSunaMsg('❌ Кнопка Сохранить не найдена', '#ff3b30', 6000); return; }
    saveBtn.click();
    await wait(700);

    await _sunaCloseCard(iframeDoc);

    showSunaMsg(`✅ Удалено ${toRemove.length} ссылок`, '#1a7f37');
  }

  run();
}