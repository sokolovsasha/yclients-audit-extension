// content_links.js — кликабельные ссылки в полях заметки / карты

const YS_LINKS_STYLE_ID = 'ysuna-links-style';

function ensureLinksStyles() {
  if (document.getElementById(YS_LINKS_STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = YS_LINKS_STYLE_ID;
  style.textContent = `
    .ysuna-note-link {
      color: #0071e3;
      text-decoration: underline;
      cursor: pointer;
      display: inline-block;
      max-width: 100%;
      word-break: break-all;
      border-radius: 4px;
      transition: color 0.12s ease, background-color 0.12s ease;
    }
    .ysuna-note-link:hover {
      color: #005bb8;
      background: rgba(0, 113, 227, 0.08);
    }
  `;
  document.documentElement.appendChild(style);
}

function _ylHost(u) {
  try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ''); } catch (_) { return ''; }
}
function _ylPath(u) {
  try { return new URL(u).pathname.toLowerCase(); } catch (_) { return ''; }
}

function prettyLinkText(url) {
  const dash = url.match(/yclients\.(?:com|ru)\/dashboard\/(\d+)/i);
  if (dash) return dash[1];
  const amo = url.match(/amocrm\.ru\/leads\/detail\/(\d+)/i);
  if (amo) return `amo-${amo[1]}`;
  const host = _ylHost(url);
  const path = _ylPath(url);
  if (host.startsWith('maps.yandex.') ||
      (/(^|\.)yandex\.[a-z.]+$/.test(host) && /\/maps(\/|$)/.test(path))) return 'Яндекс Карты';
  if (/(^|\.)2gis\.[a-z]+$/.test(host)) return '2ГИС';
  if (host === 'vk.com' || host === 'm.vk.com' || host === 'vk.ru' || host === 'vkontakte.ru') return 'ВКонтакте';
  return host || url;
}

const _YL_LABELS = ['яндекс', '2гис', 'вк', 'сайт'];
function _ylIsOurLabel(before) {
  const b = before.trim().toLowerCase().replace(/:\s*$/, '').trim();
  return _YL_LABELS.includes(b);
}

function _ylToRu(url) {
  return String(url || '').replace(/yclients\.com/gi, 'yclients.ru');
}

function _ylMakeLink(rawUrl) {
  const url = _ylToRu(rawUrl);
  const a = document.createElement('a');
  a.href = url;
  a.textContent = prettyLinkText(url);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.className = 'ysuna-note-link';
  a.title = url;
  a.addEventListener('click', e => {
    e.stopPropagation();
    e.preventDefault();
    window.open(url, '_blank');
  });
  return a;
}

function makeLinksClickable() {
  ensureLinksStyles();

  const noteFields = document.querySelectorAll(
    '.ticket-user__custom-field-15 .ticket-user__field-value-text, ' +
    '[class*="custom-field-15"] [class*="field-value-text"], ' +
    '.ticket-user__custom-field-23 .ticket-user__field-value-text, ' +
    '[class*="custom-field-23"] [class*="field-value-text"]'
  );

  noteFields.forEach(el => {
    if (el.dataset.linksProcessed) return;
    el.dataset.linksProcessed = '1';

    const text = el.textContent || '';
    if (!text.includes('http')) return;

    const urlRegex = /https?:\/\/[^\s\n]+/;
    el.innerHTML = '';

    text.split('\n').forEach(line => {
      const m = line.match(urlRegex);
      if (!m) {
        if (line.trim()) {
          const div = document.createElement('div');
          div.textContent = line;
          el.appendChild(div);
        }
        return;
      }
      const rawUrl = m[0];
      const url = rawUrl.replace(/[.,!?;:)\]"'»>]+$/, '');
      let before = line.slice(0, m.index);
      const after = line.slice(m.index + rawUrl.length);

      if (_ylIsOurLabel(before)) before = '';

      const div = document.createElement('div');
      if (before.trim()) div.appendChild(document.createTextNode(before));
      div.appendChild(_ylMakeLink(url));
      if (after.trim()) div.appendChild(document.createTextNode(after));
      el.appendChild(div);
    });
  });
}

function makeBranchIdClickable() {
  ensureLinksStyles();

  const fields = document.querySelectorAll(
    '.ticket-user__custom-field-25 .ticket-user__field-value-text, ' +
    '[class*="custom-field-25"] [class*="field-value-text"]'
  );

  fields.forEach(el => {
    if (el.querySelector('.ysuna-note-link')) return;

    const text = el.textContent || '';
    const m = text.match(/\d+/);
    if (!m) return;

    const url = `https://yclients.ru/dashboard/${m[0]}`;
    const link = _ylMakeLink(url);
    link.style.wordBreak = 'normal';

    el.textContent = '';
    if (m.index > 0) el.appendChild(document.createTextNode(text.slice(0, m.index)));
    el.appendChild(link);
    const after = text.slice(m.index + m[0].length);
    if (after) el.appendChild(document.createTextNode(after));
  });
}