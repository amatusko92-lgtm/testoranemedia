import { Block, BlockData, BlockType, items, list, str, uid } from './types';
import { galleryData, profileData, showcaseData, storyData, xeldorReview, nettleReview, vivesyReview, grigoryReview, danyaReview, tariffsData } from './defaultPage';

export type FieldKind = 'text' | 'textarea' | 'image' | 'video' | 'url' | 'toggle' | 'select';
export type FieldDef = { key: string; label: string; kind: FieldKind; placeholder?: string; help?: string; options?: [string, string][]; wide?: boolean };
export type BlockDef = {
  type: BlockType;
  name: string;
  icon: string;
  description: string;
  fields: FieldDef[];
  itemFields?: FieldDef[];
  itemName?: string;
  addLabel?: string;
  /** Короткая подпись блока в списке слева. */
  summary: (d: BlockData) => string;
  /** Пустой элемент для кнопки «Добавить». */
  newItem?: () => Record<string, string | boolean>;
};

const TITLE_HELP = 'Перенос строки = новая строка. Слова в *звёздочках* выделяются курсивом.';
const LINK_HELP = 'Ссылка или якорь блока, например #contacts';
const title = (label = 'Заголовок'): FieldDef => ({ key: 'title', label, kind: 'textarea', help: TITLE_HELP, wide: true });
const eyebrow: FieldDef = { key: 'eyebrow', label: 'Надзаголовок (маленький текст сверху)', kind: 'text' };
const text = (label = 'Текст'): FieldDef => ({ key: 'text', label, kind: 'textarea', wide: true });
const cta: FieldDef[] = [
  { key: 'cta', label: 'Текст кнопки', kind: 'text', help: 'Пусто = кнопки нет' },
  { key: 'ctaLink', label: 'Куда ведёт кнопка', kind: 'url', placeholder: '#contacts', help: LINK_HELP },
];
const side: FieldDef = { key: 'imageSide', label: 'Фото', kind: 'select', options: [['right', 'Справа'], ['left', 'Слева']] };
const firstLine = (s: string) => s.replace(/\*/g, '').split('\n').join(' ').trim();
const count = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return `${n} ${m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? few : many}`;
};

export const BLOCKS: Record<BlockType, BlockDef> = {
  hero: {
    type: 'hero', name: 'Главный экран', icon: '◆', description: 'Первый экран: большой заголовок, фото и кнопка.',
    fields: [eyebrow, title(), { key: 'description', label: 'Подзаголовок', kind: 'textarea', wide: true }, ...cta, { key: 'image', label: 'Фото', kind: 'image', wide: true }],
    summary: d => firstLine(str(d, 'title')),
  },
  marquee: {
    type: 'marquee', name: 'Бегущая строка', icon: '⇢', description: 'Лента слов, которая бесконечно прокручивается.',
    fields: [{ key: 'words', label: 'Слова через запятую', kind: 'textarea', wide: true, placeholder: 'Личный бренд, Контент, Свобода' }],
    summary: d => str(d, 'words').split(',').slice(0, 3).join(' · '),
  },
  about: {
    type: 'about', name: 'Обо мне', icon: '◐', description: 'Заголовок, рассказ и фото.',
    fields: [title(), text(), { key: 'linkText', label: 'Текст ссылки под текстом', kind: 'text' }, { key: 'linkHref', label: 'Куда ведёт ссылка', kind: 'url', help: LINK_HELP }, side, { key: 'image', label: 'Фото', kind: 'image', wide: true }],
    summary: d => firstLine(str(d, 'title')),
  },
  timeline: {
    type: 'timeline', name: 'Путь / этапы', icon: '⋮', description: 'Пронумерованные этапы с датами.',
    fields: [title(), text('Подпись справа от заголовка')],
    itemName: 'Этап', addLabel: 'Добавить этап',
    itemFields: [{ key: 'meta', label: 'Метка (дата / этап)', kind: 'text' }, { key: 'title', label: 'Заголовок этапа', kind: 'text' }, { key: 'text', label: 'Описание', kind: 'textarea', wide: true }],
    newItem: () => ({ meta: '', title: 'Новый этап', text: '' }),
    summary: d => count(list(d).length, 'этап', 'этапа', 'этапов'),
  },
  stats: {
    type: 'stats', name: 'Цифры', icon: '#', description: 'Крупные цифры с подписями — результаты, охваты, факты.',
    fields: [],
    itemName: 'Цифра', addLabel: 'Добавить цифру',
    itemFields: [{ key: 'value', label: 'Значение', kind: 'text', placeholder: '5.1 млн ₽' }, { key: 'label', label: 'Подпись', kind: 'text' }, { key: 'text', label: 'Пояснение (необязательно)', kind: 'text', wide: true }],
    newItem: () => ({ value: '0', label: 'Подпись', text: '' }),
    summary: d => list(d).map(i => str(i, 'value')).slice(0, 3).join(' · '),
  },
  media: {
    type: 'media', name: 'Видео + Miro', icon: '▶', description: 'Видео и/или доска Miro. Подходит для «Блога на миллион».',
    fields: [eyebrow, title(), text(),
      { key: 'videoUrl', label: 'Ссылка на видео', kind: 'url', placeholder: 'https://youtube.com/watch?v=…', help: 'YouTube, RuTube, VK Видео или прямая ссылка на .mp4', wide: true },
      { key: 'miroUrl', label: 'Ссылка на доску Miro', kind: 'url', placeholder: 'https://miro.com/app/board/…', help: 'В Miro: Share → «Anyone with the link can view», затем скопировать ссылку', wide: true },
      { key: 'cover', label: 'Обложка / логотип (рядом с заголовком)', kind: 'image', wide: true, help: 'Пусто — блок без обложки' },
      { key: 'showVideo', label: 'Показывать видео', kind: 'toggle' }, { key: 'showMiro', label: 'Показывать Miro', kind: 'toggle' }, ...cta],
    summary: d => [bool(d, 'showVideo') && (str(d, 'videoUrl') ? 'видео ✓' : 'видео — нет ссылки'), bool(d, 'showMiro') && (str(d, 'miroUrl') ? 'Miro ✓' : 'Miro — нет ссылки')].filter(Boolean).join(' · ') || 'ничего не включено',
  },
  testimonials: {
    type: 'testimonials', name: 'Отзывы', icon: '❝', description: 'Карточки отзывов: аватар, результат, цифры, цитата, текст и скрины.',
    fields: [eyebrow, title(), text('Подпись под заголовком'), { key: 'align', label: 'Заголовок', kind: 'select', options: [['left', 'Слева'], ['center', 'По центру']] }],
    itemName: 'Отзыв', addLabel: 'Добавить отзыв',
    itemFields: [
      { key: 'name', label: 'Ник / имя', kind: 'text' }, { key: 'niche', label: 'Ниша / кто это', kind: 'text', placeholder: 'YouTube Shorts · участник приватки' },
      { key: 'avatar', label: 'Аватарка', kind: 'image', wide: true },
      { key: 'result', label: 'Главный результат (крупно, золотом)', kind: 'text', wide: true, placeholder: '956 → 9 342 подписчика за 4 дня' },
      { key: 'date', label: 'Период / дата', kind: 'text', placeholder: '13 → 17 ноября' },
      { key: 'stats', label: 'Цифры — каждая с новой строки', kind: 'textarea', wide: true, placeholder: '270 тыс. | просмотров за 48 часов', help: 'Формат: значение | подпись. Пусто — без цифр.' },
      { key: 'quote', label: 'Короткая цитата (крупно)', kind: 'textarea', wide: true },
      { key: 'text', label: 'Полный текст отзыва', kind: 'textarea', wide: true, help: 'Пустая строка между абзацами. На сайте показывается начало и кнопка «Читать полностью».' },
      { key: 'image', label: 'Скрин 1', kind: 'image', wide: true }, { key: 'image2', label: 'Скрин 2', kind: 'image', wide: true }, { key: 'image3', label: 'Скрин 3', kind: 'image', wide: true },
      { key: 'image4', label: 'Скрин 4', kind: 'image', wide: true }, { key: 'image5', label: 'Скрин 5', kind: 'image', wide: true }, { key: 'image6', label: 'Скрин 6', kind: 'image', wide: true },
      { key: 'image7', label: 'Скрин 7', kind: 'image', wide: true }, { key: 'image8', label: 'Скрин 8', kind: 'image', wide: true },
      { key: 'shotLeft', label: 'Первый скрин — под текстом слева', kind: 'toggle', help: 'Удобно, когда второй скрин высокий (TikTok, телефон).' }],
    newItem: () => ({ name: 'Ник', niche: '', avatar: '', result: 'Результат', date: '', stats: '', quote: '', text: '', image: '', image2: '', image3: '' }),
    summary: d => list(d).length ? count(list(d).length, 'отзыв', 'отзыва', 'отзывов') : 'пусто',
  },
  faq: {
    type: 'faq', name: 'Вопросы и ответы', icon: '?', description: 'Раскрывающийся список частых вопросов.',
    fields: [title()],
    itemName: 'Вопрос', addLabel: 'Добавить вопрос',
    itemFields: [{ key: 'q', label: 'Вопрос', kind: 'text', wide: true }, { key: 'a', label: 'Ответ', kind: 'textarea', wide: true }],
    newItem: () => ({ q: 'Новый вопрос', a: '' }),
    summary: d => count(list(d).length, 'вопрос', 'вопроса', 'вопросов'),
  },
  pricing: {
    type: 'pricing', name: 'Тарифы', icon: '₽', description: 'Карточки тарифов или форматов участия с ценой.',
    fields: [eyebrow, title(), text('Подпись под заголовком')],
    itemName: 'Тариф', addLabel: 'Добавить тариф',
    itemFields: [{ key: 'badge', label: 'Плашка сверху', kind: 'text', placeholder: 'Ограниченный оффер', help: 'Пусто = без плашки' },
      { key: 'name', label: 'Название', kind: 'text' }, { key: 'price', label: 'Цена', kind: 'text', placeholder: '18 900 ₽' }, { key: 'priceNote', label: 'Подпись к цене', kind: 'text', placeholder: 'навсегда' },
      { key: 'text', label: 'Короткое описание', kind: 'textarea', wide: true },
      { key: 'cta', label: 'Главная кнопка', kind: 'text' }, { key: 'link', label: 'Ссылка главной кнопки', kind: 'url', help: LINK_HELP },
      { key: 'cta2', label: 'Вторая кнопка', kind: 'text', help: 'Пусто = кнопки нет' }, { key: 'link2', label: 'Ссылка второй кнопки', kind: 'url', help: LINK_HELP },
      { key: 'featuresTitle', label: 'Заголовок списка', kind: 'text', placeholder: 'Что входит' },
      { key: 'features', label: 'Что входит — каждый пункт с новой строки', kind: 'textarea', wide: true },
      { key: 'featured', label: 'Выделить рамкой', kind: 'toggle' }],
    newItem: () => ({ badge: '', name: 'Тариф', price: '', priceNote: '', text: '', cta: 'Купить', link: '#contacts', cta2: 'Задать вопрос', link2: '#contacts', featuresTitle: '', features: '', featured: false }),
    summary: d => list(d).map(i => str(i, 'name')).join(' · '),
  },
  imageText: {
    type: 'imageText', name: 'Фото + текст', icon: '▣', description: 'Большое фото рядом с заголовком и текстом.',
    fields: [eyebrow, title(), text(), ...cta, side, { key: 'image', label: 'Фото', kind: 'image', wide: true }],
    summary: d => firstLine(str(d, 'title')),
  },
  text: {
    type: 'text', name: 'Текст', icon: '¶', description: 'Заголовок и абзац текста — для манифеста или объяснения.',
    fields: [eyebrow, title(), text(), { key: 'align', label: 'Выравнивание', kind: 'select', options: [['left', 'По левому краю'], ['center', 'По центру']] }],
    summary: d => firstLine(str(d, 'title')) || str(d, 'text').slice(0, 40),
  },
  cta: {
    type: 'cta', name: 'Призыв к действию', icon: '↗', description: 'Яркая полоса с одним предложением и кнопкой.',
    fields: [eyebrow, title(), text(), ...cta, { key: 'tone', label: 'Цвет фона', kind: 'select', options: [['gold', 'Золотой'], ['dark', 'Тёмный'], ['terra', 'Терракотовый']] }],
    summary: d => firstLine(str(d, 'title')),
  },
  gallery: {
    type: 'gallery', name: 'Галерея', icon: '▦', description: 'Сетка фотографий с подписями.',
    fields: [title(), text('Подпись справа от заголовка')],
    itemName: 'Фото', addLabel: 'Добавить фото',
    itemFields: [{ key: 'image', label: 'Фото', kind: 'image', wide: true }, { key: 'caption', label: 'Подпись', kind: 'text', wide: true }],
    newItem: () => ({ image: '', caption: '' }),
    summary: d => count(list(d).length, 'фото', 'фото', 'фото'),
  },
  profile: {
    type: 'profile', name: 'Кто я', icon: '☺', description: 'Карточки: имя, цифры, счётчик до дембеля, рассказ, путь, соцсети и большое фото.',
    fields: [title('Заголовок над блоком'), { key: 'name', label: 'Имя', kind: 'text' }, { key: 'role', label: 'Деятельность', kind: 'text' },
      { key: 'dembelDate', label: 'Дата дембеля', kind: 'text', placeholder: '2027-04-24', help: 'Формат ГГГГ-ММ-ДД. На сайте сам считается остаток дней. Пусто — счётчика нет.' },
      { key: 'dembelLabel', label: 'Подпись счётчика', kind: 'text', placeholder: 'до дембеля' },
      text('Рассказ о себе'),
      { key: 'pathTitle', label: 'Заголовок пути', kind: 'text', placeholder: 'Мой путь' },
      { key: 'path', label: 'Мой путь — каждый шаг с новой строки', kind: 'textarea', wide: true, placeholder: 'НАЧАЛО | Нулевая точка | Обычный парень из Челябинска…', help: 'Формат строки: метка | заголовок | описание. Можно и короче: «метка | описание» или просто текст.' },
      { key: 'image', label: 'Фото (лучше вертикальное)', kind: 'image', wide: true },
      { key: 'proof', label: 'Скрин результатов (статистика)', kind: 'image', wide: true, help: 'Показывается карточкой под рассказом. Пусто — не показывать.' },
      { key: 'proofCaption', label: 'Подпись к скрину', kind: 'text', wide: true },
      { key: 'telegram', label: 'Telegram', kind: 'text', placeholder: '@username или ссылка' }, { key: 'instagram', label: 'Instagram', kind: 'text', placeholder: '@username' },
      { key: 'youtube', label: 'YouTube', kind: 'text', placeholder: '@channel или ссылка' }, { key: 'vk', label: 'ВКонтакте', kind: 'text', placeholder: 'vk.com/…' }],
    itemName: 'Цифра', addLabel: 'Добавить цифру',
    itemFields: [{ key: 'value', label: 'Значение', kind: 'text', placeholder: '5.1 млн ₽' }, { key: 'label', label: 'Подпись', kind: 'text', placeholder: 'с блога' }],
    newItem: () => ({ value: '0', label: 'подпись' }),
    summary: d => [str(d, 'name'), list(d).map(i => str(i, 'value')).slice(0, 2).join(' · ')].filter(Boolean).join(' — '),
  },
  story: {
    type: 'story', name: 'Что такое БНМ', icon: '◆', description: 'История, направления с фото и карточка продюсирования.',
    fields: [eyebrow, title(), text('История (каждый абзац с новой строки)'),
      { key: 'highlight', label: 'Крупная фраза после истории', kind: 'textarea', help: TITLE_HELP },
      { key: 'image', label: 'Фото к истории', kind: 'image', wide: true }, { key: 'caption', label: 'Подпись к фото', kind: 'text' },
      { key: 'pillarsTitle', label: 'Заголовок направлений', kind: 'text' },
      { key: 'moreText', label: 'Большая кнопка после направлений', kind: 'text', help: 'Пусто = кнопки нет' },
      { key: 'moreNote', label: 'Подпись под кнопкой', kind: 'text' },
      { key: 'moreLink', label: 'Куда ведёт большая кнопка', kind: 'url', placeholder: 'https://teletype.in/@orane/blogmillion', help: LINK_HELP },
      { key: 'showProd', label: 'Показывать карточку продюсирования здесь', kind: 'toggle', help: 'Сейчас продюсирование показано в тарифах внизу страницы.' },
      { key: 'prodEyebrow', label: 'Продюсирование: надзаголовок', kind: 'text' },
      { key: 'prodTitle', label: 'Продюсирование: заголовок', kind: 'textarea', help: TITLE_HELP },
      { key: 'prodLead', label: 'Продюсирование: главная фраза', kind: 'textarea' },
      { key: 'prodText', label: 'Продюсирование: описание', kind: 'textarea' },
      { key: 'prodListTitle', label: 'Заголовок списка', kind: 'text' },
      { key: 'prodList', label: 'Пункты работы — каждый с новой строки', kind: 'textarea', wide: true },
      { key: 'prodImage', label: 'Картинка в карточке продюсирования', kind: 'image', wide: true, help: 'Пусто — без картинки. Можно убрать карточку целиком, очистив заголовок.' },
      ...cta],
    itemName: 'Направление', addLabel: 'Добавить направление',
    itemFields: [{ key: 'icon', label: 'Эмодзи', kind: 'text', placeholder: '🧠' }, { key: 'title', label: 'Название', kind: 'text' },
      { key: 'text', label: 'Описание', kind: 'textarea', wide: true }, { key: 'image', label: 'Фото', kind: 'image', wide: true }],
    newItem: () => ({ icon: '✨', title: 'Новое направление', text: 'Описание', image: '' }),
    summary: d => `${list(d).length} направл. · ${str(d, 'prodTitle') ? 'с продюсированием' : 'без продюсирования'}`,
  },
  showcase: {
    type: 'showcase', name: 'Видео БНМ', icon: '▶', description: 'Большое видео (можно загрузить файл), логотип, описание и кнопки.',
    fields: [eyebrow, title(),
      { key: 'video', label: 'Видео', kind: 'video', wide: true, help: 'Загрузи файл (MP4 до 50 МБ) или вставь ссылку: YouTube, RuTube, VK Видео, прямая ссылка на .mp4.' },
      { key: 'poster', label: 'Обложка видео (кадр до запуска)', kind: 'image', wide: true, help: 'Необязательно. Без обложки показывается первый кадр.' },
      { key: 'logo', label: 'Логотип', kind: 'image', wide: true },
      { key: 'name', label: 'Название рядом с логотипом', kind: 'text' },
      text('Краткое описание'),
      ...cta, { key: 'cta2', label: 'Вторая кнопка', kind: 'text', help: 'Пусто = кнопки нет' }, { key: 'cta2Link', label: 'Куда ведёт вторая кнопка', kind: 'url', placeholder: '#voices', help: LINK_HELP }],
    summary: d => str(d, 'video') ? (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(str(d, 'video')) ? 'видео: файл ✓' : 'видео: ссылка ✓') : 'видео не добавлено',
  },
  contacts: {
    type: 'contacts', name: 'Контакты', icon: '✉', description: 'Финальный блок со ссылками на соцсети и почту.',
    fields: [eyebrow, title(), text(), { key: 'button', label: 'Текст кнопки письма', kind: 'text' },
      { key: 'email', label: 'Email', kind: 'text' }, { key: 'telegram', label: 'Telegram', kind: 'text', placeholder: '@username или ссылка' },
      { key: 'instagram', label: 'Instagram', kind: 'text', placeholder: '@username' }, { key: 'youtube', label: 'YouTube', kind: 'text', placeholder: '@channel или ссылка' },
      { key: 'vk', label: 'ВКонтакте', kind: 'text', placeholder: 'vk.com/…' }],
    summary: d => [str(d, 'email'), str(d, 'telegram')].filter(Boolean).join(' · '),
  },
};

function bool(d: BlockData, key: string) { return d[key] === true; }

/* ---------- Заготовки ---------- */

export type Preset = { id: string; category: string; name: string; description: string; type: BlockType; nav?: string; data: () => BlockData };

const T = 'Текст-пример — замени на свой.';

export const PRESETS: Preset[] = [
  // Первый экран
  { id: 'hero', category: 'Первый экран', type: 'hero', name: 'Главный экран', description: 'Заголовок, подзаголовок, кнопка и фото.',
    data: () => ({ eyebrow: 'КОНТЕНТ-КРЕАТОР & МЕДИА', title: 'Строю свободную\nжизнь с нуля', description: 'Короткое обещание — одна-две строки.', cta: 'Связаться', ctaLink: '#contacts', image: '/oleg-hero.jpg' }) },
  { id: 'marquee', category: 'Первый экран', type: 'marquee', name: 'Бегущая строка', description: 'Разделитель из ключевых слов.',
    data: () => ({ words: 'Личный бренд, Медийность, Контент, Свобода, ORANE' }) },

  // О себе
  { id: 'profile', category: 'О себе', type: 'profile', name: 'Кто я — карточки', nav: 'Обо мне', description: 'Имя, цифры, счётчик до дембеля, путь, соцсети и фото.',
    data: () => profileData() },
  { id: 'about', category: 'О себе', type: 'about', name: 'Обо мне', nav: 'Обо мне', description: 'Рассказ о себе с фото.',
    data: () => ({ title: 'Я — *Олег Орейн*,\nи вот моя история.', text: T, linkText: 'Познакомиться ближе', linkHref: '#contacts', imageSide: 'right', image: '/oleg-pool.jpg' }) },
  { id: 'timeline', category: 'О себе', type: 'timeline', name: 'Путь по шагам', nav: 'Путь', description: 'Этапы от старта до цели.',
    data: () => ({ title: 'Мой\n*путь.*', text: 'От нулевой точки до цели — по шагам.', items: items([{ meta: 'НАЧАЛО', title: 'Точка А', text: T }, { meta: 'ПРОРЫВ', title: 'Первый результат', text: T }, { meta: 'СЕЙЧАС', title: 'Где я сейчас', text: T }]) }) },
  { id: 'stats', category: 'О себе', type: 'stats', name: 'Цифры', nav: 'Цифры', description: '4 крупных показателя.',
    data: () => ({ items: items([{ value: '5.1 млн ₽', label: 'Заработано с блога', text: '' }, { value: '4 200+', label: 'Подписчиков', text: '' }, { value: '1 000+', label: 'Просмотров на пост', text: '' }, { value: '21 год', label: 'Возраст', text: '' }]) }) },
  { id: 'story', category: 'О себе', type: 'imageText', name: 'История с фото', description: 'Фото слева, текст справа.',
    data: () => ({ eyebrow: 'ИСТОРИЯ', title: 'Один день\n*из жизни.*', text: T, cta: '', ctaLink: '#contacts', imageSide: 'left', image: '/oleg-pool.jpg' }) },
  { id: 'manifest', category: 'О себе', type: 'text', name: 'Манифест', description: 'Крупный текст по центру — во что ты веришь.',
    data: () => ({ eyebrow: 'МАНИФЕСТ', title: 'Свобода —\nэто *навык.*', text: T, align: 'center' }) },

  // Продукт
  { id: 'story', category: 'Продукт', type: 'story', name: 'Что такое БНМ', nav: 'Что такое БНМ', description: 'История, 4 направления с фото и продюсирование.',
    data: () => storyData() },
  { id: 'showcase', category: 'Продукт', type: 'showcase', name: 'Видео БНМ', nav: 'БНМ', description: 'Видео на всю ширину + логотип, описание и кнопки.',
    data: () => showcaseData() },
  { id: 'bnm', category: 'Продукт', type: 'media', name: 'Блог на миллион', nav: 'БНМ', description: 'Видео + карта системы в Miro + кнопка.',
    data: () => ({ eyebrow: 'БНМ / СИСТЕМА', title: 'Блог\n*на миллион.*', text: 'Посмотри видео и изучи карту системы — всё по шагам.', cover: '/bnm-cover.jpg', videoUrl: '', miroUrl: '', showVideo: true, showMiro: true, cta: 'Хочу в БНМ', ctaLink: '#contacts' }) },
  { id: 'video', category: 'Продукт', type: 'media', name: 'Только видео', description: 'Один плеер: YouTube, RuTube, VK или mp4.',
    data: () => ({ eyebrow: 'ВИДЕО', title: 'Смотри\n*сам.*', text: '', videoUrl: '', miroUrl: '', showVideo: true, showMiro: false, cta: '', ctaLink: '#contacts' }) },
  { id: 'miro', category: 'Продукт', type: 'media', name: 'Только доска Miro', description: 'Интерактивная карта на всю ширину.',
    data: () => ({ eyebrow: 'КАРТА', title: 'Вся система\n*на одной доске.*', text: '', videoUrl: '', miroUrl: '', showVideo: false, showMiro: true, cta: '', ctaLink: '#contacts' }) },
  { id: 'pricing', category: 'Продукт', type: 'pricing', name: 'Тарифы', nav: 'Тарифы', description: 'Две карточки: БНМ навсегда и продюсирование.',
    data: () => tariffsData() },
  { id: 'faq', category: 'Продукт', type: 'faq', name: 'Вопросы и ответы', nav: 'FAQ', description: 'Снимает частые возражения.',
    data: () => ({ title: 'Частые\n*вопросы.*', items: items([
      { q: 'Подойдёт, если я начинаю с нуля?', a: T }, { q: 'Сколько времени нужно в день?', a: T }, { q: 'Когда будут первые результаты?', a: T }, { q: 'Как проходит обучение?', a: T }]) }) },

  // Доверие
  { id: 'reviews', category: 'Доверие', type: 'testimonials', name: 'Отзывы — карточки', nav: 'Отзывы', description: 'Аватар, результат золотом, цифры, цитата, текст и скрины.',
    data: () => ({ eyebrow: 'ШАГ 2 · РЕЗУЛЬТАТЫ', title: 'Посмотри, что\n*говорят другие*', text: 'Реальные результаты участников — их словами и со скринами статистики.', align: 'center', items: [xeldorReview(), nettleReview(), grigoryReview(), danyaReview(), { ...vivesyReview(), shotLeft: true }] }) },
  { id: 'screens', category: 'Доверие', type: 'testimonials', name: 'Отзывы-скриншоты', description: 'Для скринов из переписок и сторис.',
    data: () => ({ title: 'Скрины\n*от учеников.*', text: 'Без редактуры — как прислали.', items: items([1, 2, 3].map(() => ({ name: 'Имя', result: '', text: '', image: '' }))) }) },
  { id: 'gallery', category: 'Доверие', type: 'gallery', name: 'Галерея', description: 'Сетка фотографий с подписями.',
    data: () => galleryData() },

  // Действие
  { id: 'cta-gold', category: 'Действие', type: 'cta', name: 'Призыв — золотой', description: 'Яркая полоса с кнопкой.',
    data: () => ({ eyebrow: 'НАБОР ОТКРЫТ', title: 'Готов начать\n*свой путь?*', text: 'Одно короткое предложение.', cta: 'Хочу в БНМ', ctaLink: '#contacts', tone: 'gold' }) },
  { id: 'cta-dark', category: 'Действие', type: 'cta', name: 'Призыв — тёмный', description: 'Спокойный вариант.',
    data: () => ({ eyebrow: 'ВОПРОСЫ?', title: 'Напиши\n*мне лично.*', text: '', cta: 'Написать', ctaLink: '#contacts', tone: 'dark' }) },
  { id: 'contacts', category: 'Действие', type: 'contacts', name: 'Контакты', nav: 'Контакты', description: 'Почта и соцсети, пустые скрываются.',
    data: () => ({ eyebrow: 'КОНТАКТЫ', title: 'Давай\nпоработаем\nвместе', text: T, button: 'Написать письмо', email: 'oraneyoutube@inbox.ru', telegram: '@oraneyt', instagram: '', youtube: '', vk: '' }) },
];

export const CATEGORIES = Array.from(new Set(PRESETS.map(p => p.category)));

export function blockFromPreset(p: Preset, id?: string): Block {
  return { id: id || uid(), type: p.type, nav: p.nav, data: p.data() };
}
