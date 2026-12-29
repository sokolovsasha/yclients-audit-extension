// content_amo_doom.js — Думгай вместо кнопки Аммы и DOS-стилизованное окно DOOM
(function () {
  if (window.__sunaAmoDoomLoaded) return;
  window.__sunaAmoDoomLoaded = true;

  const SPRITE_URL = 'https://i.postimg.cc/RhR3hrW6/sprite.png';
  const HEALTH_STEP_MS = 60000;
  const DEAL_RE = /\/leads\/detail\/(\d+)/;
  const BUTTON_SELECTOR = '#aside.aside--amma button[aria-label="Открыть чат с Аммой"]';

  let currentDealId = null;
  let health = 100;
  let lastTick = Date.now();
  let healthLoaded = false;
  let overlayHost = null;
  let overlayRoot = null;
  let overlayFrame = null;
  let overlayFrameOrigin = null;
  let overlayVisible = false;
  let avatarNode = null;
  let showAmma = true;
  let doomSoundEnabled = true;
  const originalAvatarState = new WeakMap();

  function dealId() {
    return location.pathname.match(DEAL_RE)?.[1] || null;
  }

  function loadHealth(id) {
    // Каждый запуск content script (в том числе после перезагрузки вкладки)
    // начинает новую жизнь Думгая со 100% здоровья.
    currentDealId = id;
    health = 100;
    lastTick = Date.now();
    healthLoaded = true;
    updateHealth();
    scheduleHealthTick();
  }

  function updateHealth() {
    if (!avatarNode) return;
    // В спрайте нет отдельных кадров ниже 30% — показываем самый повреждённый доступный.
    const visualHealth = Math.max(30, Math.min(100, Math.floor(health / 10) * 10));
    let y = '0%';
    if (visualHealth <= 40) y = '75%';
    else if (visualHealth <= 60) y = '50%';
    else if (visualHealth <= 80) y = '25%';
    if (!avatarNode.classList.contains('suna-doom-avatar')) return;
    avatarNode.style.setProperty('--doom-health-y', y);
    avatarNode.classList.toggle('suna-doom-dead', health <= 0);
    avatarNode.dataset.health = String(health);
    avatarNode.title = `Думгай: ${health}% здоровья`;
  }

  let healthTimer = null;
  let avatarRetryTimers = [];
  let avatarRetryRun = 0;
  let routeCheckQueued = false;

  function stopAvatarRetries() {
    avatarRetryRun++;
    avatarRetryTimers.forEach(clearTimeout);
    avatarRetryTimers = [];
  }

  function scheduleAvatarRetries() {
    stopAvatarRetries();
    if (showAmma || !currentDealId) return;

    const run = avatarRetryRun;
    [300, 800, 1500, 5000, 10000, 15000].forEach((delay) => {
      const timer = setTimeout(() => {
        if (run !== avatarRetryRun || dealId() !== currentDealId) return;
        const button = document.querySelector(BUTTON_SELECTOR);
        if (button) {
          stopAvatarRetries();
          ensureAvatar(button);
        }
      }, delay);
      avatarRetryTimers.push(timer);
    });
  }

  function stopHealthTimer() {
    if (healthTimer !== null) {
      clearTimeout(healthTimer);
      healthTimer = null;
    }
  }

  function scheduleHealthTick() {
    stopHealthTimer();
    if (!currentDealId || !healthLoaded || health <= 0) return;
    const elapsed = Date.now() - lastTick;
    const delay = Math.max(0, HEALTH_STEP_MS - (elapsed % HEALTH_STEP_MS));
    healthTimer = setTimeout(() => {
      healthTimer = null;
      tickHealth();
      scheduleHealthTick();
    }, delay);
  }

  function tickHealth() {
    if (!currentDealId || !healthLoaded) return;
    const now = Date.now();
    const elapsedSteps = Math.floor((now - lastTick) / HEALTH_STEP_MS);
    if (elapsedSteps > 0) {
      health = Math.max(0, health - elapsedSteps * 5);
      lastTick += elapsedSteps * HEALTH_STEP_MS;
      updateHealth();
    }
  }

  function ensureAvatar(button) {
    const image = button.querySelector('img');
    if (!image) return;

    let original = originalAvatarState.get(image);
    if (!original) {
      const magnifier = image.parentElement?.querySelector(':scope > svg') || null;
      original = {
        src: image.getAttribute('src'),
        alt: image.getAttribute('alt'),
        style: image.getAttribute('style'),
        magnifier,
        magnifierStyle: magnifier?.getAttribute('style') ?? null
      };
      originalAvatarState.set(image, original);
    }

    const restoreAttribute = (node, name, value) => {
      if (!node) return;
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    };

    if (showAmma) {
      restoreAttribute(image, 'src', original.src);
      restoreAttribute(image, 'alt', original.alt);
      restoreAttribute(image, 'style', original.style);
      image.classList.remove('suna-doom-avatar');
      restoreAttribute(original.magnifier, 'style', original.magnifierStyle);
      if (avatarNode === image) avatarNode = null;
      return;
    }

    image.setAttribute('alt', '');
    image.setAttribute('src', 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=');
    image.style.cssText = `${original.style || ''};display:block;color:transparent;font-size:0;object-fit:contain;background-image:url("${SPRITE_URL}");background-repeat:no-repeat;background-size:404% 505%;background-position-x:66.6%;background-position-y:var(--doom-health-y,0%);animation:sunaDoomExpression 10s infinite step-end;`;
    image.classList.add('suna-doom-avatar');
    if (original.magnifier) original.magnifier.style.display = 'none';
    avatarNode = image;

    if (!document.getElementById('suna-doom-avatar-style')) {
      const style = document.createElement('style');
      style.id = 'suna-doom-avatar-style';
      style.textContent = `
        @keyframes sunaDoomExpression {
          0% { background-position-x:66.6%; }
          50% { background-position-x:33.3%; }
          70% { background-position-x:66.6%; }
          80% { background-position-x:100%; }
        }
        img.suna-doom-avatar { cursor:pointer; }
        img.suna-doom-avatar.suna-doom-dead { animation-play-state:paused !important; }
        img.suna-doom-avatar:hover { transform:scale(1.1); animation:none !important; }
      `;
      (document.head || document.documentElement).appendChild(style);
    }
    updateHealth();
  }

  function applyMode() {
    const button = document.querySelector(BUTTON_SELECTOR);
    if (button && currentDealId) {
      stopAvatarRetries();
      ensureAvatar(button);
    } else if (!showAmma && currentDealId) {
      scheduleAvatarRetries();
    }
    if (showAmma) {
      stopAvatarRetries();
      closeOverlay();
    }
  }

  function loadModeSetting() {
    try {
      chrome.storage.local.get({ showAmma: true, doomSoundEnabled: true }, (result) => {
        if (chrome.runtime?.lastError) return;
        showAmma = result.showAmma !== false;
        doomSoundEnabled = result.doomSoundEnabled !== false;
        updateSoundButton();
        applyMode();
      });
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local') return;
        if (changes.showAmma) {
          showAmma = changes.showAmma.newValue !== false;
          applyMode();
        }
        if (changes.doomSoundEnabled) {
          doomSoundEnabled = changes.doomSoundEnabled.newValue !== false;
          updateSoundButton();
          postGameMessage('suna-doom-sound', { enabled: doomSoundEnabled });
        }
      });
    } catch (_) {
      showAmma = true;
    }
  }

  function createOverlay() {
    if (overlayHost) return;
    overlayHost = document.createElement('div');
    overlayHost.id = 'suna-amo-doom-overlay-host';
    overlayHost.style.cssText = 'position:fixed;inset:0;z-index:2147483646;display:none;pointer-events:none;';
    overlayRoot = overlayHost.attachShadow({ mode: 'open' });
    overlayRoot.innerHTML = `
      <style>
        * { box-sizing:border-box; }
        .backdrop { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:auto; background:rgba(0,0,0,.24); }
        .window { position:relative; width:min(760px, calc(100vw - 32px)); height:min(500px, calc(100vh - 32px)); min-width:280px; min-height:180px; display:flex; flex-direction:column; overflow:hidden; resize:both; background:#c0c0c0; border:2px outset #dfdfdf; border-radius:0; box-shadow:0 18px 55px rgba(0,0,0,.55); color:#000; font:13px/1.2 Tahoma,"MS Sans Serif",Arial,sans-serif; }
        .titlebar { height:30px; flex:0 0 30px; display:flex; align-items:center; justify-content:space-between; padding:3px 4px 3px 7px; background:#000080; border-bottom:1px solid #fff; cursor:move; user-select:none; }
        .caption { font:700 13px/1 Tahoma,"MS Sans Serif",Arial,sans-serif; letter-spacing:0; color:#fff; }
        .title-actions { display:flex; align-items:center; gap:3px; }
        .window-button { width:24px; height:22px; display:inline-flex; align-items:center; justify-content:center; padding:0; border:0; border-top:2px solid #fff; border-left:2px solid #fff; border-right:2px solid #404040; border-bottom:2px solid #404040; border-radius:0; background:#c0c0c0; color:#000; font:700 16px/1 Arial,sans-serif; cursor:pointer; }
        .window-button:active { border-top:2px solid #404040; border-left:2px solid #404040; border-right:2px solid #fff; border-bottom:2px solid #fff; padding:1px 0 0 1px; }
        .sound-toggle svg { width:15px; height:15px; display:block; }
        .close { font:700 17px/1 Arial,sans-serif; }
        .content { flex:1; min-height:0; padding:0; overflow:hidden; background:#080a0d; }
        .game-frame { display:block; width:100%; height:100%; border:0; background:#080a0d; }
      </style>
      <div class="backdrop">
        <section class="window" role="dialog" aria-label="DOOM">
          <header class="titlebar"><span class="caption">DOOM - Shareware</span><div class="title-actions"><button class="window-button sound-toggle" type="button" aria-label="Выключить звук" title="Выключить звук"></button><button class="window-button close" type="button" aria-label="Закрыть" title="Закрыть">×</button></div></header>
          <div class="content"><iframe class="game-frame" title="DOOM Shareware" allow="autoplay; fullscreen; gamepad; pointer-lock" allowfullscreen></iframe></div>
        </section>
      </div>`;
    document.documentElement.appendChild(overlayHost);

    const backdrop = overlayRoot.querySelector('.backdrop');
    const win = overlayRoot.querySelector('.window');
    const titlebar = overlayRoot.querySelector('.titlebar');
    overlayFrame = overlayRoot.querySelector('.game-frame');
    overlayFrame.addEventListener('load', () => {
      const frameUrl = overlayFrame.getAttribute('src');
      if (!frameUrl) return;
      overlayFrameOrigin = new URL(frameUrl, location.href).origin;
      postGameMessage('suna-doom-sound', { enabled: doomSoundEnabled });
      if (overlayVisible) postGameMessage('suna-doom-resume');
      else postGameMessage('suna-doom-pause');
    });
    overlayRoot.querySelector('.close').addEventListener('click', closeOverlay);
    overlayRoot.querySelector('.sound-toggle').addEventListener('click', toggleDoomSound);
    updateSoundButton();
    backdrop.addEventListener('mousedown', (event) => {
      if (event.target === backdrop) closeOverlay();
    });

    let drag = null;
    titlebar.addEventListener('pointerdown', (event) => {
      if (event.target.closest('button')) return;
      const rect = win.getBoundingClientRect();
      drag = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
      win.style.position = 'fixed';
      win.style.margin = '0';
      win.style.left = rect.left + 'px';
      win.style.top = rect.top + 'px';
      win.style.width = rect.width + 'px';
      win.style.height = rect.height + 'px';
      titlebar.setPointerCapture(event.pointerId);
    });
    titlebar.addEventListener('pointermove', (event) => {
      if (!drag) return;
      const left = Math.max(0, Math.min(window.innerWidth - 120, drag.left + event.clientX - drag.x));
      const top = Math.max(0, Math.min(window.innerHeight - 60, drag.top + event.clientY - drag.y));
      win.style.left = left + 'px';
      win.style.top = top + 'px';
    });
    titlebar.addEventListener('pointerup', () => { drag = null; });
    titlebar.addEventListener('pointercancel', () => { drag = null; });
  }

  function updateSoundButton() {
    const button = overlayRoot?.querySelector('.sound-toggle');
    if (!button) return;
    button.setAttribute('aria-label', doomSoundEnabled ? 'Выключить звук' : 'Включить звук');
    button.title = doomSoundEnabled ? 'Выключить звук' : 'Включить звук';
    button.innerHTML = doomSoundEnabled
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M16 9a5 5 0 0 1 0 6M18.5 6.5a8.5 8.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  }

  function toggleDoomSound() {
    doomSoundEnabled = !doomSoundEnabled;
    updateSoundButton();
    try {
      chrome.storage.local.set({ doomSoundEnabled });
    } catch (_) {}
    postGameMessage('suna-doom-sound', { enabled: doomSoundEnabled });
  }

  function postGameMessage(type, payload = {}) {
    if (!overlayFrame?.contentWindow || !overlayFrameOrigin) return;
    overlayFrame.contentWindow.postMessage({ type, ...payload }, overlayFrameOrigin);
  }

  function openOverlay() {
    createOverlay();
    overlayVisible = true;
    overlayHost.style.display = 'block';
    if (!overlayFrame.getAttribute('src')) {
      overlayFrame.setAttribute('src', chrome.runtime.getURL('doom/index.html'));
    } else {
      postGameMessage('suna-doom-resume');
    }
  }

  function closeOverlay() {
    overlayVisible = false;
    postGameMessage('suna-doom-pause');
    if (overlayHost) overlayHost.style.display = 'none';
  }

  // Перехватываем только штатную кнопку Аммы; кнопка кота остаётся независимой.
  document.addEventListener('click', (event) => {
    const button = event.target instanceof Element ? event.target.closest(BUTTON_SELECTOR) : null;
    if (showAmma || !button || !dealId()) return;
    // Не перехватываем штатный клик, если аватар Думгая не был успешно установлен.
    const image = button.querySelector('img.suna-doom-avatar');
    if (!image) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openOverlay();
  }, true);

  function scan() {
    const id = dealId();
    if (!id) {
      closeOverlay();
      currentDealId = null;
      healthLoaded = false;
      avatarNode = null;
      stopHealthTimer();
      return;
    }

    if (id !== currentDealId) loadHealth(id);
    const button = document.querySelector(BUTTON_SELECTOR);
    if (button) {
      stopAvatarRetries();
      ensureAvatar(button);
    } else if (!showAmma) {
      scheduleAvatarRetries();
    }
  }

  function handleRouteChange() {
    if (routeCheckQueued) return;
    routeCheckQueued = true;
    queueMicrotask(() => {
      routeCheckQueued = false;
      scan();
    });
  }

  function patchHistoryMethod(methodName) {
    const original = history[methodName];
    if (typeof original !== 'function' || original.__sunaDoomPatched) return;
    const wrapped = function (...args) {
      const result = original.apply(this, args);
      handleRouteChange();
      return result;
    };
    wrapped.__sunaDoomPatched = true;
    history[methodName] = wrapped;
  }

  loadModeSetting();
  patchHistoryMethod('pushState');
  patchHistoryMethod('replaceState');
  window.addEventListener('popstate', handleRouteChange);
  window.addEventListener('hashchange', handleRouteChange);

  const refreshHealth = () => {
    tickHealth();
    scheduleHealthTick();
  };
  document.addEventListener('visibilitychange', refreshHealth);
  window.addEventListener('focus', refreshHealth);
  window.addEventListener('pageshow', refreshHealth);

  if (document.documentElement) handleRouteChange();
  else document.addEventListener('DOMContentLoaded', handleRouteChange, { once: true });
})();
