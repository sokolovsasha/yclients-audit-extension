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
      chrome.storage.local.get({ showAmma: true }, (result) => {
        if (chrome.runtime?.lastError) return;
        showAmma = result.showAmma !== false;
        applyMode();
      });
      chrome.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== 'local' || !changes.showAmma) return;
        showAmma = changes.showAmma.newValue !== false;
        applyMode();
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
        .window { position:relative; width:min(760px, calc(100vw - 32px)); height:min(500px, calc(100vh - 32px)); min-width:280px; min-height:180px; display:flex; flex-direction:column; overflow:hidden; resize:both; background:#101318; border:1px solid #46505e; border-radius:9px; box-shadow:0 20px 70px rgba(0,0,0,.55); color:#e8edf5; font:13px/1.4 Arial,sans-serif; }
        .titlebar { height:38px; flex:0 0 38px; display:flex; align-items:center; justify-content:space-between; padding:0 10px 0 14px; background:linear-gradient(180deg,#303945,#202731); border-bottom:1px solid #46505e; cursor:move; user-select:none; }
        .caption { font-weight:700; letter-spacing:.08em; color:#dce5ef; }
        .close { width:27px;height:25px;border:0;border-radius:4px;background:transparent;color:#dce5ef;font-size:21px;line-height:20px;cursor:pointer; }
        .close:hover { background:#a52c35;color:white; }
        .content { flex:1; min-height:0; padding:0; overflow:hidden; background:#080a0d; }
        .game-frame { display:block; width:100%; height:100%; border:0; background:#080a0d; }
      </style>
      <div class="backdrop">
        <section class="window" role="dialog" aria-label="DOOM">
          <header class="titlebar"><span class="caption">DOOM</span><button class="close" type="button" aria-label="Закрыть">×</button></header>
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
      if (overlayVisible) postGameMessage('suna-doom-resume');
    });
    overlayRoot.querySelector('.close').addEventListener('click', closeOverlay);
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

  function postGameMessage(type) {
    if (!overlayFrame?.contentWindow || !overlayFrameOrigin) return;
    overlayFrame.contentWindow.postMessage({ type }, overlayFrameOrigin);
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
