// background_snow.js — изолированный планировщик новогодней пасхалки
(() => {
  'use strict';

  // NEW YEAR SNOWMAN EASTER EGG — START
  const ALARM_NAME = 'suna-new-year-snowman';
  const SEASON_START_ALARM = 'suna-new-year-season-start';
  const GREETING_INDEX_KEY = 'sunaSnowGreetingIndex';
  const MIN_DELAY_SECONDS = 5;
  const MAX_DELAY_SECONDS = 15;
  let appearanceTimer = null;

  // Временное расширение периода снеговика для проверки: 22–31 декабря.
  function isSnowmanPeriod() {
    const now = new Date();
    return now.getMonth() === 11 && now.getDate() >= 22 && now.getDate() <= 31;
  }

  function scheduleNextAppearance() {
    if (appearanceTimer !== null) clearTimeout(appearanceTimer);
    const delay = MIN_DELAY_SECONDS +
      Math.random() * (MAX_DELAY_SECONDS - MIN_DELAY_SECONDS);
    appearanceTimer = setTimeout(() => {
      appearanceTimer = null;
      handleAppearance().catch(() => {});
    }, delay * 1000);
  }

  function scheduleNextSeasonStart() {
    const now = new Date();
    let year = now.getFullYear();
    let nextStart = new Date(year, 11, 22, 0, 0, 5);
    if (now >= nextStart) nextStart = new Date(year + 1, 11, 22, 0, 0, 5);
    chrome.alarms.create(SEASON_START_ALARM, { when: nextStart.getTime() });
  }

  async function refreshSnowmanSchedule() {
    await chrome.alarms.clear(ALARM_NAME);
    if (!isSnowmanPeriod()) {
      if (appearanceTimer !== null) {
        clearTimeout(appearanceTimer);
        appearanceTimer = null;
      }
      scheduleNextSeasonStart();
      return;
    }

    await chrome.alarms.clear(SEASON_START_ALARM);
    if (appearanceTimer === null) scheduleNextAppearance();
  }

  async function handleAppearance() {
    const settings = await chrome.storage.local.get(GREETING_INDEX_KEY);

    if (!isSnowmanPeriod()) {
      if (appearanceTimer !== null) {
        clearTimeout(appearanceTimer);
        appearanceTimer = null;
      }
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
  }

  chrome.alarms.onAlarm.addListener(alarm => {
    if (alarm.name === SEASON_START_ALARM) {
      refreshSnowmanSchedule().catch(() => {});
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || message.type !== 'suna-new-year-snowman-clicked') return false;
    (async () => {
      const current = await chrome.storage.local.get(GREETING_INDEX_KEY);
      const index = Number.isInteger(current[GREETING_INDEX_KEY])
        ? current[GREETING_INDEX_KEY] : 0;
      await chrome.storage.local.set({
        [GREETING_INDEX_KEY]: Math.min(index + 1, 10)
      });
      sendResponse({ ok: true });
    })().catch(() => sendResponse({ ok: false }));
    return true;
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