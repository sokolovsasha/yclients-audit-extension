// content_fill.js — кнопка «Заполнить заметку», менеджер ссылок карточки

// ─── СТИЛИ ────────────────────────────────────────────────────────────────────

(function injectStyles() {
  if (document.getElementById('suna-fill-style')) return;
  const s = document.createElement('style');
  s.id = 'suna-fill-style';
  s.textContent = `
    /* ── Светлая тема (дефолт) ── */
    #suna-card-mgr {
      position: fixed; z-index: 2147483640;
      background: #ffffff;
      color: #1a1a1a;
      border-radius: 8px; width: 340px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.22);
      font-family: -apple-system, Arial, sans-serif; font-size: 14px;
      overflow: hidden; pointer-events: auto;
      border: 1px solid rgba(0,0,0,0.12);
    }
    #suna-card-mgr .t-header {
      display: flex; background: #3d9dac; user-select: none;
    }

    /* ── Табы в шапке (на тизовом фоне) ── */
    #suna-card-mgr .t-tab {
      flex: 1; padding: 11px 10px; border: none; background: transparent;
      cursor: pointer; font-family: inherit; font-size: 13px; font-weight: 600;
      color: rgba(255,255,255,0.72); border-bottom: 3px solid transparent;
      transition: color .12s, border-color .12s, background .12s;
      white-space: nowrap;
    }
    #suna-card-mgr .t-tab:hover { color: #fff; background: rgba(255,255,255,0.10); }
    #suna-card-mgr .t-tab.active { color: #fff; background: rgba(255,255,255,0.14); border-bottom-color: #fff; }
    #suna-card-mgr .t-cat {
      font-size: 11px; font-weight: 700; color: #7c8a8f;
      min-width: 44px; flex-shrink: 0;
    }
    #suna-card-mgr .t-link.t-link-trunc { word-break: break-all; }
    #suna-card-mgr .t-manual-input {
      flex: 1; min-width: 0;
      padding: 6px 9px; border-radius: 6px;
      border: 1.5px solid #cfe4e7; background: #fff; color: #1a1a1a;
      font-family: inherit; font-size: 13px; outline: none;
    }
    #suna-card-mgr .t-manual-input:focus { border-color: #3d9dac; }
    #suna-card-mgr .t-manual-input::placeholder { color: #aaa; }

    #suna-card-mgr .t-scroll { overflow-y: auto; max-height: 380px; }
    #suna-card-mgr .t-scroll::-webkit-scrollbar { width: 3px; }
    #suna-card-mgr .t-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.15); border-radius: 2px; }

    #suna-card-mgr .t-section {
      padding: 10px 14px 2px;
      font-size: 15px; font-weight: 600; color: #1a1a1a;
    }
    #suna-card-mgr .t-item {
      display: flex; align-items: center; gap: 9px;
      padding: 5px 14px;
    }
    #suna-card-mgr .t-item input[type=checkbox] {
      width: 15px; height: 15px; flex-shrink: 0; cursor: pointer;
      accent-color: #3d9dac;
    }
    #suna-card-mgr .t-item-label {
      font-size: 14px; color: #333;
    }
    #suna-card-mgr .t-link {
      font-size: 14px; color: #2575c4; text-decoration: none;
    }
    #suna-card-mgr .t-link:hover { text-decoration: underline; }
    #suna-card-mgr .t-section-gap { height: 8px; }
    #suna-card-mgr .t-divider {
      height: 1px; background: #c8e6ea; margin: 6px 0;
    }
    #suna-card-mgr .t-empty {
      font-size: 13px; color: #999; padding: 2px 14px 8px; font-style: italic;
    }
    #suna-card-mgr .t-status {
      font-size: 11px; text-align: center; color: #888;
      padding: 2px 14px; min-height: 14px;
    }
    #suna-card-mgr .t-footer {
      display: flex; gap: 10px; padding: 10px 14px 14px;
      border-top: 1px solid #d0eaed;
    }
    #suna-card-mgr .t-btn {
      flex: 1; padding: 6px 8px; border-radius: 6px;
      font-size: 13px; font-weight: 600; cursor: pointer;
      font-family: inherit;
      transition: filter 0.12s;
      display: flex; align-items: center; justify-content: center;
    }
    #suna-card-mgr .t-btn:hover { filter: brightness(1.08); }
    #suna-card-mgr .t-btn:active { filter: brightness(0.92); }
    #suna-card-mgr .t-btn-add {
      background: #3d9dac; color: #fff; border: none;
    }
    #suna-card-mgr .t-btn-del {
      background: transparent; color: #1a1a1a;
      border: 1.5px solid #3d9dac;
    }
    #suna-card-mgr .t-btn:disabled { opacity: 0.4; cursor: not-allowed; pointer-events: none; }

    /* ── Тёмная тема ── */
    @media (prefers-color-scheme: dark) {
      #suna-card-mgr {
        background: #1a1a2e; color: #e8e8e8;
        border-color: rgba(255,255,255,0.08);
        box-shadow: 0 8px 30px rgba(0,0,0,0.6);
      }
      #suna-card-mgr .t-section { color: #e8e8e8; }
      #suna-card-mgr .t-item-label { color: #ccc; }
      #suna-card-mgr .t-link { color: #5baef7; }
      #suna-card-mgr .t-divider { background: rgba(61,157,172,0.35); }
      #suna-card-mgr .t-footer { border-top-color: rgba(61,157,172,0.25); }
      #suna-card-mgr .t-btn-del { color: #e8e8e8; border-color: #3d9dac; }
      #suna-card-mgr .t-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); }
      #suna-card-mgr .t-empty { color: #666; }
      #suna-card-mgr .t-cat { color: #93a1a6; }
      #suna-card-mgr .t-manual-input { background: #12203a; border-color: rgba(61,157,172,0.4); color: #e8e8e8; }
      #suna-card-mgr .t-manual-input::placeholder { color: #7089a0; }
    }
  `;
  document.head.appendChild(s);
})();

// ─── КНОПКА «ЗАПОЛНИТЬ» ──────────────────────────────────────────────────────

function injectFillButton() {
  if (document.getElementById('suna-fill-btn')) return;
  if (!window.location.href.match(/\/ticket\/\d+/)) return;

  const leftBlock = document.querySelector('[class*="ticket-left-block"]');
  if (!leftBlock) return;

  const clientLabel = leftBlock.querySelector('.ticket-user__field-label');
  if (!clientLabel) return;

  const btn = document.createElement('button');
  btn.id = 'suna-fill-btn';
  btn.textContent = 'Заполнить заметку';
  btn.style.cssText = `
    display: block; width: 100%;
    padding: 10px 16px;
    background: #3d9dac;
    color: #fff; border: none; border-radius: 6px;
    font-size: 14px; font-weight: 600; font-family: -apple-system, sans-serif;
    cursor: pointer; text-align: center;
    margin-bottom: 8px;
    transition: filter 0.12s;
  `;
  btn.addEventListener('mouseenter', () => btn.style.filter = 'brightness(1.1)');
  btn.addEventListener('mouseleave', () => btn.style.filter = '');
  btn.addEventListener('click', e => { e.stopPropagation(); openCardManager(btn); });

  const btnWrapper = document.createElement('div');
  btnWrapper.style.cssText = 'display:flex;align-items:center;gap:8px;margin-bottom:6px;';
  btnWrapper.append(btn);
  clientLabel.prepend(btnWrapper);
}

// ─── ЛОГИКА СБОРА ССЫЛОК ИЗ ТИКЕТА ───────────────────────────────────────────

function extractYclientsBranchId(url) {
  try {
    const full = url.startsWith('http') ? url : 'https://' + url;
    const host = new URL(full).hostname.toLowerCase().replace(/^www\./, '');
    if (!(host === 'yclients.ru' || host === 'yclients.com' || host.endsWith('.yclients.ru') || host.endsWith('.yclients.com'))) return null;
  } catch (_) { return null; }
  const dash = url.match(/\/dashboard\/(\d+)/);
  if (dash) return dash[1];
  const qm = url.match(/[?&]company_id=(\d+)/);
  if (qm) return qm[1];
  try {
    const full = url.startsWith('http') ? url : 'https://' + url;
    const segs = new URL(full).pathname.split('/').filter(Boolean);
    for (const s of segs) { if (/^\d{4,9}$/.test(s)) return s; }
  } catch (_) {}
  return null;
}

const MONEY_CTX_RE = /(\d{4,}|списал|списание|списалось|снял|снятие|сняли|удержали|удержание|начислил|начисление|начислили|зачислил|зачисление|зачислили|оплатил|оплата|оплачено|платеж|платёж|платежи|платежка|платёжка|заявк\w*|договор\w*|\shttps|потратил|потрачено|покупка|покупки|купил|перевел|перевод|IMG|PNG\s|перевёл|переводы|списано|начислено|зачислено|возврат|вернули|возврат средств|баланс|остаток|счет|счёт|счета|счёта|касса|кассу|кассы|выручка|доход|доходы|расход|расходы|прибыль|деньги|сумма|суммы|итого|к оплате|итог|стоимость|цена|тариф|руб(ль|лей|ля)?|руб\.?|рб|бел\s*руб|белруб|byn|₽|\bр\b|\bр\.\b|kzt|₸|%|тенге|usd|\$|eur|€|доллар|доллары|евро|телефон|тел|phone|задача|обращен|тикет|issue|request|case)/i;

function collectBranchIds() {
  const links = []; const seen = new Set();

  function addUrl(url) {
    const clean = (url || '').replace(/\/$/, '');
    const m = clean.match(/https?:\/\/yclients\.(?:com|ru)\/dashboard\/(\d+)/);
    if (m) {
      const norm = `https://yclients.ru/dashboard/${m[1]}`;
      if (!seen.has(norm)) { seen.add(norm); links.push(norm); }
    }
  }

  function addById(id) {
    if (!id || id === '2026') return;
    const link = `https://yclients.ru/dashboard/${id}`;
    if (!seen.has(link)) { seen.add(link); links.push(link); }
  }

  function processAnchors(anchors) {
    anchors.forEach(a => {
      const href = a.href || '';
      try {
        const urlObj = new URL(href);
        const host = urlObj.hostname;
        if (!(host === 'yclients.ru' || host === 'yclients.com' || host.endsWith('.yclients.ru') || host.endsWith('.yclients.com'))) return;
      } catch (_) { return; }
      if (href.includes('/dashboard/')) { addUrl(href); return; }
      const id = extractYclientsBranchId(href);
      if (id) addById(id);
    });
  }

  function processText(text) {
    const dashRe = /https?:\/\/yclients\.(?:com|ru)\/dashboard\/\d+/g;
    let m;
    while ((m = dashRe.exec(text)) !== null) addUrl(m[0]);

    const ycRe = /https?:\/\/yclients\.(?:com|ru)\/\S+/g;
    while ((m = ycRe.exec(text)) !== null) {
      if (m[0].includes('/dashboard/')) continue;
      const url = m[0].replace(/[.,!?;)"'>]+$/, '');
      const id = extractYclientsBranchId(url);
      if (id) addById(id);
    }

    const numRe = /(?<![a-f\d/])\b(\d{4,8})\b(?![a-f\d/])/gi;
    for (const match of text.matchAll(numRe)) {
      const id = match[1]; const idx = match.index;

      const urlCtx = text.slice(Math.max(0, idx - 200), idx + id.length + 200);
      if (/https?:\/\/\S+/i.test(urlCtx)) {
        const before = text.lastIndexOf('http', idx);
        const after = text.indexOf(' ', idx);
        if (before !== -1 && (after === -1 || before < idx && after > idx)) continue;
      }

      if (seen.has(`https://yclients.ru/dashboard/${id}`)) continue;

      const wideCtx = text.slice(Math.max(0, idx - 120), idx + id.length + 10);
      if (/yclients\.(?:com|ru)/i.test(wideCtx)) continue;

      const ctx = text.slice(Math.max(0, idx - 30), idx + id.length + 30);
      const hasFilial = /филиал\w*/i.test(ctx);

      if (MONEY_CTX_RE.test(ctx) && !hasFilial) continue;
      if (/ticket\/|helpdeskeddy/i.test(ctx)) continue;

      addById(id);
    }

    const idPfxRe = /\bid\s*:?\s*(\d{4,8})\b/gi;
    while ((m = idPfxRe.exec(text)) !== null) addById(m[1]);

    const lines = text.split(/\n+/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const inlineM = line.match(/:\s*(\d{4,8})\s*$/);
      if (inlineM && !MONEY_CTX_RE.test(line)) addById(inlineM[1]);
      if (line.endsWith(':') && i + 1 < lines.length) {
        const next = lines[i + 1].trim().replace(/\s+/g, '');
        if (/^\d{4,8}$/.test(next) && !MONEY_CTX_RE.test(line)) addById(next);
      }
    }
  }

  document.querySelectorAll('[class*="ticket-conversation__message"]:not(.ticket-detail__history-ticket *)').forEach(block => {
    if (block.closest('.ticket-detail__history-ticket')) return;
    if (block.classList.contains('ticket-conversation__message_staff')) return;
    if (block.querySelector('.el-icon-lock')) return;

    if (block.classList.contains('ticket-conversation__message_comment')) {
      processAnchors(block.querySelectorAll('a[href]'));
      return;
    }

    processAnchors(block.querySelectorAll('a[href]'));

    let text = block.innerHTML
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' ');
    const meta = block.querySelector('[class*="message-meta"]');
    if (meta?.textContent) text = text.replace(meta.textContent, ' ');
    text = text.replace(/\b\d{1,2}[.\-/\\]\d{1,2}[.\-/\\]\d{2,4}\b/g, ' ');
    processText(text);
  });

  const lb = document.querySelector('[class*="ticket-left-block"]');
  if (lb && !lb.closest('.ticket-detail__history-ticket')) {
    const lbClone = lb.cloneNode(true);
    lbClone.querySelectorAll('.ticket-detail__history-ticket, [class*="history"]').forEach(el => el.remove());
    lbClone.querySelectorAll('[class*="related"], [class*="previous"], [class*="linked-ticket"]').forEach(el => el.remove());
    lbClone.querySelectorAll('.el-icon-lock').forEach(icon => {
      const row = icon.closest('div, span, a');
      if (row) row.remove();
    });
    lbClone.querySelectorAll('[class*="custom-field-"]:not([class*="custom-field-15"])').forEach(el => el.remove());

    processAnchors(lb.querySelectorAll('a[href]'));
    processText(lbClone.textContent || '');
  }

  const fieldId  = document.getElementById('ticket-custom-field-3');
  const fieldUrl = document.getElementById('ticket-custom-field-2');

  const idVal = (fieldId?.value || '').trim();
  if (idVal && /^\d{4,8}$/.test(idVal)) addById(idVal);

  const urlVal = (fieldUrl?.value || '').trim();
  if (urlVal) {
    const id = extractYclientsBranchId(urlVal.startsWith('http') ? urlVal : 'https://' + urlVal);
    if (id) addById(id);
  }

  return links;
}

// ─── МЕНЕДЖЕР ССЫЛОК ─────────────────────────────────────────────────────────

function readCardLinksFromDOM() {
  const valueEl = document.querySelector(
    '.ticket-user__custom-field-15 .ticket-user__field-value-text, ' +
    '[class*="custom-field-15"] [class*="field-value-text"]'
  );
  if (!valueEl) return [];
  const links = []; const seen = new Set();
  valueEl.querySelectorAll('a[href]').forEach(a => {
    const m = (a.href || '').replace(/\/$/, '').match(/https?:\/\/yclients\.(?:com|ru)\/dashboard\/\d+/);
    const href = m && m[0].replace(/yclients\.com/gi, 'yclients.ru');
    if (href && !seen.has(href)) { seen.add(href); links.push(href); }
  });
  const re = /https?:\/\/yclients\.(?:com|ru)\/dashboard\/\d+/g; let m;
  while ((m = re.exec(valueEl.textContent)) !== null) {
    const clean = m[0].replace(/\/$/, '').replace(/yclients\.com/gi, 'yclients.ru');
    if (!seen.has(clean)) { seen.add(clean); links.push(clean); }
  }
  return links;
}

function collectTicketLinks() {
  return collectBranchIds();
}

const SUNA_LINK_LABELS = { yandex: 'Яндекс', '2gis': '2ГИС', vk: 'ВК', site: 'Сайт' };

const SUNA_SITE_EXCLUDE = [
  'yclients.ru', 'yclients.com', 'helpdeskeddy.com',
  'myteam.mail.ru', 'wiki.yandex.ru', 'tracker.yandex.ru', 'forms.yandex.ru',
  'disk.yandex.ru', 'disk.yandex.com', 'yadi.sk', 'telemost.yandex.ru',
  'icloud.com', 'youtube.com', 'youtu.be',
  'docs.google.com', 'drive.google.com', 'sheets.google.com', 'google.com', 'google.ru',
  'support.apple.com', 'apple.com',
  't.me', 'telegram.me', 'telegram.org', 'wa.me', 'whatsapp.com',
  'cloud.mail.ru', 'dropbox.com', 'prnt.sc', 'disk.360.yandex.ru',
];

function _sunaHost(u) {
  try { return new URL(u.startsWith('http') ? u : 'https://' + u).hostname.toLowerCase().replace(/^www\./, ''); }
  catch (_) { return ''; }
}
function _sunaPath(u) {
  try { return new URL(u.startsWith('http') ? u : 'https://' + u).pathname.toLowerCase(); }
  catch (_) { return ''; }
}
function _sunaExcludedHost(host) {
  return SUNA_SITE_EXCLUDE.some(h => host === h || host.endsWith('.' + h));
}

function categorizeUrl(url) {
  const host = _sunaHost(url), path = _sunaPath(url);
  if (!host) return null;

  const isYandex = /(^|\.)yandex\.[a-z.]+$/.test(host);
  if (host.startsWith('maps.yandex.')) return 'yandex';
  if (isYandex && /\/maps(\/|$)/.test(path)) return 'yandex';
  if (/(^|\.)2gis\.[a-z]+$/.test(host)) return '2gis';
  if (host === 'vk.com' || host === 'm.vk.com' || host === 'vk.ru' || host === 'vkontakte.ru') {
    if (/^\/(video|clip|clips)/.test(path)) return null;
    return 'vk';
  }
  if (_sunaExcludedHost(host)) return null;
  if (isYandex) return null;
  return 'site';
}

function sunaShortUrl(url) {
  const host = _sunaHost(url);
  let path = _sunaPath(url);
  if (path === '/') path = '';
  const tail = path.length > 20 ? path.slice(0, 20) + '…' : path;
  return host + tail;
}

function collectMapsSiteLinks() {
  const seen = new Set();
  const items = [];

  function addUrl(raw) {
    if (!raw) return;
    const url = String(raw).trim().replace(/[.,!?;:)\]"'»>]+$/, '');
    if (!/^https?:\/\//i.test(url)) return;
    const cat = categorizeUrl(url);
    if (!cat) return;
    const norm = url.replace(/\/$/, '');
    const key = cat + '|' + _sunaHost(norm) + _sunaPath(norm);
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ cat, url: norm, label: SUNA_LINK_LABELS[cat], line: `${SUNA_LINK_LABELS[cat]}: ${norm}` });
  }

  document.querySelectorAll('[class*="ticket-conversation__message"]:not(.ticket-detail__history-ticket *)').forEach(block => {
    if (block.closest('.ticket-detail__history-ticket')) return;
    if (block.querySelector('.el-icon-lock')) return;

    block.querySelectorAll('a[href]').forEach(a => addUrl(a.href));

    const text = block.innerHTML.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' ');
    const re = /https?:\/\/[^\s<>"')\]]+/gi;
    let m; while ((m = re.exec(text)) !== null) addUrl(m[0]);
  });

  return items;
}

function readField23FromDOM() {
  const valueEl = document.querySelector(
    '.ticket-user__custom-field-23 .ticket-user__field-value-text, ' +
    '[class*="custom-field-23"] [class*="field-value-text"]'
  );
  if (!valueEl) return [];
  const seen = new Set(); const out = [];
  const push = (u) => {
    if (!/^https?:\/\//i.test(u)) return;
    const norm = u.replace(/[.,!?;:)\]"'»>]+$/, '').replace(/\/$/, '');
    const key = _sunaHost(norm) + _sunaPath(norm);
    if (seen.has(key)) return; seen.add(key);
    const cat = categorizeUrl(norm) || 'site';
    out.push({ url: norm, label: SUNA_LINK_LABELS[cat] });
  };
  valueEl.querySelectorAll('a[href]').forEach(a => push(a.href));
  const re = /https?:\/\/[^\s<>"')\]]+/gi; let m;
  while ((m = re.exec(valueEl.textContent)) !== null) push(m[0]);
  return out;
}

function _sunaEsc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function parseFilialInput(raw) {
  const v = (raw || '').trim();
  if (!v) return null;
  const urlM = v.match(/https?:\/\/[^\s]+/);
  if (urlM) {
    const d = urlM[0].match(/yclients\.(?:com|ru)\/dashboard\/(\d+)/i);
    if (d) return `https://yclients.ru/dashboard/${d[1]}`;
    const id = extractYclientsBranchId(urlM[0]);
    if (id) return `https://yclients.ru/dashboard/${id}`;
    return null;
  }
  if (/^\d{3,9}$/.test(v)) return `https://yclients.ru/dashboard/${v}`;
  return null;
}

function parseSiteInput(raw) {
  let v = (raw || '').trim();
  if (!v) return null;
  const urlM = v.match(/https?:\/\/[^\s]+/);
  let url = urlM ? urlM[0] : v;
  if (!/^https?:\/\//i.test(url)) {
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}([/?#].*)?$/i.test(url)) return null;
    url = 'https://' + url;
  }
  url = url.replace(/[.,!?;:)\]"'»>]+$/, '').replace(/\/$/, '');
  const cat = categorizeUrl(url);
  if (!cat) return null;
  return { url, line: `${SUNA_LINK_LABELS[cat]}: ${url}` };
}

function classifyClipboard(text) {
  const t = (text || '').trim();
  if (!t || t.length > 2000) return null;
  const urlM = t.match(/https?:\/\/[^\s]+/);
  if (urlM) {
    const u = urlM[0].replace(/[.,!?;:)\]"'»>]+$/, '');
    if (categorizeUrl(u)) return { tab: 'maps', value: u };
    if (extractYclientsBranchId(u) || /yclients\.(?:com|ru)\/dashboard\//i.test(u))
      return { tab: 'filials', value: u };
    return null;
  }
  if (/^\d{3,9}$/.test(t)) return { tab: 'filials', value: t };
  return null;
}

function openCardManager(anchorBtn) {
  const existing = document.getElementById('suna-card-mgr');
  if (existing) { existing.remove(); anchorBtn.classList.remove('active'); return; }
  anchorBtn.classList.add('active');

  const cardLinks   = readCardLinksFromDOM();
  const ticketLinks = collectTicketLinks();
  const newLinks    = ticketLinks.filter(l => !cardLinks.includes(l));
  function shortId(url) { return url.replace('https://yclients.ru/dashboard/', '').replace(/\/$/, ''); }

  const card23  = readField23FromDOM();
  const card23Keys = new Set(card23.map(x => _sunaHost(x.url) + _sunaPath(x.url)));
  const new23   = collectMapsSiteLinks().filter(x => !card23Keys.has(_sunaHost(x.url) + _sunaPath(x.url)));

  let filialsHtml = `
      <div class="t-section">Новые</div>
      <div class="t-item">
        <input type="checkbox" id="mgr-sel-all-new" ${newLinks.length ? 'checked' : ''}>
        <span class="t-item-label">${newLinks.length} филиалов</span>
      </div>`;
  if (!newLinks.length) {
    filialsHtml += `<div class="t-empty">Нет новых ссылок</div>`;
  } else {
    newLinks.forEach(l => {
      filialsHtml += `<div class="t-item">
        <input type="checkbox" class="mgr-chk-new" data-link="${_sunaEsc(l)}" checked>
        <a class="t-link" href="${_sunaEsc(l)}" target="_blank">${shortId(l)}</a>
      </div>`;
    });
  }
  filialsHtml += `
      <div class="t-section-gap"></div>
      <div class="t-divider"></div>
      <div class="t-section">Добавить вручную</div>
      <div class="t-item">
        <input type="checkbox" class="mgr-manual-chk-fil" style="visibility:hidden;">
        <input type="text" class="t-manual-input mgr-manual-input-fil" placeholder="Ссылка или ID филиала" spellcheck="false" autocomplete="off">
      </div>
      <div class="t-section-gap"></div>
      <div class="t-divider"></div>
      <div class="t-section">Из заметки</div>
      <div class="t-item">
        <input type="checkbox" id="mgr-sel-all-old">
        <span class="t-item-label">${cardLinks.length} филиалов</span>
      </div>`;
  if (!cardLinks.length) {
    filialsHtml += `<div class="t-empty">Карточка пуста</div>`;
  } else {
    cardLinks.forEach(l => {
      filialsHtml += `<div class="t-item">
        <input type="checkbox" class="mgr-chk-old" data-link="${_sunaEsc(l)}">
        <a class="t-link" href="${_sunaEsc(l)}" target="_blank">${shortId(l)}</a>
      </div>`;
    });
  }
  filialsHtml += `<div class="t-section-gap"></div>`;

  let mapsHtml = `
      <div class="t-section">Новые из чата</div>
      <div class="t-item">
        <input type="checkbox" id="mgr-sel-all-new23" ${new23.length ? 'checked' : ''}>
        <span class="t-item-label">${new23.length} ссылок</span>
      </div>`;
  if (!new23.length) {
    mapsHtml += `<div class="t-empty">Нет новых ссылок в чате</div>`;
  } else {
    new23.forEach(x => {
      mapsHtml += `<div class="t-item">
        <input type="checkbox" class="mgr-chk-new23" data-line="${_sunaEsc(x.line)}" data-url="${_sunaEsc(x.url)}" checked>
        <span class="t-cat">${x.label}</span>
        <a class="t-link t-link-trunc" href="${_sunaEsc(x.url)}" target="_blank" title="${_sunaEsc(x.url)}">${_sunaEsc(sunaShortUrl(x.url))}</a>
      </div>`;
    });
  }
  mapsHtml += `
      <div class="t-section-gap"></div>
      <div class="t-divider"></div>
      <div class="t-section">Добавить вручную</div>
      <div class="t-item">
        <input type="checkbox" class="mgr-manual-chk-site" style="visibility:hidden;">
        <input type="text" class="t-manual-input mgr-manual-input-site" placeholder="Ссылка на карты / 2ГИС / ВК / сайт" spellcheck="false" autocomplete="off">
      </div>
      <div class="t-section-gap"></div>
      <div class="t-divider"></div>
      <div class="t-section">В карточке</div>
      <div class="t-item">
        <input type="checkbox" id="mgr-sel-all-old23">
        <span class="t-item-label">${card23.length} ссылок</span>
      </div>`;
  if (!card23.length) {
    mapsHtml += `<div class="t-empty">Пусто</div>`;
  } else {
    card23.forEach(x => {
      mapsHtml += `<div class="t-item">
        <input type="checkbox" class="mgr-chk-old23" data-url="${_sunaEsc(x.url)}">
        <span class="t-cat">${x.label}</span>
        <a class="t-link t-link-trunc" href="${_sunaEsc(x.url)}" target="_blank" title="${_sunaEsc(x.url)}">${_sunaEsc(sunaShortUrl(x.url))}</a>
      </div>`;
    });
  }
  mapsHtml += `<div class="t-section-gap"></div>`;

  const html = `
    <div class="t-header">
      <button class="t-tab active" data-tab="filials">Филиалы в заявке</button>
      <button class="t-tab" data-tab="maps">Сайты клиента</button>
    </div>
    <div class="t-scroll">
      <div class="t-tabpane" data-pane="filials">${filialsHtml}</div>
      <div class="t-tabpane" data-pane="maps" style="display:none;">${mapsHtml}</div>
    </div>
    <div class="t-status" id="mgr-status"></div>
    <div class="t-footer">
      <button class="t-btn t-btn-add" id="mgr-btn-add">Добавить</button>
      <button class="t-btn t-btn-del" id="mgr-btn-del">Удалить</button>
    </div>`;

  const panel = document.createElement('div');
  panel.id = 'suna-card-mgr';
  panel.innerHTML = html;
  document.body.appendChild(panel);

  const rect = anchorBtn.getBoundingClientRect();
  const pw = 340;
  let left = rect.right + 8;
  if (left + pw > window.innerWidth - 8) left = rect.left - pw - 8;
  if (left < 8) left = 8;
  let top = rect.top;
  if (top + 500 > window.innerHeight - 8) top = window.innerHeight - 500 - 8;
  if (top < 8) top = 8;
  panel.style.left = left + 'px';
  panel.style.top  = top + 'px';

  const statusEl = panel.querySelector('#mgr-status');

  function wireSelectAll(masterId, itemClass) {
    const master = panel.querySelector('#' + masterId);
    if (!master) return;
    master.addEventListener('change', () => {
      panel.querySelectorAll('.' + itemClass).forEach(c => c.checked = master.checked);
    });
    panel.querySelectorAll('.' + itemClass).forEach(c => {
      c.addEventListener('change', () => {
        const all = [...panel.querySelectorAll('.' + itemClass)];
        master.checked = all.every(x => x.checked);
        master.indeterminate = !master.checked && all.some(x => x.checked);
      });
    });
  }
  wireSelectAll('mgr-sel-all-new',   'mgr-chk-new');
  wireSelectAll('mgr-sel-all-old',   'mgr-chk-old');
  wireSelectAll('mgr-sel-all-new23', 'mgr-chk-new23');
  wireSelectAll('mgr-sel-all-old23', 'mgr-chk-old23');

  function wireManualInput(inputSel, chkSel) {
    const input = panel.querySelector(inputSel);
    const chk   = panel.querySelector(chkSel);
    if (!input || !chk) return;
    const sync = () => {
      const has = !!input.value.trim();
      if (!has) chk.checked = false;
      chk.style.visibility = has ? 'visible' : 'hidden';
    };
    input.addEventListener('input', sync);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); panel.querySelector('#mgr-btn-add').click(); }
    });
    sync();
  }
  wireManualInput('.mgr-manual-input-fil',  '.mgr-manual-chk-fil');
  wireManualInput('.mgr-manual-input-site', '.mgr-manual-chk-site');

  let activeTab = 'filials';
  panel.querySelectorAll('.t-tab').forEach(t => {
    t.addEventListener('click', () => {
      activeTab = t.dataset.tab;
      panel.querySelectorAll('.t-tab').forEach(x => x.classList.toggle('active', x === t));
      panel.querySelectorAll('.t-tabpane').forEach(p => p.style.display = p.dataset.pane === activeTab ? '' : 'none');
      statusEl.textContent = '';
    });
  });

  function closeManager() {
    panel.remove();
    anchorBtn.classList.remove('active');
    document.removeEventListener('click', outsideClick);
  }

  function outsideClick(e) {
    if (!panel.contains(e.target)) closeManager();
  }
  document.addEventListener('click', outsideClick);

  panel.querySelector('#mgr-btn-add').addEventListener('click', () => {
    if (activeTab === 'filials') {
      const toAdd = [...panel.querySelectorAll('.mgr-chk-new:checked')].map(c => c.dataset.link);
      let invalid = false;
      const mi = panel.querySelector('.mgr-manual-input-fil');
      const mc = panel.querySelector('.mgr-manual-chk-fil');
      if (mc?.checked && mi?.value.trim()) {
        const link = parseFilialInput(mi.value);
        if (link) { if (!toAdd.includes(link)) toAdd.push(link); }
        else invalid = true;
      }
      if (!toAdd.length) { statusEl.textContent = invalid ? 'Не распознал ссылку / ID' : 'Ничего не выбрано'; return; }
      closeManager();
      showSunaMsg(`Добавляю ${toAdd.length} ссылок…`, '#3d8ba3', 4000);
      fillClientCardOnPage(toAdd);
    } else {
      const toAdd = [...panel.querySelectorAll('.mgr-chk-new23:checked')].map(c => c.dataset.line);
      let invalid = false;
      const mi = panel.querySelector('.mgr-manual-input-site');
      const mc = panel.querySelector('.mgr-manual-chk-site');
      if (mc?.checked && mi?.value.trim()) {
        const parsed = parseSiteInput(mi.value);
        if (parsed) { if (!toAdd.includes(parsed.line)) toAdd.push(parsed.line); }
        else invalid = true;
      }
      if (!toAdd.length) { statusEl.textContent = invalid ? 'Не распознал ссылку' : 'Ничего не выбрано'; return; }
      closeManager();
      showSunaMsg(`Добавляю ${toAdd.length} ссылок…`, '#3d8ba3', 4000);
      fillClientCardOnPage(toAdd, '23');
    }
  });

  panel.querySelector('#mgr-btn-del').addEventListener('click', () => {
    const addBtn = panel.querySelector('#mgr-btn-add');
    const delBtn = panel.querySelector('#mgr-btn-del');
    if (activeTab === 'filials') {
      const toDel = [...panel.querySelectorAll('.mgr-chk-old:checked')].map(c => c.dataset.link);
      if (!toDel.length) { statusEl.textContent = 'Ничего не выбрано'; return; }
      statusEl.textContent = `Удаляю ${toDel.length} филиал${toDel.length === 1 ? '' : toDel.length <= 4 ? 'а' : 'ов'}…`;
      delBtn.disabled = true; addBtn.disabled = true;
      setTimeout(() => { closeManager(); deleteCardLinks(toDel); }, 500);
    } else {
      const toDel = [...panel.querySelectorAll('.mgr-chk-old23:checked')].map(c => c.dataset.url);
      if (!toDel.length) { statusEl.textContent = 'Ничего не выбрано'; return; }
      statusEl.textContent = `Удаляю ${toDel.length} ссыл${toDel.length === 1 ? 'ку' : toDel.length <= 4 ? 'ки' : 'ок'}…`;
      delBtn.disabled = true; addBtn.disabled = true;
      setTimeout(() => { closeManager(); deleteCardLinks(toDel, '23'); }, 500);
    }
  });

  try {
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(txt => {
        const c = classifyClipboard(txt);
        if (!c) return;
        const sel = c.tab === 'filials' ? '.mgr-manual-input-fil' : '.mgr-manual-input-site';
        const inp = panel.querySelector(sel);
        if (!inp || inp.value.trim()) return;
        inp.value = c.value;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        if (c.tab === 'maps') panel.querySelector('.t-tab[data-tab="maps"]')?.click();
      }).catch(() => {});
    }
  } catch (_) {}
}