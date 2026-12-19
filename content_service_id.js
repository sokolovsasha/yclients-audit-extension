// content_service_id.js — показ ID услуг на страницах YClients (визит + настройки услуг)

(function () {
  if (window._sunaServiceIdLoaded) return;
  window._sunaServiceIdLoaded = true;
  if (!/yclients\.(?:com|ru)$/.test(window.location.hostname)) return;

  let _showIds = false;
  let _savedIds = []; // запомненные ID услуг (через Opt+I)

  // Тоглы режима стримера (настраиваются в расширенных настройках)
  let _hideBackoffice = true;
  let _hideChat       = true;
  let _hideBanner     = true;
  let _replaceIdentity = true;
  let _streamerName   = 'Специалист поддержки';
  let _streamerEmail  = 'support@yclients.ru';
  let _streamerPhone  = '+7 900 000-00-00';

  const BADGE_CLASS = 'suna-service-id-badge';
  const HIGHLIGHT_CLASS = 'suna-service-id-match';

  // ── Стили ──────────────────────────────────────────────────────────────────
  const style = document.createElement('style');
  style.textContent = `
    .${BADGE_CLASS} {
      display: inline-flex; align-items: center; gap: 4px;
      background: rgba(232,132,58,0.12); color: #c05a0a;
      border: 1px solid rgba(232,132,58,0.25);
      border-radius: 5px; padding: 1px 7px; margin-left: 6px;
      font-size: 11px; font-weight: 700; font-family: monospace;
      white-space: nowrap; cursor: default; user-select: all;
      line-height: 1.6; vertical-align: middle;
      transition: opacity 0.15s;
    }
    .${BADGE_CLASS} .suna-sid-copy {
      cursor: pointer; opacity: 0.6; display: flex; align-items: center;
      transition: opacity 0.12s;
    }
    .${BADGE_CLASS} .suna-sid-copy:hover { opacity: 1; }
    .${HIGHLIGHT_CLASS} {
      outline: 2px solid #E8843A;
      outline-offset: 2px;
      border-radius: 4px;
      background: rgba(232,132,58,0.08);
    }

    /* ── Режим стримера ── */
    body.suna-hide-bo li.nav-menu-category:has(a[href="/supermod"]),
    body.suna-hide-bo li.nav-menu-category:has(a[href*="marketing"]) { display: none !important; }
    body.suna-hide-banner .yc-banner_system-alert { display: none !important; }
    /* Кнопка закрытия супер-панели — всегда только при hover */
    #super-panel-close-btn { opacity: 0; transition: opacity 0.15s; }
    #super-panel-close-btn:hover { opacity: 1; }
    /* Чат YC — скрыт по умолчанию (настраивается тоглом) */
    body.suna-hide-chat .v-support-chat-button { display: none !important; }
    /* Скрепка копирования ссылки визита */
    body.suna-streamer .suna-copy-btn { display: none !important; }
    /* Время в часовом поясе города (super-panel) — отдельной строкой под городом */
    .suna-city-time { display: block; opacity: 0.85; white-space: nowrap; }
    /* super-panel всегда тёмно-синий → светло-серый текст */
    .super-panel .suna-city-time { color: #cbd5e1; }
  `;
  document.head.appendChild(style);

  const COPY_ICON = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  function makeBadge(id) {
    const span = document.createElement('span');
    span.className = BADGE_CLASS;
    span.dataset.serviceId = id;
    span.innerHTML = `ID: ${id}<span class="suna-sid-copy" title="Скопировать ID">${COPY_ICON}</span>`;
    span.querySelector('.suna-sid-copy').addEventListener('click', e => {
      e.stopPropagation();
      navigator.clipboard.writeText(id).then(() => {
        span.style.opacity = '0.5';
        setTimeout(() => { span.style.opacity = ''; }, 300);
      });
    });
    return span;
  }

  // ── Визит (timetable) — ID из data-locator ──────────────────────────────────
  function injectVisitIds() {
    document.querySelectorAll('[data-locator^="visit_modal_main_summary_item_content_"]').forEach(el => {
      if (el.querySelector('.' + BADGE_CLASS)) return;
      const id = el.dataset.locator.replace('visit_modal_main_summary_item_content_', '');
      if (!id) return;
      const titleEl = el.querySelector('[data-locator="visit_modal_main_summary_item_name"]');
      if (titleEl) {
        titleEl.parentNode.insertBefore(makeBadge(id), titleEl);
      }
    });
  }

  function removeVisitIds() {
    document.querySelectorAll('.' + BADGE_CLASS).forEach(b => {
      if (b.closest('[data-locator^="visit_modal_main_summary_item_content_"]')) b.remove();
    });
  }

  // ── Настройки услуг (service_categories) — ID из href ────────────────────────
  const ORIG_TEXT_ATTR = 'data-suna-orig-text';

  function injectServiceSettingsIds() {
    document.querySelectorAll('a.service-table-row-title__link[href]').forEach(a => {
      if (a.hasAttribute(ORIG_TEXT_ATTR)) return;
      const m = a.getAttribute('href').match(/\/(\d+)$/);
      if (!m) return;
      const origText = a.textContent.trim();
      a.setAttribute(ORIG_TEXT_ATTR, origText);
      a.textContent = m[1] + ' — ' + origText;
    });
  }

  function removeServiceSettingsIds() {
    document.querySelectorAll(`a.service-table-row-title__link[${ORIG_TEXT_ATTR}]`).forEach(a => {
      a.textContent = a.getAttribute(ORIG_TEXT_ATTR);
      a.removeAttribute(ORIG_TEXT_ATTR);
    });
  }

  // ── Подсветка совпадений ────────────────────────────────────────────────────
  function highlightMatches() {
    if (!_savedIds.length) return;
    const savedSet = new Set(_savedIds);

    // На странице настроек услуг
    document.querySelectorAll('a.service-table-row-title__link[href]').forEach(a => {
      const m = a.getAttribute('href').match(/\/(\d+)$/);
      if (!m) return;
      const row = a.closest('tr, [class*="service-table-row"]') || a.parentElement;
      row.classList.toggle(HIGHLIGHT_CLASS, savedSet.has(m[1]));
    });
  }

  function clearHighlights() {
    document.querySelectorAll('.' + HIGHLIGHT_CLASS).forEach(el => el.classList.remove(HIGHLIGHT_CLASS));
  }

  // ── Время в часовом поясе города клиента (super-panel «Город») ───────────────
  // Полностью нативно, без API: город → IANA-зона (статичная карта) → время через
  // Intl.DateTimeFormat (сам считает смещение/переход на летнее время, где есть).
  // Поиск по хэш-таблице — влияние на перфоманс ноль.
  const _CITY_TZ_GROUPS = {
    'Europe/Kaliningrad': [
      'калининград', 'советск', 'черняховск', 'балтийск', 'гусев',
      'светлогорск', 'зеленоградск', 'пионерский', 'неман', 'полесск'
    ],
    'Europe/Moscow': [
      // Региональные центры
      'москва','санкт-петербург','спб','питер','нижний новгород','казань','ростов-на-дону','воронеж','краснодар','сочи','волгоград','ярославль','рязань','тула','липецк','пенза','киров','чебоксары','иваново','брянск','белгород','курск','тверь','мурманск','архангельск','калуга','смоленск','владимир','тамбов','кострома','орел','вологда','череповец','петрозаводск','великий новгород','псков','йошкар-ола','саранск','ставрополь','махачкала','грозный','владикавказ','нальчик','симферополь','севастополь','сыктывкар',
      // Крупнейшие города Московской области
      'мытищи','химки','балашиха','подольск','королев','люберцы','красногорск','одинцово','домодедово','жуковский','реутов','пушкино','раменское','долгопрудный','сергиев посад','ногинск','щелково','орехово-зуево','электросталь','коломна','серпухов','наро-фоминск','лобня','клин','дубна','чехов','дмитров','видное','воскресенск','егорьевск'
    ],
    'Europe/Samara': [
      'самара','тольятти','ижевск','саратов','ульяновск','астрахань',
      'сызрань','новокуйбышевск','энгельс','балаково','вольск','димитровград','глазов','воткинск','сарапул','можга'
    ],
    'Asia/Yekaterinburg': [
      'екатеринбург','челябинск','уфа','пермь','тюмень','оренбург','магнитогорск','сургут','нижневартовск','курган','нижний тагил','стерлитамак','ханты-мансийск','салехард','новый уренгой','ноябрьск',
      'златоуст','миасс','копейск','кунгур','березники','соликамск','салават','нефтекамск','октябрьский','туймазы','каменск-уральский','первоуральск'
    ],
    'Asia/Omsk': [
      'омск','тара','исилькуль','калачинск','тюкалинск','называевск','большеречье','муромцево','крутинка','русская поляна'
    ],
    'Asia/Novosibirsk': [
      'новосибирск','барнаул','томск','кемерово','новокузнецк','бийск','рубцовск','бердск','прокопьевск',
      'искитим','северск','междуреченск','ленинск-кузнецкий','киселевск','анжеро-судженск','юрга','белово','алейск','славгород'
    ],
    'Asia/Krasnoyarsk': [
      'красноярск','абакан','кызыл','норильск','ачинск','минусинск',
      'канск','железногорск','зеленогорск','сосновоборск','назарово','шарыпово','ужур','боготол','дивногорск','лесосибирск'
    ],
    'Asia/Irkutsk': [
      'иркутск','улан-удэ','братск','ангарск',
      'усолье-сибирское','черемхово','шелехов','тулун','усть-илимск','байкальск','саянск','зима','усть-кут','бодайбо'
    ],
    'Asia/Yakutsk': [
      'якутск','благовещенск','нерюнгри',
      'мирный','ленск','алдан','тында','белогорск','свободный','шимановск','райчихинск','удачный','айхал'
    ],
    'Asia/Chita': [
      'чита','краснокаменск','борзя','агинское','петровск-забайкальский','нерчинск','шилка','балей','могоча','оловянная','забайкальск'
    ],
    'Asia/Vladivostok': [
      'владивосток','хабаровск','комсомольск-на-амуре','уссурийск','находка','биробиджан','артем',
      'спасск-дальний','большой камень','фокино','партизанск','дальнереченск','лесозаводск','амурск','советская гавань','вяземский','дальнегорск'
    ],
    'Asia/Magadan': [
      'магадан','сусуман','омсукчан','сеймчан','ола','палатка','усть-омчуг','ягодное','эвенск','сокол'
    ],
    'Asia/Sakhalin': [
      'южно-сахалинск','корсаков','холмск','оха','невельск','долинск','поронайск','анива','макаров','углегорск','томари'
    ],
    'Asia/Kamchatka': [
      'петропавловск-камчатский','елизово','вилючинск','мильково','ключи','усть-камчатск','коряки','палана','тигиль','оссора','соболево'
    ],
    'Asia/Anadyr': [
      'анадырь','билибино','певек','эгвекинот','провидения','лаврентия','уэлен','кепервеем','омолон','марково','беринговский'
    ],
    'Europe/Minsk': [
      'минск','гомель','брест','витебск','могилев','гродно',
      'бобруйск','барановичи','борисов','пинск','орша','мозырь','солигорск','новополоцк','лида','молодечно'
    ],
  };
  const CITY_TZ = {};
  for (const tz in _CITY_TZ_GROUPS) for (const c of _CITY_TZ_GROUPS[tz]) CITY_TZ[c] = tz;

  function _normCity(s) {
    return (s || '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/^(г\.|город)\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function injectCityTime() {
    try {
      let dd = null;
      for (const dt of document.querySelectorAll('dt')) {
        if (dt.textContent.trim() === 'Город') { dd = dt.nextElementSibling; break; }
      }
      if (!dd || dd.tagName !== 'DD') return;

      // Название города из содержимого dd, но БЕЗ нашего бейджа; отбрасываем «(1 ₽…)».
      let cityText = '';
      for (const n of dd.childNodes) {
        if (n.nodeType === 3) cityText += n.textContent;                                   // текст
        else if (n.nodeType === 1 && !n.classList.contains('suna-city-time')) cityText += n.textContent; // напр. ссылка
      }
      const tz = CITY_TZ[_normCity(cityText.split('(')[0])];

      // Если город не в карте — не трогаем чужой бейдж (его мог поставить
      // content_timezone.js), просто ничего не делаем.
      if (!tz) return;

      // Время + GMT-смещение считает Intl (shortOffset → «GMT+7»)
      let timeStr;
      try {
        let hh = '', mm = '', off = '';
        const parts = new Intl.DateTimeFormat('ru-RU', {
          timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'shortOffset'
        }).formatToParts(new Date());
        for (const p of parts) {
          if (p.type === 'hour') hh = p.value;
          else if (p.type === 'minute') mm = p.value;
          else if (p.type === 'timeZoneName') off = p.value;
        }
        timeStr = `Время: ${hh}:${mm}${off ? ' (' + off + ')' : ''}`;
      } catch (_) { return; }

      let badge = dd.querySelector('.suna-city-time');
      if (!badge) {
        badge = document.createElement('div');
        badge.className = 'suna-city-time';
        dd.appendChild(badge);
      }
      badge.textContent = timeStr;
      badge.title = `Местное время (${tz})`;
    } catch (_) {}
  }

  // ── Режим стримера: замена имени/почты + классы на body ──────────────────────
  const ORIG_ATTR = 'data-suna-orig-val';

  // ── ЛK YCLIENTS (yclients.ru/cabinet/info): замена ФИО/телефона/почты ───────
  const CAB_ATTR = 'data-suna-cab'; // хранит вид (text|value|html), + CAB_ORIG хранит исходное
  const CAB_ORIG = 'data-suna-cab-orig';

  function _cabStore(el, kind) {
    if (!el || el.hasAttribute(CAB_ATTR)) return;
    const orig = kind === 'value' ? el.value : kind === 'html' ? el.innerHTML : el.textContent;
    el.setAttribute(CAB_ATTR, kind);
    el.setAttribute(CAB_ORIG, orig);
  }
  function _cabSet(el, kind, val) {
    if (!el) return;
    _cabStore(el, kind);
    if (kind === 'value') el.value = val;
    else el.textContent = val;
  }
  // Абзац профиля с иконкой (<i>…</i>&nbsp;значение) — сохраняем иконку, меняем текст
  function _cabSetIconPara(p, text) {
    if (!p) return;
    _cabStore(p, 'html');
    const icon = p.querySelector('i');
    p.textContent = ''; // иконка отсоединяется, но ссылка на неё жива
    if (icon) { p.appendChild(icon); p.appendChild(document.createTextNode(' ')); }
    p.appendChild(document.createTextNode(text));
  }
  function _cabRestoreAll() {
    document.querySelectorAll('[' + CAB_ATTR + ']').forEach(el => {
      const kind = el.getAttribute(CAB_ATTR);
      const orig = el.getAttribute(CAB_ORIG);
      if (kind === 'value') el.value = orig;
      else if (kind === 'html') el.innerHTML = orig;
      else el.textContent = orig;
      el.removeAttribute(CAB_ATTR);
      el.removeAttribute(CAB_ORIG);
    });
  }

  function applyCabinetIdentity(active) {
    if (!/\/cabinet\/info/.test(location.pathname)) return;
    if (!active) { _cabRestoreAll(); return; }

    const name  = _streamerName;
    const email = _streamerEmail;
    const phone = _streamerPhone;
    const phoneDigits = (phone || '').replace(/\D/g, '');

    // Профиль (шапка): телефон и почта — абзацы с иконками; имя — h3>strong
    // в той же колонке профиля (чтобы не задеть другие заголовки на странице).
    const pPhone = [...document.querySelectorAll('p')].find(p => p.querySelector('i.fa-phone'));
    const pMail  = [...document.querySelectorAll('p')].find(p => p.querySelector('i.fa-envelope'));
    const profileCol = (pPhone && pPhone.parentElement) || (pMail && pMail.parentElement) || null;
    const nameEl = profileCol ? profileCol.querySelector('h3 strong') : null;
    if (nameEl) _cabSet(nameEl, 'text', name);
    if (pPhone) _cabSetIconPara(pPhone, phone);
    if (pMail)  _cabSetIconPara(pMail, email);

    // Поля формы: имя (input#firstname), текущий номер, текущий Email
    _cabSet(document.querySelector('#firstname'), 'value', name);
    _cabSet(document.querySelector('#eu_phone1 .form-control-static'), 'text', phoneDigits);
    _cabSet(document.querySelector('#eu_email1 .form-control-static'), 'text', email);
  }

  function applyStreamerMode() {
    const streamer = !_showIds;
    document.body.classList.toggle('suna-streamer', streamer);
    document.body.classList.toggle('suna-hide-bo', streamer && _hideBackoffice);
    document.body.classList.toggle('suna-hide-banner', streamer && _hideBanner);
    document.body.classList.toggle('suna-hide-chat', _hideChat);

    const replace = streamer && _replaceIdentity;
    if (replace) {
      document.querySelectorAll('.erp-pos-panel-footer-user__name').forEach(el => {
        if (!el.hasAttribute(ORIG_ATTR)) el.setAttribute(ORIG_ATTR, el.textContent);
        el.textContent = _streamerName;
      });
      document.querySelectorAll('.erp-pos-panel-footer-user__desc').forEach(el => {
        if (!el.hasAttribute(ORIG_ATTR)) el.setAttribute(ORIG_ATTR, el.textContent);
        el.textContent = _streamerEmail;
      });
    } else {
      document.querySelectorAll(`[${ORIG_ATTR}]`).forEach(el => {
        el.textContent = el.getAttribute(ORIG_ATTR);
        el.removeAttribute(ORIG_ATTR);
      });
    }
    applyCabinetIdentity(replace);
  }

  // ── Главный рендер ──────────────────────────────────────────────────────────
  function render() {
    if (_showIds) {
      injectVisitIds();
      injectServiceSettingsIds();
      highlightMatches();
    } else {
      removeVisitIds();
      removeServiceSettingsIds();
      clearHighlights();
    }
    applyStreamerMode();
  }

  // ── Запомнить ID услуг из визита ────────────────────────────────────────────
  function grabServiceIds() {
    const ids = [];
    document.querySelectorAll('[data-locator^="visit_modal_main_summary_item_content_"]').forEach(el => {
      const id = el.dataset.locator.replace('visit_modal_main_summary_item_content_', '');
      if (id) ids.push(id);
    });
    if (!ids.length) return;
    _savedIds = ids;
    chrome.storage.local.set({ sunaServiceIds: ids });

    // Визуальная обратная связь — пульс на бейджах
    document.querySelectorAll('.' + BADGE_CLASS).forEach(b => {
      if (ids.includes(b.dataset.serviceId)) {
        b.style.transform = 'scale(1.15)';
        setTimeout(() => { b.style.transform = ''; }, 200);
      }
    });
  }

  // ── Сообщения от background (хоткеи) ──────────────────────────────────────
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'suna-service-id-toggle') {
      _showIds = !_showIds;
      chrome.storage.local.set({ sunaShowServiceIds: _showIds });
      render();
    }
    if (msg.type === 'suna-service-id-grab') {
      grabServiceIds();
    }
  });

  // ── Загрузка из storage ────────────────────────────────────────────────────
  const STREAMER_KEYS = {
    sunaShowServiceIds: false,
    sunaServiceIds: [],
    sunaHideBackoffice: true,
    sunaHideChat: true,
    sunaHideBanner: true,
    sunaReplaceIdentity: true,
    sunaStreamerName: 'Специалист поддержки',
    sunaStreamerEmail: 'support@yclients.ru',
    sunaStreamerPhone: '+7 900 000-00-00',
  };

  function applySettings(r) {
    _showIds         = !!r.sunaShowServiceIds;
    _savedIds        = r.sunaServiceIds || [];
    _hideBackoffice  = r.sunaHideBackoffice !== false;
    _hideChat        = r.sunaHideChat !== false;
    _hideBanner      = r.sunaHideBanner !== false;
    _replaceIdentity = r.sunaReplaceIdentity !== false;
    _streamerName    = r.sunaStreamerName || 'Специалист поддержки';
    _streamerEmail   = r.sunaStreamerEmail || 'support@yclients.ru';
    _streamerPhone   = r.sunaStreamerPhone || '+7 900 000-00-00';
  }

  chrome.storage.local.get(STREAMER_KEYS, r => {
    applySettings(r);
    render();
    // ЛK — классическая (не-Vue) страница: повторяем замену несколько раз на случай
    // позднего рендера профиля/форм (MutationObserver для стримера не активен)
    if (/\/cabinet\/info/.test(location.pathname)) {
      [300, 800, 1500].forEach(ms => setTimeout(applyStreamerMode, ms));
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let needRender = false;
    for (const key of Object.keys(STREAMER_KEYS)) {
      if (key in changes) {
        needRender = true;
        break;
      }
    }
    if (!needRender) return;
    chrome.storage.local.get(STREAMER_KEYS, r => {
      applySettings(r);
      render();
    });
  });

  // ── Observer (Vue перерисовывает модалки динамически) ──────────────────────
  const obs = new MutationObserver(() => {
    if (_showIds) render();
  });
  obs.observe(document.body, { childList: true, subtree: true });

  // ── Время города: показать сразу + добить на случай позднего рендера панели +
  // обновлять раз в 20с (дёшево: querySelector + Intl-формат). ──────────────────
  injectCityTime();
  [800, 2000, 4000].forEach(ms => setTimeout(injectCityTime, ms));
  setInterval(injectCityTime, 20000);

})();