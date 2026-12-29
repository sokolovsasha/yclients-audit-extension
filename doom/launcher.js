(() => {
  'use strict';

  const EXPECTED_SIZE = 4196020;
  const EXPECTED_SHA1 = '5b2e249b9c5133ec987b3ea77596381dc0d6bc1d';
  const DB_NAME = 'suna-doom-shareware';
  const STORE_NAME = 'wad';
  const WAD_KEY = 'doom1.wad';

  const setup = document.getElementById('setup');
  const status = document.getElementById('status');
  const error = document.getElementById('error');
  const fileInput = document.getElementById('wad-file');
  const startButton = document.getElementById('start');
  const game = document.getElementById('game');
  const gameStatus = document.getElementById('game-status');
  const progress = document.getElementById('progress');
  const spinner = document.getElementById('spinner');
  const output = document.getElementById('output');
  const canvas = document.getElementById('canvas');

  let wadBytes = null;
  let engineStarted = false;
  let gamePaused = false;

  canvas.addEventListener('contextmenu', event => event.preventDefault());

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE_NAME)) {
          request.result.createObjectStore(STORE_NAME);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Не удалось открыть локальное хранилище.'));
    });
  }

  async function readSavedWad() {
    const db = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).get(WAD_KEY);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Не удалось прочитать WAD.'));
      });
    } finally {
      db.close();
    }
  }

  async function saveWad(bytes) {
    const db = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(bytes, WAD_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error || new Error('Не удалось сохранить WAD.'));
        tx.onabort = () => reject(tx.error || new Error('Сохранение WAD отменено.'));
      });
    } finally {
      db.close();
    }
  }

  async function validateWad(bytes) {
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength !== EXPECTED_SIZE) {
      throw new Error('Неверный размер файла. Нужен оригинальный Shareware DOOM1.WAD (4 196 020 байт).');
    }
    const digest = await crypto.subtle.digest('SHA-1', bytes);
    const hash = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
    if (hash !== EXPECTED_SHA1) {
      throw new Error('Контрольная сумма не совпадает. Выбранный файл не является ожидаемым Shareware DOOM1.WAD.');
    }
  }

  function showError(message) {
    error.textContent = message;
  }

  async function loadSavedWad() {
    try {
      const saved = await readSavedWad();
      if (saved) {
        await validateWad(saved);
        wadBytes = saved;
        status.textContent = 'Оригинальный Shareware WAD найден. Можно запускать игру.';
        startButton.disabled = false;
        return;
      }
      status.textContent = 'Для запуска выберите свой оригинальный DOOM1.WAD.';
    } catch (err) {
      status.textContent = 'Нужен оригинальный Shareware DOOM1.WAD.';
      showError(err.message || 'Не удалось прочитать сохранённый WAD.');
    }
  }

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    startButton.disabled = true;
    error.textContent = '';
    status.textContent = 'Проверяю файл…';
    try {
      const bytes = await file.arrayBuffer();
      await validateWad(bytes);
      await saveWad(bytes);
      wadBytes = bytes;
      status.textContent = 'WAD проверен и сохранён локально. Повторно выбирать его не потребуется.';
      startButton.disabled = false;
    } catch (err) {
      wadBytes = null;
      status.textContent = 'Файл не принят.';
      showError(err.message || 'Не удалось обработать WAD.');
    }
  });

  function startEngine() {
    if (!wadBytes || engineStarted) return;
    engineStarted = true;
    setup.hidden = true;
    game.hidden = false;
    gameStatus.textContent = 'Подготавливаю игровой движок…';

    window.Module = {
      canvas,
      arguments: ['-iwad', '/doom1.wad'],
      print: (...args) => {
        output.value += args.join(' ') + '\n';
        output.scrollTop = output.scrollHeight;
      },
      printErr: (...args) => {
        output.value += args.join(' ') + '\n';
        output.scrollTop = output.scrollHeight;
      },
      _canLockPointer: true,
      hideConsole: () => {
        output.hidden = true;
        gameStatus.hidden = true;
        progress.hidden = true;
        spinner.hidden = true;
        canvas.style.display = 'block';
        canvas.focus();
      },
      showConsole: () => {
        canvas.style.display = 'none';
        gameStatus.hidden = false;
        output.hidden = false;
        output.style.display = 'block';
        output.scrollTop = output.scrollHeight;
        output.focus();
      },
      winResized: () => {},
      captureMouse: () => {
        const module = window.Module;
        if (module._canLockPointer && !module._attemptPointerLock()) {
          module._canLockPointer = false;
          document.addEventListener('keydown', module._lockPointerOnKey);
        }
      },
      _attemptPointerLock: () => {
        if (document.pointerLockElement === null) canvas.requestPointerLock();
        return document.pointerLockElement !== null;
      },
      _lockPointerOnKey: event => {
        const module = window.Module;
        if (event.key === 'Escape' || module._attemptPointerLock()) {
          document.removeEventListener('keydown', module._lockPointerOnKey);
          module._canLockPointer = true;
        }
      },
      setStatus: text => {
        gameStatus.textContent = text || 'DOOM';
        const match = text && text.match(/([^(]+)\((\d+(?:\.\d+)?)\/(\d+)\)/);
        if (match) {
          progress.hidden = false;
          progress.value = Number(match[2]) * 100;
          progress.max = Number(match[3]) * 100;
        } else if (!text) {
          progress.hidden = true;
        }
      },
      monitorRunDependencies: remaining => {
        if (remaining) gameStatus.textContent = 'Подготавливаю ресурсы…';
      },
      preRun: [module => {
        if (typeof module.FS_createDataFile !== 'function') {
          throw new Error('Виртуальная файловая система DOOM недоступна.');
        }
        module.FS_createDataFile('/', 'doom1.wad', new Uint8Array(wadBytes), true, true, true);
      }],
      onRuntimeInitialized: () => {
        spinner.hidden = true;
        gameStatus.textContent = 'Движок запущен. Нажмите на игровое поле, чтобы начать.';
        if (gamePaused) setTimeout(() => window.Module.pauseMainLoop?.(), 0);
      },
      softExit: code => {
        gameStatus.textContent = 'DOOM завершил работу (' + code + ').';
      }
    };

    const script = document.createElement('script');
    script.src = new URL('index.js', location.href).href;
    script.async = true;
    script.onerror = () => {
      gameStatus.textContent = 'Не удалось загрузить игровой движок.';
      spinner.hidden = true;
    };
    document.head.appendChild(script);
  }

  startButton.addEventListener('click', startEngine);

  window.addEventListener('message', event => {
    if (event.source !== window.parent) return;
    if (event.data?.type === 'suna-doom-pause') {
      gamePaused = true;
      window.Module?.pauseMainLoop?.();
      if (document.pointerLockElement) document.exitPointerLock();
    } else if (event.data?.type === 'suna-doom-resume') {
      gamePaused = false;
      window.Module?.resumeMainLoop?.();
      canvas.focus();
    }
  });

  loadSavedWad();
})();
