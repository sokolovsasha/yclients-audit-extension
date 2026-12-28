// content_timezone.js — время в часовом поясе города под кнопкой «Лояльность» в super-panel YCLIENTS

(function () {
  if (window._sunaTimezoneLoaded) return;
  window._sunaTimezoneLoaded = true;

  const style = document.createElement('style');
  style.textContent = `
    .suna-loyalty-time {
      display: block;
      margin-top: 8px;
      padding: 6px 10px;
      background: rgba(255,255,255,0.10);
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      text-align: center;
      color: #e2e8f0;
      white-space: nowrap;
      line-height: 1.4;
      letter-spacing: 0.02em;
    }
    .suna-loyalty-time:empty {
      display: none;
    }
  `;
  document.head.appendChild(style);

  // Региональные центры + ~10 крупнейших городов в каждой зоне.
  // Порядок в списке роли не играет.
  const _CITY_TZ_GROUPS = {
    'Europe/Kaliningrad': [
      'калининград', 'советск', 'черняховск', 'балтийск', 'гусев',
      'светлогорск', 'зеленоградск', 'пионерский', 'неман', 'полесск'
    ],
    'Europe/Moscow': [
      'москва','санкт-петербург','спб','питер','нижний новгород','казань','ростов-на-дону','воронеж','краснодар','сочи','волгоград','ярославль','рязань','тула','липецк','пенза','киров','чебоксары','иваново','брянск','белгород','курск','тверь','мурманск','архангельск','калуга','смоленск','владимир','тамбов','кострома','орел','вологда','череповец','петрозаводск','великий новгород','псков','йошкар-ола','саранск','ставрополь','махачкала','грозный','владикавказ','нальчик','симферополь','севастополь','сыктывкар',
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
  for (const tz in _CITY_TZ_GROUPS) {
    for (const c of _CITY_TZ_GROUPS[tz]) CITY_TZ[c] = tz;
  }

  function _normCity(s) {
    return (s || '')
      .toLowerCase()
      .replace(/ё/g, 'е')
      .replace(/^(г\.|город)\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Город филиала неизменен: находим поле один раз и кешируем часовой пояс.
  let cachedCityDd = null;
  let cachedCityTz = null;

  function getCityDd() {
    if (cachedCityDd && cachedCityDd.isConnected) return cachedCityDd;
    for (const dt of document.querySelectorAll('dt')) {
      if (dt.textContent.trim() === 'Город') {
        const dd = dt.nextElementSibling;
        if (dd && dd.tagName === 'DD') {
          cachedCityDd = dd;
          return cachedCityDd;
        }
      }
    }
    return null;
  }

  function getCityTz() {
    if (cachedCityTz) return cachedCityTz;

    const dd = getCityDd();
    if (!dd) return null;

    let cityText = '';
    for (const n of dd.childNodes) {
      if (n.nodeType === 3) cityText += n.textContent;
      else if (n.nodeType === 1 && !n.classList.contains('suna-city-time') && !n.classList.contains('suna-loyalty-time')) cityText += n.textContent;
    }

    cityText = cityText.split('(')[0].trim();
    if (!cityText) return null;

    cachedCityTz = CITY_TZ[_normCity(cityText)] || null;
    return cachedCityTz;
  }

  function formatTime(tz) {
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
      return `Время: ${hh}:${mm}${off ? ' (' + off + ')' : ''}`;
    } catch (_) { return ''; }
  }

  function injectTimeUnderLoyalty() {
    const loyaltyBlock = document.querySelector('.suna-loyalty-block');
    if (!loyaltyBlock) return;

    const tz = getCityTz();
    if (!tz) {
      // Города нет в карте — убираем наше время, если оно было
      const old = loyaltyBlock.querySelector('.suna-loyalty-time');
      if (old) old.remove();
      return;
    }

    let timeEl = loyaltyBlock.querySelector('.suna-loyalty-time');
    if (!timeEl) {
      timeEl = document.createElement('div');
      timeEl.className = 'suna-loyalty-time';
      loyaltyBlock.appendChild(timeEl);
    }
    const nextText = formatTime(tz);
    if (timeEl.textContent !== nextText) timeEl.textContent = nextText;

    const nextTitle = `Местное время (${tz})`;
    if (timeEl.title !== nextTitle) timeEl.title = nextTitle;
  }

  // Первичная проверка и несколько попыток на случай поздней загрузки интерфейса.
  injectTimeUnderLoyalty();
  // Повторные попытки синхронизированы с поздней отрисовкой суперпанели;
  // 5 секунд — интервал её резервного сканирования в content.js.
  [500, 1000, 2000, 4000, 5000].forEach(ms => setTimeout(injectTimeUnderLoyalty, ms));

  // Обновляем время один раз на границе следующей минуты.
  let minuteTimer = null;
  function scheduleMinuteUpdate() {
    clearTimeout(minuteTimer);
    const delay = 60000 - (Date.now() % 60000) + 25;
    minuteTimer = setTimeout(() => {
      injectTimeUnderLoyalty();
      scheduleMinuteUpdate();
    }, delay);
  }
  scheduleMinuteUpdate();

  // Проверяем только изменения, затрагивающие поле «Город» или блок «Лояльность».
  // Сам элемент времени исключён, чтобы обновление текста не запускало новый цикл.
  let _debounce = null;

  function isCityFieldNode(node) {
    if (!node || node.nodeType !== 1) return false;

    if (node.matches('dt') && node.textContent.trim() === 'Город') return true;
    if (
      node.matches('dd') &&
      node.previousElementSibling &&
      node.previousElementSibling.tagName === 'DT' &&
      node.previousElementSibling.textContent.trim() === 'Город'
    ) return true;

    for (const dt of node.querySelectorAll('dt')) {
      if (dt.textContent.trim() === 'Город') return true;
    }
    for (const dd of node.querySelectorAll('dd')) {
      const dt = dd.previousElementSibling;
      if (dt && dt.tagName === 'DT' && dt.textContent.trim() === 'Город') return true;
    }
    return false;
  }

  function isRelevantMutation(record) {
    const target = record.target;
    const loyaltyBlock = document.querySelector('.suna-loyalty-block');

    // Не реагируем на изменения внутри собственного элемента времени.
    if (
      target.nodeType === 1 &&
      target.closest &&
      target.closest('.suna-loyalty-time')
    ) return false;

    if (cachedCityDd && (target === cachedCityDd || cachedCityDd.contains(target))) return true;
    const changedNodes = [...record.addedNodes, ...record.removedNodes];
    const onlyOwnTimeNodes = changedNodes.length > 0 && changedNodes.every(node =>
      node.nodeType === 1 && node.matches('.suna-loyalty-time')
    );

    if (
      loyaltyBlock &&
      (target === loyaltyBlock || loyaltyBlock.contains(target)) &&
      !onlyOwnTimeNodes
    ) return true;

    for (const node of [...record.addedNodes, ...record.removedNodes]) {
      if (node.nodeType !== 1) continue;
      if (node.matches('.suna-loyalty-block') || node.querySelector('.suna-loyalty-block')) return true;
      if (isCityFieldNode(node)) return true;
    }

    return false;
  }

  const obs = new MutationObserver(records => {
    if (!records.some(isRelevantMutation)) return;

    clearTimeout(_debounce);
    _debounce = setTimeout(injectTimeUnderLoyalty, 150);
  });
  obs.observe(document.body, { childList: true, subtree: true });
})();