// background_snow.js — изолированный планировщик новогодней пасхалки
(() => {
  'use strict';

  // NEW YEAR SNOWMAN EASTER EGG — START
  const ALARM_NAME = 'suna-new-year-snowman';
  const SEASON_START_ALARM = 'suna-new-year-season-start';
  const SNOW_ENABLED_KEY = 'sunaSnowEnabled';
  const GREETING_INDEX_KEY = 'sunaSnowGreetingIndex';
  const MIN_DELAY_MINUTES = 5;
  const MAX_DELAY_MINUTES = 15;

  function isHolidayPeriod() {
    const now = new Date();
    const month = now.getMonth();
    const day = now.getDate();
    return (month === 11 && day >= 22) || (month === 0 && day <= 15);
  }

  function scheduleNextAppearance() {
    const delay = MIN_DELAY_MINUTES +
      Math.random() * (MAX_DELAY_MINUTES - MIN_DELAY_MINUTES);
    chrome.alarms.create(ALARM_NAME, { delayInMinutes: delay });
  }

  function scheduleNextSeasonStart() {
    const now = new Date();
    let year = now.getFullYear();
    let nextStart = new Date(year, 11, 22, 0, 0, 5);
    if (now >= nextStart) nextStart = new Date(year + 1, 11, 22, 0, 0, 5);
    chrome.alarms.create(SEASON_START_ALARM, { when: nextStart.getTime() });
  }

  async function refreshSnowmanSchedule() {
    const settings = await chrome.storage.local.get(SNOW_ENABLED_KEY);
    if (!isHolidayPeriod()) {
      await chrome.alarms.clear(ALARM_NAME);
      scheduleNextSeasonStart();
      return;
    }

    await chrome.alarms.clear(SEASON_START_ALARM);
    if (settings[SNOW_ENABLED_KEY] === false) {
      await chrome.alarms.clear(ALARM_NAME);
      scheduleNextSeasonStart();
      return;
    }

    const existingAlarm = await chrome.alarms.get(ALARM_NAME);
    if (!existingAlarm) scheduleNextAppearance();
  }

  chrome.alarms.onAlarm.addListener(async alarm => {
    if (alarm.name === SEASON_START_ALARM) {
      refreshSnowmanSchedule().catch(() => {});
      return;
    }
    if (alarm.name !== ALARM_NAME) return;

    const settings = await chrome.storage.local.get([
      SNOW_ENABLED_KEY,
      GREETING_INDEX_KEY
    ]);

    if (settings[SNOW_ENABLED_KEY] === false || !isHolidayPeriod()) {
      await chrome.alarms.clear(ALARM_NAME);
      return;
    }

    // Следующее появление планируется независимо от активности текущей вкладки.
    scheduleNextAppearance();

    const tabs = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || !tab.id || !tab.url) return;

    let url;
    try {
      url = new URL(tab.url);
    } catch (_) {
      return;
    }

    const host = url.hostname.toLowerCase();
    const isYclients = host === 'yclients.ru' || host.endsWith('.yclients.ru') ||
      host === 'yclients.com' || host.endsWith('.yclients.com');
    if (!isYclients) return;

    try {
      await chrome.tabs.sendMessage(tab.id, {
        type: 'suna-show-new-year-snowman',
        greetingIndex: Number.isInteger(settings[GREETING_INDEX_KEY])
          ? settings[GREETING_INDEX_KEY] : 0
      });
    } catch (_) {
      // Вкладка могла обновляться или ещё не иметь content script.
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== 'suna-new-year-snowman-clicked') return false;
    (async () => {
      const current = await chrome.storage.local.get(GREETING_INDEX_KEY);
      const index = Number.isInteger(current[GREETING_INDEX_KEY])
        ? current[GREETING_INDEX_KEY] : 0;
      await chrome.storage.local.set({
        [GREETING_INDEX_KEY]: (index + 1) % 10
      });
      sendResponse({ ok: true });
    })().catch(() => sendResponse({ ok: false }));
    return true;
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === 'local' && changes[SNOW_ENABLED_KEY]) {
      refreshSnowmanSchedule().catch(() => {});
    }
  });

  chrome.runtime.onStartup.addListener(() => {
    refreshSnowmanSchedule().catch(() => {});
  });

  chrome.runtime.onInstalled.addListener(() => {
    refreshSnowmanSchedule().catch(() => {});
  });

  refreshSnowmanSchedule().catch(() => {});
  // NEW YEAR SNOWMAN EASTER EGG — END
})();
