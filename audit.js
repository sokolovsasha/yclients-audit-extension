(function () {
  const urlParams = new URLSearchParams(window.location.search);
  const rawId = urlParams.get('id');
  const yclientsId = rawId && /^\d+$/.test(rawId) ? rawId : null;

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const today = `${year}-${month}-${day}`;

  const activeParam = urlParams.get('active');
  const sleepingParam = urlParams.get('sleeping');
  const licenseParam = urlParams.get('license');
  const regdateParam = urlParams.get('regdate');
  const dealParam = urlParams.get('deal');
  document.title = dealParam?.trim() || 'Чек-лист аудита';
  const ownerParam = urlParams.get('owner');
  const phoneParam = urlParams.get('phone');
  const cityParam = urlParams.get('city');
  const tzParam = urlParams.get('tz');
  const categoryParam = urlParams.get('category');
  const implResumeParam = urlParams.get('implResume');

  const ownerFirstName = ownerParam ? ownerParam.trim().split(/\s+/)[0] : '';

  const tipsConnectedMasters = [];

  function openTab(url, active = true) {
    if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create) {
      chrome.tabs.create({ url, active });
    } else {
      window.open(url, '_blank');
    }
  }


  // Получает ID сети из суперпанели филиала и открывает четыре раздела «Лояльность».
  async function openNetworkLoyaltyTabs() {
    if (!yclientsId) {
      alert('ID YCLIENTS не найден — не удалось определить сеть филиала.');
      return;
    }

    if (typeof chrome === 'undefined' || !chrome.tabs?.create || !chrome.scripting?.executeScript) {
      alert('Не удалось запустить автоматическое открытие разделов «Лояльность».');
      return;
    }

    let tempTab = null;
    try {
      tempTab = await chrome.tabs.create({
        url: `https://yclients.com/dashboard/${yclientsId}`,
        active: false
      });

      await new Promise((resolve, reject) => {
        let finished = false;
        const timer = setTimeout(() => {
          if (finished) return;
          finished = true;
          chrome.tabs.onUpdated.removeListener(onUpdated);
          reject(new Error('Страница филиала не загрузилась за отведённое время.'));
        }, 25000);

        const onUpdated = (tabId, changeInfo) => {
          if (tabId !== tempTab.id || changeInfo.status !== 'complete' || finished) return;
          finished = true;
          clearTimeout(timer);
          chrome.tabs.onUpdated.removeListener(onUpdated);
          resolve();
        };

        chrome.tabs.onUpdated.addListener(onUpdated);
        chrome.tabs.get(tempTab.id).then(tab => {
          if (tab.status === 'complete' && !finished) {
            finished = true;
            clearTimeout(timer);
            chrome.tabs.onUpdated.removeListener(onUpdated);
            resolve();
          }
        }).catch(err => {
          if (finished) return;
          finished = true;
          clearTimeout(timer);
          chrome.tabs.onUpdated.removeListener(onUpdated);
          reject(err);
        });
      });

      // Алгоритм поиска ID сети перенесён из content.js версии 3.7.
      const results = await chrome.scripting.executeScript({
        target: { tabId: tempTab.id },
        func: async () => {
          const findGroupId = () => {
            const panel = document.querySelector('.super-panel');
            if (panel) {
              const link = panel.querySelector('a[href*="/group_settings/"]');
              if (link) {
                const match = (link.getAttribute('href') || '').match(/\/group_settings\/(\d+)/);
                if (match) return match[1];
              }
            }
            const anyLink = document.querySelector('a[href*="/group_settings/"]');
            if (anyLink) {
              const match = (anyLink.getAttribute('href') || '').match(/\/group_settings\/(\d+)/);
              if (match) return match[1];
            }
            const pathMatch = location.pathname.match(/\/group_settings\/(\d+)/);
            if (pathMatch) return pathMatch[1];
            if (panel) {
              const attrs = ['data-group-id', 'data-groupid', 'data-company-id', 'data-companyid', 'data-id'];
              for (const attr of attrs) {
                if (panel.hasAttribute(attr)) {
                  const value = panel.getAttribute(attr);
                  if (/^\d+$/.test(value || '')) return value;
                }
              }
            }
            return null;
          };
          const deadline = Date.now() + 20000;
          while (Date.now() < deadline) {
            const groupId = findGroupId();
            if (groupId) return groupId;
            await new Promise(resolve => setTimeout(resolve, 300));
          }
          return null;
        }
      });

      const groupId = results?.[0]?.result;
      if (!groupId || !/^\d+$/.test(String(groupId))) {
        throw new Error('Не удалось найти ссылку на сеть филиала в панели суперюзера.');
      }

      const urls = [
        `https://yclients.com/group_loyalty_card_types/${groupId}`,
        `https://yclients.com/group_loyalty_certificate_types/${groupId}`,
        `https://yclients.com/group_loyalty_abonement_types/${groupId}`,
        `https://yclients.com/group_loyalty_transactions/${groupId}?start_date=01.01.2000`
      ];
      await Promise.all(urls.map(url => chrome.tabs.create({ url, active: false })));
    } catch (error) {
      console.error('[Loyalty] Не удалось открыть разделы сети:', error);
      alert(`Не удалось открыть разделы «Лояльность»: ${error.message || 'неизвестная ошибка'}`);
    } finally {
      if (tempTab?.id) {
        try { await chrome.tabs.remove(tempTab.id); } catch (_) {}
      }
    }
  }

  function applyOwnerName(root) {
    if (!root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.includes('[Имя]')) nodes.push(n);
    }

    nodes.forEach((node) => {
      if (ownerFirstName) {
        node.nodeValue = node.nodeValue.replace(/\[Имя\]/g, ownerFirstName);
      } else {
        node.nodeValue = node.nodeValue
          .replace(/\[Имя\],\s*/g, '')
          .replace(/\[Имя\]/g, '');
      }
    });
  }

  applyOwnerName(document.querySelector('.main') || document.body);

  (function prefillImplResume() {
    if (!implResumeParam) return;
    const q4 = document.querySelector('textarea[name="q4"]');
    if (q4 && !q4.value.trim()) {
      q4.value = implResumeParam;
      q4.dispatchEvent(new Event('input', { bubbles: true }));
    }
  })();

  (function initSidebarHeader() {
    const nameEl = document.getElementById('sidebar-deal-name');
    const timeEl = document.getElementById('sidebar-deal-time');
    if (!nameEl || !timeEl) return;

    if (dealParam) {
      nameEl.textContent = dealParam;
      nameEl.title = dealParam;
    } else {
      nameEl.textContent = 'Без названия';
      nameEl.classList.add('is-empty');
    }

    const _CITY_TZ_GROUPS = {
      'Europe/Kaliningrad': ['калининград', 'советск', 'черняховск', 'балтийск', 'гусев', 'светлогорск', 'зеленоградск', 'пионерский', 'неман', 'полесск'],
      'Europe/Moscow': ['москва','санкт-петербург','спб','питер','нижний новгород','казань','ростов-на-дону','воронеж','краснодар','сочи','волгоград','ярославль','рязань','тула','липецк','пенза','киров','чебоксары','иваново','брянск','белгород','курск','тверь','мурманск','архангельск','калуга','смоленск','владимир','тамбов','кострома','орел','вологда','череповец','петрозаводск','великий новгород','псков','йошкар-ола','саранск','ставрополь','махачкала','грозный','владикавказ','нальчик','симферополь','севастополь','сыктывкар','мытищи','химки','балашиха','подольск','королев','люберцы','красногорск','одинцово','домодедово','жуковский','реутов','пушкино','раменское','долгопрудный','сергиев посад','ногинск','щелково','орехово-зуево','электросталь','коломна','серпухов','наро-фоминск','лобня','клин','дубна','чехов','дмитров','видное','воскресенск','егорьевск'],
      'Europe/Samara': ['самара','тольятти','ижевск','саратов','ульяновск','астрахань','сызрань','новокуйбышевск','энгельс','балаково','вольск','димитровград','глазов','воткинск','сарапул','можга'],
      'Asia/Yekaterinburg': ['екатеринбург','челябинск','уфа','пермь','тюмень','оренбург','магнитогорск','сургут','нижневартовск','курган','нижний тагил','стерлитамак','ханты-мансийск','салехард','новый уренгой','ноябрьск','златоуст','миасс','копейск','кунгур','березники','соликамск','салава','нефтекамск','октябрьский','туймазы','каменск-уральский','первоуральск'],
      'Asia/Omsk': ['омск','тара','исилькуль','калачинск','тюкалинск','называевск','большеречье','муромцево','крутинка','русская поляна'],
      'Asia/Novosibirsk': ['новосибирск','барнаул','томск','кемерово','новокузнецк','бийск','рубцовск','бердск','прокопьевск','искитим','северск','междуреченск','ленинск-кузнецкий','киселевск','анжеро-судженск','юрга','белово','алейск','славгород'],
      'Asia/Krasnoyarsk': ['красноярск','абакан','кызыл','норильск','ачинск','минусинск','канск','железногорск','зеленогорск','сосновоборск','назарово','шарыпово','ужур','боготол','дивногорск','лесосибирск'],
      'Asia/Irkutsk': ['иркутск','улан-удэ','братск','ангарск','усолье-сибирское','черемхово','шелехов','тулун','усть-илимск','байкальск','саянск','зима','усть-кут','бодайбо'],
      'Asia/Yakutsk': ['якутск','благовещенск','нерюнгри','мирный','ленск','алдан','тында','белогорск','свободный','шимановск','райчихинск','удачный','айхал'],
      'Asia/Chita': ['чита','краснокаменск','борзя','агинское','петровск-забайкальский','нерчинск','шилка','балей','могоча','оловянная','забайкальск'],
      'Asia/Vladivostok': ['владивосток','хабаровск','комсомольск-на-амуре','уссурийск','находка','биробиджан','артем','спасск-дальний','большой камень','фокино','партизанск','дальнереченск','лесозаводск','амурск','советская гавань','вяземский','дальнегорск'],
      'Asia/Magadan': ['магадан','сусуман','омсукчан','сеймчан','ола','палатка','усть-омчуг','ягодное','эвенск','сокол'],
      'Asia/Sakhalin': ['южно-сахалинск','корсаков','холмск','оха','невельск','долинск','поронайск','анива','макаров','углегорск','томари'],
      'Asia/Kamchatka': ['петропавловск-камчатский','елизово','вилючинск','мильково','ключи','усть-камчатск','коряки','палана','тигиль','оссора','соболево'],
      'Asia/Anadyr': ['анадырь','билибино','певек','эгвекинот','провидения','лаврентия','уэлен','кепервеем','омолон','марково','беринговский'],
      'Europe/Minsk': ['минск','гомель','брест','витебск','могилев','гродно','бобруйск','барановичи','борисов','пинск','орша','мозырь','солигорск','новополоцк','лида','молодечно'],
    };

    const CITY_TZ = {};
    for (const tz in _CITY_TZ_GROUPS) {
      for (const c of _CITY_TZ_GROUPS[tz]) CITY_TZ[c] = tz;
    }

    function normCity(s) {
      return (s || '')
        .toLowerCase()
        .replace(/ё/g, 'е')
        .replace(/^(г\.|город)\s*/i, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    let autoTz = null;
    if (cityParam) {
      autoTz = CITY_TZ[normCity(cityParam.split('(')[0])] || null;
    }
    if (!autoTz && tzParam && /^[A-Za-z]+\/[A-Za-z_]+$/.test(tzParam.trim())) {
      autoTz = tzParam.trim();
    }

    let currentTz = autoTz;

    function tick() {
      if (!currentTz) {
        timeEl.textContent = '';
        return;
      }
      try {
        let hh = '', mm = '', off = '';
        const parts = new Intl.DateTimeFormat('ru-RU', {
          timeZone: currentTz,
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZoneName: 'shortOffset'
        }).formatToParts(new Date());

        for (const p of parts) {
          if (p.type === 'hour') hh = p.value;
          else if (p.type === 'minute') mm = p.value;
          else if (p.type === 'timeZoneName') off = p.value;
        }

        timeEl.textContent = `Время: ${hh}:${mm}${off ? ' (' + off + ')' : ''}`;
        timeEl.title = `Время в филиале (${currentTz})`;
      } catch (_) {
        timeEl.textContent = '';
      }
    }

    tick();
    setInterval(tick, 10000);

    window.__setSidebarTz = function(newTz) {
      currentTz = newTz;
      tick();
    };
    window.__getAutoSidebarTz = function() {
      return autoTz;
    };
  })();

  (function initTimezoneSelector() {
    const radioYes = document.querySelector('input[name="q10_ok"][value="yes"]');
    const radioNo = document.querySelector('input[name="q10_ok"][value="no"]');
    const select = document.getElementById('q10_select');
    const display = document.getElementById('tz-current-display');
    const hiddenInput = document.getElementById('q10_hidden');
    if (!radioYes || !radioNo || !select || !display || !hiddenInput) return;

    let autoTzText = '';
    if (cityParam) autoTzText += cityParam;
    if (tzParam) autoTzText += (autoTzText ? ', ' : '') + tzParam;
    display.textContent = autoTzText || '(не определён)';

    const TZ_LIST = [
      { label: 'МСК-1', value: 'Europe/Kaliningrad' },
      { label: 'МСК', value: 'Europe/Moscow' },
      { label: 'МСК+1', value: 'Europe/Samara' },
      { label: 'МСК+2', value: 'Asia/Yekaterinburg' },
      { label: 'МСК+3', value: 'Asia/Omsk' },
      { label: 'МСК+4', value: 'Asia/Novosibirsk' },
      { label: 'МСК+5', value: 'Asia/Krasnoyarsk' },
      { label: 'МСК+6', value: 'Asia/Irkutsk' },
      { label: 'МСК+7', value: 'Asia/Yakutsk' },
      { label: 'МСК+8', value: 'Asia/Vladivostok' },
      { label: 'МСК+9', value: 'Asia/Kamchatka' }
    ];

    TZ_LIST.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item.value;
      opt.textContent = item.label;
      select.appendChild(opt);
    });

    function updateTz() {
      if (radioNo.checked) {
        select.style.display = 'inline-block';
        hiddenInput.value = select.options[select.selectedIndex].text;
        if (typeof window.__setSidebarTz === 'function') {
          window.__setSidebarTz(select.value);
        }
      } else {
        select.style.display = 'none';
        hiddenInput.value = autoTzText;
        if (typeof window.__setSidebarTz === 'function' && typeof window.__getAutoSidebarTz === 'function') {
          window.__setSidebarTz(window.__getAutoSidebarTz());
        }
      }
    }

    radioYes.addEventListener('change', updateTz);
    radioNo.addEventListener('change', updateTz);
    select.addEventListener('change', updateTz);

    if (autoTzText) {
      hiddenInput.value = autoTzText;
    }
    if (radioNo.checked) updateTz();
  })();

  const discountSelect = document.getElementById('discount-select');
  const discountCustom = document.getElementById('discount-custom');

  function updateDiscountUI(focusCustom = false) {
    if (!discountSelect || !discountCustom) return;
    const val = discountSelect.value;
    
    discountSelect.removeAttribute('data-color');

    if (val === 'START_AKK') {
      discountSelect.setAttribute('data-color', 'green');
      discountCustom.style.display = 'none';
    } else if (val === 'CARE25%') {
      discountSelect.setAttribute('data-color', 'orange');
      discountCustom.style.display = 'none';
    } else if (val === 'CARE35') {
      discountSelect.setAttribute('data-color', 'red');
      discountCustom.style.display = 'none';
    } else if (val === 'AKK_FIRST40') {
      discountSelect.setAttribute('data-color', 'dark-red');
      discountCustom.style.display = 'none';
    } else if (val === 'custom') {
      discountCustom.style.display = 'block';
      if (focusCustom && !discountCustom.value) discountCustom.focus();
    } else {
      discountCustom.style.display = 'none';
    }
  }

  if (discountSelect) {
    discountSelect.addEventListener('change', () => updateDiscountUI(true));
    updateDiscountUI();
  }

  (function initKpiTooltips() {
    const tooltip = document.createElement('div');
    tooltip.className = 'kpi-tooltip';
    document.body.appendChild(tooltip);

    const TOOLTIP_WIDTH = 320;
    const GAP = 12;

    function showTooltip(btn, text) {
      const rect = btn.getBoundingClientRect();
      let left, top;

      if (window.innerWidth <= 1200) {
        left = rect.left + (rect.width / 2) - (TOOLTIP_WIDTH / 2);
        left = Math.max(8, Math.min(left, window.innerWidth - TOOLTIP_WIDTH - 8));
        top = rect.bottom + GAP;
      } else {
        left = rect.right + GAP;
        top = rect.top - 10; 
      }

      if (left + TOOLTIP_WIDTH > window.innerWidth - 8) {
        left = window.innerWidth - TOOLTIP_WIDTH - 8;
      }
      
      if (top + 200 > window.innerHeight - 8) {
        top = window.innerHeight - 208;
      }
      if (top < 8) top = 8;

      tooltip.textContent = text;
      tooltip.style.left = left + 'px';
      tooltip.style.top = top + 'px';
      tooltip.style.opacity = '1';
    }

    function hideTooltip() {
      tooltip.style.opacity = '0';
    }

    const tipsText = '🎯 Твоя цель в звонке: Подключить хотя бы одного мастера прямо сейчас. Чаевые для сотрудников не только помогают клиенту мотивировать команду, но и приносят тебе бонус за выполнение KPI по интеграциям!';
    const chatbotText = '🎯 Твоя цель в звонке: Передать контакт партнёру и вывести клиента на тестовый период Бьюти Бота. Подключение интеграции и старт тестового периода приносят тебе бонус за выполнение KPI по интеграциям!';
    const tbankText = '🎯 Твоя цель в звонке: Не пытаться подключить эквайринг самому, а передать контакт клиента в финтех-отдел. Специалисты сделают всю работу, а ты получишь премию за успешно переданный лид!';
    const bqText = '🎯 Твоя цель в звонке: Передать контакт партнёру Beaunique через форму. Подключение BQ приносит бонус за выполнение KPI по интеграциям!';

    const tipsBtn = document.querySelector('.sidebar-item[data-tab="tips"]');
    const chatbotBtn = document.querySelector('.sidebar-item[data-tab="chatbot"]');
    const tbankBtn = document.querySelector('.sidebar-item[data-tab="tbank"]');
    const bqBtn = document.querySelector('.sidebar-item[data-tab="bq"]');

    function bind(btn, text) {
      if (!btn) return;
      btn.addEventListener('mouseenter', () => showTooltip(btn, text));
      btn.addEventListener('mouseleave', hideTooltip);
      btn.addEventListener('focus', () => showTooltip(btn, text));
      btn.addEventListener('blur', hideTooltip);
    }

    bind(tipsBtn, tipsText);
    bind(chatbotBtn, chatbotText);
    bind(tbankBtn, tbankText);
    bind(bqBtn, bqText);

    window.addEventListener('scroll', hideTooltip, true);
  })();

  (function initTabs() {
    // Теперь мы ищем и .sidebar-item и .sidebar-deal-header
    const items = document.querySelectorAll('.sidebar-item, .sidebar-deal-header');
    const panes = document.querySelectorAll('.tab-pane');
    const faqTips = document.getElementById('sidebarFaqTips');
    const faqChatbot = document.getElementById('sidebarFaqChatbot');
    const faqTbank = document.getElementById('sidebarFaqTbank');
    const faqBq = document.getElementById('sidebarFaqBq');
    if (!items.length || !panes.length) return;

    function activate(name) {
      items.forEach((it) => it.classList.toggle('active', it.dataset.tab === name));
      panes.forEach((p) => p.classList.toggle('active', p.id === 'tab-' + name));
      
      if (faqTips) faqTips.hidden = name !== 'tips';
      if (faqChatbot) faqChatbot.hidden = name !== 'chatbot';
      if (faqTbank) faqTbank.hidden = name !== 'tbank';
      if (faqBq) faqBq.hidden = name !== 'bq';
      
      document.querySelectorAll('.sidebar-faq').forEach(faq => {
        if (faq.open) faq.open = false;
      });

      if (name === 'pricing' && typeof window.__syncPricingFromSidebar === 'function') {
        window.__syncPricingFromSidebar();
      }
    }

    items.forEach((it) => {
      it.addEventListener('click', (e) => {
        if (!it.dataset.tab) return;
        // Предотвращаем клик, если это .sidebar-deal-header и кликнули на ссылку (на будущее)
        if (e.target.closest('a')) return;
        
        activate(it.dataset.tab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.querySelectorAll('[data-tab-link]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        activate(link.dataset.tabLink);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    if (faqTips) faqTips.hidden = true;
    if (faqChatbot) faqChatbot.hidden = true;
    if (faqTbank) faqTbank.hidden = true;
    if (faqBq) faqBq.hidden = true;
  })();

  if (yclientsId) {
    document.getElementById('id-value').textContent = yclientsId;

    const idLink = document.getElementById('yclients-id-display');
    if (idLink) {
      idLink.href = `https://yclients.com/dashboard/${yclientsId}`;
    }

    const links = document.querySelectorAll('a[data-yclients-link]');
    links.forEach((link) => {
      let href = link.getAttribute('href');
      if (href) {
        href = href.replace(/\[ID-YCLIENTS\]/g, yclientsId);
        href = href.replace(/\[ID\]/g, yclientsId);
        href = href.replace(/\[today\]/g, today);
        link.setAttribute('href', href);
      }
    });
  }

  // Перехватываем «Лояльность» делегированно в capture-фазе.
  // Так обработчик срабатывает даже если разметка ссылки была перестроена
  // или на label/ссылку добавлены другие обработчики.
  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : event.target?.parentElement;
    const link = target?.closest('a');
    if (!link) return;

    const label = link.closest('label');
    if (!label?.querySelector('input[name="mod_loyal"]')) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openNetworkLoyaltyTabs();
  }, true);

  const faqLink = document.getElementById('faqLink');
  if (faqLink) {
    faqLink.addEventListener('click', function (e) {
      e.preventDefault();
      openTab('https://support.yclients.ru/563--chaevye-dlya-sotrudnikov', false);
    });
  }

  const faqGuideLink = document.getElementById('faqGuideLink');
  if (faqGuideLink) {
    faqGuideLink.addEventListener('click', function (e) {
      e.preventDefault();
      openTab('https://support.yclients.ru/562', false);
    });
  }

  const faqWikiLink = document.getElementById('faqWikiLink');
  if (faqWikiLink) {
    faqWikiLink.addEventListener('click', function (e) {
      e.preventDefault();
      openTab('https://wiki.yandex.ru/commercial-department/otdelposoprovozhdenijuklientov/reglament-prodazhi-i-peredachi-platnyx-integracijj/produkt-wahelp-i-bjuti-bot/', false);
    });
  }

  if (dealParam || categoryParam || cityParam) {
    const el = document.getElementById('deal-name');
    if (el) {
      el.innerHTML = '';

      if (dealParam) {
        const s = document.createElement('span');
        s.className = 'deal-name__title';
        s.textContent = dealParam;
        el.appendChild(s);
      }

      const tail = [];
      if (categoryParam) tail.push(categoryParam);
      if (cityParam) tail.push(cityParam);
      if (tail.length) {
        const t = document.createTextNode((dealParam ? ', ' : '') + tail.join(', '));
        el.appendChild(t);
      }
    }
  }

  const statusDiv = document.getElementById('status-summary');
  if (statusDiv && (activeParam || sleepingParam || licenseParam)) {
    let statusText = '';

    if (activeParam && sleepingParam) {
      const isActive = activeParam === 'Да';
      const isSleeping = sleepingParam === 'Да';

      if (isActive && !isSleeping) statusText = 'Лицензия оплачена, активность есть.';
      else if (!isActive && !isSleeping) statusText = 'Не оплатили, активность есть.';
      else if (!isActive && isSleeping) statusText = 'Не оплатили, нет активности.';
      else if (isActive && isSleeping) statusText = 'Лицензия оплачена, нет активности.';
    }

    const tail = [];
    if (licenseParam) tail.push(`Лицензия до: ${licenseParam.slice(0, 10)}`);
    if (regdateParam) tail.push(`первая оплата: ${regdateParam}`);

    const parts = [];
    if (statusText) parts.push(statusText);
    if (tail.length) parts.push(tail.join(', '));

    statusDiv.textContent = parts.join(' ');
  }

  if (ownerParam || phoneParam) {
    const ownerInfo = document.getElementById('owner-info');
    if (ownerInfo) {
      ownerInfo.textContent = '';

      if (ownerParam) {
        ownerInfo.appendChild(document.createTextNode(ownerParam));
      }

      if (phoneParam) {
        if (ownerParam) ownerInfo.appendChild(document.createTextNode(', '));

        const phoneWrap = document.createElement('span');
        phoneWrap.className = 'owner-phone-wrap';
        phoneWrap.appendChild(document.createTextNode(phoneParam));

        const COPY_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
        const CHECK_ICON = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'owner-phone-copy';
        copyBtn.title = 'Скопировать телефон';
        copyBtn.setAttribute('aria-label', 'Скопировать телефон');
        copyBtn.innerHTML = COPY_ICON;

        copyBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const phone = phoneParam;

          const showOk = () => {
            copyBtn.classList.add('is-copied');
            copyBtn.innerHTML = CHECK_ICON;
            setTimeout(() => {
              copyBtn.classList.remove('is-copied');
              copyBtn.innerHTML = COPY_ICON;
            }, 900);
          };

          copyToClipboard(phone).then(showOk).catch(() => {
            const ta = document.createElement('textarea');
            ta.value = phone;
            ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
            document.body.removeChild(ta);
            showOk();
          });
        });

        phoneWrap.appendChild(copyBtn);
        ownerInfo.appendChild(phoneWrap);
      }
    }
  }

  if (cityParam || tzParam) {
    const el = document.getElementById('city-tz-display');
    if (el) {
      let text = '';
      if (cityParam) text += cityParam;
      if (tzParam) text += (text ? ', ' : '') + tzParam;
      el.textContent = text;
    }
  }

  const openAllBtn = document.getElementById('openAllBtn');
  if (openAllBtn) {
    openAllBtn.addEventListener('click', function () {
      if (!yclientsId) return;

      const urls = [
        `https://yclients.com/work_schedule/${yclientsId}`,
        `https://yclients.com/timetable/${yclientsId}`,
        `https://yclients.com/clients/${yclientsId}`,
        `https://yclients.com/analytics/report/${yclientsId}`,
        `https://yclients.com/dashboard/export_report/${yclientsId}?start_date=01.01.2000`,
        `https://yclients.com/finances/transactions/list/${yclientsId}?start_date=01.01.2000`,
        `https://yclients.com/salary_params/list/${yclientsId}`,
        `https://yclients.com/goods/list/${yclientsId}`,
        `https://yclients.com/dashboard/${yclientsId}`,
        `https://yclients.com/appstore/${yclientsId}/applications/installed`
      ];

      urls.forEach((u) => openTab(u, false));
    });
  }

  const resultBox = document.getElementById('resultBox');
  const resultText = document.getElementById('resultText');

  function getAutoText(id) {
    const el = document.getElementById(id);
    return el ? el.textContent.trim() : '';
  }

  function getModuleName(checkbox) {
    const label = checkbox.closest('label');
    if (!label) return checkbox.name;

    const link = label.querySelector('a');
    if (link) return link.textContent.trim();

    return label.textContent.trim();
  }

  function copyToClipboard(text) {
    return navigator.clipboard.writeText(text);
  }

  function buildQ7Lines() {
    const lines = [];

    const siteEl = document.querySelector('input[name="q7_site"]');
    const siteWidgetEl = document.querySelector('input[name="q7_site_widget"]');
    const site = siteEl?.value.trim() || '';
    const siteWidget = !!siteWidgetEl?.checked;

    if (site && siteWidget) {
      lines.push(`Сайт: ${site}, онлайн запись с сайта есть.`);
    } else if (site && !siteWidget) {
      lines.push(`Сайт есть: ${site}, но нашей онлайн записи с сайта нет. Почему?`);
    } else if (!site && siteWidget) {
      lines.push(`Сайт не нашёл, но онлайн запись с сайта есть.`);
    } else {
      lines.push(`Сайта нет, онлайн записи с сайта нет.`);
    }

    const vkEl = document.querySelector('input[name="q7_vk"]');
    const vkWidgetEl = document.querySelector('input[name="q7_vk_widget"]');
    const vk = vkEl?.value.trim() || '';
    const vkWidget = !!vkWidgetEl?.checked;

    if (vk && vkWidget) {
      lines.push(`Страница в ВК есть: ${vk}, наш виджет для ОЗ установлен`);
    } else if (vk && !vkWidget) {
      lines.push(`Страница в ВК есть: ${vk}, но там нет нашего виджета для ОЗ. Почему?`);
    } else if (!vk && vkWidget) {
      lines.push(`Страницу в ВК не найти, но интеграция для ОЗ из ВК установлена. Всё ли работает корректно?`);
    } else {
      lines.push(`Страницу в ВК не найти, интеграция для ОЗ из ВК не установлена. Используете ли соцсети?`);
    }

    const socialEl = document.querySelector('input[name="q7_social"]');
    const social = socialEl?.value.trim() || '(не указано)';
    lines.push(`Другие соцсети: ${social}`);

    const yandexEl = document.querySelector('input[name="q7_yandex"]');
    const yandexWidgetEl = document.querySelector('input[name="q7_yandex_widget"]');
    const yandex = yandexEl?.value.trim() || '';
    const yandexWidget = !!yandexWidgetEl?.checked;

    if (yandex && yandexWidget) {
      lines.push(`Есть ОЗ с Яндекс.Карт: ${yandex}.`);
    } else if (yandex && !yandexWidget) {
      lines.push(`Есть карточка компании на Яндекс.Картах: ${yandex}, но нет нашей кнопки ОЗ. Давайте бесплатно подключим?`);
    } else if (!yandex && yandexWidget) {
      lines.push(`Не найдена карточка компании на Яндекс.Картах, но установлена интеграция. Всё ли работает корректно?`);
    } else {
      lines.push(`Не найдена карточка компании на Яндекс.Картах, есть ли она?`);
    }

    const gisEl = document.querySelector('input[name="q7_2gis"]');
    const gisWidgetEl = document.querySelector('input[name="q7_2gis_widget"]');
    const gis = gisEl?.value.trim() || '';
    const gisWidget = !!gisWidgetEl?.checked;

    if (gis && gisWidget) {
      lines.push(`Есть ОЗ с 2ГИС: ${gis}.`);
    } else if (gis && !gisWidget) {
      lines.push(`Есть карточка компании на 2ГИС: ${gis}, но нет нашей кнопки ОЗ. Давайте бесплатно подключим?`);
    } else if (!gis && gisWidget) {
      lines.push(`Не найдена карточка компании на 2ГИС, но установлена интеграция. Всё ли работает корректно?`);
    } else {
      lines.push(`Не найдена карточка компании на 2ГИС, есть ли она?`);
    }

    lines.push('');

    const ozEl = document.querySelector('textarea[name="q7_oz"]');
    const oz = ozEl?.value.trim() || '';
    if (oz) {
      lines.push(`ОЗ: ${oz}`);
    }

    return lines;
  }

  function buildPitchLines() {
    const tbank = !!document.querySelector('input[name="pitch_tbank"]')?.checked;
    const chatbot = !!document.querySelector('input[name="pitch_chatbot"]')?.checked;
    const tips = !!document.querySelector('input[name="pitch_tips"]')?.checked;

    const lines = [
      tbank ? 'Т-Банк подключен.' : 'Т-Банк не подключен.',
      chatbot ? 'Чат-бот подключен.' : 'Чат-бот не подключен.',
      tips ? 'Чаевые подключены.' : 'безналичные чаевые не используют.'
    ];

    tipsConnectedMasters.forEach(({ name, phone }) => {
      lines.push(`Чаевые подключили в звонке для: ${name}, телефон: ${phone}`);
    });

    return lines;
  }

  function buildSummary() {
    const lines = [];

    const headerParts = [];
    if (dealParam) headerParts.push(`«${dealParam}»`);
    if (categoryParam) headerParts.push(categoryParam);
    if (cityParam) headerParts.push(cityParam);
    if (tzParam) headerParts.push(tzParam);

    let discountText = '';
    if (discountSelect) {
      if (discountSelect.value === 'custom') {
        discountText = discountCustom ? discountCustom.value.trim() : '';
      } else if (discountSelect.value) {
        discountText = discountSelect.value;
      }
    }
    if (discountText) {
      headerParts.push(`Скидка: ${discountText}`);
    }

    if (headerParts.length) lines.push(headerParts.join(', '));

    const q1 = document.querySelector('input[name="q1"]');
    const q1Value = q1?.value.trim() || '';

    const q1AutoRaw = getAutoText('status-summary');
    const q1AutoClean = q1AutoRaw
      .replace(/[\s,]*первая оплата:\s*\S+/i, '')
      .replace(/[\s,]*Лицензия до:\s*\S+/i, '')
      .trim()
      .replace(/\.+$/, '');

    const line2Parts = [];
    if (q1Value) line2Parts.push(q1Value);
    else if (q1AutoClean) line2Parts.push(q1AutoClean);
    if (licenseParam) line2Parts.push(`Лицензия до: ${licenseParam.slice(0, 10)}`);

    if (line2Parts.length) lines.push(line2Parts.join(', '));

    const q2 = document.querySelector('textarea[name="q2"]');
    lines.push(`Представитель: ${q2?.value.trim() || '(не указано)'}`);

    lines.push('');

    const q3 = document.querySelector('textarea[name="q3"]');
    lines.push(`При подключении хотели: ${q3?.value.trim() || '(не указано)'}`);

    const q4 = document.querySelector('textarea[name="q4"]');
    lines.push(`Что было на этапе внедрения: ${q4?.value.trim() || '(не указано)'}`);

    lines.push('');

    const modCheckboxes = document.querySelectorAll('input[name^="mod_"]');
    const checkedModules = [];
    const uncheckedModules = [];

    modCheckboxes.forEach((cb) => {
      const name = getModuleName(cb);
      if (cb.checked) checkedModules.push(name);
      else uncheckedModules.push(name);
    });

    lines.push(`Используют модули: ${checkedModules.length ? checkedModules.join(', ') : '(не выбрано)'}`);
    lines.push(`Не используют модули: ${uncheckedModules.length ? uncheckedModules.join(', ') : '(все отмечены)'}`);

    buildPitchLines().forEach((l) => lines.push(l));

    const q5Diff = document.querySelector('textarea[name="q5_diff"]');
    lines.push(`Как на самом деле сейчас работают: ${q5Diff?.value.trim() || '(не указано)'}`);

    lines.push('');

    const q6TariffEl = document.querySelector('select[name="q6_tariff"]');
    const q6SeatsEl = document.querySelector('input[name="q6_seats"]');
    const q6TextEl = document.querySelector('textarea[name="q6"]');

    const q6Tariff = q6TariffEl && typeof q6TariffEl.value === 'string' ? q6TariffEl.value : '';
    const q6Seats = q6SeatsEl && typeof q6SeatsEl.value === 'string' ? q6SeatsEl.value.trim() : '';
    const q6Text = q6TextEl && typeof q6TextEl.value === 'string' ? q6TextEl.value.trim() : '';

    const tariffMap = {
      '1-2': 'Частный специалист (1-2 сотрудника)',
      '3-4': '3-4 сотрудника',
      '5-8': '5-8 сотрудников',
      '9-15': '9-15 сотрудников',
      '16-45': '16-45 сотрудников',
      '46+': 'безлимит'
    };

    if (q6Tariff && Object.prototype.hasOwnProperty.call(tariffMap, q6Tariff)) {
      const seatsText = q6Seats || '(не указано)';
      lines.push(`Действующий тариф: ${tariffMap[q6Tariff]}, сейчас работают: ${seatsText}`);
    } else if (q6Seats) {
      lines.push(`Занято мест в лицензии: ${q6Seats}`);
    }

    if (q6Text) lines.push(q6Text);

    buildQ7Lines().forEach((l) => lines.push(l));

    const q8 = document.querySelector('textarea[name="q8"]');
    const q8Value = q8?.value.trim() || '(не указано)';
    lines.push(`Обращения в техподдержку, сопровождение или финтех: ${q8Value}`);

    lines.push('');

    const k1 = document.querySelector('textarea[name="k1"]');
    const k2 = document.querySelector('textarea[name="k2"]');
    const k3 = document.querySelector('textarea[name="k3"]');
    lines.push('Крючки:');
    lines.push(`   1) ${k1?.value.trim() || '(не указано)'}`);
    lines.push(`   2) ${k2?.value.trim() || '(не указано)'}`);
    lines.push(`   3) ${k3?.value.trim() || '(не указано)'}`);

    return lines.join('\n');
  }

  const summaryBtn = document.getElementById('summaryBtn');
  if (summaryBtn) {
    summaryBtn.addEventListener('click', function () {
      let summary;
      try {
        summary = buildSummary();
      } catch (err) {
        console.error('Детальная ошибка в buildSummary:', err);
        alert('Ошибка при формировании резюме: ' + err.message + '\nПроверьте консоль (F12) для подробностей.');
        return;
      }

      resultText.value = summary;
      resultBox.style.display = 'block';

      copyToClipboard(summary).catch(() => {
        resultText.select();
        try {
          document.execCommand('copy');
        } catch (e) {
          alert('Не удалось скопировать текст. Скопируйте его вручную.');
        }
      });

      resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  const copyBtn = document.getElementById('copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      const text = resultText.value;
      if (!text) return;

      copyToClipboard(text)
        .then(() => {
          copyBtn.classList.add('is-copied');
          const orig = copyBtn.textContent;
          copyBtn.textContent = '✓ Скопировано';
          setTimeout(() => {
            copyBtn.classList.remove('is-copied');
            copyBtn.textContent = orig;
          }, 1200);
        })
        .catch(() => {
          resultText.select();
          try {
            document.execCommand('copy');
            copyBtn.classList.add('is-copied');
            const orig = copyBtn.textContent;
            copyBtn.textContent = '✓ Скопировано';
            setTimeout(() => {
              copyBtn.classList.remove('is-copied');
              copyBtn.textContent = orig;
            }, 1200);
          } catch (e) {
            alert('Не удалось скопировать текст. Скопируйте его вручную.');
          }
        });
    });
  }

  (function initDrafts() {
    const STORAGE_KEY = 'auditDrafts';
    const DRAFT_KEY = yclientsId
      ? String(yclientsId)
      : (dealParam ? 'deal:' + dealParam : 'unknown');

    let bag = { version: 1, updatedAt: null, drafts: {} };
    let saveTimer = null;

    function storageGet(key) {
      return new Promise((resolve) => {
        try { chrome.storage.local.get(key, (r) => resolve(r ? r[key] : null)); }
        catch (e) { resolve(null); }
      });
    }

    function storageSet(obj) {
      return new Promise((resolve) => {
        try { chrome.storage.local.set(obj, () => resolve(!chrome.runtime.lastError)); }
        catch (e) { resolve(false); }
      });
    }

    function collectFields() {
      const form = document.getElementById('auditForm');
      if (!form) return {};
      const out = {};
      Array.from(form.elements).forEach((el) => {
        if (!el.name) return;
        if (el.type === 'checkbox') out[el.name] = !!el.checked;
        else if (el.type === 'radio') {
          if (el.checked) out[el.name] = el.value;
        }
        else out[el.name] = el.value;
      });
      return out;
    }

    function applyFields(fields) {
      const form = document.getElementById('auditForm');
      if (!form || !fields) return;
      Array.from(form.elements).forEach((el) => {
        if (!el.name || !Object.prototype.hasOwnProperty.call(fields, el.name)) return;
        const v = fields[el.name];
        if (el.type === 'checkbox') el.checked = !!v;
        else if (el.type === 'radio') el.checked = (el.value === v);
        else el.value = v == null ? '' : String(v);
      });
    }

    async function loadBag() {
      const stored = await storageGet(STORAGE_KEY);
      if (stored && typeof stored === 'object' && stored.drafts && typeof stored.drafts === 'object') {
        bag = stored;
      } else {
        bag = { version: 1, updatedAt: null, drafts: {} };
      }
      return bag;
    }

    async function persistBag() {
      bag.updatedAt = new Date().toISOString();
      return await storageSet({ [STORAGE_KEY]: bag });
    }

    async function saveCurrentDraft() {
      clearTimeout(saveTimer);
      saveTimer = null;
      bag.drafts[DRAFT_KEY] = {
        updatedAt: new Date().toISOString(),
        id: yclientsId || null,
        deal: dealParam || null,
        fields: collectFields(),
        tipsConnectedMasters: tipsConnectedMasters.map(m => ({ name: m.name, phone: m.phone || '' }))
      };
      await persistBag();
    }

    function scheduleSave() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(saveCurrentDraft, 600);
    }

    window.__auditSaveDraft = saveCurrentDraft;

    (async function boot() {
      await loadBag();
      const d = bag.drafts[DRAFT_KEY];
      if (d && d.fields) {
        applyFields(d.fields);
        const savedRadio = d.fields.q10_ok || 'yes';
        const radioYes = document.querySelector('input[name="q10_ok"][value="yes"]');
        const radioNo = document.querySelector('input[name="q10_ok"][value="no"]');
        if (savedRadio === 'no' && radioNo) {
          radioNo.checked = true;
          radioNo.dispatchEvent(new Event('change', { bubbles: true }));
          if (d.fields.q10_select) {
            const sel = document.getElementById('q10_select');
            if (sel) {
              sel.value = d.fields.q10_select;
              sel.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }
        } else if (radioYes) {
          radioYes.checked = true;
          radioYes.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      
      if (typeof window.__renderRecordSources === 'function') window.__renderRecordSources();

      if (implResumeParam) {
        const q4 = document.querySelector('textarea[name="q4"]');
        if (q4 && !q4.value.trim()) {
          q4.value = implResumeParam;
          q4.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }

      if (typeof updateDiscountUI === 'function') updateDiscountUI();
      if (d && Array.isArray(d.tipsConnectedMasters)) {
        tipsConnectedMasters.length = 0;
        d.tipsConnectedMasters.forEach(m => {
          if (m && m.name) tipsConnectedMasters.push({ name: m.name, phone: m.phone || '' });
        });
      }

      const form = document.getElementById('auditForm');
      if (form) {
        form.addEventListener('input', scheduleSave, true);
        form.addEventListener('change', scheduleSave, true);
        window.addEventListener('beforeunload', () => {
          if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
          saveCurrentDraft();
        });
      }
    })();
  })();

  const implBtn = document.getElementById('implBtn');
  if (implBtn) {
    implBtn.addEventListener('click', async () => {
      if (!yclientsId) {
        alert('ID YCLIENTS не найден — не удалось построить ссылку.');
        return;
      }

      const originalText = implBtn.textContent;
      implBtn.textContent = 'Загрузка...';
      implBtn.disabled = true;
      implBtn.style.opacity = '0.7';

      try {
        const data = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage({ type: 'fetch-implementation', id: yclientsId }, (resp) => {
            if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
            if (!resp || !resp.ok) return reject(new Error(resp?.error || 'Ошибка получения данных'));
            resolve(resp.data);
          });
        });

        if (data) {
          const q4 = document.querySelector('textarea[name="q4"]');
          if (q4) {
            const onlyDate = (v) => {
              const s = String(v || '').trim();
              const m = s.match(/\d{1,2}\.\d{1,2}\.\d{2,4}/);
              if (m) return m[0];
              if (s.includes('не был переведён') || s === '') return '—';
              return s;
            };

            const implLines = [
              `Статус внедрения: ${data.status || '—'}, ${data.manager || '—'}`,
              `с ${onlyDate(data.startDate)} по ${onlyDate(data.endDate)}`
            ];
            const newText = implLines.join('\n');
            
            const currentText = q4.value.trim();
            if (!currentText.includes(newText)) {
              if (currentText) {
                q4.value = currentText + '\n\n' + newText;
              } else {
                q4.value = newText;
              }
              q4.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
        } else {
          alert('Не удалось найти информацию о "Внедрении".');
        }
      } catch (err) {
        alert('Ошибка: ' + err.message);
      } finally {
        implBtn.textContent = originalText;
        implBtn.disabled = false;
        implBtn.style.opacity = '';
      }
    });
  }

  const yandexSearchBtn = document.getElementById('yandexSearchBtn');
  if (yandexSearchBtn) {
    yandexSearchBtn.addEventListener('click', async () => {
      if (!yclientsId) {
        alert('ID YCLIENTS не найден — не удалось построить ссылку.');
        return;
      }

      const originalText = yandexSearchBtn.textContent;
      yandexSearchBtn.textContent = 'Загрузка...';
      yandexSearchBtn.disabled = true;

      let address = '';
      try {
        const resp = await new Promise((resolve, reject) => {
          chrome.runtime.sendMessage(
            { type: 'fetch-address', id: yclientsId },
            (r) => {
              if (chrome.runtime.lastError) {
                return reject(new Error(chrome.runtime.lastError.message));
              }
              if (!r || !r.ok) {
                return reject(new Error((r && r.error) || 'Ошибка получения адреса'));
              }
              resolve(r);
            }
          );
        });
        address = (resp.address || '').trim();
      } catch (e) {
        console.warn('[Yandex] не удалось получить адрес:', e);
      } finally {
        yandexSearchBtn.textContent = originalText;
        yandexSearchBtn.disabled = false;
      }

      const queryParts = [];
      if (dealParam) queryParts.push(dealParam);
      if (categoryParam) queryParts.push(categoryParam);
      if (cityParam) queryParts.push(cityParam);
      if (address) queryParts.push(address);

      const query = queryParts.join(', ');

      if (!query) {
        alert('Нет данных для поиска (ни названия сделки, ни адреса).');
        return;
      }

      const url = 'https://ya.ru/search/?text=' + encodeURIComponent(query);
      openTab(url, false);
    });
  }

  const eddySearchBtn = document.getElementById('eddySearchBtn');
  const eddyPhoneInput = document.getElementById('eddyPhoneInput');

  if (eddySearchBtn && eddyPhoneInput) {
    eddySearchBtn.addEventListener('click', () => {
      const rawPhone = eddyPhoneInput.value.trim();
      if (!rawPhone) {
        alert('Введите номер телефона для поиска в Эдди');
        eddyPhoneInput.focus();
        return;
      }

      const phone = rawPhone.replace(/\D/g, '');
      if (!phone) {
        alert('Введите корректный номер телефона');
        return;
      }

      const searchUrl = `https://yclients.helpdeskeddy.com/ru/ticket/list/filter/id/search/page/1?search=${phone}`;
      openTab(searchUrl, true);
    });

    eddyPhoneInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        eddySearchBtn.click();
      }
    });
  }

  (function initRequestForm() {
    const btn = document.getElementById('requestBtn');
    const copyBtn = document.getElementById('reqCopyBtn');
    const resultBox = document.getElementById('reqResultBox');
    const resultText = document.getElementById('reqResultText');
    const reqId = document.getElementById('reqId');
    if (!btn || !resultBox || !resultText) return;

    if (reqId) reqId.value = yclientsId || '';

    function val(id) {
      const el = document.getElementById(id);
      return el ? el.value.trim() : '';
    }

    function buildRequest() {
      const task     = '[задача]';
      const service  = '[сервис / не использует бот]';
      const interest = '[возврат клиентов / повторная запись / отзывы / рассылки / другое]';
      const date     = val('reqDate')    || '[дата]';
      const time     = val('reqTime')    || '[время]';
      const name     = val('reqName')    || ownerFirstName || '[имя]';
      const context  = val('reqContext') || '[кратко]';
      const phone    = val('reqPhone');

      let text =
        `Клиент рассматривает автоматизацию ${task}. ` +
        `Сейчас использует ${service}. ` +
        `Основной интерес: ${interest}. ` +
        `Просьба связаться ${date} в интервале ${time}. ` +
        `Контактное лицо: ${name}. ` +
        `Дополнительный контекст: ${context}.`;

      if (phone) text += `\n\nТелефон: ${phone}`;
      if (yclientsId) text += `\nID филиала: ${yclientsId}`;

      return text;
    }

    btn.addEventListener('click', () => {
      resultText.value = buildRequest();
      resultBox.style.display = 'block';
      copyToClipboard(resultText.value).catch(() => {
        resultText.select();
        try { document.execCommand('copy'); } catch (_) {}
      });
      resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (!resultText.value) return;
        copyToClipboard(resultText.value)
          .then(() => {
            copyBtn.classList.add('is-copied');
            const orig = copyBtn.textContent;
            copyBtn.textContent = '✓ Скопировано';
            setTimeout(() => {
              copyBtn.classList.remove('is-copied');
              copyBtn.textContent = orig;
            }, 1200);
          })
          .catch(() => {
            resultText.select();
            try {
              document.execCommand('copy');
              copyBtn.classList.add('is-copied');
              const orig = copyBtn.textContent;
              copyBtn.textContent = '✓ Скопировано';
              setTimeout(() => {
                copyBtn.classList.remove('is-copied');
                copyBtn.textContent = orig;
              }, 1200);
            } catch (_) {}
          });
      });
    }
  })();

  (function initTipsMaster() {
    const addBtn = document.getElementById('tipsMasterAddBtn');
    const input = document.getElementById('tipsMasterInput');
    const phoneInput = document.getElementById('tipsMasterPhone');
    const feedback = document.getElementById('tipsMasterFeedback');
    const box = document.getElementById('resultBox');
    const text = document.getElementById('resultText');
    if (!addBtn || !input) return;

    function showFeedback(msg, ok) {
      if (!feedback) return;
      feedback.textContent = msg;
      feedback.style.color = ok ? '#16a34a' : '#b91c1c';
      feedback.style.display = 'block';
      setTimeout(() => { feedback.style.display = 'none'; }, 3000);
    }

    addBtn.addEventListener('click', () => {
      const name = input.value.trim();
      if (!name) { showFeedback('Введите имя мастера', false); return; }

      const phone = phoneInput ? phoneInput.value.replace(/\D/g, '') : '';

      const already = tipsConnectedMasters.some(m => m.name === name && m.phone === phone);
      if (already) {
        showFeedback('Этот мастер уже добавлен в резюме', false);
        return;
      }

      tipsConnectedMasters.push({ name, phone });

      let summary;
      try { summary = buildSummary(); }
      catch (err) { console.error(err); showFeedback('Ошибка формирования резюме', false); return; }

      if (text) text.value = summary;
      if (box) box.style.display = 'block';

      copyToClipboard(summary).catch(() => {
        if (text) { text.select(); try { document.execCommand('copy'); } catch (_) {} }
      });

      if (typeof window.__auditSaveDraft === 'function') window.__auditSaveDraft();

      showFeedback(`Добавлено: ${name}. Резюме обновлено и скопировано.`, true);
      input.value = '';
      if (phoneInput) phoneInput.value = '';
      if (box) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  })();

  const tipsCheckSmsBtn = document.getElementById('tipsCheckSmsBtn');
  const tipsMasterPhoneEl = document.getElementById('tipsMasterPhone');
  if (tipsCheckSmsBtn && tipsMasterPhoneEl) {
    tipsCheckSmsBtn.addEventListener('click', () => {
      if (!yclientsId) {
        alert('ID YCLIENTS не найден — не удалось построить ссылку.');
        return;
      }

      const phone = (tipsMasterPhoneEl.value || '').replace(/\D/g, '');
      if (!phone) {
        alert('Введите номер телефона мастера');
        tipsMasterPhoneEl.focus();
        return;
      }

      const url = `https://yclients.com/supermod/sms/?start_date=04.11.2000&type=-1&status=0&phone=${phone}&salon_id=${yclientsId}`;
      openTab(url, false);
    });

    tipsMasterPhoneEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        tipsCheckSmsBtn.click();
      }
    });
  }

  (function initSourcesChart() {
    const btn = document.getElementById('checkSourcesBtn');
    const resultBox = document.getElementById('recordsResult');
    const savedResult = document.getElementById('q5_sources_result');
    if (!btn || !resultBox || !savedResult) return;

    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[ch]));
    }

    function renderResult(data) {
      if (!data || typeof data !== 'object') {
        resultBox.hidden = true;
        resultBox.innerHTML = '';
        return;
      }

      const counts = data.counts && typeof data.counts === 'object' ? data.counts : {};
      const total = Number(data.total) || 0;
      if (!total) {
        resultBox.innerHTML = '<div class="records-result-title">Источники записей</div><div class="records-result-empty">Нет данных для отображения</div><div class="records-result-total">Всего проанализировано записей: 0</div>';
        resultBox.hidden = false;
        return;
      }

      const sorted = Object.entries(counts).sort((a, b) => Number(b[1]) - Number(a[1]));
      let html = '<div class="records-result-title">Источники записей</div>';
      sorted.forEach(([source, rawCount], index) => {
        const count = Number(rawCount) || 0;
        const percent = Math.max(0, Math.min(100, (count / total) * 100));
        const color = colors[index % colors.length];
        html += `<div class="records-result-row"><div class="records-result-label"><span>${escapeHtml(source)}</span><span>${count} шт. (${percent.toFixed(1)}%)</span></div><div class="records-result-bar-wrap"><div class="records-result-bar" style="width:${percent}%;background:${color};"></div></div></div>`;
      });
      html += `<div class="records-result-total">Всего проанализировано записей: ${total}</div>`;
      resultBox.innerHTML = html;
      resultBox.hidden = false;
    }

    window.__renderRecordSources = () => {
      try {
        const data = JSON.parse(savedResult.value || 'null');
        renderResult(data);
      } catch (e) {
        renderResult(null);
      }
    };

    // Восстановление на случай, если черновик уже успел загрузиться.
    window.__renderRecordSources();

    btn.addEventListener('click', () => {
      if (!yclientsId) {
        alert('ID YCLIENTS не найден — не удалось построить ссылку.');
        return;
      }

      const now = new Date();
      const dd = String(now.getDate()).padStart(2, '0');
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const yyyy = now.getFullYear();
      const todayRu = `${dd}.${mm}.${yyyy}`;

      const url = `https://yclients.ru/dashboard_records/${yclientsId}` +
        `?c_start_date=01.01.2020&c_end_date=${todayRu}` +
        `&start_date=01.01.2020&end_date=${todayRu}` +
        `&master_id=0&user_id=0&active=0&status=-2&client=&client_id=0` +
        `&service_category_id=0&online=0&paid_full=0&service_in_record=0` +
        `&page=1&editable_length=100`;

      const originalText = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Анализ...';

      chrome.runtime.sendMessage({ type: 'fetch-record-sources', url }, (resp) => {
        btn.disabled = false;
        btn.textContent = originalText;

        if (chrome.runtime.lastError || !resp || !resp.ok) {
          // Ошибка не должна стирать ранее сохранённый результат.
          alert(`Не удалось проверить источники записей: ${resp?.error || chrome.runtime.lastError?.message || 'ошибка загрузки данных'}`);
          return;
        }

        const data = resp.data || { counts: {}, total: 0 };
        const normalized = {
          counts: data.counts && typeof data.counts === 'object' ? data.counts : {},
          total: Number(data.total) || 0,
          checkedAt: new Date().toISOString()
        };

        savedResult.value = JSON.stringify(normalized);
        renderResult(normalized);
        savedResult.dispatchEvent(new Event('input', { bubbles: true }));
        if (typeof window.__auditSaveDraft === 'function') window.__auditSaveDraft();
      });
    });
  })();
  (function initPricingTab() {
    const container = document.getElementById('pricing-container');
    const promoBtns = document.querySelectorAll('.pricing-promo-btn');
    const customInput = document.getElementById('custom-promo-input');
    const paidKkmCheckbox = document.getElementById('paidKkmCheckbox');
    if (!container || !promoBtns.length) return;

    const DATA = [
      { name: '1–2 сотрудника (Частные специалисты)', key: '1-2', prices: { 4: 4440, 8: 7840, 12: 10560 } },
      { name: '3–4 сотрудника', key: '3-4', prices: { 4: 8000, 8: 14080, 12: 19200 } },
      { name: '5–8 сотрудников', key: '5-8', prices: { 4: 15120, 8: 26720, 12: 36360 } },
      { name: '9–15 сотрудников', key: '9-15', prices: { 4: 27200, 8: 48000, 12: 65280 } },
      { name: '16–45 сотрудников', key: '16-45', prices: { 4: 52040, 8: 91840, 12: 124800 } },
      { name: '46+ сотрудников (Безлимит)', key: '46+', prices: { 4: 75760, 8: 133680, 12: 181800 } }
    ];

    let currentPromo = 'none';
    let customPercent = 0;

    function parsePercent(value) {
      const match = String(value || '').replace(',', '.').match(/\d+(?:\.\d+)?/);
      return match ? Math.max(0, Math.min(99, Number(match[0]) || 0)) : 0;
    }

    function syncFromSidebar() {
      const val = discountSelect ? discountSelect.value : '';
      if (val === 'START_AKK') currentPromo = 'START_AKK';
      else if (val === 'CARE25%') currentPromo = 'CARE25';
      else if (val === 'CARE35') currentPromo = 'CARE35';
      else if (val === 'AKK_FIRST40') currentPromo = 'AKK_FIRST40';
      else if (val === 'custom') {
        currentPromo = 'custom';
        customPercent = parsePercent(discountCustom && discountCustom.value);
        if (customInput) customInput.value = customPercent || '';
      } else currentPromo = 'none';
      if (currentPromo !== 'custom') {
        if (customInput) customInput.value = '';
        if (discountCustom) discountCustom.value = '';
      }
      renderPricing();
    }

    function formatNumber(num) {
      return Math.round(num).toLocaleString('ru-RU');
    }

    function calculateDiscount(basePrice, duration, tierKey) {
      let discountPercent = 0;
      if (currentPromo === 'CARE25') discountPercent = 25;
      else if (currentPromo === 'CARE35') discountPercent = 35;
      else if (currentPromo === 'AKK_FIRST40') discountPercent = 40;
      else if (currentPromo === 'START_AKK' && tierKey !== '1-2') {
        if (duration === 4) discountPercent = 8;
        if (duration === 8) discountPercent = 12;
        if (duration === 12) discountPercent = 20;
      } else if (currentPromo === 'custom') discountPercent = customPercent;

      const savings = basePrice * (discountPercent / 100);
      const final = basePrice - savings;
      const kkm = paidKkmCheckbox && paidKkmCheckbox.checked ? 1000 * duration : 0;
      const total = final + kkm;
      return { final, savings, kkm, total, monthly: total / duration, discountPercent };
    }

    function copyPricingToClipboard(text, btn) {
      copyToClipboard(text).then(() => {
        const originalHtml = btn.innerHTML;
        const isIconButton = btn.classList.contains('pricing-copy-icon');
        btn.classList.add('is-copied');
        if (isIconButton) {
          btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
          btn.setAttribute('aria-label', 'Скопировано');
          btn.title = 'Скопировано';
        } else btn.innerHTML = '✓ Скопировано';
        setTimeout(() => {
          btn.innerHTML = originalHtml;
          btn.classList.remove('is-copied');
          if (isIconButton) {
            btn.setAttribute('aria-label', 'Копировать тариф');
            btn.title = 'Копировать тариф';
          }
        }, 1600);
      });
    }

    function getDiscountHeading(tier) {
      if (currentPromo === 'START_AKK') return tier.key === '1-2' ? '' : 'Промокод START_AKK';
      if (currentPromo === 'CARE25') return 'Промокод CARE25%';
      if (currentPromo === 'CARE35') return 'Промокод CARE35%';
      if (currentPromo === 'AKK_FIRST40') return 'Промокод AKK_FIRST40';
      if (currentPromo === 'custom' && customPercent > 0) return 'С учетом скидки в ' + customPercent + '%';
      return '';
    }

    function buildCopyText(tier, duration, calc, base, includeTierName, includeDiscountHeading = true) {
      const baseStr = formatNumber(base) + ' ₽';
      const finalStr = formatNumber(calc.final) + ' ₽';
      const totalStr = formatNumber(calc.total) + ' ₽';
      const monthlyStr = formatNumber(calc.final / duration) + ' ₽/мес.';
      let line = ' — ' + duration + ' мес. — ';
      if (calc.discountPercent > 0) line += baseStr + ' → ' + finalStr;
      else line += baseStr + ' (' + monthlyStr + ')';
      if (calc.kkm > 0) line += ' + ККМ ' + formatNumber(calc.kkm) + ' ₽';
      if (calc.kkm > 0 || calc.discountPercent > 0) line += ' = ' + totalStr;
      if (calc.savings > 0) line += ' (выгода ' + formatNumber(calc.savings) + ' ₽)';
      const parts = [];
      if (includeTierName) parts.push('Тариф ' + tier.name);
      if (includeDiscountHeading) {
        const heading = getDiscountHeading(tier);
        if (heading) parts.push(heading);
      }
      parts.push(line);
      return parts.join('\n');
    }

    function renderPricing() {
      container.innerHTML = '';
      promoBtns.forEach(b => b.classList.toggle('active', currentPromo !== 'custom' && b.dataset.promo === currentPromo));
      if (customInput) customInput.classList.toggle('active', currentPromo === 'custom');

      DATA.forEach(tier => {
        const heading = getDiscountHeading(tier);
        const copyLines = ['Тариф ' + tier.name];
        if (heading) copyLines.push(heading);
        [4, 8, 12].forEach(d => {
          const base = tier.prices[d];
          copyLines.push(buildCopyText(tier, d, calculateDiscount(base, d, tier.key), base, false, false));
        });
        const tierCopyText = copyLines.join('\n');

        let html = '<div class="pricing-card"><div class="pricing-card-title"><span>' + tier.name + '</span>' +
          '<button class="copy-btn btn-copy-all" data-copy="' + encodeURIComponent(tierCopyText) + '">Копировать всё</button></div>' +
          '<div style="overflow-x:auto;"><table class="pricing-table"><thead><tr>' +
          '<th>Срок</th><th>Лицензия без скидки</th><th>Лицензия со скидкой</th>' +
          (paidKkmCheckbox && paidKkmCheckbox.checked ? '<th>ККМ</th><th>Итого</th>' : '<th>Итого</th>') +
          '<th>В месяц</th><th>Выгода</th><th></th></tr></thead><tbody>';

        [4, 8, 12].forEach(d => {
          const base = tier.prices[d];
          const calc = calculateDiscount(base, d, tier.key);
          const baseStr = formatNumber(base) + ' ₽';
          const licenseStr = formatNumber(calc.final) + ' ₽';
          const kkmStr = formatNumber(calc.kkm) + ' ₽';
          const totalStr = formatNumber(calc.total) + ' ₽';
          const monthlyStr = formatNumber(calc.monthly) + ' ₽/мес';
          const savingsStr = calc.savings > 0 ? 'Экономия: ' + formatNumber(calc.savings) + ' ₽' : '—';
          const colLicensePrice = calc.discountPercent > 0
            ? '<span class="pricing-old">' + baseStr + '</span><span class="pricing-new discounted">' + licenseStr + '</span>'
            : '<span class="pricing-new">' + licenseStr + '</span>';
          const copyText = buildCopyText(tier, d, calc, base, true);

          html += '<tr><td><strong>' + d + ' мес.</strong></td>' +
            '<td><span class="pricing-new">' + baseStr + '</span></td><td>' + colLicensePrice + '</td>' +
            (paidKkmCheckbox && paidKkmCheckbox.checked
              ? '<td><span class="pricing-new">' + kkmStr + '</span><span class="pricing-monthly">1 000 ₽/мес.</span></td><td><span class="pricing-new">' + totalStr + '</span></td>'
              : '<td><span class="pricing-new">' + totalStr + '</span></td>') +
            '<td><span class="pricing-monthly">' + monthlyStr + '</span></td>' +
            '<td>' + (calc.savings > 0 ? '<span class="pricing-savings">' + savingsStr + '</span>' : '<span style="color:#cbd5e1">—</span>') + '</td>' +
            '<td><button type="button" class="copy-btn pricing-copy-icon btn-copy-row" data-copy="' + encodeURIComponent(copyText) + '" title="Копировать тариф" aria-label="Копировать тариф">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></svg></button></td></tr>';
        });
        html += '</tbody></table></div></div>';
        container.insertAdjacentHTML('beforeend', html);
      });

      container.querySelectorAll('.btn-copy-all, .btn-copy-row').forEach(btn => {
        btn.addEventListener('click', function() {
          copyPricingToClipboard(decodeURIComponent(this.dataset.copy), this);
        });
      });
    }

    function setPromoFromPricing(promo) {
      currentPromo = promo;
      if (discountSelect) {
        const map = { none: '', START_AKK: 'START_AKK', CARE25: 'CARE25%', CARE35: 'CARE35' };
        discountSelect.value = map[promo] ?? '';
        updateDiscountUI();
      }
      if (promo !== 'custom') {
        customPercent = 0;
        if (customInput) customInput.value = '';
        if (discountCustom) discountCustom.value = '';
      }
      renderPricing();
    }

    promoBtns.forEach(btn => btn.addEventListener('click', () => setPromoFromPricing(btn.dataset.promo)));

    if (customInput) {
      customInput.addEventListener('input', e => {
        const raw = e.target.value;
        if (raw === '') {
          currentPromo = 'none';
          customPercent = 0;
          if (discountSelect) discountSelect.value = '';
          if (discountCustom) discountCustom.value = '';
        } else {
          customPercent = Math.max(0, Math.min(99, parseInt(raw, 10) || 0));
          e.target.value = customPercent;
          currentPromo = 'custom';
          if (discountSelect) discountSelect.value = 'custom';
          if (discountCustom) discountCustom.value = customPercent + '%';
          updateDiscountUI();
        }
        renderPricing();
      });
    }

    if (discountCustom) {
      discountCustom.addEventListener('input', () => {
        customPercent = parsePercent(discountCustom.value);
        currentPromo = 'custom';
        if (discountSelect) discountSelect.value = 'custom';
        if (customInput) customInput.value = customPercent || '';
        updateDiscountUI();
        renderPricing();
      });
    }

    if (discountSelect) discountSelect.addEventListener('change', syncFromSidebar);
    if (paidKkmCheckbox) paidKkmCheckbox.addEventListener('change', renderPricing);

    window.__syncPricingFromSidebar = syncFromSidebar;
    syncFromSidebar();
  })();
  const mainEl = document.querySelector('.main');
  if (mainEl) {
    mainEl.addEventListener('click', (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;

      const a = e.target.closest('a');
      if (!a) return;
      if (a.dataset.tabLink) return;
      if (a.getAttribute('target') !== '_blank') return;

      const href = a.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(href)) return;

      e.preventDefault();
      e.stopPropagation();
      openTab(href, false);
    }, true);
  }
})();