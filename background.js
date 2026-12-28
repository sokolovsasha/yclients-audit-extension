// background.js

function getYclientsData() {
  const labels = document.querySelectorAll('.linked-form__field__label');
  const data = { 
    id: null, active: null, sleeping: null, licenseEnd: null, 
    registrationDate: null, dealName: null, ownerName: null, 
    ownerPhone: null, city: null, timezone: null, category: null, 
    implResume: null, additionalComments: null 
  };

  // 1. Получаем название сделки
  const dealTextarea = document.querySelector('#person_n');
  if (dealTextarea) {
    data.dealName = dealTextarea.value.trim();
  } else {
    const hiddenVal = document.querySelector('.js-text-input-textarea-value');
    if (hiddenVal) data.dealName = hiddenVal.textContent.trim();
  }

  // 2. Получаем "Резюме внедрения" (пробуем все возможные способы)
  // Способ А: по name="CFV[460385]"
  let implTa = document.querySelector('textarea[name="CFV[460385]"]');
  if (implTa && implTa.value.trim()) {
    data.implResume = implTa.value.trim();
  }
  
  // Способ Б: по data-id="460385"
  if (!data.implResume) {
    const implField = document.querySelector('.linked-form__field[data-id="460385"]');
    if (implField) {
      const ta = implField.querySelector('textarea');
      if (ta && ta.value.trim()) {
        data.implResume = ta.value.trim();
      } else {
        const hidden = implField.querySelector('.js-text-input-textarea-value');
        if (hidden && hidden.textContent.trim()) {
          data.implResume = hidden.textContent.trim();
        }
      }
    }
  }

  // Способ В: по тексту заголовка "Резюме внедрения"
  if (!data.implResume) {
    for (const label of labels) {
      if (label.textContent.trim().toLowerCase().includes('резюме внедрения')) {
        const field = label.closest('.linked-form__field');
        if (field) {
          const ta = field.querySelector('textarea');
          if (ta && ta.value.trim()) {
            data.implResume = ta.value.trim();
            break;
          }
          const hidden = field.querySelector('.js-text-input-textarea-value');
          if (hidden && hidden.textContent.trim()) {
            data.implResume = hidden.textContent.trim();
            break;
          }
        }
      }
    }
  }

  // Получаем «Дополнительные комментарии» (по аналогии с «Резюме внедрения»)
  let commentsTa = document.querySelector('textarea[name="CFV[447799]"]');
  if (commentsTa && commentsTa.value.trim()) {
    data.additionalComments = commentsTa.value.trim();
  }

  if (!data.additionalComments) {
    const commentsField = document.querySelector('.linked-form__field[data-id="447799"]');
    if (commentsField) {
      const ta = commentsField.querySelector('textarea');
      if (ta && ta.value.trim()) {
        data.additionalComments = ta.value.trim();
      } else {
        const hidden = commentsField.querySelector('.js-text-input-textarea-value');
        if (hidden && hidden.textContent.trim()) {
          data.additionalComments = hidden.textContent.trim();
        }
      }
    }
  }

  if (!data.additionalComments) {
    for (const label of labels) {
      if (label.textContent.trim().toLowerCase().includes('дополнительные комментарии')) {
        const field = label.closest('.linked-form__field');
        if (field) {
          const ta = field.querySelector('textarea');
          if (ta && ta.value.trim()) {
            data.additionalComments = ta.value.trim();
            break;
          }
          const hidden = field.querySelector('.js-text-input-textarea-value');
          if (hidden && hidden.textContent.trim()) {
            data.additionalComments = hidden.textContent.trim();
            break;
          }
        }
      }
    }
  }

  // 3. Проходимся по остальным полям
  for (const label of labels) {
    const text = label.textContent.trim().toLowerCase();
    let valueDiv = label.nextElementSibling;
    if (!valueDiv || !valueDiv.classList.contains('linked-form__field__value')) {
      const parent = label.parentElement;
      if (parent) valueDiv = parent.querySelector('.linked-form__field__value');
    }
    if (!valueDiv) continue;

    if (text.includes('id yclients')) {
      const input = valueDiv.querySelector('input.linked-form__cf');
      if (input && input.value) {
        const val = input.value.trim();
        if (/^\d+$/.test(val) && val !== '0') data.id = val;
      }
    } else if (text.includes('активен')) {
      const span = valueDiv.querySelector('.control--select--button-inner');
      if (span) data.active = span.textContent.trim();
    } else if (text.includes('спящий')) {
      const span = valueDiv.querySelector('.control--select--button-inner');
      if (span) data.sleeping = span.textContent.trim();
    } else if (text.includes('дата окончания лицензии')) {
      const input = valueDiv.querySelector('input.date_field');
      if (input && input.value) data.licenseEnd = input.value.trim();
    } else if (text.includes('дата подключения')) {
      const input = valueDiv.querySelector('input.date_field');
      if (input && input.value) data.registrationDate = input.value.trim();
    } else if (text === 'город') {
      const input = valueDiv.querySelector('input.linked-form__cf');
      if (input && input.value) data.city = input.value.trim();
    } else if (text.includes('часовой пояс')) {
      const span = valueDiv.querySelector('.control--select--button-inner');
      if (span) data.timezone = span.textContent.trim();
    } else if (text === 'категория') {
      const input = valueDiv.querySelector('input.linked-form__cf');
      if (input && input.value) data.category = input.value.trim();
    }
  }

  const nameInput = document.querySelector('input.linked-form__cf.js-linked-name-view');
  if (nameInput && nameInput.value) data.ownerName = nameInput.value.trim();
  
  const phoneInput = document.querySelector('input.control-phone__formatted.linked-form__cf.js-linked-pei');
  if (phoneInput && phoneInput.value) data.ownerPhone = phoneInput.value.trim();
  
  return data;
}

function buildAuditUrl(data) {
  let url = chrome.runtime.getURL(`audit.html?id=${data.id}`);
  if (data.active) url += `&active=${encodeURIComponent(data.active)}`;
  if (data.sleeping) url += `&sleeping=${encodeURIComponent(data.sleeping)}`;
  if (data.licenseEnd) url += `&license=${encodeURIComponent(data.licenseEnd)}`;
  if (data.registrationDate) url += `&regdate=${encodeURIComponent(data.registrationDate)}`;
  if (data.dealName) url += `&deal=${encodeURIComponent(data.dealName)}`;
  if (data.ownerName) url += `&owner=${encodeURIComponent(data.ownerName)}`;
  if (data.ownerPhone) url += `&phone=${encodeURIComponent(data.ownerPhone)}`;
  if (data.city) url += `&city=${encodeURIComponent(data.city)}`;
  if (data.timezone) url += `&tz=${encodeURIComponent(data.timezone)}`;
  if (data.category) url += `&category=${encodeURIComponent(data.category)}`;
  if (data.implResume) url += `&implResume=${encodeURIComponent(data.implResume)}`;
  if (data.additionalComments) url += `&additionalComments=${encodeURIComponent(data.additionalComments)}`;
  return url;
}

function setBadge(text, color) {
  try {
    chrome.action.setBadgeBackgroundColor({ color });
    chrome.action.setBadgeText({ text });
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 2500);
  } catch (e) {}
}

async function parseAddressWithRetry() {
  function parseAddressInternal() {
    const labels = Array.from(document.querySelectorAll('label, .control-label, .yc-common-field-header__label'));
    const addressLabels = labels.filter(el => {
      const text = el.textContent.trim().toLowerCase();
      return text === 'адрес' || text.includes('фактический адрес') || text.includes('адрес филиала');
    });

    for (const label of addressLabels) {
      const forId = label.getAttribute('for');
      if (forId) {
        const input = document.getElementById(forId);
        if (input && input.value && input.value.trim()) return input.value.trim();
      }
      const container = label.closest('.yc-autocomplete-field') || label.closest('.yc-common-field') || label.closest('.form-group') || label.parentElement;
      if (container) {
        const input = container.querySelector('input[type="text"], textarea');
        if (input && input.value && input.value.trim()) return input.value.trim();
      }
    }

    const inputs = Array.from(document.querySelectorAll('input[type="text"], textarea'));
    for (const input of inputs) {
      const name = (input.name || '').toLowerCase();
      const placeholder = (input.placeholder || '').toLowerCase();
      if (
        name.includes('address') ||
        placeholder.includes('адрес') ||
        placeholder.includes('ул.') ||
        placeholder.includes('город') ||
        placeholder.includes('улица')
      ) {
        if (input.value && input.value.trim()) return input.value.trim();
      }
    }
    return '';
  }

  for (let i = 0; i < 30; i++) {
    const address = parseAddressInternal();
    if (address) return address;
    await new Promise(r => setTimeout(r, 300));
  }
  return '';
}

async function parseImplementationWithRetry() {
  function parseImplementationInternal() {
    const labels = Array.from(document.querySelectorAll('.control-label'));
    const statusLabel = labels.find(el => el.textContent.replace(/\s+/g, ' ').trim().startsWith('Статус внедрения'));
    if (!statusLabel) return null;

    const statusGroup = statusLabel.closest('.form-group');
    if (!statusGroup) return null;

    const groups = [];
    let curr = statusGroup;
    while (curr && groups.length < 4) {
      if (curr.classList.contains('form-group')) {
        groups.push(curr);
      }
      curr = curr.nextElementSibling;
    }

    if (groups.length < 4) return null;

    function getValueFromGroup(group, labelStart) {
      const lbl = Array.from(group.querySelectorAll('.control-label')).find(el =>
        el.textContent.replace(/\s+/g, ' ').trim().startsWith(labelStart)
      );
      if (!lbl) return '';
      const select = group.querySelector('select');
      if (select) {
        const opt = select.options[select.selectedIndex];
        return opt ? opt.textContent.trim() : '';
      }
      const valDiv = lbl.nextElementSibling;
      return valDiv ? valDiv.textContent.replace(/\s+/g, ' ').trim() : '';
    }

    return {
      status: getValueFromGroup(groups[0], 'Статус внедрения'),
      manager: getValueFromGroup(groups[1], 'Куратор внедрения'),
      startDate: getValueFromGroup(groups[2], 'Идет внедрение'),
      endDate: getValueFromGroup(groups[3], 'Завершено внедрение')
    };
  }

  for (let i = 0; i < 30; i++) {
    const data = parseImplementationInternal();
    if (data) return data;
    await new Promise(r => setTimeout(r, 300));
  }
  return null;
}

function openHiddenTab(url) {
  return new Promise((resolve, reject) => {
    chrome.windows.getCurrent(win => {
      chrome.tabs.create({ url, active: false, windowId: win.id }, tab => {
        if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
        else resolve(tab);
      });
    });
  });
}

function waitForTabAndRun(tabId, func, timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    let resolved = false;
    let timeoutId;
    const listener = (id, info) => {
      if (id === tabId && info.status === 'complete') {
        chrome.tabs.onUpdated.removeListener(listener);
        setTimeout(async () => {
          try {
            const results = await chrome.scripting.executeScript({
              target: { tabId },
              func
            });

            let finalResult = results?.[0]?.result;

            if (finalResult instanceof Promise) {
              finalResult = await finalResult;
            }

            resolved = true;
            clearTimeout(timeoutId);
            resolve(finalResult);
          } catch (e) {
            clearTimeout(timeoutId);
            reject(e);
          }
        }, 1000);
      }
    };
    chrome.tabs.onUpdated.addListener(listener);
    timeoutId = setTimeout(() => {
      if (!resolved) {
        chrome.tabs.onUpdated.removeListener(listener);
        reject(new Error('Таймаут загрузки страницы'));
      }
    }, timeoutMs);
  });
}

async function shortenUrl(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const resp = await fetch(`https://clck.ru/--?url=${encodeURIComponent(url)}`, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow'
    });
    if (!resp.ok) throw new Error(`Сервис clck.ru ответил с ошибкой HTTP ${resp.status}`);

    const result = (await resp.text()).trim();
    let parsed;
    try {
      parsed = new URL(result);
    } catch (_) {
      throw new Error('Сервис clck.ru вернул некорректную ссылку');
    }
    if (parsed.protocol !== 'https:' || !['clck.ru', 'www.clck.ru'].includes(parsed.hostname)) {
      throw new Error('Сервис clck.ru вернул неожиданный адрес');
    }
    return parsed.href;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Превышено время ожидания ответа clck.ru');
    throw new Error(e.message || 'Не удалось обратиться к clck.ru');
  } finally {
    clearTimeout(timeout);
  }
}


chrome.action.onClicked.addListener((tab) => {
  if (!tab.url || !tab.url.includes('yclients.amocrm.ru/leads/detail/')) {
    setBadge('AMO', '#c0392b'); return;
  }
  chrome.scripting.executeScript({ target: { tabId: tab.id }, func: getYclientsData }, (results) => {
    if (chrome.runtime.lastError) { setBadge('ERR', '#c0392b'); return; }
    const data = results?.[0]?.result;
    if (!data || !data.id) { setBadge('ID', '#c0392b'); return; }
    chrome.tabs.create({ url: buildAuditUrl(data) });
  });
});

const auditDraftQueueTail = Promise.resolve();
let auditDraftQueue = auditDraftQueueTail;
function withAuditDraftLock(task) {
  const run = auditDraftQueue.then(task, task);
  auditDraftQueue = run.catch(() => {});
  return run;
}
function readAuditDraftBag() {
  return new Promise(resolve => chrome.storage.local.get('auditDrafts', result => {
    const bag = result && result.auditDrafts;
    resolve(bag && typeof bag === 'object' && bag.drafts && typeof bag.drafts === 'object'
      ? bag : { version: 1, updatedAt: null, drafts: {} });
  }));
}

async function openNetworkLoyaltyTabs(branchId) {
  const branch = String(branchId || '');
  if (!/^[0-9]+$/.test(branch) || branch === '0') throw new Error('Некорректный ID YCLIENTS.');
  let tempTab = null;
  try {
    tempTab = await chrome.tabs.create({ url: `https://yclients.com/dashboard/${branch}`, active: false });
    await new Promise((resolve, reject) => {
      let finished = false;
      const cleanup = () => chrome.tabs.onUpdated.removeListener(onUpdated);
      const timer = setTimeout(() => {
        if (finished) return;
        finished = true; cleanup();
        reject(new Error('Страница филиала не загрузилась за отведённое время.'));
      }, 25000);
      const onUpdated = (tabId, changeInfo) => {
        if (tabId !== tempTab.id || changeInfo.status !== 'complete' || finished) return;
        finished = true; clearTimeout(timer); cleanup(); resolve();
      };
      chrome.tabs.onUpdated.addListener(onUpdated);
      chrome.tabs.get(tempTab.id).then(tab => {
        if (tab.status === 'complete' && !finished) {
          finished = true; clearTimeout(timer); cleanup(); resolve();
        }
      }).catch(error => {
        if (finished) return;
        finished = true; clearTimeout(timer); cleanup(); reject(error);
      });
    });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tempTab.id },
      func: async () => {
        const numericIdFromHref = href => {
          const part = String(href || '').split('/group_settings/')[1] || '';
          const match = part.match(/^[0-9]+/);
          return match ? match[0] : null;
        };
        const findGroupId = () => {
          const panel = document.querySelector('.super-panel');
          const panelLink = panel?.querySelector('a[href*="/group_settings/"]');
          const fromPanel = numericIdFromHref(panelLink?.getAttribute('href'));
          if (fromPanel) return fromPanel;
          const anyLink = document.querySelector('a[href*="/group_settings/"]');
          const fromLink = numericIdFromHref(anyLink?.getAttribute('href'));
          if (fromLink) return fromLink;
          const pathPart = location.pathname.split('/group_settings/')[1] || '';
          const pathMatch = pathPart.match(/^[0-9]+/);
          if (pathMatch) return pathMatch[0];
          if (panel) {
            const attrs = ['data-group-id', 'data-groupid', 'data-company-id', 'data-companyid', 'data-id'];
            for (const attr of attrs) {
              const value = panel.getAttribute(attr);
              if (/^[0-9]+$/.test(value || '')) return value;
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
    if (!groupId || !/^[0-9]+$/.test(String(groupId))) {
      throw new Error('Не удалось найти ID головной сети в суперпанели филиала.');
    }
    const urls = [
      `https://yclients.com/group_loyalty_card_types/${groupId}`,
      `https://yclients.com/group_loyalty_certificate_types/${groupId}`,
      `https://yclients.com/group_loyalty_abonement_types/${groupId}`,
      `https://yclients.com/group_loyalty_transactions/${groupId}?start_date=01.01.2000`
    ];
    await Promise.all(urls.map(url => chrome.tabs.create({ url, active: false })));
    return { groupId };
  } finally {
    if (tempTab?.id) {
      try { await chrome.tabs.remove(tempTab.id); } catch (_) {}
    }
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'audit-draft-get' && /^\d+$/.test(String(msg.id || ''))) {
    (async () => {
      try { const bag = await withAuditDraftLock(readAuditDraftBag); sendResponse({ok:true,draft:bag.drafts[String(msg.id)]||null}); }
      catch(error){sendResponse({ok:false,error:error.message});}
    })(); return true;
  }
  if (msg && msg.type === 'audit-draft-save' && /^\d+$/.test(String(msg.id || '')) && msg.fields && typeof msg.fields === 'object') {
    (async () => {
      try {
        const draft=await withAuditDraftLock(async()=>{
          const bag=await readAuditDraftBag(),key=String(msg.id),previous=bag.drafts[key]||{};
          bag.drafts[key]={...previous,id:key,updatedAt:new Date().toISOString(),
            fields:{...(previous.fields||{}),...msg.fields},
            ...(Array.isArray(msg.tipsConnectedMasters)?{tipsConnectedMasters:msg.tipsConnectedMasters}:{})};
          bag.version=1;bag.updatedAt=new Date().toISOString();
          await chrome.storage.local.set({auditDrafts:bag});return bag.drafts[key];
        });
        sendResponse({ok:true,draft});
      } catch(error){sendResponse({ok:false,error:error.message});}
    })(); return true;
  }

  if (msg && msg.type === 'open-network-loyalty' && /^[0-9]+$/.test(String(msg.id || '')) && String(msg.id) !== '0') {
    (async () => {
      try {
        const result = await openNetworkLoyaltyTabs(String(msg.id));
        sendResponse({ ok: true, groupId: result.groupId });
      } catch (error) {
        sendResponse({ ok: false, error: error.message || 'Не удалось открыть разделы лояльности.' });
      }
    })();
    return true;
  }

  if (msg && msg.type === 'open-yclients-section' && typeof msg.url === 'string') {
    try {
      const url=new URL(msg.url);
      const allowed=['yclients.ru','yclients.com'].some(host=>url.hostname===host||url.hostname.endsWith('.'+host));
      if(url.protocol!=='https:'||!allowed)throw new Error('Недопустимый адрес раздела YCLIENTS');
      chrome.tabs.create({url:url.href,active:false},()=>sendResponse(chrome.runtime.lastError?{ok:false,error:chrome.runtime.lastError.message}:{ok:true}));
    } catch(error){sendResponse({ok:false,error:error.message});}
    return true;
  }

  if (msg && msg.action === 'openTabs' && Array.isArray(msg.urls)) {
    msg.urls.forEach((u) => chrome.tabs.create({ url: u, active: false }));
    sendResponse({ ok: true });
    return true;
  }

  if (msg && msg.type === 'fetch-implementation' && msg.id) {
    (async () => {
      let tab = null;
      try {
        const url = `https://yclients.ru/settings/salon/plan/${msg.id}`;
        tab = await openHiddenTab(url);
        const data = await waitForTabAndRun(tab.id, parseImplementationWithRetry);
        sendResponse({ ok: true, data });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      } finally {
        if (tab && tab.id) chrome.tabs.remove(tab.id).catch(() => {});
      }
    })();
    return true;
  }

  if (msg && msg.type === 'fetch-address' && msg.id) {
    (async () => {
      let tab = null;
      try {
        const url = `https://yclients.ru/settings/info/${msg.id}`;
        tab = await openHiddenTab(url);
        const address = await waitForTabAndRun(tab.id, parseAddressWithRetry);
        sendResponse({ ok: true, address: address || '' });
      } catch (e) {
        console.error('[Yandex] fetch-address error:', e);
        sendResponse({ ok: false, error: e.message });
      } finally {
        if (tab && tab.id) chrome.tabs.remove(tab.id).catch(() => {});
      }
    })();
    return true;
  }

  if (msg && msg.type === 'fetch-record-sources' && msg.url) {
    (async () => {
      let tab = null;
      try {
        tab = await openHiddenTab(msg.url);
        
        const parseSourcesFunc = () => {
          const rows = document.querySelectorAll('table[data-fixed-table] tbody tr');
          const counts = {};
          let total = 0;

          rows.forEach(row => {
            const td = row.querySelector('td:nth-child(9)');
            if (!td) return;

            let source = td.innerText.trim().split('\n')[0].trim();
            source = source.replace(/\s+/g, ' ');

            if (!source) source = 'Неизвестно / Удалено';

            counts[source] = (counts[source] || 0) + 1;
            total++;
          });

          return { counts, total };
        };

        const data = await waitForTabAndRun(tab.id, parseSourcesFunc);
        sendResponse({ ok: true, data });
      } catch (e) {
        sendResponse({ ok: false, error: e.message });
      } finally {
        if (tab && tab.id) chrome.tabs.remove(tab.id).catch(() => {});
      }
    })();
    return true;
  }

  if (msg && msg.type === 'open-audit') {
    const tab = sender && sender.tab;
    if (!tab || !tab.id) {
      sendResponse({ ok: false, error: 'no tab' });
      return true;
    }
    chrome.scripting.executeScript({ target: { tabId: tab.id }, func: getYclientsData }, (results) => {
      if (chrome.runtime.lastError) {
        sendResponse({ ok: false, error: chrome.runtime.lastError.message });
        return;
      }
      const data = results?.[0]?.result;
      if (!data || !data.id) {
        sendResponse({ ok: false, error: 'ID YCLIENTS не найден на странице' });
        return;
      }
      chrome.tabs.create({ url: buildAuditUrl(data) });
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg && msg.type === 'suna-hotkey' && msg.command === 'copy-short-url') {
    (async () => {
      try {
        const tab = sender && sender.tab;
        if (!tab || !tab.id || !tab.url) {
          throw new Error('Не удалось определить вкладку с исходной страницей');
        }

        const pageUrl = new URL(tab.url);
        const allowedDomains = ['yclients.ru', 'yclients.com', 'amocrm.ru', 'helpdeskeddy.com'];
        const allowed = allowedDomains.some(
          domain => pageUrl.hostname === domain || pageUrl.hostname.endsWith('.' + domain)
        );
        if (!allowed || !['https:', 'http:'].includes(pageUrl.protocol)) {
          throw new Error('Сокращение ссылок на этом сайте не разрешено');
        }

        const shortUrl = await shortenUrl(tab.url);
        const results = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: async (text) => {
            async function copyText(value) {
              try {
                await navigator.clipboard.writeText(value);
                return true;
              } catch (_) {
                const ta = document.createElement('textarea');
                ta.value = value;
                ta.setAttribute('readonly', '');
                ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
                (document.body || document.documentElement).appendChild(ta);
                ta.focus();
                ta.select();
                let copied = false;
                try { copied = document.execCommand('copy'); } catch (_) {}
                ta.remove();
                return copied;
              }
            }

            const copied = await copyText(text);
            const id = 'suna-clck-toast';
            document.getElementById(id)?.remove();
            const toast = document.createElement('div');
            toast.id = id;
            toast.textContent = copied ? 'Скопировано: ' + text : 'Не удалось скопировать ссылку';
            toast.style.cssText = `position:fixed;bottom:20px;right:20px;z-index:2147483647;background:${copied ? '#1a7f37' : '#b42318'};color:#fff;padding:9px 16px;border-radius:8px;font-family:-apple-system,sans-serif;font-size:13px;font-weight:600;box-shadow:0 4px 16px rgba(0,0,0,.25);pointer-events:none;max-width:min(520px,calc(100vw - 40px));`;
            (document.body || document.documentElement).appendChild(toast);
            setTimeout(() => toast.remove(), 5000);
            return { copied };
          },
          args: [shortUrl]
        });

        if (!results || !results[0] || !results[0].result || !results[0].result.copied) {
          throw new Error('Браузер не подтвердил копирование ссылки');
        }
        sendResponse({ ok: true });
      } catch (e) {
        sendResponse({ ok: false, error: e.message || 'Не удалось сократить или скопировать ссылку' });
      }
    })();
    return true;
  }
});
// NEW YEAR SNOWMAN EASTER EGG — START
importScripts('background_snow.js');
// NEW YEAR SNOWMAN EASTER EGG — END
