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
  function getYclientsBranchId(){
    for(const field of document.querySelectorAll('.linked-form__field')){
      const label=field.querySelector('.linked-form__field__label'),input=field.querySelector('input.linked-form__cf'),id=input&&input.value.trim();
      if(label&&label.textContent.trim().toLowerCase()==='id yclients'&&/^\d+$/.test(id||'')&&id!=='0')return id;
    }return null;
  }
  const AUDIT_PANEL_SECTIONS=[
    {title:'График работы',url:id=>`https://yclients.com/work_schedule/${id}`,fields:[['radio','audit_schedule','all','Настроен у всех сотрудников'],['radio','audit_schedule','some','Настроен не у всех сотрудников'],['radio','audit_schedule','none','Не настроен']]},
    {title:'Аналитика',links:[['Аналитика',id=>`https://yclients.ru/analytics/report/${id}`],['Отчёты',id=>`https://yclients.ru/dashboard/export_report/${id}?start_date=28.11.2020`]],fields:[['checkbox','audit_analytics_reports','','Клиент формирует отчёты'],['checkbox','audit_analytics_export','','Обнаружена выгрузка клиентской базы']]},
    {title:'Склад',url:id=>`https://yclients.com/goods/list/${id}`,fields:[['checkbox','audit_stock_goods','','Заведены товары'],['checkbox','audit_stock_subscriptions','','Заведены абонементы'],['checkbox','audit_stock_certificates','','Заведены сертификаты']]},
    {title:'Журнал записи',url:id=>`https://yclients.com/timetable/${id}#main_date=${new Date().toLocaleDateString('ru-RU')}&mode=1`,fields:[['checkbox','audit_journal_entries','','В журнале есть записи'],['checkbox','audit_journal_arrivals','','Отмечают приход клиентов'],['checkbox','audit_journal_payments','','Проводят оплату визитов через систему']]},
    {title:'Финансы',url:id=>`https://yclients.com/finances/transactions/list/${id}?start_date=01.01.2000`,fields:[['checkbox','audit_finance_operations','','Фиксируются финансовые операции'],['checkbox','audit_finance_cash','','Принимается наличная оплата'],['checkbox','audit_finance_cashless','','Принимается безналичная оплата']]},
    {title:'Лояльность',url:id=>`https://yclients.com/dashboard/${id}`,fields:[['checkbox','audit_loyalty_cards','','Созданы карты лояльности'],['checkbox','audit_loyalty_certificates','','Созданы сертификаты'],['checkbox','audit_loyalty_subscriptions','','Созданы абонементы'],['checkbox','audit_loyalty_transactions','','Есть транзакции по программе лояльности']]},
    {title:'Клиентская база',url:id=>`https://yclients.ru/clients/${id}`,fields:[['radio','audit_client_base','small','Небольшая клиентская база'],['radio','audit_client_base','medium','Средняя клиентская база'],['radio','audit_client_base','large','Большая клиентская база']]},
    {title:'Расчёт заработной платы',url:id=>`https://yclients.com/salary_params/list/${id}`,fields:[['checkbox','audit_salary_rules','','Созданы правила расчёта заработной платы'],['checkbox','audit_salary_used','','Правила расчёта используются']]},
    {title:'Установленные интеграции',url:id=>`https://yclients.com/appstore/${id}/applications/installed`,fields:[['checkbox','audit_integration_maps','','Картографические сервисы'],['checkbox','audit_integration_bot','','Чат-бот'],['checkbox','audit_integration_vk','','ВКонтакте'],['checkbox','audit_integration_avito','','Авито'],['checkbox','audit_integration_kkm','','ККМ-Сервер'],['checkbox','audit_integration_yookassa','','ЮKassa']]}
  ];
  function sendAuditPanelMessage(message,callback){chrome.runtime.sendMessage(message,response=>callback&&callback(chrome.runtime.lastError?null:response||null));}
  let auditPanelBranchId=null;
  let auditPanelApplyDraft=null;
  let auditPanelStorageBound=false;
  function injectAuditCta(){
    if(!isDealPage())return;const elements=document.querySelector('#widgets_block .card-widgets__elements');if(!elements)return;
    const branchId=getYclientsBranchId(),existing=document.querySelector('#suna-audit-cta');
    if(existing&&existing.dataset.branchId===(branchId||''))return;existing?.remove();
    const block=document.createElement('div');block.id='suna-audit-cta';block.className='card-widgets__widget';block.dataset.branchId=branchId||'';
    const head=document.createElement('div');head.style.cssText='display:flex;align-items:center;min-height:48px;padding:0 12px;gap:8px;';
    const img=document.createElement('img');img.src=AUDIT_ICON_URL;img.alt='';img.width=20;img.height=20;img.style.cssText='width:20px;height:20px;object-fit:contain;margin-left:13px;';
    const open=document.createElement('button');open.type='button';open.textContent='Чек-лист аудита';open.style.cssText='flex:1;text-align:left;border:0;background:transparent;padding:0;font:inherit;font-size:15px;color:#8c9ea8;cursor:pointer;';
    const expand=document.createElement('button');expand.type='button';expand.innerHTML='<svg width="10" height="7" viewBox="0 0 10 7" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8.82812 0.148438L10 1.32031L5 6.32031L0 1.32031L1.17188 0.148438L5 3.97656L8.82812 0.148438Z" fill="currentColor"/></svg>';expand.title='Показать разделы блока 5';expand.style.cssText='display:inline-flex;align-items:center;justify-content:center;border:0;background:transparent;color:#8c9ea8;padding:8px;cursor:pointer;transition:transform 0.18s ease,color 0.15s;';
    const list=document.createElement('div');list.className='suna-audit-panel-list';list.hidden=true;list.style.cssText='padding:4px 12px 12px 44px;border-top:1px solid #e2e8f0;';
    head.append(img,open,expand);block.append(head,list);const inputMap=new Map();
    function addUtilityLink(label,makeUrl,withCopy=false){
      const row=document.createElement('div');
      row.style.cssText='display:flex;align-items:center;gap:6px;padding:7px 0;border-bottom:1px solid #edf2f7;';
      const link=document.createElement('a');
      const url=makeUrl(branchId||'');
      link.href=url;
      link.textContent=label;
      link.style.cssText='font:inherit;font-size:15px;line-height:1.35;color:#8c9ea8;text-decoration:none;';
      link.addEventListener('click',e=>{e.preventDefault();if(branchId)sendAuditPanelMessage({type:'open-yclients-section',url},r=>{if(!r||!r.ok)alert('Не удалось открыть раздел YCLIENTS.');});});
      row.appendChild(link);
      if(withCopy){
        const copy=createCopyButton('Скопировать ссылку на оплату',()=>url);
        copy.style.cssText='position:static;transform:none;width:24px;height:24px;flex:0 0 24px;color:#94a3b8;';
        row.appendChild(copy);
      }
      list.appendChild(row);
    }
    if(branchId){
      addUtilityLink('Лицензия',id=>`https://yclients.com/balance/${id}/`);
      addUtilityLink('Ссылка на оплату',id=>`https://yclients.ru/tariffs/${id}/change/`,true);
    }
    function saveInput(input){const fields={};if(input.type==='radio'){(inputMap.get(input.name)||[]).forEach(el=>el.checked=el===input);fields[input.name]=input.value;}else fields[input.name]=input.checked;sendAuditPanelMessage({type:'audit-draft-save',id:branchId,fields});}
    AUDIT_PANEL_SECTIONS.forEach(section=>{
      const row=document.createElement('div');row.style.cssText='padding:7px 0;border-bottom:1px solid #edf2f7;';
      const top=document.createElement('div');top.style.cssText='display:flex;align-items:center;gap:7px;';
      const links=section.links||[[section.title,section.url]];
      links.forEach(([label,makeUrl],index)=>{
        const link=document.createElement('a');link.href=makeUrl(branchId||'');link.textContent=label;link.style.cssText='font:inherit;font-size:15px;line-height:1.35;color:#8c9ea8;text-decoration:none;';
        link.addEventListener('click',e=>{e.preventDefault();if(!branchId)return;const message=section.title==='Лояльность'?{type:'open-network-loyalty',id:branchId}:{type:'open-yclients-section',url:link.href};sendAuditPanelMessage(message,r=>{if(!r||!r.ok)alert('Не удалось открыть раздел YCLIENTS: '+(r&&r.error||'ошибка'));});});
        top.appendChild(link);if(index<links.length-1){const sep=document.createElement('span');sep.textContent='·';sep.style.color='#94a3b8';top.appendChild(sep);}
      });
      const toggle=document.createElement('button');toggle.type='button';toggle.innerHTML='<svg width="10" height="7" viewBox="0 0 10 7" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8.82812 0.148438L10 1.32031L5 6.32031L0 1.32031L1.17188 0.148438L5 3.97656L8.82812 0.148438Z" fill="currentColor"/></svg>';toggle.title='Показать параметры проверки';toggle.style.cssText='display:inline-flex;align-items:center;justify-content:center;margin-left:auto;border:0;background:transparent;color:#8c9ea8;padding:7px;cursor:pointer;transition:transform 0.18s ease,color 0.15s;';
      const options=document.createElement('div');options.hidden=true;options.style.cssText='padding:5px 0 2px 2px;';
      section.fields.forEach(([type,name,value,label])=>{
        const item=document.createElement('label');item.style.cssText='display:flex;align-items:flex-start;gap:7px;margin:6px 0;font-family:inherit;font-size:12px;font-weight:400;line-height:1.35;color:#475569;cursor:pointer;';
        const input=document.createElement('input');input.type=type;input.name=name;if(value)input.value=value;input.style.cssText='margin:1px 0 0;accent-color:#2a8aa0;flex:0 0 auto;';
        const group=inputMap.get(name)||[];group.push(input);inputMap.set(name,group);input.addEventListener('change',()=>saveInput(input));
        item.append(input,document.createTextNode(label));options.appendChild(item);
      });
      toggle.addEventListener('click',()=>{options.hidden=!options.hidden;toggle.style.transform=options.hidden?'rotate(0deg)':'rotate(180deg)';toggle.title=options.hidden?'Показать параметры проверки':'Скрыть параметры проверки';});
      top.appendChild(toggle);row.append(top,options);list.appendChild(row);
    });
    function applyDraft(draft){const fields=draft&&draft.fields||{};inputMap.forEach((inputs,name)=>inputs.forEach(input=>{input.checked=input.type==='checkbox'?!!fields[name]:fields[name]===input.value;}));}
    if(branchId){
      auditPanelBranchId=branchId;
      auditPanelApplyDraft=applyDraft;
      sendAuditPanelMessage({type:'audit-draft-get',id:branchId},r=>{if(r&&r.ok)applyDraft(r.draft);});
      if(!auditPanelStorageBound){
        auditPanelStorageBound=true;
        chrome.storage.onChanged.addListener((changes,area)=>{
          if(area!=='local'||!changes.auditDrafts||!auditPanelBranchId||!auditPanelApplyDraft)return;
          const bag=changes.auditDrafts.newValue;
          auditPanelApplyDraft(bag&&bag.drafts&&bag.drafts[auditPanelBranchId]);
        });
      }
    }else list.textContent='Не найден ID YCLIENTS в сделке.';
    open.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();if(open.dataset.loading)return;open.dataset.loading='1';open.textContent='Загрузка…';sendAuditPanelMessage({type:'open-audit'},r=>{delete open.dataset.loading;open.textContent='Чек-лист аудита';if(!r||!r.ok)alert('Не удалось открыть чек-лист: '+(r&&r.error||'ошибка'));});});
    expand.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();list.hidden=!list.hidden;expand.style.transform=list.hidden?'rotate(0deg)':'rotate(180deg)';expand.title=list.hidden?'Показать разделы блока 5':'Скрыть разделы блока 5';});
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
