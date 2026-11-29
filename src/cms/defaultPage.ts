import { Block, BlockData, ItemData, PAGE_VERSION, Page, items, list, str, uid } from './types';

/** Страница версии 5 (до перехода на «Кто я → видео БНМ → отзывы»). Нужна для переноса старых правок. */
function legacyPage(): Page {
  const blocks: Block[] = [
    { id: 'top', type: 'hero', data: { eyebrow: 'КОНТЕНТ-КРЕАТОР & МЕДИА', title: 'Строю свободную\nжизнь с нуля', description: 'БНМ — система для тех, кто хочет большего от своей жизни.', cta: 'Связаться', ctaLink: '#contacts', image: '/oleg-hero.jpg' } },
    { id: 'marquee', type: 'marquee', data: { words: 'Личный бренд, Медийность, Контент, Свобода, ORANE' } },
    { id: 'about', type: 'about', nav: 'Обо мне', data: { title: 'Я — *Олег Орейн*,\nмне 21 и я верю,\nчто всё возможно.', text: 'Заработал миллионы в интернете, но пока работаю грузчиком. Звучит как парадокс? Это моя реальность.\n\n24 апреля 2027 — дембель. А пока я строю свободную жизнь, личный бренд и медиа. Каждый день — шаг к тому, чтобы никогда не зависеть от чужих решений.\n\nЗдесь мой лайфстайл, мышление, деньги и закулисье всего пути. Без фейков, без инфоцыганства — только реальный путь от нуля.', linkText: 'Познакомиться ближе', linkHref: '#contacts', imageSide: 'right', image: '/oleg-pool.jpg' } },
    { id: 'path', type: 'timeline', nav: 'Путь', data: { title: 'От грузчика\n*до миллионов.*', text: 'Путь, который можно увидеть по шагам — от нулевой точки до полной свободы.', items: items([
      { meta: 'НАЧАЛО', title: 'Нулевая точка', text: 'Обычный парень из Челябинска. Ни связей, ни стартового капитала, ни понимания как работает интернет-бизнес. Только желание жить по-другому.' },
      { meta: 'ПЕРВЫЕ ШАГИ', title: 'Погружение в контент', text: 'Начал снимать, монтировать, разбираться в алгоритмах. Первые ролики — кринж. Но каждый следующий был лучше. Ночами учился тому, что не преподают ни в одном университете.' },
      { meta: 'ПРОРЫВ', title: '5.1 млн ₽ с блога', text: 'Нащупал формулу: личный бренд + правильная подача + монетизация аудитории. Деньги начали приходить — не разово, а системно. Блог стал полноценным бизнесом.' },
      { meta: 'СЕЙЧАС', title: 'Строю медиа-империю', text: 'Рабочие будни: днём грузчик, вечером — за ПК делаю то, что приносит в 10 раз больше. 93 смены до дембеля. Каждый день — инвестиция в будущее.' },
      { meta: '24.04.2027', title: 'Дембель → Полная свобода', text: 'Цель — к моменту выхода иметь такой фундамент, чтобы больше никогда не работать на кого-то. Личный бренд, медиа, команда и абсолютная свобода выбора.' },
    ]) } },
    { id: 'stats', type: 'stats', nav: 'Цифры', data: { items: items([
      { value: '5.1 млн ₽', label: 'Заработано с блога', text: '' },
      { value: '4 200+', label: 'Подписчиков в Telegram', text: '' },
      { value: '1 000+', label: 'Просмотров на пост', text: '' },
      { value: '21 год', label: 'Возраст', text: '' },
    ]) } },
    { id: 'bnm', type: 'media', label: 'Блог на миллион', nav: 'БНМ', data: { eyebrow: 'БНМ / СИСТЕМА', title: 'Блог\n*на миллион.*', text: 'Система, по которой я построил блог с нуля до 5.1 млн ₽. Посмотри видео и изучи карту системы — всё по шагам.', cover: '/bnm-cover.jpg', videoUrl: '', miroUrl: '', showVideo: true, showMiro: true, cta: 'Хочу в БНМ', ctaLink: '#contacts' } },
    { id: 'voices', type: 'testimonials', nav: 'Отзывы', data: { title: 'Отзывы\n*учеников.*', text: 'Реальные результаты — прямо из канала с отзывами.', channelUrl: 'https://t.me/oranereviews', channelCta: 'Все отзывы в Telegram', items: [] } },
    { id: 'contacts', type: 'contacts', nav: 'Контакты', data: { eyebrow: 'КОНТАКТЫ', title: 'Давай\nпоработаем\nвместе', text: 'Хочешь развить свои соцсети, построить личный бренд или начать зарабатывать на контенте? Напиши мне — обсудим.', button: 'Написать письмо', email: 'oraneyoutube@inbox.ru', telegram: '@oraneyt', instagram: '', youtube: '@Orane', vk: '' } },
  ];
  return { version: 5, blocks };
}

/** Перенос правок из старой версии CMS (orane-draft-v4), если они есть в браузере. */
export function migrateV4(old: Record<string, any>): Page {
  const page = legacyPage();
  const get = (id: string) => page.blocks.find(b => b.id === id)!;
  const conv = (arr: any[], map: (x: any) => Record<string, string>): ItemData[] =>
    (arr || []).map(x => ({ id: String(x.id), hidden: x.visible === false, ...map(x) }));
  try {
    if (old.hero) Object.assign(get('top').data, { eyebrow: old.hero.eyebrow, title: old.hero.title, description: old.hero.description, cta: old.hero.cta, image: old.hero.image });
    if (old.about) Object.assign(get('about').data, { title: String(old.about.title).replace('Олег Орейн', '*Олег Орейн*'), text: old.about.text, image: old.about.image });
    if (old.timeline) get('path').data.items = conv(old.timeline, x => ({ meta: x.meta || '', title: x.title, text: x.text }));
    if (old.stats) get('stats').data.items = conv(old.stats, x => ({ value: x.meta || '', label: x.title, text: x.text }));
    if (old.bnm) Object.assign(get('bnm').data, { eyebrow: old.bnm.eyebrow, text: old.bnm.text, videoUrl: old.bnm.videoUrl, miroUrl: old.bnm.miroUrl, cta: old.bnm.cta });
    if (old.testimonials) get('voices').data.items = conv(old.testimonials, x => ({ name: x.title, result: x.meta || '', text: x.text, image: x.image || '' }));
    if (old.contacts) Object.assign(get('contacts').data, { title: old.contacts.title, text: old.contacts.text, email: old.contacts.email, telegram: old.contacts.telegram, instagram: old.contacts.instagram });
  } catch { /* битые данные — остаёмся на стандартной странице */ }
  return toV9(toV8(toV7(toV6(page))));
}

/* ================= версия 6: «Кто я» → видео БНМ → отзывы ================= */

const DEFAULT_SOCIALS = { telegram: '@oraneyt', instagram: '', youtube: '@Orane', vk: '' };

export function profileData(src: { about?: BlockData; path?: BlockData; contacts?: BlockData } = {}): BlockData {
  const steps = list(src.path || {}).filter(x => !x.hidden)
    .map(x => [str(x, 'meta'), str(x, 'title'), str(x, 'text')].map(v => v.replace(/\|/g, '/').trim()).join(' | '));
  const c = src.contacts || {};
  const pick = (k: keyof typeof DEFAULT_SOCIALS) => (src.contacts ? str(c, k) : DEFAULT_SOCIALS[k]);
  return {
    title: 'Кто такой\n*Олег Орейн?*',
    name: 'Олег Орейн',
    role: 'личный бренд, медиа и система «Блог на миллион»',
    dembelDate: '2027-04-24',
    dembelLabel: 'до дембеля',
    items: items([{ value: '21', label: 'год' }, { value: '5.1 млн ₽', label: 'заработал с блога' }, { value: '11.5 млн', label: 'просмотров на YouTube' }, { value: '54 тыс.', label: 'подписчиков на YouTube' }]),
    text: str(src.about || {}, 'text') || 'Заработал миллионы в интернете, но пока работаю грузчиком. Звучит как парадокс? Это моя реальность.',
    pathTitle: 'Мой путь',
    path: steps.join('\n'),
    image: '/photos/oleg-neon.jpg',
    proof: '/photos/youtube-stats.jpg',
    proofCaption: 'Мой YouTube-канал: статистика за всё время',
    telegram: pick('telegram'), instagram: pick('instagram'), youtube: pick('youtube'), vk: pick('vk'),
  };
}

export function galleryData(): BlockData {
  return { title: 'Жизнь\n*в кадре.*', text: 'Работа, контент и свобода — без постановки.', items: items([
    { image: '/photos/oleg-window.jpg', caption: 'Сочи' }, { image: '/photos/oleg-desk.jpg', caption: 'Рабочее место' },
    { image: '/oleg-pool.jpg', caption: 'Перезагрузка' }, { image: '/oleg-hero.jpg', caption: 'Море' }]) };
}

export function showcaseData(bnm?: BlockData): BlockData {
  const b = bnm || {};
  return {
    eyebrow: 'ШАГ 1 · БЛОГ НА МИЛЛИОН',
    title: 'Посмотри видео —\n*что стоит за 5.1 млн ₽*',
    video: str(b, 'videoUrl'),
    poster: '/photos/bnm-channel.jpg',
    logo: str(b, 'cover') || '/bnm-cover.jpg',
    name: 'Блог на миллион',
    text: str(b, 'text') || 'Система, по которой я построил блог с нуля до 5.1 млн ₽ — всё по шагам.',
    cta: str(b, 'cta') || 'Хочу в БНМ',
    ctaLink: str(b, 'ctaLink') || '#contacts',
    cta2: 'Результаты учеников',
    cta2Link: '#voices',
  };
}

/**
 * Перевод страницы на версию 6. Ничего не удаляет:
 * «Главный экран», «Обо мне», «Путь», «Цифры» и старый блок «Видео + Miro» становятся скрытыми и уезжают в конец списка,
 * а их тексты переносятся в новые блоки «Кто я» и «Видео БНМ».
 */
export function toV6(page: Page): Page {
  if ((page.version || 0) >= 6) return page;
  const blocks: Block[] = JSON.parse(JSON.stringify(page.blocks));
  const byId = (id: string, type: Block['type']) => blocks.find(b => b.id === id && b.type === type) || blocks.find(b => b.type === type);
  const top = byId('top', 'hero'), about = byId('about', 'about'), path = byId('path', 'timeline'), stats = byId('stats', 'stats');
  const bnm = byId('bnm', 'media'), voices = byId('voices', 'testimonials'), contacts = byId('contacts', 'contacts');
  if (blocks.some(b => b.type === 'profile' || b.type === 'showcase')) return { version: 6, blocks };

  const profile: Block = { id: 'me', type: 'profile', label: 'Кто я', nav: 'Обо мне', data: profileData({ about: about?.data, path: path?.data, contacts: contacts?.data }) };
  const life: Block = { id: 'life', type: 'gallery', label: 'Фото', data: galleryData() };
  const showcase: Block = { id: 'bnm-video', type: 'showcase', label: 'Видео БНМ', nav: 'БНМ', data: showcaseData(bnm?.data) };
  if (voices) {
    voices.data = { ...voices.data, eyebrow: 'ШАГ 2 · РЕЗУЛЬТАТЫ', title: 'Посмотри, что\n*говорят другие*', align: 'center' };
    if (!str(voices.data, 'text')) voices.data.text = 'Реальные результаты учеников — прямо из Telegram-канала.';
  }

  const retired = new Set([top, about, path, stats, bnm].filter(Boolean).map(b => b!.id));
  const out: Block[] = [];
  let placedProfile = false, placedShowcase = false;
  for (const b of blocks) {
    if (!placedProfile && (b === top || b === about)) { out.push(profile, life); placedProfile = true; }
    if (!placedShowcase && b === bnm) { out.push(showcase); placedShowcase = true; }
    if (!retired.has(b.id)) out.push(b);
  }
  if (!placedProfile) out.unshift(profile, life);
  if (!placedShowcase) { const i = voices ? out.indexOf(voices) : out.length; out.splice(i < 0 ? out.length : i, 0, showcase); }
  for (const b of blocks) if (retired.has(b.id)) { b.hidden = true; b.nav = ''; out.push(b); }
  // Блок Miro оставляем доступным: если ссылка на доску уже была, показываем только её сразу после видео.
  if (bnm && str(bnm.data, 'miroUrl')) {
    const miro: Block = { id: uid(), type: 'media', label: 'Карта БНМ · Miro', data: { ...bnm.data, showVideo: false, showMiro: true, cover: '', eyebrow: 'КАРТА СИСТЕМЫ', title: 'Вся система\n*на одной доске.*', text: '', cta: '' } };
    out.splice(out.indexOf(showcase) + 1, 0, miro);
  }
  return { version: 6, blocks: out };
}

/** Стартовая страница: «Кто я» → бегущая строка → видео БНМ → отзывы → контакты. */
export function defaultPage(): Page {
  const p = toV9(toV8(toV7(toV6(legacyPage()))));
  return { version: PAGE_VERSION, blocks: p.blocks.filter(b => !b.hidden) };
}

/* ================= версия 7: вместо «Жизнь в кадре» — рассказ о БНМ ================= */

export function storyData(): BlockData {
  return {
    eyebrow: 'ЧТО ТАКОЕ БНМ',
    title: 'Полжизни опыта —\n*в одной системе*',
    text: 'Я потратил полжизни, чтобы разобраться, как работают соцсети: как привлекать внимание, развивать личный бренд и превращать навыки в деньги.\nБлагодаря интернету я стал финансово свободным в 19 — и по пути совершил кучу ошибок, понял вещи, до которых люди доходят годами.\nПостепенно начал собирать всё самое полезное в одном месте: свои наработки, инструкции, гайды, разборы и опыт окружения, которое уже добилось результата.',
    highlight: 'Так появился\n*«Блог на миллион»*',
    image: '/photos/oleg-desk.jpg',
    caption: 'Полжизни — за этим столом',
    pillarsTitle: 'Из чего состоит БНМ',
    items: items([
      { icon: '🧠', title: 'Мышление', text: 'Прежде чем строить навык, бизнес или медиа — разберись, как ты сам думаешь и действуешь.', image: '/photos/oleg-window.jpg' },
      { icon: '🌿', title: 'Жизнь и среда', text: 'То, что влияет на тебя каждый день: окружение, страхи, отношения, привычки и отдых.', image: '/oleg-hero.jpg' },
      { icon: '🎯', title: 'Навык и деньги', text: 'Не ищи «способ заработать». Найди то, что можешь научиться делать хорошо, — и научись превращать это в деньги.', image: '/oleg-pool.jpg' },
      { icon: '📱', title: 'Медиа', text: 'Соцсети — это внимание, аудитория, возможности и деньги. Научись ими управлять.', image: '/photos/bnm-poster.jpg' },
    ]),
    prodEyebrow: '🏆 ПРОДЮСИРОВАНИЕ',
    prodTitle: 'ORANE\n*MEDIA BRAND*',
    prodLead: 'Ты можешь жить так, как хочешь, а не так, как тебе говорят.',
    prodText: 'Мы не просто изучаем материалы — вместе разбираемся, что конкретно делать именно тебе.',
    prodListTitle: 'Внутри работы',
    prodList: 'Разберём твои затыки и непонимания\nНайдём сильные стороны и навык\nРазберём связку «навык + медиа»\nПостроим стратегию личного бренда\nВыстроим воронку клиентов\nБудем работать с заявками и монетизацией',
    prodImage: '/bnm-cover.jpg',
    cta: 'Хочу на продюсирование',
    ctaLink: '#contacts',
  };
}

export function toV7(page: Page): Page {
  if ((page.version || 0) >= 7) return page;
  const blocks: Block[] = JSON.parse(JSON.stringify(page.blocks));
  if (blocks.some(b => b.type === 'story')) return { version: 7, blocks };
  const story: Block = { id: 'about-bnm', type: 'story', label: 'Что такое БНМ', nav: 'Что такое БНМ', data: storyData() };
  const life = blocks.find(b => b.id === 'life' && b.type === 'gallery');
  let out = blocks;
  if (life) {
    out = blocks.filter(b => b !== life);
    out.splice(blocks.indexOf(life), 0, story);
    life.hidden = true; life.nav = '';
    out.push(life);
  } else {
    const i = out.findIndex(b => b.type === 'profile');
    out.splice(i < 0 ? 0 : i + 1, 0, story);
  }
  for (const b of out) if (b.type === 'showcase' && str(b.data, 'poster') === '/photos/bnm-poster.jpg') b.data.poster = '/photos/bnm-channel.jpg';
  return { version: 7, blocks: out };
}

/* ================= версия 8: свои карточки отзывов вместо постов Telegram ================= */

export const XELDOR_TEXT = [
  'Привет, хочу поделиться результатом. Недавно кидал тебе своё начало: пробовал шортсы, ещё не понимая, какие могут быть амбиции и как на этом заработать. Это было буквально 4 дня назад (13 ноября) — тогда у меня был абсолютно мёртвый канал на 956 подписчиков, который с 2024 года был никому не нужен.',
  '14 ноября я выкладываю свой первый шортс, и он сразу стреляет на 29к просмотров — с него подписалась 1000 человек. Я очень удивился и понял, что это реально хорошая ниша. В этот же ролик я вставил рекламу: с него я могу получить чью-то часовую зарплату, а потратил на шортс минут 5, максимум 10.',
  'Второй шортс — 20к просмотров, но подписок мало, около 72. Следующий набирает 37,6к и приносит 235 подписчиков.',
  'Теперь самое интересное. Залил ещё один шортс — за день 3к просмотров, я даже немного расстроился. Через 2 дня у него 200к просмотров и 6300 новых подписчиков. Вчера перед сном я радовался 3к подписчиков (кидал это в конфу приватки, если помнишь), а сегодня готов радоваться первым 10к на YouTube. Следующий ролик сразу набрал 30к просмотров и 700 подписчиков.',
  'Я посчитал, сколько получу, если выведу оплату за рекламу в этих роликах, — выходит около 80 долларов. 80, б***ь, долларов просто за то, что трачу по 5–10 минут на один шортс. 80 долларов за 4 ё***ных дня.',
  'И самое крутое — этому я научился, состоя в чате приватки. Там очень классные ребята, которые тоже кидают свои результаты. Я наблюдал за ними, заобщался с некоторыми — и если бы не они, я бы вообще не начал заниматься YouTube: у меня было 0 мотивации.',
].join('\n\n');

export function xeldorReview(): ItemData {
  return {
    id: uid(), name: 'xeldor', avatar: '/reviews/xeldor-avatar.jpg', niche: 'YouTube Shorts · участник приватки', date: '13 → 17 ноября 2026',
    result: '956 → 9 342 подписчика за 4 дня',
    stats: '270 тыс. | просмотров за 48 часов\n~$80 | с рекламы в шортсах\n5–10 мин | на один шортс',
    quote: '80 долларов за 4 дня — просто за то, что трачу по 5–10 минут на один шортс.',
    text: XELDOR_TEXT, image: '/reviews/xeldor-1.jpg', image2: '/reviews/xeldor-2.jpg', image3: '',
  };
}

export function toV8(page: Page): Page {
  if ((page.version || 0) >= 8) return page;
  const blocks: Block[] = JSON.parse(JSON.stringify(page.blocks));
  for (const b of blocks) {
    if (b.type !== 'testimonials') continue;
    // Посты Telegram больше не показываем — оставляем только свои карточки (у них есть имя или текст).
    const own = list(b.data).filter(i => !str(i, 'tgPost') && (str(i, 'name') || str(i, 'text')));
    if (!own.some(i => str(i, 'name').toLowerCase() === 'xeldor')) own.unshift(xeldorReview());
    b.data = { ...b.data, items: own, channelUrl: '', channelCta: '' };
    if (!str(b.data, 'text') || /telegram|канал/i.test(str(b.data, 'text'))) b.data.text = 'Реальные результаты участников — их словами и со скринами статистики.';
  }
  return { version: 8, blocks };
}

/* ================= версия 9: отзывы nettle и vivesy ================= */

export function nettleReview(): ItemData {
  return {
    id: uid(), name: 'nettle', avatar: '/reviews/nettle-avatar.jpg', niche: 'YouTube · кураторство в БНМ', date: 'май → ноябрь 2026',
    result: 'Ноутбук и iPhone 18 Pro — за одну осень',
    stats: '71,7 тыс. | просмотров за 28 дней\n+290 | подписчиков за месяц\n64 тыс. | просмотров на ролике',
    quote: 'Подняли канал до рекламодателей — теперь работаю за достойную оплату.',
    text: [
      'Купил себе за осень ноут для работы, а сегодня забрал 18 Pro. Вообще кайф: работа идёт полным ходом, и новых знакомств очень много.',
      'В мае залетел в «Блог на миллион», поработал на кураторстве. Мне подняли канал до уровня рекламодателей, я получил полные знания о том, как грамотно ставить себе цену, — и теперь работаю за достойную оплату.',
    ].join('\n\n'),
    image: '/reviews/nettle-2.jpg', image2: '/reviews/nettle-1.jpg', image3: '',
  };
}

export function vivesyReview(): ItemData {
  return {
    id: uid(), name: 'vivesy', avatar: '/reviews/vivesy-avatar.jpg', niche: 'YouTube + TikTok · Orane Media', date: 'сентябрь 2026',
    result: '58,6 тыс. просмотров на YouTube и 48,7 тыс. в TikTok',
    stats: '58,6 тыс. | просмотров YouTube за 28 дней\n48,7 тыс. | просмотров TikTok за 7 дней (+256%)\n1 065 | подписчиков на YouTube',
    quote: 'Гайды, чат на 100+ человек и мини-подкасты — либо закрепили базу, либо дали новое.',
    text: [
      'Хочу оставить отзыв об Orane Media. С прошлого отзыва у меня выросли аудитория и просмотры на YouTube, я начал активно вести TikTok — и в целом дела стали заметно лучше.',
      'Конкретно Orane Media помог мне гайдами (всеми, но больше всего — гайдом на 100к), в которых есть база обо всём; чатом на 100+ человек, где всегда помогут с любым вопросом; и мини-подкастами и голосовыми — они либо закрепили базу у меня в голове, либо дали новую информацию.',
    ].join('\n\n'),
    image: '/reviews/vivesy-1.jpg', image2: '/reviews/vivesy-2.jpg', image3: '',
  };
}

export function toV9(page: Page): Page {
  if ((page.version || 0) >= 9) return page;
  const blocks: Block[] = JSON.parse(JSON.stringify(page.blocks));
  for (const b of blocks) {
    if (b.type !== 'testimonials') continue;
    const its = list(b.data);
    const has = (n: string) => its.some(i => str(i, 'name').toLowerCase() === n);
    if (!has('nettle')) its.push(nettleReview());
    if (!has('vivesy')) its.push(vivesyReview());
    b.data = { ...b.data, items: its };
  }
  return { version: 9, blocks };
}
