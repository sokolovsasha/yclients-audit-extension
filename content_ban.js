// content_ban.js — подсветка банвордов в MAIN world

(function() {
  const eddyDisabled = document.documentElement?.getAttribute('data-suna-eddy-disabled') === 'true';
  if (window._sunaBanEnabled === undefined) window._sunaBanEnabled = eddyDisabled ? false : null;
  if (window._sunaBanShowReplace === undefined) {
    window._sunaBanShowReplace = false;
  }
  if (window._sunaBanLoaded) return;
  window._sunaBanLoaded = true;
  if (!window.location.href.includes('helpdeskeddy.com')) return;

  // На случай, если отключение пришло до загрузки скрипта
  window.addEventListener('suna-eddy-disabled', (e) => {
    if (e && e.detail) setBanEnabled(false);
  });

const BAN_WORDS = [
  { phrase: "я не могу вам с этим помочь", why: "Прямой отказ", replace: "«По этому вопросу лучше обратиться к...»", category: "Негативная лексика" },
  { phrase: "это не моя ответственность", why: "Отделение себя от компании", replace: "«Этим занимается другой отдел»", category: "Негативная лексика" },
  { phrase: "ваша проблема", why: "Перекладывание на клиента", replace: "«Ситуация, с которой вы столкнулись»", category: "Негативная лексика" },
  { phrase: "я не знаю", why: "Признание некомпетентности", replace: "«Уточню и вернусь с ответом»", category: "Негативная лексика" },
  { phrase: "не смогу", why: "Вариация «не могу»", replace: "«По этому вопросу точнее подскажет...»", category: "Негативная лексика" },
  { phrase: "не могу", why: "Формирует ощущение отказа", replace: "«Чтобы сделать это, нужно...»", category: "Негативная лексика" },
  { phrase: "не надо", why: "Звучит как запрет", replace: "«Лучше сделать так...»", category: "Негативная лексика" },
  { phrase: "нельзя", why: "Ограничивающая формулировка", replace: "«Это работает иначе»", category: "Негативная лексика" },
  { phrase: "собственно говоря", why: "Избыточно", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "на самом деле", why: "Звучит как поправка", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "так скажем", why: "Демонстрирует неуверенность", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "скажем так", why: "Демонстрирует неуверенность", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "как сказать", why: "Демонстрирует неуверенность", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "в общем-то", why: "Делает речь размытой", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "в принципе", why: "Намекает на оговорки", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "вообще-то", why: "Звучит как возражение", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "ну то есть", why: "Усложняет речь", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "как бы", why: "Сигнал неуверенности", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "как его там", why: "Выглядит как незнание", replace: "Уточнить заранее", category: "Слова-паразиты" },
  { phrase: "все такое", why: "Размывает смысл", replace: "Перечислить конкретно", category: "Слова-паразиты" },
  { phrase: "типа того", why: "Неформально", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "как говорится", why: "Избыточная фраза", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "по-любому", why: "Разговорное", replace: "«Безусловно»", category: "Слова-паразиты" },
  { phrase: "собственно", why: "Избыточно", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "допустим", why: "Создаёт неуверенность", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "буквально", why: "Используется не к месту", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "кстати", why: "Фальшивый переход", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "короче", why: "Создаёт ощущение спешки", replace: "Убрать", category: "Слова-паразиты" },
  { phrase: "ну да", why: "Небрежное согласие", replace: "«Верно»", category: "Слова-паразиты" },
  { phrase: "ну и что", why: "Безразличие или агрессия", replace: "Переформулировать", category: "Слова-паразиты" },
  { phrase: "походу", why: "Неуверенность + сленг", replace: "«Судя по всему»", category: "Слова-паразиты" },
  { phrase: "ладно", why: "Звучит пренебрежительно", replace: "«Хорошо»", category: "Слова-паразиты" },
  { phrase: "угу", why: "Нарушение по форме оценки", replace: "«Понял»", category: "Слова-паразиты" },
  { phrase: "ага", why: "Нарушение по форме оценки", replace: "«Понял»", category: "Слова-паразиты" },
  { phrase: "глючить", why: "Жаргон", replace: "«Работает некорректно»", category: "Сленг" },
  { phrase: "глючит", why: "Жаргон", replace: "«Работает некорректно»", category: "Сленг" },
  { phrase: "чинить", why: "Жаргон", replace: "«Устранять»", category: "Сленг" },
  { phrase: "баг", why: "Жаргон", replace: "«Ошибка»", category: "Сленг" },
  { phrase: "блин", why: "Сленг", replace: "Убрать", category: "Сленг" },
  { phrase: "жесть", why: "Сленг", replace: "Убрать", category: "Сленг" },
  { phrase: "тьфу", why: "Грубое выражение", replace: "Убрать", category: "Сленг" },
  { phrase: "наверное", why: "Сигнал неуверенности", replace: "Ответить уверенно", category: "Неуверенность" },
  { phrase: "кажется", why: "Сигнал неуверенности", replace: "Сформулировать утвердительно", category: "Неуверенность" },
  { phrase: "видимо", why: "Сигнал неуверенности", replace: "«Скорее всего»", category: "Неуверенность" },
  { phrase: "нету", why: "Разговорная форма", replace: "«Нет»", category: "Неуверенность" },
  { phrase: "функциональность", why: "Громоздко", replace: "«Возможности»", category: "Канцеляризмы" },
  { phrase: "функционал", why: "Не синоним «возможностей»", replace: "«Функция» / «возможности»", category: "Канцеляризмы" },
  { phrase: "во избежание", why: "Канцелярщина", replace: "«Чтобы не...»", category: "Канцеляризмы" },
  { phrase: "посредством", why: "Канцелярщина", replace: "«С помощью»", category: "Канцеляризмы" },
  { phrase: "по причине", why: "Канцелярщина", replace: "«Из-за»", category: "Канцеляризмы" },
  { phrase: "уведомляем", why: "Канцелярщина", replace: "Прямое обращение", category: "Канцеляризмы" },
  { phrase: "сообщаем", why: "Канцелярщина", replace: "Прямое обращение", category: "Канцеляризмы" },
  { phrase: "в рамках", why: "Канцелярщина", replace: "Перефразировать", category: "Канцеляризмы" },
  { phrase: "в целях", why: "Канцелярщина", replace: "«Чтобы»", category: "Канцеляризмы" },
  { phrase: "данного", why: "Канцелярщина", replace: "«Этого»", category: "Канцеляризмы" },
  { phrase: "данному", why: "Канцелярщина", replace: "«Этому»", category: "Канцеляризмы" },
  { phrase: "данной", why: "Канцелярщина", replace: "«Этой»", category: "Канцеляризмы" },
  { phrase: "данное", why: "Канцелярщина", replace: "«Это»", category: "Канцеляризмы" },
  { phrase: "данная", why: "Канцелярщина", replace: "«Эта»", category: "Канцеляризмы" },
  { phrase: "данный", why: "Канцелярщина", replace: "«Этот»", category: "Канцеляризмы" },
  { phrase: "доброе утро", why: "Все часовые пояса", replace: "«Здравствуйте» + имя", category: "Приветствия" },
  { phrase: "добрый вечер", why: "Все часовые пояса", replace: "«Здравствуйте» + имя", category: "Приветствия" },
  { phrase: "добрый день", why: "Все часовые пояса", replace: "«Здравствуйте» + имя", category: "Приветствия" },
  { phrase: "я вам уже сказал", why: "«Повышение голоса»", replace: "Повторить без указания", category: "Клише" },
  { phrase: "снова повторяю", why: "«Повышение голоса»", replace: "Повторить без указания", category: "Клише" },
  { phrase: "это ваша вина", why: "Обвинение клиента", replace: "«Давайте посмотрим вместе»", category: "Клише" },
  { phrase: "вы не поняли", why: "Обвинение клиента", replace: "«Давайте посмотрим вместе»", category: "Клише" },
  { phrase: "вы не правы", why: "Обвинение клиента", replace: "«Здесь работает иначе»", category: "Клише" },
  { phrase: "послушайте меня", why: "Нарушение по форме оценки", replace: "Спокойно продолжать", category: "Клише" },
  { phrase: "успокойтесь", why: "Нарушение по форме оценки", replace: "Спокойно продолжать", category: "Клише" },
  { phrase: "рад был помочь", why: "Контраст с ощущением клиента", replace: "Нейтральное прощание", category: "Клише" },
  { phrase: "я вас понимаю", why: "Шаблонная фраза", replace: "Нешаблонная реакция", category: "Клише" },
  { phrase: "к сожалению", why: "Прямо запрещено", replace: "Убрать — перейти к сути", category: "Клише" },
  { phrase: "опять же", why: "«Повышение голоса»", replace: "Убрать", category: "Клише" },
  { phrase: "скриншотик", why: "Уменьшительно-ласкательное", replace: "«Скриншот»", category: "Уменьшительные" },
  { phrase: "ссылочку", why: "Уменьшительно-ласкательное", replace: "«Ссылку»", category: "Уменьшительные" },
  { phrase: "минуточку", why: "Уменьшительно-ласкательное", replace: "«Минуту»", category: "Уменьшительные" },
  { phrase: "задачку", why: "Уменьшительно-ласкательное", replace: "«Задачу»", category: "Уменьшительные" },
  { phrase: "вопросик", why: "Уменьшительно-ласкательное", replace: "«Вопрос»", category: "Уменьшительные" },
  { phrase: "окей", why: "Слишком неформально", replace: "«Хорошо» / «Принял»", category: "Неформально" },
  { phrase: "ок", why: "Слишком неформально", replace: "«Хорошо» / «Принял»", category: "Неформально" },

  { phrase: "не получится", why: "Прямой отказ", replace: "«Можно сделать так...»", category: "Негативная лексика" },
  { phrase: "не выйдет", why: "Прямой отказ", replace: "«Есть другой вариант...»", category: "Негативная лексика" },
  { phrase: "невозможно", why: "Категоричность", replace: "«В текущих условиях это не реализовано»", category: "Негативная лексика" },
  { phrase: "это невозможно", why: "Категоричность", replace: "«Сейчас такой возможности нет»", category: "Негативная лексика" },
  { phrase: "мы не делаем", why: "Отказ от помощи", replace: "«Этим занимается другой процесс / инструмент»", category: "Негативная лексика" },
  { phrase: "мы этим не занимаемся", why: "Отказ от помощи", replace: "«Этим занимается другой отдел»", category: "Негативная лексика" },
  { phrase: "это не предусмотрено", why: "Закрывает диалог", replace: "«Сейчас это не реализовано, но можно...»", category: "Негативная лексика" },
  { phrase: "так нельзя сделать", why: "Жёсткое ограничение", replace: "«Это работает иначе»", category: "Негативная лексика" },
  { phrase: "вы не сможете", why: "Давление на клиента", replace: "«Для этого нужно...»", category: "Негативная лексика" },
  { phrase: "никак", why: "Обрывает диалог", replace: "«Есть такие варианты...»", category: "Негативная лексика" },

  { phrase: "возможно", why: "Снижает уверенность", replace: "Сформулировать точнее", category: "Неуверенность" },
  { phrase: "может быть", why: "Снижает уверенность", replace: "Сформулировать утвердительно", category: "Неуверенность" },
  { phrase: "скорее всего", why: "Неуверенность", replace: "Дать точный ответ или проверить", category: "Неуверенность" },
  { phrase: "полагаю", why: "Неуверенность", replace: "«Проверю и уточню»", category: "Неуверенность" },
  { phrase: "думаю", why: "Неуверенность", replace: "Утвердительная формулировка", category: "Неуверенность" },
  { phrase: "предположительно", why: "Неуверенность", replace: "Уточнить и ответить точно", category: "Неуверенность" },

  { phrase: "вы сами", why: "Обвинение клиента", replace: "«Давайте посмотрим вместе»", category: "Клише" },
  { phrase: "вы должны были", why: "Обвинение клиента", replace: "«Обычно это делается так...»", category: "Клише" },
  { phrase: "это очевидно", why: "Обесценивание", replace: "Объяснить спокойно", category: "Клише" },
  { phrase: "как я уже сказал", why: "Давление", replace: "Повторить спокойно", category: "Клише" },
  { phrase: "я уже писал", why: "Давление", replace: "Повторить спокойно", category: "Клише" },

  { phrase: "осуществлять", why: "Канцелярщина", replace: "«Делать»", category: "Канцеляризмы" },
  { phrase: "производить", why: "Канцелярщина", replace: "«Выполнять»", category: "Канцеляризмы" },
  { phrase: "имеется возможность", why: "Канцелярщина", replace: "«Можно»", category: "Канцеляризмы" },
  { phrase: "отсутствует возможность", why: "Канцелярщина", replace: "«Сейчас нельзя» / «Нет возможности»", category: "Канцеляризмы" },
  { phrase: "не представляется возможным", why: "Канцелярщина", replace: "«Сейчас это недоступно»", category: "Канцеляризмы" },
  { phrase: "выполнить действия", why: "Канцелярщина", replace: "«Сделать»", category: "Канцеляризмы" },
  { phrase: "произвести проверку", why: "Канцелярщина", replace: "«Проверить»", category: "Канцеляризмы" },
  { phrase: "осуществить проверку", why: "Канцелярщина", replace: "«Проверить»", category: "Канцеляризмы" },

  { phrase: "сорян", why: "Сленг", replace: "«Извините»", category: "Сленг" },
  { phrase: "ща", why: "Сленг", replace: "«Сейчас»", category: "Сленг" },
  { phrase: "щас", why: "Сленг", replace: "«Сейчас»", category: "Сленг" },
  { phrase: "пофиксим", why: "Сленг", replace: "«Исправим»", category: "Сленг" },
  { phrase: "фиксанем", why: "Сленг", replace: "«Исправим»", category: "Сленг" },
  { phrase: "не ок", why: "Сленг", replace: "«Некорректно»", category: "Сленг" },

  { phrase: "файлик", why: "Непрофессионально", replace: "«Файл»", category: "Уменьшительные" },
  { phrase: "документики", why: "Непрофессионально", replace: "«Документы»", category: "Уменьшительные" },
  { phrase: "формочка", why: "Непрофессионально", replace: "«Форма»", category: "Уменьшительные" },
  { phrase: "табличка", why: "Непрофессионально", replace: "«Таблица»", category: "Уменьшительные" },

  { phrase: "доброго времени суток", why: "Шаблон", replace: "«Здравствуйте»", category: "Приветствия" },
  { phrase: "привет", why: "Слишком неформально", replace: "«Здравствуйте»", category: "Приветствия" },
  { phrase: "хай", why: "Сленг", replace: "«Здравствуйте»", category: "Приветствия" },

  { phrase: "пока", why: "Слишком неформально", replace: "Нейтральное завершение", category: "Клише" },
  { phrase: "всего хорошего", why: "Шаблон", replace: "Нейтральное завершение", category: "Клише" },
  { phrase: "хорошего дня", why: "Привязка ко времени", replace: "Нейтральное завершение", category: "Клише" },
  { phrase: "хорошего вечера", why: "Привязка ко времени", replace: "Нейтральное завершение", category: "Клише" },
];

for (let i = 0; i < BAN_WORDS.length; i++) {
  if (BAN_WORDS[i].phrase) BAN_WORDS[i].phrase = BAN_WORDS[i].phrase.toLowerCase();
}
BAN_WORDS.sort((a, b) => b.phrase.length - a.phrase.length);

const _hlStyleEl = document.createElement('style');
_hlStyleEl.id = 'suna-ban-hl-style';
document.head.appendChild(_hlStyleEl);

function _applyHlSettings({ style, color, thickness, offset, glow, bg, textColor } = {}) {
  if (!style || style === 'none') {
    _hlStyleEl.textContent = '';
    if (CSS.highlights) CSS.highlights.delete('suna-ban');
    return;
  }
  const c    = color || '#ff9400';
  const t    = thickness ?? 1;
  const off  = offset ?? 2;

  let css = `text-decoration-line:underline;text-decoration-style:${style};` +
            `text-decoration-color:${c};text-decoration-thickness:${t}px;` +
            `text-underline-offset:${off}px;`;

  if (glow) {
    const glowMap = [
      `0 0 3px ${c}59`,
      `0 0 5px ${c}8c, 0 0 2px ${c}40`,
      `0 0 8px ${c}cc, 0 0 3px ${c}66`,
    ];
    css += `text-shadow:${glowMap[glow - 1]};`;
  }

  if (bg) {
    const opacityMap = [0.10, 0.25, 0.40];
    const hex = c.replace('#','');
    const ri = parseInt(hex.slice(0,2),16), gi = parseInt(hex.slice(2,4),16), bi = parseInt(hex.slice(4,6),16);
    css += `background-color:rgba(${ri},${gi},${bi},${opacityMap[bg - 1]});`;
  }

  if (textColor === 'match' || textColor === 'bold') {
    css += `color:${c};`;
    if (textColor === 'bold') css += `font-weight:700;`;
  }

  _hlStyleEl.textContent = `::highlight(suna-ban){${css}}`;
}

_applyHlSettings({ style: 'wavy', color: '#ff9400', thickness: 1, offset: 2 });

let _banDark = false;

window.addEventListener('suna-hl-settings', e => {
  _applyHlSettings(e.detail || {});
  window._sunaBanShowReplace = !!(e.detail && e.detail.showReplace);
  if (e.detail && 'themePref' in e.detail) {
    const sysDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    _banDark = e.detail.themePref === 'dark' || (e.detail.themePref === 'auto' && sysDark);
  }
});

const style = document.createElement('style');
style.textContent = `
  #suna-ban-btn {
    position: fixed; z-index: 10000; display: none;
    align-items: center; justify-content: center;
    width: 22px; height: 22px; background: #3d9dac; color: #fff;
    border-radius: 50%; font-size: 11px; font-weight: 700;
    cursor: pointer; box-shadow: 0 2px 8px rgba(61,157,172,0.45);
    font-family: -apple-system, Arial, sans-serif; user-select: none;
  }
  #suna-ban-tooltip {
    position: fixed; z-index: 2147483647;
    background: #ffffff; color: #1a1a1a;
    border-radius: 8px; padding: 0; width: 300px;
    box-shadow: 0 4px 20px rgba(0,0,0,0.22); border: 1px solid rgba(0,0,0,0.12);
    font-family: -apple-system, Arial, sans-serif; font-size: 14px; line-height: 1.5;
    pointer-events: auto; overflow: hidden;
  }
  #suna-ban-tooltip.dark {
    background: #1a1a2e; color: #e8e8e8;
    border-color: rgba(255,255,255,0.08);
    box-shadow: 0 8px 30px rgba(0,0,0,0.6);
  }
  #suna-ban-tooltip .t-header {
    display: flex; align-items: center; gap: 8px; padding: 11px 14px;
    background: #3d9dac; cursor: default; user-select: none;
  }
  #suna-ban-tooltip .t-title { font-size: 15px; font-weight: 600; color: #fff; flex: 1; }
  #suna-ban-tooltip .t-close {
    background: none; border: none; color: #fff;
    cursor: pointer; font-size: 20px; line-height: 1;
    padding: 0 2px; opacity: 0.9; transition: opacity 0.12s;
  }
  #suna-ban-tooltip .t-close:hover { opacity: 1; }
  #suna-ban-tooltip .t-scroll { overflow-y: auto; max-height: 380px; }
  #suna-ban-tooltip .t-scroll::-webkit-scrollbar { width: 3px; }
  #suna-ban-tooltip .t-scroll::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.15); border-radius: 2px; }
  #suna-ban-tooltip.dark .t-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); }
  #suna-ban-tooltip .t-item { padding: 10px 14px; }
  #suna-ban-tooltip .t-word { font-size: 14px; font-weight: 600; color: #1a1a1a; margin-bottom: 8px; }
  #suna-ban-tooltip.dark .t-word { color: #e8e8e8; }
  #suna-ban-tooltip .t-label {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.07em; opacity: 0.5; margin-bottom: 3px;
  }
  #suna-ban-tooltip .t-why {
    font-size: 13px; margin-bottom: 6px; color: #333;
    background: rgba(230,63,118,0.07); border-radius: 6px;
    padding: 5px 9px; border-left: 2px solid #e63f76;
  }
  #suna-ban-tooltip.dark .t-why { background: rgba(230,63,118,0.15); color: #ccc; }
  #suna-ban-tooltip .t-replace {
    font-size: 13px; color: #333;
    background: rgba(61,157,172,0.08); border-radius: 6px;
    padding: 5px 9px; border-left: 2px solid #3d9dac;
  }
  #suna-ban-tooltip.dark .t-replace { background: rgba(61,157,172,0.15); color: #ccc; }
  #suna-ban-tooltip .t-cat { font-size: 11px; opacity: 0.45; margin-top: 6px; }
  #suna-ban-tooltip .t-divider { height: 1px; background: #c8e6ea; margin: 0 14px; }
  #suna-ban-tooltip.dark .t-divider { background: rgba(61,157,172,0.25); }
`;
document.head.appendChild(style);

let activeTooltip = null;
function hideTooltip() { if (activeTooltip) { activeTooltip.remove(); activeTooltip = null; } }

function _buildTooltip(items) {
  hideTooltip();
  const seen = new Set();
  const unique = items.filter(h => { if (seen.has(h.bw.phrase)) return false; seen.add(h.bw.phrase); return true; });
  if (!unique.length) return null;
  const tip = document.createElement('div');
  tip.id = 'suna-ban-tooltip';
  if (_banDark) tip.classList.add('dark');
  tip.innerHTML = `
    <div class="t-header">
      <span class="t-title">ОКК — ${unique.length} банворд${unique.length===1?'':unique.length<5?'а':'ов'}</span>
      <button class="t-close">✕</button>
    </div>
    <div class="t-scroll">${unique.map(h => `
      <div class="t-item">
        <div class="t-word">«${h.text}»</div>
        <div class="t-label">Почему нельзя</div><div class="t-why">${h.bw.why}</div>
        ${window._sunaBanShowReplace ? `<div class="t-label">Чем заменить</div><div class="t-replace">${h.bw.replace}</div>` : ''}
        <div class="t-cat">Категория: ${h.bw.category}</div>
      </div>`).join('<div class="t-divider"></div>')}</div>`;
  document.body.appendChild(tip);
  activeTooltip = tip;
  tip.querySelector('.t-close').addEventListener('click', hideTooltip);
  return tip;
}

function showTooltipAt(items, left, btnTop) {
  const tip = _buildTooltip(items);
  if (!tip) return;
  tip.style.maxHeight = Math.min(500, window.innerHeight * 0.7) + 'px';
  tip.style.left = left + 'px';
  tip.style.top = '0px';
  requestAnimationFrame(() => {
    tip.style.top = Math.max(8, btnTop - tip.offsetHeight - 8) + 'px';
  });
}

function showTooltip(items, x, y) {
  const tip = _buildTooltip(items);
  if (!tip) return;
  const W = 290, maxH = Math.min(500, window.innerHeight * 0.7);
  tip.style.maxHeight = maxH + 'px';
  let left = x - W - 8, top = y - maxH - 8;
  if (left < 8) left = 8;
  if (top < 8) top = y + 8;
  if (left + W > window.innerWidth - 8) left = window.innerWidth - W - 8;
  tip.style.left = left + 'px'; tip.style.top = top + 'px';
}
document.addEventListener('click', e => {
  if (activeTooltip && !activeTooltip.contains(e.target) && e.target.id !== 'suna-ban-btn') hideTooltip();
});

function isWB(ch) { return !ch || ch === '\u00a0' || /[\s.,!?;:()"'«»\-\n\r\/]/.test(ch); }

const _VOW = new Set([...'аеиоуыэюяё']);
const _isV = c => _VOW.has(c);

function _rvStart(w) {
  for (let i = 0; i < w.length; i++) if (_isV(w[i])) return i + 1;
  return w.length;
}
function _r2Start(w) {
  let i = 0;
  while (i < w.length && !_isV(w[i])) i++;
  while (i < w.length &&  _isV(w[i])) i++;
  const r1 = i + 1;
  if (r1 >= w.length) return w.length;
  i = r1;
  while (i < w.length && !_isV(w[i])) i++;
  while (i < w.length &&  _isV(w[i])) i++;
  return i + 1;
}
function _strip(w, list, minPos) {
  for (const s of list) {
    if (w.length - s.length >= minPos && w.endsWith(s)) return w.slice(0, -s.length);
  }
  return null;
}

const _PG1 = ['вшись','вши','в'];
const _PG2 = ['ившись','ывшись','ивши','ывши','ив','ыв'];
const _REF = ['сь','ся'];
const _ADJ = ['ими','ыми','ей','ий','ый','ой','ем','им','ым','ом','его','ого','ему','ому','их','ых','ую','юю','ая','яя','ою','ею','ие','ые','ое','ее'].sort((a,b)=>b.length-a.length);
const _PT1 = ['ем','нн','вш','ющ','щ'].sort((a,b)=>b.length-a.length);
const _PT2 = ['ивш','ывш','ующ'].sort((a,b)=>b.length-a.length);
const _V1 = ['ейтесь','уйтесь','ейте','уйте','ла','на','ете','йте','ли','й','л','ем','н','ло','но','ет','ют','ны','ть','ешь','нно'].sort((a,b)=>b.length-a.length);
const _V2 = ['ила','ыла','ена','ите','или','ыли','ей','уй','ил','ыл','им','ым','ен','ило','ыло','ено','ят','ует','уют','ит','ыт','ены','ить','ыть','ишь','ую','ю'].sort((a,b)=>b.length-a.length);
const _NOUN = ['иями','ями','ами','ией','ей','ой','ий','й','иям','ям','ием','ем','ам','ом','ие','ье','е','о','у','ах','иях','ях','и','ы','ь','ию','ью','ю','ия','ья','я','а','ев','ов'].sort((a,b)=>b.length-a.length);

function ruStem(word) {
  if (word.length <= 2) return word;
  let w = word;
  const rv = _rvStart(w);

  let skip = false;
  for (const s of _PG1) {
    if (w.length - s.length >= rv && w.endsWith(s) && /[ая]$/.test(w.slice(0, -s.length))) {
      w = w.slice(0, -s.length); skip = true; break;
    }
  }
  if (!skip) { const r = _strip(w, _PG2, rv); if (r !== null) { w = r; skip = true; } }

  if (!skip) {
    const ref = _strip(w, _REF, rv);
    if (ref !== null) w = ref;

    let found = false;

    for (const a of _ADJ) {
      if (w.length - a.length < rv || !w.endsWith(a)) continue;
      const base = w.slice(0, -a.length);
      let matched = false;
      for (const p of _PT1) {
        if (base.length - p.length >= rv && base.endsWith(p) && /[ая]$/.test(base.slice(0,-p.length))) {
          w = base.slice(0,-p.length); matched = found = true; break;
        }
      }
      if (!matched) for (const p of _PT2) {
        if (base.length - p.length >= rv && base.endsWith(p)) {
          w = base.slice(0,-p.length); matched = found = true; break;
        }
      }
      if (!matched) { w = base; found = true; }
      break;
    }

    if (!found) {
      let verbFound = false;
      for (const v of _V1) {
        if (w.length - v.length >= rv && w.endsWith(v) && /[ая]$/.test(w.slice(0,-v.length))) {
          w = w.slice(0,-v.length); verbFound = found = true; break;
        }
      }
      if (!verbFound) { const r = _strip(w, _V2, rv); if (r !== null) { w = r; found = true; } }
    }

    if (!found) { const r = _strip(w, _NOUN, rv); if (r !== null) w = r; }
  }

  if (w.endsWith('и') && w.length - 1 >= rv) w = w.slice(0,-1);

  const r2 = _r2Start(word);
  const dr = _strip(w, ['ость','ост'], r2);
  if (dr !== null) w = dr;

  if (w.endsWith('нн') && w.length - 1 >= rv) w = w.slice(0,-1);
  else if (w.endsWith('ь') && w.length - 1 >= rv) w = w.slice(0,-1);

  return w || word;
}
const _phraseStemCache = new WeakMap();
function getPhraseStem(bw) {
  let stem = _phraseStemCache.get(bw);
  if (stem === undefined) {
    stem = ruStem(bw.phrase);
    _phraseStemCache.set(bw, stem);
  }
  return stem;
}

function findMatches(text, words) {
  if (window._sunaBanEnabled === false) return [];
  const lower = text.toLowerCase();
  const matches = [];

  const exclusions = new Set((window._sunaExclusions || []).map(e => e.toLowerCase().trim()).filter(Boolean));

  const tokenRe = /[а-яёa-z]+/gi;
  let tok;
  const tokensByStem = new Map();
  while ((tok = tokenRe.exec(lower)) !== null) {
    const word = tok[0];
    const stem = ruStem(word);
    let group = tokensByStem.get(stem);
    if (!group) {
      group = [];
      tokensByStem.set(stem, group);
    }
    group.push({ word, pos: tok.index, len: word.length });
  }

  words.forEach(bw => {
    const phrase = bw.phrase;
    const isMultiWord = phrase.includes(' ');

    if (isMultiWord) {
      let i = 0;
      while (true) {
        const pos = lower.indexOf(phrase, i);
        if (pos === -1) break;
        const before = lower[pos - 1] || '';
        const after = lower[pos + phrase.length] || '';
        if (isWB(before) && isWB(after)) {
          const matchedText = lower.slice(pos, pos + phrase.length);
          if (!exclusions.has(matchedText)) {
            matches.push({ pos, len: phrase.length, bw, text: text.slice(pos, pos + phrase.length) });
          }
        }
        i = pos + 1;
      }
    } else {
      const phraseStem = getPhraseStem(bw);
      const stemTokens = tokensByStem.get(phraseStem);
      if (!stemTokens) return;
      stemTokens.forEach(t => {
        if (exclusions.has(t.word)) return;
        matches.push({ pos: t.pos, len: t.len, bw, text: text.slice(t.pos, t.pos + t.len) });
      });
    }
  });

  matches.sort((a, b) => a.pos - b.pos || b.len - a.len);
  const res = []; let lastEnd = 0;
  for (const m of matches) {
    if (m.pos >= lastEnd) { res.push(m); lastEnd = m.pos + m.len; }
  }
  return res;
}
let _hlMatches = [];

function collectTextNodes(editor) {
  const nodes = [];
  let offset = 0, combined = '';
  const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent;
    if (!text) continue;
    nodes.push({ node, start: offset, len: text.length });
    offset += text.length;
    combined += text;
  }
  return { nodes, combined };
}

function redraw(editor) {
  if (CSS.highlights) CSS.highlights.delete('suna-ban');
  _hlMatches = [];

  const b = document.getElementById('suna-ban-btn');
  if (window._sunaBanEnabled === false) {
    if (b) b.style.display = 'none';
    return;
  }

  const { nodes: textNodes, combined } = collectTextNodes(editor);
  const allWords = [...BAN_WORDS, ...(window._sunaCustomWords || [])];
  const matches = findMatches(combined, allWords);

  const hlRanges = [];
  let textNodeIndex = 0;
  for (const match of matches) {
    while (
      textNodeIndex < textNodes.length &&
      match.pos >= textNodes[textNodeIndex].start + textNodes[textNodeIndex].len
    ) {
      textNodeIndex++;
    }
    const tn = textNodes[textNodeIndex];
    if (!tn || match.pos < tn.start || match.pos >= tn.start + tn.len) continue;
    try {
      const startOff = match.pos - tn.start;
      const endOff = Math.min(startOff + match.len, tn.len);
      const range = new Range();
      range.setStart(tn.node, startOff);
      range.setEnd(tn.node, endOff);
      hlRanges.push(range);
      _hlMatches.push({ range, match });
    } catch(e) {}
  }

  if (CSS.highlights && hlRanges.length) {
    CSS.highlights.set('suna-ban', new Highlight(...hlRanges));
  }

  updateBtn(editor, matches);
}

let btn = null;
let _btnEditor = null;
let _btnRO = null;

function getBtn() {
  if (!btn || !btn.isConnected) {
    btn = document.createElement('div');
    btn.id = 'suna-ban-btn';
    btn.style.zIndex = '99999';
    btn.addEventListener('click', _onBtnClick);
    document.body.appendChild(btn);
  }
  return btn;
}

function _onBtnClick(e) {
  e.stopPropagation();
  e.preventDefault();
  if (window._sunaBanEnabled === false) return;
  const editor = _btnEditor;
  if (!editor || !editor.isConnected) return;
  const items = [];
  const seen = new Set();
  const text = editor.innerText;
  const allWords = [...BAN_WORDS, ...(window._sunaCustomWords || [])];
  findMatches(text, allWords).forEach(m => {
    if (!seen.has(m.bw.phrase)) { seen.add(m.bw.phrase); items.push({ text: m.text, bw: m.bw }); }
  });
  const btnLeft = parseFloat(btn.style.left) || 100;
  const btnTop  = parseFloat(btn.style.top)  || 100;
  const W = 290;
  const left = Math.max(8, Math.min(btnLeft - W + 22, window.innerWidth - W - 8));
  showTooltipAt(items, left, btnTop);
}

function repositionBtn() {
  if (!btn || btn.style.display === 'none') return;
  if (window._sunaBanEnabled === false) { btn.style.display = 'none'; hideTooltip(); return; }
  if (!_btnEditor || !_btnEditor.isConnected) { btn.style.display = 'none'; hideTooltip(); return; }
  const rect = _btnEditor.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) { btn.style.display = 'none'; return; }
  btn.style.left = (rect.right - 28) + 'px';
  btn.style.top  = (rect.bottom - 28) + 'px';
}

window.addEventListener('scroll', repositionBtn, true);
window.addEventListener('resize', repositionBtn);

function updateBtn(editor, matches) {
  const b = getBtn();
  const unique = new Set(matches.map(m => m.bw.phrase)).size;
  if (!unique) { b.style.display = 'none'; _btnEditor = null; return; }
  _btnEditor = editor;
  b.style.display = 'flex';
  b.style.pointerEvents = 'auto';
  b.textContent = unique;
  const rect = editor.getBoundingClientRect();
  b.style.left = (rect.right - 28) + 'px';
  b.style.top  = (rect.bottom - 28) + 'px';
  if (typeof ResizeObserver !== 'undefined') {
    if (!_btnRO) _btnRO = new ResizeObserver(repositionBtn);
    _btnRO.disconnect();
    _btnRO.observe(editor);
  }
}

function handleEditorClick(e, editor) {
  if (window._sunaBanEnabled === false) return;
  if (!_hlMatches.length) return;
  let caret = null;
  if (document.caretRangeFromPoint) {
    caret = document.caretRangeFromPoint(e.clientX, e.clientY);
  } else if (document.caretPositionFromPoint) {
    const pos = document.caretPositionFromPoint(e.clientX, e.clientY);
    if (pos) { caret = new Range(); caret.setStart(pos.offsetNode, pos.offset); }
  }
  if (!caret) return;
  for (const { range, match } of _hlMatches) {
    if (caret.compareBoundaryPoints(Range.START_TO_START, range) >= 0 &&
        caret.compareBoundaryPoints(Range.END_TO_END, range) <= 0) {
      showTooltip([{ text: match.text, bw: match.bw }], e.clientX, e.clientY);
      return;
    }
  }
}

const watchedEditors = new Set();
let pageObs = null;
let pageObserverActive = false;

let redrawTimer = null;
let redrawEditor = null;

function scheduleRedraw(editor) {
  redrawEditor = editor;
  clearTimeout(redrawTimer);
  redrawTimer = setTimeout(() => {
    const target = redrawEditor;
    redrawTimer = null;
    redrawEditor = null;
    if (window._sunaBanEnabled === true && target && target.isConnected) redraw(target);
  }, 400);
}

function watch(editor) {
  if (editor._sunaWatching || window._sunaBanEnabled === false) return;
  editor._sunaWatching = true;
  watchedEditors.add(editor);

  const obs = new MutationObserver(() => scheduleRedraw(editor));
  editor._sunaEditorObserver = obs;
  obs.observe(editor, { childList: true, subtree: true, characterData: true });

  if (!editor._sunaClickHandler) {
    editor._sunaClickHandler = e => handleEditorClick(e, editor);
    editor.addEventListener('click', editor._sunaClickHandler);
  }

  redraw(editor);
  editor._sunaInitialRedrawTimer = setTimeout(() => {
    editor._sunaInitialRedrawTimer = null;
    if (window._sunaBanEnabled !== false && editor.isConnected) redraw(editor);
  }, 500);
}

function setBanEnabled(enabled) {
  window._sunaBanEnabled = enabled !== false;

  if (!window._sunaBanEnabled) {
    if (pageObs) pageObs.disconnect();
    pageObserverActive = false;

    clearTimeout(redrawTimer);
    redrawTimer = null;
    redrawEditor = null;

    watchedEditors.forEach(editor => {
      editor._sunaEditorObserver?.disconnect();
      clearTimeout(editor._sunaInitialRedrawTimer);
      editor._sunaEditorObserver = null;
      editor._sunaInitialRedrawTimer = null;
      editor._sunaWatching = false;
    });
    watchedEditors.clear();

    if (CSS.highlights) CSS.highlights.delete('suna-ban');
    _hlMatches = [];
    if (btn) btn.style.display = 'none';
    _btnEditor = null;
    if (_btnRO) _btnRO.disconnect();
    hideTooltip();
    return;
  }

  if (pageObs && !pageObserverActive) {
    pageObs.observe(document.body, { childList: true, subtree: true });
    pageObserverActive = true;
  }
  document.querySelectorAll('[contenteditable="true"]').forEach(watch);
}

window._sunaCustomWords = [];
window._sunaExclusions = [];

window.addEventListener('suna-ban-exclusions', e => {
  window._sunaExclusions = (e.detail || []).map(s => s.toLowerCase().trim()).filter(Boolean);
  const editor = document.querySelector('.ck-editor__editable');
  if (editor) {
    if (typeof redraw === 'function') redraw(editor);
  }
});

window.addEventListener('suna-custom-words', e => {
  const builtin = new Set(BAN_WORDS.map(w => w.phrase.toLowerCase()));
  const seen = new Set();
  const localWords = [];

  (e.detail || []).forEach(w => {
    const raw = (typeof w === 'string') ? w : (w && w.phrase);
    const phrase = String(raw || '').trim().toLowerCase();
    if (!phrase || builtin.has(phrase) || seen.has(phrase)) return;
    seen.add(phrase);
    localWords.push({
      phrase,
      why: (typeof w === 'object' && w.why) || 'Пользовательское правило',
      replace: (typeof w === 'object' && w.replace) || 'Убрать',
      category: 'Пользовательские'
    });
  });

  window._sunaCustomWords = localWords;
});

let banInitialized = false;

function initializeBan(enabled) {
  if (banInitialized) return;
  banInitialized = true;
  setBanEnabled(enabled);
}

window.addEventListener('suna-ban-init', e => initializeBan(e.detail));

const initialBanSetting = document.documentElement?.getAttribute('data-suna-ban-enabled');
if (initialBanSetting !== null) initializeBan(initialBanSetting === 'true');

pageObs = new MutationObserver(() => {
  if (window._sunaBanEnabled === false) return;
  document.querySelectorAll('[contenteditable="true"]').forEach(el => { if (!el._sunaWatching) watch(el); });
  if (btn && btn.style.display !== 'none' && (!_btnEditor || !_btnEditor.isConnected)) {
    btn.style.display = 'none';
    _btnEditor = null;
    hideTooltip();
  }
});

// Если настройка успела прийти до создания pageObs, подключаем Observer
// сразу после его создания, иначе новые редакторы останутся без мониторинга.
if (window._sunaBanEnabled === true && document.body) {
  pageObs.observe(document.body, { childList: true, subtree: true });
  pageObserverActive = true;
}

// Подсветка запускается один раз после получения настройки при загрузке вкладки.
if (!banInitialized && eddyDisabled) initializeBan(false);

})();