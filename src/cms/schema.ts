import { Block, BlockData, BlockType, items, list, str, uid } from './types';
import { galleryData, profileData, showcaseData } from './defaultPage';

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
    type: 'testimonials', name: 'Отзывы', icon: '❝', description: 'Посты из Telegram-канала и/или свои карточки отзывов.',
    fields: [eyebrow, title(), text('Подпись под заголовком'), { key: 'align', label: 'Заголовок', kind: 'select', options: [['left', 'Слева'], ['center', 'По центру']] },
      { key: 'channelUrl', label: 'Канал с отзывами', kind: 'url', placeholder: 'https://t.me/oranereviews', help: 'Под отзывами появится кнопка «Все отзывы в Telegram»' },
      { key: 'channelCta', label: 'Текст кнопки канала', kind: 'text', placeholder: 'Все отзывы в Telegram' }],
    itemName: 'Отзыв', addLabel: 'Добавить карточку вручную',
    itemFields: [
      { key: 'tgPost', label: 'Ссылка на пост в Telegram', kind: 'url', placeholder: 'https://t.me/oranereviews/12', wide: true, help: 'Если указана — пост показывается целиком: текст, фото, скрины статистики. Остальные поля тогда не нужны.' },
      { key: 'name', label: 'Имя', kind: 'text' }, { key: 'result', label: 'Результат / кто это', kind: 'text' }, { key: 'text', label: 'Текст отзыва', kind: 'textarea', wide: true }, { key: 'image', label: 'Скриншот или фото (необязательно)', kind: 'image', wide: true }],
    newItem: () => ({ tgPost: '', name: 'Имя', result: '', text: '', image: '' }),
    summary: d => { const all = list(d); const tg = all.filter(i => str(i, 'tgPost')).length; return all.length ? `${count(all.length, 'отзыв', 'отзыва', 'отзывов')}${tg ? ` · ${tg} из Telegram` : ''}` : (str(d, 'channelUrl') ? 'только ссылка на канал' : 'пусто'); },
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
    fields: [title(), text('Подпись справа от заголовка')],
    itemName: 'Тариф', addLabel: 'Добавить тариф',
    itemFields: [{ key: 'name', label: 'Название', kind: 'text' }, { key: 'price', label: 'Цена', kind: 'text', placeholder: '9 900 ₽' }, { key: 'text', label: 'Что входит', kind: 'textarea', wide: true }, { key: 'cta', label: 'Текст кнопки', kind: 'text' }, { key: 'link', label: 'Ссылка кнопки', kind: 'url', help: LINK_HELP }, { key: 'featured', label: 'Выделить (рекомендуем)', kind: 'toggle' }],
    newItem: () => ({ name: 'Тариф', price: '', text: '', cta: 'Выбрать', link: '#contacts', featured: false }),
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
  { id: 'showcase', category: 'Продукт', type: 'showcase', name: 'Видео БНМ', nav: 'БНМ', description: 'Видео на всю ширину + логотип, описание и кнопки.',
    data: () => showcaseData() },
  { id: 'bnm', category: 'Продукт', type: 'media', name: 'Блог на миллион', nav: 'БНМ', description: 'Видео + карта системы в Miro + кнопка.',
    data: () => ({ eyebrow: 'БНМ / СИСТЕМА', title: 'Блог\n*на миллион.*', text: 'Посмотри видео и изучи карту системы — всё по шагам.', cover: '/bnm-cover.jpg', videoUrl: '', miroUrl: '', showVideo: true, showMiro: true, cta: 'Хочу в БНМ', ctaLink: '#contacts' }) },
  { id: 'video', category: 'Продукт', type: 'media', name: 'Только видео', description: 'Один плеер: YouTube, RuTube, VK или mp4.',
    data: () => ({ eyebrow: 'ВИДЕО', title: 'Смотри\n*сам.*', text: '', videoUrl: '', miroUrl: '', showVideo: true, showMiro: false, cta: '', ctaLink: '#contacts' }) },
  { id: 'miro', category: 'Продукт', type: 'media', name: 'Только доска Miro', description: 'Интерактивная карта на всю ширину.',
    data: () => ({ eyebrow: 'КАРТА', title: 'Вся система\n*на одной доске.*', text: '', videoUrl: '', miroUrl: '', showVideo: false, showMiro: true, cta: '', ctaLink: '#contacts' }) },
  { id: 'pricing', category: 'Продукт', type: 'pricing', name: 'Тарифы', nav: 'Тарифы', description: '3 формата участия, средний выделен.',
    data: () => ({ title: 'Форматы\n*участия.*', text: 'Выбери, как хочешь пройти путь.', items: items([
      { name: 'Самостоятельно', price: '— ₽', text: 'Доступ к материалам и карте системы.', cta: 'Выбрать', link: '#contacts', featured: false },
      { name: 'С поддержкой', price: '— ₽', text: 'Материалы + разборы и чат участников.', cta: 'Выбрать', link: '#contacts', featured: true },
      { name: 'Лично со мной', price: '— ₽', text: 'Индивидуальная работа и созвоны.', cta: 'Обсудить', link: '#contacts', featured: false }]) }) },
  { id: 'faq', category: 'Продукт', type: 'faq', name: 'Вопросы и ответы', nav: 'FAQ', description: 'Снимает частые возражения.',
    data: () => ({ title: 'Частые\n*вопросы.*', items: items([
      { q: 'Подойдёт, если я начинаю с нуля?', a: T }, { q: 'Сколько времени нужно в день?', a: T }, { q: 'Когда будут первые результаты?', a: T }, { q: 'Как проходит обучение?', a: T }]) }) },

  // Доверие
  { id: 'tgreviews', category: 'Доверие', type: 'testimonials', name: 'Отзывы из Telegram', nav: 'Отзывы', description: 'Посты канала целиком: фото, скрины статистики.',
    data: () => ({ eyebrow: 'ШАГ 2 · РЕЗУЛЬТАТЫ', title: 'Посмотри, что\n*говорят другие*', text: 'Реальные результаты учеников — прямо из Telegram-канала.', align: 'center', channelUrl: 'https://t.me/oranereviews', channelCta: 'Все отзывы в Telegram', items: [] }) },
  { id: 'testimonials', category: 'Доверие', type: 'testimonials', name: 'Отзывы', nav: 'Отзывы', description: '3 карточки: текст, имя, результат.',
    data: () => ({ title: 'Отзывы\n*учеников.*', text: 'Что говорят те, кто прошёл путь вместе со мной.', items: items([1, 2, 3].map(() => ({ name: 'Имя ученика', result: 'Результат / ниша', text: 'Текст отзыва.', image: '' }))) }) },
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
