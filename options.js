// options.js — настройки банвордов и кота (без горячих клавиш)

const DEFAULTS = {
  partnerIntegrations: {
    tbank: true,
    wahelp: true,
    chatbot: true,
    bq: true,
    tips: true
  },
  partnerIntegrationOrder: ['tbank', 'wahelp', 'chatbot', 'bq', 'tips'],
  partnerPromoCodes: {
    wahelp: '',
    chatbot: ''
  },
  sunaDisableEddy: false,
  amoCatEnabled: true,
  showAmma: true,
  amoCatImage: '1.png',
  banEnabled: true,
  customBanWords: [],
  banExclusions: [],
  banHlStyle: 'wavy',
  banHlColor: '#ff9400',
  banHlThickness: 1.5,
  banHlOffset: 2,
  banHlGlow: 0,
  banHlBg: 0,
  banHlTextColor: 'inherit'
};

const PREVIEW_TEXT = 'Добрый вечер! Значит, короче, ваша проблема в том что данный функционал, как бы, глючит. Баг задачки к сожалению не могу починить быстро. Ну да, кажется это скажем так технический момент. Скриншотик скиньте, и в рамках данной ситуации наверное получится разобраться. Рад был помочь, хорошего дня!';
const PREVIEW_WORDS = [
  'добрый вечер','короче','ваша проблема','данный','как бы','глючит',
  'баг','задачки','к сожалению','не могу','починить','ну да','кажется',
  'скажем так','в рамках','данной','наверное','скриншотик','рад был помочь','хорошего дня'
];

let state = { ...DEFAULTS };

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const PARTNER_KEYS = ['tbank', 'wahelp', 'chatbot', 'bq', 'tips'];

function normalizePartnerOrder(order) {
  const saved = Array.isArray(order) ? order.filter((key) => PARTNER_KEYS.includes(key)) : [];
  return [...new Set([...saved, ...PARTNER_KEYS])];
}

function renderPartnerOrder() {
  const list = document.getElementById('partner-integrations-list');
  if (!list) return;
  const items = new Map(
    Array.from(list.querySelectorAll('[data-partner-item]')).map((item) => [item.dataset.partnerItem, item])
  );
  normalizePartnerOrder(state.partnerIntegrationOrder).forEach((key) => {
    const item = items.get(key);
    if (item) list.appendChild(item);
  });
}

function initPartnerSorting() {
  const list = document.getElementById('partner-integrations-list');
  if (!list) return;
  let dragged = null;

  function persistOrder() {
    state.partnerIntegrationOrder = Array.from(list.querySelectorAll('[data-partner-item]'))
      .map((item) => item.dataset.partnerItem);
    saveSettings();
  }

  list.querySelectorAll('.drag-handle').forEach((handle) => {
    handle.setAttribute('draggable', 'true');
    handle.setAttribute('tabindex', '0');
    handle.setAttribute('role', 'button');
    handle.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      const item = handle.closest('[data-partner-item]');
      const sibling = event.key === 'ArrowUp' ? item.previousElementSibling : item.nextElementSibling;
      if (!sibling) return;
      if (event.key === 'ArrowUp') list.insertBefore(item, sibling);
      else list.insertBefore(sibling, item);
      persistOrder();
      handle.focus();
    });
    handle.addEventListener('dragstart', (event) => {
      dragged = handle.closest('[data-partner-item]');
      if (!dragged) return;
      dragged.classList.add('is-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', dragged.dataset.partnerItem);
    });
    handle.addEventListener('dragend', () => {
      if (dragged) dragged.classList.remove('is-dragging');
      list.querySelectorAll('.is-drop-target').forEach((item) => item.classList.remove('is-drop-target'));
      dragged = null;
    });
  });

  list.addEventListener('dragover', (event) => {
    if (!dragged) return;
    event.preventDefault();
    const target = event.target.closest('[data-partner-item]');
    if (!target || target === dragged) return;
    const rect = target.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    list.querySelectorAll('.is-drop-target').forEach((item) => item.classList.remove('is-drop-target'));
    target.classList.add('is-drop-target');
    list.insertBefore(dragged, after ? target.nextElementSibling : target);
  });

  list.addEventListener('drop', (event) => {
    if (!dragged) return;
    event.preventDefault();
    list.querySelectorAll('.is-drop-target').forEach((item) => item.classList.remove('is-drop-target'));
    persistOrder();
  });
}

function loadSettings() {
  chrome.storage.local.get(DEFAULTS, (r) => {
    state = {
      ...DEFAULTS,
      ...r,
      partnerIntegrations: {
        ...DEFAULTS.partnerIntegrations,
        ...(r.partnerIntegrations && typeof r.partnerIntegrations === 'object' ? r.partnerIntegrations : {})
      },
      partnerPromoCodes: {
        ...DEFAULTS.partnerPromoCodes,
        ...(r.partnerPromoCodes && typeof r.partnerPromoCodes === 'object' ? r.partnerPromoCodes : {})
      },
      partnerIntegrationOrder: normalizePartnerOrder(r.partnerIntegrationOrder)
    };
    renderUI();
  });
}

function saveSettings() {
  chrome.storage.local.set(state);
  updatePreview();
}

function renderUI() {
  renderPartnerOrder();
  document.getElementById('set-partner-tbank').checked = state.partnerIntegrations.tbank !== false;
  document.getElementById('set-partner-wahelp').checked = state.partnerIntegrations.wahelp !== false;
  document.getElementById('set-partner-chatbot').checked = state.partnerIntegrations.chatbot !== false;
  document.getElementById('set-partner-wahelp-code').value = state.partnerPromoCodes.wahelp || '';
  document.getElementById('set-partner-chatbot-code').value = state.partnerPromoCodes.chatbot || '';
  document.getElementById('set-partner-bq').checked = state.partnerIntegrations.bq !== false;
  document.getElementById('set-partner-tips').checked = state.partnerIntegrations.tips !== false;
  document.getElementById('set-disable-eddy').checked = !!state.sunaDisableEddy;
  document.getElementById('set-amo-cat-enabled').checked = !!state.amoCatEnabled;
  document.getElementById('set-amo-show-amma').checked = state.showAmma !== false;
  document.getElementById('set-amo-cat-image').value = state.amoCatImage || '1.png';
  
  document.getElementById('set-ban-enabled').checked = state.banEnabled;
  document.getElementById('set-ban-style').value = state.banHlStyle;
  document.getElementById('set-ban-color').value = state.banHlColor;
  
  document.getElementById('set-ban-thickness').value = state.banHlThickness;
  document.getElementById('val-thickness').textContent = state.banHlThickness;
  
  document.getElementById('set-ban-offset').value = state.banHlOffset;
  document.getElementById('val-offset').textContent = state.banHlOffset;
  
  document.getElementById('set-ban-glow').value = state.banHlGlow;
  document.getElementById('set-ban-bg').value = state.banHlBg;
  document.getElementById('set-ban-textcolor').value = state.banHlTextColor;

  renderChips();
  updatePreview();
}

function renderChips() {
  const wordsChips = document.getElementById('ban-chips');
  wordsChips.innerHTML = state.customBanWords.map((w, i) => `
    <div class="chip">
      <span>${esc(w)}</span>
      <button data-type="word" data-idx="${i}">&times;</button>
    </div>
  `).join('');

  const exclChips = document.getElementById('ban-excl-chips');
  exclChips.innerHTML = state.banExclusions.map((w, i) => `
    <div class="chip">
      <span>${esc(w)}</span>
      <button data-type="excl" data-idx="${i}">&times;</button>
    </div>
  `).join('');
}

function updatePreview() {
  const box = document.getElementById('ban-preview-box');
  if (!box) return;

  if (!state.banEnabled || state.banHlStyle === 'none') {
    box.innerHTML = `<p>${PREVIEW_TEXT}</p>`;
    return;
  }

  const thickness = state.banHlThickness || 1.5;
  const color = state.banHlColor || '#ff9400';
  
  let css = `text-decoration-line:underline;text-decoration-style:${state.banHlStyle};` +
            `text-decoration-color:${color};text-decoration-thickness:${thickness}px;` +
            `text-underline-offset:${state.banHlOffset}px;`;

  if (state.banHlGlow > 0) {
    const a = [0.35, 0.55, 0.8][state.banHlGlow - 1];
    const r = [3, 5, 8][state.banHlGlow - 1];
    css += `text-shadow: 0 0 ${r}px ${color}${Math.round(a * 255).toString(16).padStart(2,'0')};`;
  }

  if (state.banHlBg > 0) {
    const a = [0.10, 0.25, 0.40][state.banHlBg - 1];
    const hex = color.replace('#','');
    const ri = parseInt(hex.slice(0,2),16), gi = parseInt(hex.slice(2,4),16), bi = parseInt(hex.slice(4,6),16);
    css += `background-color: rgba(${ri},${gi},${bi},${a});`;
  }

  if (state.banHlTextColor === 'match') css += `color: ${color};`;
  if (state.banHlTextColor === 'bold') css += `color: ${color}; font-weight: 700;`;

  let html = PREVIEW_TEXT;
  [...PREVIEW_WORDS].sort((a,b) => b.length - a.length).forEach(w => {
    const re = new RegExp(w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    html = html.replace(re, m => `<mark class="suna-ban-word">${m}</mark>`);
  });

  box.innerHTML = `<style>
    #ban-preview-box .suna-ban-word {
      display: inline; font: inherit; ${css}
    }
  </style><p>${html}</p>`;
}

['tbank', 'wahelp', 'chatbot', 'bq', 'tips'].forEach((key) => {
  const input = document.getElementById('set-partner-' + key);
  input.addEventListener('change', (e) => {
    state.partnerIntegrations[key] = e.target.checked;
    saveSettings();
  });
});

[
  ['wahelp', 'set-partner-wahelp-code'],
  ['chatbot', 'set-partner-chatbot-code']
].forEach(([key, id]) => {
  const input = document.getElementById(id);
  input.addEventListener('input', (e) => {
    state.partnerPromoCodes[key] = e.target.value.trim();
    saveSettings();
  });
});

document.getElementById('set-disable-eddy').addEventListener('change', (e) => {
  state.sunaDisableEddy = e.target.checked;
  saveSettings();
});
document.getElementById('set-amo-show-amma').addEventListener('change', (e) => {
  state.showAmma = e.target.checked;
  saveSettings();
});
document.getElementById('set-amo-cat-enabled').addEventListener('change', (e) => {
  state.amoCatEnabled = e.target.checked;
  saveSettings();
});
document.getElementById('set-amo-cat-image').addEventListener('change', (e) => {
  state.amoCatImage = e.target.value;
  saveSettings();
});
document.getElementById('set-ban-enabled').addEventListener('change', (e) => { state.banEnabled = e.target.checked; saveSettings(); });
document.getElementById('set-ban-style').addEventListener('change', (e) => { state.banHlStyle = e.target.value; saveSettings(); });
document.getElementById('set-ban-color').addEventListener('input', (e) => { state.banHlColor = e.target.value; saveSettings(); });
document.getElementById('set-ban-thickness').addEventListener('input', (e) => { state.banHlThickness = parseFloat(e.target.value); document.getElementById('val-thickness').textContent = state.banHlThickness; saveSettings(); });
document.getElementById('set-ban-offset').addEventListener('input', (e) => { state.banHlOffset = parseInt(e.target.value); document.getElementById('val-offset').textContent = state.banHlOffset; saveSettings(); });
document.getElementById('set-ban-glow').addEventListener('change', (e) => { state.banHlGlow = parseInt(e.target.value); saveSettings(); });
document.getElementById('set-ban-bg').addEventListener('change', (e) => { state.banHlBg = parseInt(e.target.value); saveSettings(); });
document.getElementById('set-ban-textcolor').addEventListener('change', (e) => { state.banHlTextColor = e.target.value; saveSettings(); });

document.getElementById('ban-add-btn').addEventListener('click', () => {
  const input = document.getElementById('ban-add-input');
  const val = input.value.trim().toLowerCase();
  if (!val) return;
  if (!state.customBanWords.includes(val)) {
    state.customBanWords.push(val);
    input.value = '';
    saveSettings();
    renderChips();
  }
});

document.getElementById('ban-excl-add-btn').addEventListener('click', () => {
  const input = document.getElementById('ban-excl-input');
  const val = input.value.trim().toLowerCase();
  if (!val) return;
  if (!state.banExclusions.includes(val)) {
    state.banExclusions.push(val);
    input.value = '';
    saveSettings();
    renderChips();
  }
});

document.getElementById('ban-chips').addEventListener('click', (e) => {
  if (e.target.tagName === 'BUTTON' && e.target.dataset.type === 'word') {
    state.customBanWords.splice(e.target.dataset.idx, 1);
    saveSettings();
    renderChips();
  }
});

document.getElementById('ban-excl-chips').addEventListener('click', (e) => {
  if (e.target.tagName === 'BUTTON' && e.target.dataset.type === 'excl') {
    state.banExclusions.splice(e.target.dataset.idx, 1);
    saveSettings();
    renderChips();
  }
});

initPartnerSorting();
loadSettings();