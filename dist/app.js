import { telegramUsername } from './order-config.js';

const lots = [
  { sticker: true, name: 'Под камерами', price: 10000, description: 'Место для имени или короткой надписи на узком стикере под камерами.' },
  { sticker: true, name: 'Слева на чехле', price: 7000, description: 'Место под логотип или небольшую иллюстрацию слева, под попсокетом.' },
  { sticker: true, name: 'Справа на чехле', price: 7000, description: 'Место под логотип или небольшую иллюстрацию справа, рядом с левым стикером.' },
  { sticker: true, name: 'Внизу чехла', price: 6000, description: 'Горизонтальный стикер со скруглёнными краями для названия компании или короткой фразы.' },
  { name: 'Попсокет', price: 15000, description: 'Магнитный держатель крепится в центре чехла на MagSafe. Выберите рисунок для его лицевой стороны.' },
  { name: 'Брендовый брелок', price: 10000, description: 'Ваш мерч на моём айфоне. Пришлите готовый брелок или логотип для изготовления. Я закреплю брелок на чехле и буду носить его.' },
];

const get = (id) => document.getElementById(id);
const pins = get('pins');
const dialog = get('dialog');
const order = get('order');
const telegramLink = get('telegram-order');
const username = telegramUsername.trim().replace(/^@/, '');
const hasTelegram = /^[a-zA-Z0-9_]{5,32}$/.test(username);
const formatMoney = new Intl.NumberFormat('ru-RU');
const formatNumber = (index) => String(index + 1).padStart(2, '0');
let opener;
let highlightSticker;
let choosePreviewSpot;

function highlight(index, enabled) {
  get('row-' + index).classList.toggle('active', enabled);
  get('pin-' + index).classList.toggle('active', enabled);
  highlightSticker?.(index, enabled);
}

function linkLot(control, index, activate = () => openLot(index, control)) {
  control.addEventListener('click', activate);
  control.addEventListener('pointerenter', () => highlight(index, true));
  control.addEventListener('pointerleave', () => highlight(index, false));
  control.addEventListener('focus', () => highlight(index, true));
  control.addEventListener('blur', () => highlight(index, false));
}

lots.forEach((lot, index) => {
  const row = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'lot';
  button.id = 'row-' + index;
  button.innerHTML = '<span class="lot-number">' + formatNumber(index) + '</span><span>' + lot.name +
    '</span><span class="lot-price">' + formatMoney.format(lot.price) + ' ₽</span><span class="arrow-icon arrow-up-right" aria-hidden="true"></span>';
  row.append(button);
  get(lot.sticker ? 'sticker-lots' : 'extras').append(row);
  linkLot(button, index);

  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = lot.sticker ? 'pin pin-sticker' : 'pin';
  pin.id = 'pin-' + index;
  pin.textContent = formatNumber(index);
  pin.setAttribute('aria-label', 'Лот ' + formatNumber(index) + '. ' + lot.name);
  pin.hidden = true;
  pins.append(pin);
  linkLot(pin, index, () => {
    if (lot.sticker && choosePreviewSpot) choosePreviewSpot(index);
    else openLot(index, pin);
  });
});
function setDialog(eyebrow, title, description, source) {
  opener = source;
  get('dialog-eyebrow').textContent = eyebrow;
  get('dialog-title').textContent = title;
  get('dialog-description').textContent = description;
  order.hidden = true;
}

function openLot(index, source) {
  const lot = lots[index];
  const number = formatNumber(index);
  const price = formatMoney.format(lot.price) + ' ₽';
  const message = 'Привет, Виктория! Хочу занять лот № ' + number + ' «' + lot.name +
    '» за ' + price + ' в проекте «Вика на связи». Давай обсудим макет и срок размещения.';
  setDialog('Лот ' + number, lot.name, lot.description, source);
  get('order-price').textContent = price;
  telegramLink.hidden = !hasTelegram;
  get('order-preview').hidden = hasTelegram;
  if (hasTelegram) {
    const url = new URL('https://t.me/' + username);
    url.searchParams.set('text', message);
    telegramLink.href = url.href;
  } else {
    get('order-message').value = message;
  }
  order.hidden = false;
  dialog.showModal();
}

get('about').addEventListener('click', (event) => {
  setDialog('Вика на связи', 'Как это работает',
    'Выберите место по фиксированной цене и напишите мне в Telegram. Мы согласуем макет и срок размещения, затем я пришлю ссылку на оплату. После оплаты размещу ваш стикер или мерч на чехле.',
    event.currentTarget);
  dialog.showModal();
});

dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => opener?.focus());

import('./phone.js')
  .then(({ mountPhone }) => {
    const phone = mountPhone(get('stage'), [...pins.children], get('poster'), get('reset'));
    highlightSticker = phone.highlightSticker;
    const lotView = get('lot-view');
    const exampleView = get('example-view');
    const previewToggle = get('preview-toggle');
    const preview = get('name-preview');
    const name = get('preview-name');
    let returnToExample = false;
    let activeSpot = 0;

    function setExample(enabled) {
      phone.showExample(enabled);
      lotView.setAttribute('aria-pressed', String(!enabled));
      exampleView.setAttribute('aria-pressed', String(enabled));
      get('hint').textContent = enabled ? 'Пример оформления · потяните, чтобы повернуть' : 'Потяните, чтобы повернуть';
    }
    function updateName() {
      phone.previewName(activeSpot, name.value.trim() || name.placeholder);
    }

    function selectSpot(index) {
      get('pin-' + activeSpot).setAttribute('aria-pressed', 'false');
      activeSpot = index;
      get('pin-' + index).setAttribute('aria-pressed', 'true');
      updateName();
    }

    function closePreview() {
      preview.hidden = true;
      previewToggle.setAttribute('aria-expanded', 'false');
      previewToggle.textContent = 'Попробовать свой текст';
      choosePreviewSpot = undefined;
      for (const pin of pins.children) pin.removeAttribute('aria-pressed');
      phone.previewName(null, '');
    }

    function switchView(showExample) {
      if (!preview.hidden) closePreview();
      setExample(showExample);
    }

    lotView.addEventListener('click', () => switchView(false));
    exampleView.addEventListener('click', () => switchView(true));
    get('choose-place').addEventListener('click', () => switchView(false));
    previewToggle.addEventListener('click', () => {
      if (!preview.hidden) {
        closePreview();
        setExample(returnToExample);
        return;
      }
      returnToExample = exampleView.getAttribute('aria-pressed') === 'true';
      preview.hidden = false;
      previewToggle.setAttribute('aria-expanded', 'true');
      previewToggle.textContent = 'Закрыть примерку';
      setExample(true);
      get('hint').textContent = 'Выберите стикер на айфоне';
      choosePreviewSpot = selectSpot;
      for (const pin of pins.querySelectorAll('.pin-sticker')) pin.setAttribute('aria-pressed', 'false');
      phone.restore();
      selectSpot(activeSpot);
    });
    name.addEventListener('input', updateName);
    get('preview-order').addEventListener('click', (event) => openLot(activeSpot, event.currentTarget));
    setExample(true);
    get('view-controls').hidden = false;
    previewToggle.hidden = false;
  })
  .catch(() => {
    get('stage').removeAttribute('tabindex');
    get('stage').style.cursor = 'auto';
    get('hint').textContent = 'Выберите место в списке';
  });
